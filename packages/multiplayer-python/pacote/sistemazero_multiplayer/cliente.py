"""A conexão deste computador com a sala, numa thread separada do jogo.

O jogo nunca espera a rede: a thread guarda os estados que chegam numa fila limitada e o jogo os
lê nos pontos seguros (`Partida.ponto_seguro`). Se a conexão cair, a thread tenta voltar com a
mesma chave de lugar, e a sala devolve o MESMO lugar (o placar continua o mesmo, sem duplicar).
"""
import collections
import socket
import threading
import time

from . import protocolo

# A sala guarda o lugar de quem caiu por 60 s (o mesmo prazo da sala online).
ESPERAS_PARA_VOLTAR = (0.25, 0.5, 1, 2, 4, 8, 8, 8, 8, 8, 8)
LIMITE_DA_FILA = 900  # 30 s de estados a 30 por segundo


class RecusaDaConexao(RuntimeError):
    """A sala recusou a entrada (cheia, outro jogo, fora da rede de casa...)."""

    def __init__(self, motivo, mensagem):
        super().__init__(mensagem)
        self.motivo = motivo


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

    # ------------------------------------------------------------- entrada
    def entrar(self, tempo=10):
        """Conecta e espera a resposta da sala. Lança RecusaDaConexao com a frase da sala."""
        sock, arquivo = self._abrir(tempo)
        try:
            tipo, dados = self._ler(arquivo)
        except protocolo.VersaoDiferente:
            # A sala é de outro lançamento do pacote de rede (outro protocolo).
            sock.close()
            raise RecusaDaConexao('outra-versao', protocolo.FRASE_OUTRA_VERSAO) from None
        if tipo == 'recusado':
            sock.close()
            raise RecusaDaConexao(dados.get('motivo'), dados.get('mensagem') or 'A sala recusou a entrada.')
        if tipo != 'bem-vindo' or type(dados) is not dict or dados.get('vaga') not in (1, 2, 3, 4):
            sock.close()
            raise RecusaDaConexao('protocolo', 'A sala respondeu fora do protocolo.')
        self.vaga = dados['vaga']
        self.endereco_da_sala = dados.get('endereco')
        with self._trava:
            self._sock = sock
            self._sala = dados.get('sala')
        threading.Thread(target=self._receber, args=(sock, arquivo), daemon=True,
                         name='sala-da-partida').start()

    def _abrir(self, tempo):
        sock = self._conectar(self._endereco, timeout=tempo)
        sock.settimeout(None)
        sock.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
        sock.sendall(protocolo.codificar('oi', self._oi))
        return sock, sock.makefile('rb')

    @staticmethod
    def _ler(arquivo):
        corpo = protocolo.ler_do_socket(arquivo, protocolo.LIMITE_DA_SALA)
        return protocolo.decodificar(corpo, protocolo.TIPOS_DA_SALA)

    def _receber(self, sock, arquivo):
        while True:
            try:
                tipo, dados = self._ler(arquivo)
            except (OSError, EOFError, protocolo.ErroDeProtocolo):
                break
            if tipo != 'mp.snapshot' and type(dados) is not dict:
                break
            with self._trava:
                if tipo == 'mp.snapshot':
                    if self.registro is not None:
                        self._registrar(dados)
                    if len(self._fila) >= LIMITE_DA_FILA:
                        self._fim = ('atraso', 'Este computador ficou atrasado demais na partida.')
                        self._mudou.notify_all()
                        break
                    self._fila.append(dados)
                elif tipo == 'mp.room':
                    self._sala = dados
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
        """A conexão caiu: tenta voltar com a mesma chave enquanto a sala guarda o lugar."""
        for espera in ESPERAS_PARA_VOLTAR:
            time.sleep(espera)
            if self._fechada:
                return
            try:
                sock, arquivo = self._abrir(5)
                tipo, dados = self._ler(arquivo)
            except (OSError, EOFError, protocolo.ErroDeProtocolo):
                continue
            if tipo == 'bem-vindo' and type(dados) is dict and dados.get('vaga') == self.vaga:
                with self._trava:
                    self._sock = sock
                    self._sala = dados.get('sala')
                    self._mudou.notify_all()
                threading.Thread(target=self._receber, args=(sock, arquivo), daemon=True,
                                 name='sala-da-partida').start()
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
        corpo = protocolo.codificar(tipo, dados)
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
                    sock.sendall(protocolo.codificar('mp.leave', {}))
            except OSError:
                pass
            try:
                sock.close()
            except OSError:
                pass
