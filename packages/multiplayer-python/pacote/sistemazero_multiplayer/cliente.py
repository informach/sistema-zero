"""A conexão deste computador com a sala, numa thread separada do jogo.

O jogo nunca espera a rede: a thread guarda os estados que chegam numa fila limitada e o jogo os
lê nos pontos seguros (`Partida.ponto_seguro`). Se a conexão cair, a thread tenta voltar com a
mesma chave de lugar, e a sala devolve o MESMO lugar (o placar continua o mesmo, sem duplicar).

A rede que some (o Wi-Fi que cai) não fecha a conexão: o TCP só percebe quando a rede volta e uma
retransmissão chega, dezenas de segundos depois (ensaio da rede de casa, 28/12: 52 s para voltar
de 30 s sem rede, e a sala guarda o lugar só 60 s). Por isso a thread vigia o silêncio: com a
rodada correndo, a sala manda um estado a cada tick; sem nada por `SILENCIO_MAXIMO`, a conexão
está morta e a thread volta pela chave na hora, tentando a cada segundo até o prazo da sala.
"""
import collections
import select
import socket
import threading
import time

from . import protocolo
from .delta import Destinatario
from .limites import LIMITES

# A sala guarda o lugar de quem caiu por 60 s (o mesmo prazo da sala online). Nesse prazo, a volta
# tenta logo e depois a cada segundo: a rede que voltou é achada em até um segundo.
PRAZO_PARA_VOLTAR = LIMITES['reconnectMs'] / 1000
ESPERAS_PARA_VOLTAR = (0.25, 0.5, 1)
# Uma tentativa de volta não espera mais que isto pela sala (a rede ainda fora não segura a volta).
TEMPO_DA_TENTATIVA = 2
# Com a rodada correndo, a sala manda um estado a cada tick (30 por segundo). O ensaio da rede de
# casa mediu no máximo 42 ms entre dois estados nos computadores com rede; 3 s sem nada é a rede
# que caiu, nunca o ritmo da sala (cerca de 70 vezes o maior intervalo medido).
SILENCIO_MAXIMO = 3.0
# De quanto em quanto tempo a thread confere o silêncio enquanto nada chega.
OLHAR_A_CADA = 0.25
LIMITE_DA_FILA = 900  # 30 s de estados a 30 por segundo


class RecusaDaConexao(RuntimeError):
    """A sala recusou a entrada (cheia, outro jogo, fora da rede de casa...)."""

    def __init__(self, motivo, mensagem, pela_sala=False):
        super().__init__(mensagem)
        self.motivo = motivo
        # A sala respondeu a recusa numa versão que esta biblioteca lê (não foi a resposta de outra
        # versão que ela não entende).
        self.pela_sala = pela_sala


class SilencioDaSala(OSError):
    """A sala não mandou nada no tempo esperado: a conexão está morta, mesmo sem o TCP saber."""


class _Leitor:
    """Lê do socket sem ficar preso nele: sem dados, a cada `OLHAR_A_CADA` pergunta se calou demais.

    O `recv` só é chamado com dados prontos (`select`), então nada se perde entre duas olhadas e o
    envio do jogo continua bloqueante como sempre. `protocolo.ler_do_socket` usa o `read`.
    """

    def __init__(self, sock, *, ao_receber, calada):
        self._sock = sock
        self._ao_receber = ao_receber
        self._calada = calada

    def read(self, tamanho):
        partes = []
        falta = tamanho
        while falta:
            try:
                pronto, _, _ = select.select([self._sock], [], [], OLHAR_A_CADA)
            except ValueError as erro:
                # Outra thread fechou o socket (`fechar`): o descritor já não existe.
                raise OSError('a conexão foi fechada') from erro
            if not pronto:
                if self._calada():
                    raise SilencioDaSala('a sala ficou em silêncio')
                continue
            pedaco = self._sock.recv(min(falta, 1 << 16))
            if not pedaco:
                break
            self._ao_receber()
            partes.append(pedaco)
            falta -= len(pedaco)
        return b''.join(partes)


def separar_endereco(texto):
    """'192.168.0.12:47900' → ('192.168.0.12', 47900). Só endereços numéricos ou nomes locais."""
    if type(texto) is not str or texto.count(':') != 1:
        raise ValueError('Use o endereço que a sala mostrou, por exemplo 192.168.0.12:47900.')
    host, porta = texto.rsplit(':', 1)
    if not host or not porta.isdigit() or not 1 <= int(porta) <= 65535:
        raise ValueError('Use o endereço que a sala mostrou, por exemplo 192.168.0.12:47900.')
    return host, int(porta)


class Conexao:
    def __init__(self, endereco, *, jogo, kernel, chave, conectar=socket.create_connection):
        self._endereco = endereco
        self._oi = {'jogo': jogo, 'kernel': kernel, 'chave': chave}
        self._conectar = conectar
        self._trava = threading.Lock()
        # O envio tem a trava própria: um envio lento nunca segura quem recebe os estados.
        self._envio = threading.Lock()
        self._sock = None
        self._fila = collections.deque()
        self._sala = None
        self._recusas = collections.deque(maxlen=16)
        self._fim = None
        self._fechada = False
        self.vaga = None
        self.endereco_da_sala = None
        # Só nos ensaios (`jogar_em_rede.py --registro`): o hash de cada estado que chegou.
        self.registro = None
        self._mudou = threading.Condition(self._trava)
        # O vigia do silêncio (da conexão atual): quando chegou o último byte e se já chegou estado
        # por ela. Só a rodada correndo com estados chegando tem ritmo para vigiar: no saguão, na
        # pausa ou esperando a próxima rodada, a sala fica calada sem a rede ter caído.
        self._ultimo_sinal = time.monotonic()
        self._estados_nesta_conexao = False
        # MP-58: a versão do protocolo desta partida (a 2, com deltas; a 1 com a sala de um download
        # anterior) e o estado em deltas da conexão atual.
        self.versao = protocolo.VERSAO
        self._deltas = Destinatario()

    # ------------------------------------------------------------- entrada
    def entrar(self, tempo=10):
        """Conecta e espera a resposta da sala. Lança RecusaDaConexao com a frase da sala.

        Pede a versão mais nova do protocolo; a sala de um download anterior recusa com
        `outra-versao`, e a entrada se repete com a versão de antes (o retrato inteiro a cada tick).
        """
        versoes = sorted(protocolo.VERSOES_ACEITAS, reverse=True)
        for versao in versoes:
            self.versao = versao
            try:
                return self._entrar(tempo)
            except RecusaDaConexao as recusa:
                # Só a recusa `outra-versao` dita pela sala (a de um download anterior) leva à versão
                # de antes; a sala que responde numa versão que esta biblioteca não lê é de outra.
                if not (recusa.motivo == 'outra-versao' and recusa.pela_sala) or versao == versoes[-1]:
                    raise

    def _entrar(self, tempo):
        sock, arquivo = self._abrir(tempo)
        try:
            tipo, dados = self._ler(arquivo)
        except protocolo.VersaoDiferente:
            # A sala é de outro lançamento do pacote de rede (outro protocolo).
            sock.close()
            raise RecusaDaConexao('outra-versao', protocolo.FRASE_OUTRA_VERSAO) from None
        except (OSError, EOFError, protocolo.ErroDeProtocolo):
            sock.close()
            raise
        if tipo == 'recusado':
            sock.close()
            raise RecusaDaConexao(dados.get('motivo'), dados.get('mensagem') or 'A sala recusou a entrada.',
                                  pela_sala=True)
        if tipo != 'bem-vindo' or type(dados) is not dict or dados.get('vaga') not in (1, 2, 3, 4):
            sock.close()
            raise RecusaDaConexao('protocolo', 'A sala respondeu fora do protocolo.')
        self.vaga = dados['vaga']
        self.endereco_da_sala = dados.get('endereco')
        self._comecar_a_receber(sock, dados.get('sala'))

    def _comecar_a_receber(self, sock, sala):
        """A conexão nova passa a ser a da partida, com o vigia do silêncio do zero."""
        with self._trava:
            if self._fechada:
                # O jogo fechou a conexão enquanto a volta acontecia: a nova não fica aberta.
                sock.close()
                return
            self._sock = sock
            self._sala = sala
            self._ultimo_sinal = time.monotonic()
            self._estados_nesta_conexao = False
            # Conexão nova, base nova: os deltas esperam o retrato inteiro desta conexão.
            self._deltas = Destinatario()
            self._mudou.notify_all()
        leitor = _Leitor(sock, ao_receber=self._sinal, calada=self._calada)
        threading.Thread(target=self._receber, args=(sock, leitor), daemon=True,
                         name='sala-da-partida').start()

    def _abrir(self, tempo):
        """Conecta e manda o oi. A resposta tem o mesmo prazo: a sala calada não segura a entrada."""
        sock = self._conectar(self._endereco, timeout=tempo)
        try:
            sock.settimeout(None)
            sock.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
            sock.sendall(protocolo.codificar('oi', self._oi, self.versao))
        except OSError:
            sock.close()
            raise
        prazo = time.monotonic() + tempo
        return sock, _Leitor(sock, ao_receber=lambda: None, calada=lambda: time.monotonic() > prazo)

    def _ler(self, arquivo):
        corpo = protocolo.ler_do_socket(arquivo, protocolo.LIMITE_DA_SALA)
        versao, tipo, dados = protocolo.decodificar_com_versao(corpo, protocolo.TIPOS_DA_SALA)
        if versao != self.versao and tipo != 'recusado':
            # A sala responde na versão do `oi`; outra versão no meio é outra sala.
            raise protocolo.ErroDeProtocolo('versao')
        return tipo, dados

    def _sinal(self):
        with self._trava:
            self._ultimo_sinal = time.monotonic()

    def _calada(self):
        """A rodada corre, os estados vinham chegando e nada chegou por `SILENCIO_MAXIMO`."""
        with self._trava:
            sala = self._sala if type(self._sala) is dict else {}
            return (sala.get('status') == 'running' and self._estados_nesta_conexao and
                    time.monotonic() - self._ultimo_sinal > SILENCIO_MAXIMO)

    def _receber(self, sock, arquivo):
        while True:
            try:
                tipo, dados = self._ler(arquivo)
            except (OSError, EOFError, protocolo.ErroDeProtocolo):
                break
            if type(dados) is not dict:
                break
            with self._trava:
                if tipo in ('mp.snapshot', 'mp.delta'):
                    # MP-58: o retrato vira a base; o delta aplicado sobre ela é o estado seguinte. O
                    # delta que não casa (de outra base) fica de fora até o retrato de referência.
                    dados = (self._deltas.retrato(dados) if tipo == 'mp.snapshot'
                             else self._deltas.delta(dados))
                    if dados is None:
                        self._mudou.notify_all()
                        continue
                    if self.registro is not None:
                        self._registrar(dados)
                    if len(self._fila) >= LIMITE_DA_FILA:
                        self._fim = ('atraso', 'Este computador ficou atrasado demais na partida.')
                        self._mudou.notify_all()
                        break
                    self._fila.append(dados)
                    self._estados_nesta_conexao = True
                elif tipo == 'mp.room':
                    self._sala = dados
                    if type(dados) is not dict or dados.get('status') != 'running':
                        # Pausa, fim da rodada ou sala fechada: o ritmo só volta com estado novo.
                        self._estados_nesta_conexao = False
                elif tipo == 'mp.refused':
                    self._recusas.append(dados)
                elif tipo == 'recusado':
                    if type(dados) is dict and dados.get('motivo') == 'lenta':
                        # A sala derrubou a conexão atrasada: volta com a mesma chave.
                        self._mudou.notify_all()
                        break
                    self._fim = (dados.get('motivo'), dados.get('mensagem'))
                self._mudou.notify_all()
        try:
            sock.close()
        except OSError:
            pass
        with self._trava:
            if self._sock is sock:
                self._sock = None
            if self._fechada or self._fim is not None:
                self._mudou.notify_all()
                return
        self._voltar()

    def _registrar(self, estado):
        from .registro import hash_publico
        try:
            publico = estado['publicState']
            self.registro.escrever(vaga=self.vaga, tick=publico['tick'], hash=hash_publico(publico))
        except (KeyError, TypeError, ValueError) as erro:
            self.registro.escrever(vaga=self.vaga, erro=repr(erro))

    def _voltar(self):
        """A conexão caiu: tenta voltar com a mesma chave enquanto a sala guarda o lugar.

        Logo depois da queda e, até o prazo da sala, a cada segundo: quando a rede volta, a próxima
        tentativa (de no máximo `TEMPO_DA_TENTATIVA`) já acha a sala.
        """
        prazo = time.monotonic() + PRAZO_PARA_VOLTAR
        tentativa = 0
        while True:
            espera = ESPERAS_PARA_VOLTAR[min(tentativa, len(ESPERAS_PARA_VOLTAR) - 1)]
            tentativa += 1
            if time.monotonic() + espera >= prazo:
                break
            time.sleep(espera)
            if self._fechada:
                return
            sock = None
            try:
                sock, arquivo = self._abrir(min(TEMPO_DA_TENTATIVA, max(0.1, prazo - time.monotonic())))
                tipo, dados = self._ler(arquivo)
            except (OSError, EOFError, protocolo.ErroDeProtocolo):
                if sock is not None:
                    sock.close()
                continue
            if tipo == 'bem-vindo' and type(dados) is dict and dados.get('vaga') == self.vaga:
                self._comecar_a_receber(sock, dados.get('sala'))
                return
            sock.close()
            with self._trava:
                self._fim = ('recusado', (dados or {}).get('mensagem') if type(dados) is dict else None)
                self._mudou.notify_all()
            return
        with self._trava:
            self._fim = ('sem-conexao', 'A conexão com a sala caiu e não voltou.')
            self._mudou.notify_all()

    # ------------------------------------------------------------- o jogo lê
    def retirar_estados(self):
        with self._trava:
            estados = list(self._fila)
            self._fila.clear()
            return estados

    def esperar_primeiro_estado(self, ao_mudar=None):
        """Espera a sala começar a rodada. `ao_mudar(sala)` mostra a sala enquanto espera."""
        ultimo = None
        with self._trava:
            while not self._fila:
                if self._fim is not None:
                    raise RecusaDaConexao(self._fim[0], self._fim[1] or 'A sala fechou.')
                if ao_mudar is not None and self._sala != ultimo:
                    ultimo = self._sala
                    self._trava.release()
                    try:
                        ao_mudar(ultimo)
                    finally:
                        self._trava.acquire()
                self._mudou.wait(0.5)
            return self._fila[0]

    @property
    def sala(self):
        with self._trava:
            return self._sala

    @property
    def fim(self):
        with self._trava:
            return self._fim

    @property
    def conectada(self):
        with self._trava:
            return self._sock is not None

    def recusas(self):
        with self._trava:
            itens = list(self._recusas)
            self._recusas.clear()
            return itens

    # ------------------------------------------------------------ o jogo manda
    def enviar(self, tipo, dados):
        """Manda uma mensagem. Sem conexão no momento (voltando), não manda e devolve False."""
        corpo = protocolo.codificar(tipo, dados, self.versao)
        with self._trava:
            sock = self._sock
            if sock is None or self._fim is not None:
                return False
        with self._envio:
            try:
                sock.sendall(corpo)
            except OSError:
                return False
        return True

    def fechar(self, avisar=True):
        with self._trava:
            if self._fechada:
                return
            self._fechada = True
            sock = self._sock
            self._sock = None
            self._mudou.notify_all()
        if sock is not None:
            try:
                if avisar:
                    sock.sendall(protocolo.codificar('mp.leave', {}, self.versao))
            except OSError:
                pass
            try:
                sock.close()
            except OSError:
                pass
