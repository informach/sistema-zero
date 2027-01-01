"""Servidor da sala: até quatro pessoas jogando juntas na MESMA rede de casa.

Como usar (na pasta do projeto):
    python servidor_da_sala.py

Ele mostra o endereço da sala, por exemplo 192.168.0.12:47900. Em cada computador da casa,
inclusive neste, quem vai jogar roda:
    python jogar_em_rede.py 192.168.0.12:47900

Quando todo mundo entrar, aperte Enter aqui para começar. Depois:
    r + Enter  recomeça a rodada      p + Enter  pausa (e Enter continua)      s + Enter  fecha a sala

O que este servidor faz e o que ele NÃO faz:
- roda o kernel da partida (o mesmo arquivo da plataforma) e manda para cada um o que ele pode ver;
- aceita só endereços da rede de casa (192.168.x.x, 10.x.x.x, 172.16-31.x.x) e deste computador;
- aceita só mensagens do jogo (controles e ações), com versão e tamanho máximo;
- não fala com a internet, não tem conta, senha nem código, e não roda nenhum código que chegue
  pela rede.
"""
import argparse
import asyncio
import ipaddress
import json
import secrets
import socket
import sys
import time
import uuid
from pathlib import Path

PASTA = Path(__file__).resolve().parent
if str(PASTA) not in sys.path:
    sys.path.insert(0, str(PASTA))

# Antes de tudo: um Python mais antigo que o testado recebe a frase, não um erro de sintaxe.
from sistemazero_multiplayer import versao as _versao  # noqa: E402

if __name__ == '__main__' and not _versao.python_atende():
    print(_versao.frase_do_python())
    sys.exit(2)

from sistemazero_multiplayer import protocolo  # noqa: E402
from sistemazero_multiplayer.delta import Remetente  # noqa: E402
from sistemazero_multiplayer.jogo import ErroDoJogo, carregar_jogo  # noqa: E402
from sistemazero_multiplayer.kernel import ErroDoKernel  # noqa: E402
from sistemazero_multiplayer.limites import LIMITES  # noqa: E402
from sistemazero_multiplayer.registro import Registro  # noqa: E402
from sistemazero_multiplayer.sala import RecusaDaSala, Sala  # noqa: E402

PORTA_PADRAO = 47900
TICK = 1 / LIMITES['authoritativeHz']
PRAZO_PARA_VOLTAR = LIMITES['reconnectMs'] / 1000
LIMITE_DE_ENVIO = LIMITES['maxConnectionSendQueueBytes']

MENSAGENS = {
    'cheia': 'A sala já tem quatro pessoas. Espere alguém sair para entrar.',
    'outro-jogo': 'Este computador tem outra versão do jogo. Baixe o mesmo projeto pelo Estúdio.',
    'outra-versao': protocolo.FRASE_OUTRA_VERSAO,
    'fora-de-casa': 'Só computadores da mesma rede de casa podem entrar nesta sala.',
    'protocolo': 'A mensagem não é do jogo. A conexão foi encerrada.',
    'fechada': 'A sala foi fechada.',
    'lenta': 'Este computador não está recebendo a partida a tempo. Tente entrar de novo.',
    'falhou': 'A partida parou por um erro no kernel.',
}


def _da_rede_de_casa(endereco):
    """Um endereço privado de verdade (nem loopback, nem link-local, nem 0.0.0.0)."""
    try:
        ip = ipaddress.ip_address(endereco)
    except ValueError:
        return False
    return ip.is_private and not (ip.is_loopback or ip.is_link_local or ip.is_unspecified)


def endereco_da_casa():
    """O endereço deste computador na rede de casa, sem mandar nada para lugar nenhum.

    `connect` num socket UDP só escolhe a placa de rede; nenhum pacote sai. Numa rede de casa sem
    saída para a internet (sem rota padrão: um roteador sem internet configurado assim, uma rede
    só de cabos), essa escolha falha; aí vale o endereço privado que o nome deste computador tem na
    rede. Se nada servir, a sala fica só neste computador (127.0.0.1).
    """
    sonda = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        sonda.connect(('10.255.255.255', 1))
        endereco = sonda.getsockname()[0]
    except OSError:
        endereco = None
    finally:
        sonda.close()
    if endereco is not None and _da_rede_de_casa(endereco):
        return endereco
    try:
        do_nome = [info[4][0] for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET)]
    except OSError:
        do_nome = []
    for candidato in do_nome:
        if _da_rede_de_casa(candidato):
            return candidato
    return '127.0.0.1'


def da_casa(endereco):
    """Aceita só a rede de casa e o próprio computador (nunca um endereço da internet)."""
    try:
        ip = ipaddress.ip_address(endereco.split('%', 1)[0])
    except ValueError:
        return False
    if ip.version == 6 and ip.ipv4_mapped is not None:
        ip = ip.ipv4_mapped
    return (ip.is_private or ip.is_loopback or ip.is_link_local) and not ip.is_unspecified


class Balde:
    """Limite de mensagens por segundo, com uma folga (como na sala online)."""

    def __init__(self, por_segundo, folga):
        self._taxa = por_segundo
        self._folga = folga
        self._fichas = folga
        self._quando = time.monotonic()

    def tirar(self):
        agora = time.monotonic()
        self._fichas = min(self._folga, self._fichas + (agora - self._quando) * self._taxa)
        self._quando = agora
        if self._fichas < 1:
            return False
        self._fichas -= 1
        return True


class Lugar:
    def __init__(self, vaga, chave, ocupante):
        self.vaga = vaga
        self.chave = chave
        self.ocupante = ocupante
        self.escritor = None
        # MP-58: a versão do protocolo da conexão atual (a do `oi`) e, na 2, os deltas dela.
        self.versao = 1
        self.remetente = None
        self.caiu_em = None
        self.controles = Balde(LIMITES['inputsPerPlayerPerSecond'], LIMITES['inputBurst'])
        self.acoes = Balde(LIMITES['controlActionsPerSecond'], LIMITES['controlActionBurst'])


class Servidor:
    def __init__(self, jogo, *, endereco, porta, comecar_com=None, mostrar=print, registro=None):
        self.jogo = jogo
        # Só nos ensaios (`--registro`): o hash público do kernel em cada tick e cada entrada.
        self.registro = registro
        self.endereco = endereco
        self.porta = porta
        self.comecar_com = comecar_com
        self.mostrar = mostrar
        self.lugares = {}  # vaga → Lugar
        self.sala = Sala(
            regras=jogo.regras,
            regras_texto=jogo.regras_texto,
            regras_hash=jogo.regras_hash,
            kernel_bytes=jogo.kernel_bytes,
            kernel_hash=jogo.kernel_hash,
            simulacao=str(uuid.uuid4()),
            minimo_de_jogadores=jogo.minimo_de_jogadores,
            semente=self._semente,
            canais=jogo.dados['apresentacao']['channels'],
        )
        self.rodada = 0
        self._servidores = []
        self._fechada = asyncio.Event()
        self._abertas = set()

    @staticmethod
    def _semente():
        # A semente de cada rodada é escolhida pela sala, nunca por quem joga.
        return {'private': [secrets.randbits(32) for _ in range(8)],
                'public': [secrets.randbits(32) for _ in range(4)]}

    @property
    def texto_do_endereco(self):
        return f'{self.endereco}:{self.porta}'

    # ------------------------------------------------------------ mensagens
    def _sala_para(self, vaga):
        return {
            'status': 'closed' if self._fechada.is_set() else self.sala.status,
            'rodada': self.rodada,
            'jogadores': sorted(self.lugares),
            'voce': vaga,
            'minimo': self.sala.minimo_de_jogadores,
            'falha': self.sala.falha,
        }

    def _mandar(self, lugar, tipo, dados):
        escritor = lugar.escritor
        if escritor is None or escritor.is_closing():
            return
        if escritor.transport.get_write_buffer_size() > LIMITE_DE_ENVIO:
            # Quem não acompanha perde a conexão (e volta pela chave), nunca trava a sala.
            self._cair(lugar, 'lenta')
            return False
        escritor.write(protocolo.codificar(tipo, dados, lugar.versao))
        return True

    def avisar_todos(self):
        for vaga, lugar in self.lugares.items():
            self._mandar(lugar, 'mp.room', self._sala_para(vaga))

    def _desligar(self, lugar, motivo=None):
        escritor, lugar.escritor = lugar.escritor, None
        if escritor is not None:
            if motivo is not None and not escritor.is_closing():
                escritor.write(protocolo.codificar('recusado', {'motivo': motivo,
                                                                'mensagem': MENSAGENS[motivo]},
                                                   lugar.versao))
            escritor.close()
        if lugar.caiu_em is None:
            lugar.caiu_em = time.monotonic()

    def _cair(self, lugar, motivo=None):
        """A conexão caiu sem `mp.leave`: o lugar fica guardado e a sala solta o movimento da vaga.

        Como a sala online (`onLeave` sem consentimento → `releaseMovement`): a soltura da seta que
        ia na conexão morta não chega, e o personagem correria sozinho até a volta ou o prazo.
        """
        ligado = lugar.escritor is not None
        self._desligar(lugar, motivo)
        if ligado and not self._fechada.is_set() and self.lugares.get(lugar.vaga) is lugar:
            self.sala.soltar_movimento(lugar.vaga)
            # Toda queda aparece no terminal da sala, também a da conexão lenta (a rede do computador
            # sumiu e os estados se acumularam) e a de mensagem fora do protocolo.
            self.mostrar(f'Jogador {lugar.vaga} caiu. O lugar fica guardado por '
                         f'{int(PRAZO_PARA_VOLTAR)} segundos.')

    # ------------------------------------------------------------- conexões
    async def atender(self, leitor, escritor):
        self._abertas.add(escritor)
        try:
            await self._atender(leitor, escritor)
        finally:
            self._abertas.discard(escritor)
            if not escritor.is_closing():
                escritor.close()

    async def _atender(self, leitor, escritor):
        par = escritor.get_extra_info('peername') or ('?', 0)
        if not da_casa(str(par[0])):
            escritor.write(protocolo.codificar('recusado', {'motivo': 'fora-de-casa',
                                                            'mensagem': MENSAGENS['fora-de-casa']}))
            escritor.close()
            return
        lugar = None
        versao = 1
        try:
            versao, tipo, dados = protocolo.decodificar_com_versao(
                await asyncio.wait_for(protocolo.ler(leitor, protocolo.LIMITE_DO_JOGADOR), 10),
                protocolo.TIPOS_DO_JOGADOR)
            if tipo != 'oi':
                raise protocolo.ErroDeProtocolo('oi')
            protocolo.conferir_do_jogador(tipo, dados)
            if dados['jogo'] != self.jogo.regras_hash or dados['kernel'] != self.jogo.kernel_hash:
                return self._recusar(escritor, 'outro-jogo', versao)
            if dados['chave'] is None:
                raise protocolo.ErroDeProtocolo('chave')
            lugar = self._lugar_para(dados['chave'])
            if lugar is None:
                return self._recusar(escritor, 'cheia' if not self._fechada.is_set() else 'fechada',
                                     versao)
            if lugar.escritor is not None:
                # A volta pode chegar antes de o TCP antigo fechar. Registre a queda e
                # solte o movimento antes de passar a mesma vaga à conexão nova.
                self._cair(lugar)
            lugar.escritor = escritor
            lugar.caiu_em = None
            # A conexão nova fala a versão do `oi` dela; com deltas, a próxima entrega é o retrato
            # inteiro (a base).
            lugar.versao = versao
            lugar.remetente = (Remetente() if versao >= protocolo.VERSAO_COM_DELTA else None)
            if self.registro is not None:
                self.registro.escrever(entrou=lugar.vaga, de=str(par[0]))
            escritor.write(protocolo.codificar('bem-vindo', {
                'vaga': lugar.vaga, 'endereco': self.texto_do_endereco,
                'sala': self._sala_para(lugar.vaga)}, versao))
            self.mostrar(f'Jogador {lugar.vaga} na sala ({len(self.lugares)} de 4).')
            self.avisar_todos()
            self._talvez_comecar()
            while True:
                versao_da_mensagem, tipo, dados = protocolo.decodificar_com_versao(
                    await protocolo.ler(leitor, protocolo.LIMITE_DO_JOGADOR), protocolo.TIPOS_DO_JOGADOR)
                if versao_da_mensagem != versao:
                    # Trocar de versão no meio da conexão está fora do protocolo.
                    raise protocolo.ErroDeProtocolo('versao trocada')
                dados = protocolo.conferir_do_jogador(tipo, dados)
                if lugar.escritor is not escritor:
                    return
                if tipo == 'oi':
                    raise protocolo.ErroDeProtocolo('oi repetido')
                if tipo == 'mp.leave':
                    self._liberar(lugar)
                    return
                self._receber(lugar, tipo, dados)
        except protocolo.VersaoDiferente:
            # Só a primeira mensagem revela outro lançamento do pacote de rede; quem já entrou e
            # troca de versão no meio da conexão está fora do protocolo.
            if lugar is not None and lugar.escritor is escritor:
                self._cair(lugar, 'protocolo')
            elif lugar is None:
                self._recusar(escritor, 'outra-versao')
        except protocolo.ErroDeProtocolo:
            if lugar is not None and lugar.escritor is escritor:
                self._cair(lugar, 'protocolo')
            else:
                self._recusar(escritor, 'protocolo', versao)
        except (asyncio.IncompleteReadError, asyncio.TimeoutError, ConnectionError, OSError):
            pass
        finally:
            if lugar is not None and lugar.escritor is escritor:
                self._cair(lugar)
            if not escritor.is_closing():
                escritor.close()

    def _recusar(self, escritor, motivo, versao=1):
        # A recusa sai na versão do `oi` (quem pediu outra versão recebe na 1, que todos leem).
        escritor.write(protocolo.codificar('recusado', {'motivo': motivo, 'mensagem': MENSAGENS[motivo]},
                                           versao))
        escritor.close()

    def _lugar_para(self, chave):
        if self._fechada.is_set():
            return None
        for lugar in self.lugares.values():
            if secrets.compare_digest(lugar.chave, chave):
                return lugar
        livres = [vaga for vaga in (1, 2, 3, 4) if vaga not in self.lugares]
        if not livres:
            return None
        vaga = livres[0]
        ocupante = f'lugar-{vaga}-{secrets.token_hex(8)}'
        try:
            self.sala.ocupar(vaga, ocupante)
        except RecusaDaSala:
            return None
        lugar = Lugar(vaga, chave, ocupante)
        self.lugares[vaga] = lugar
        return lugar

    def _liberar(self, lugar):
        self._desligar(lugar)
        if self.lugares.get(lugar.vaga) is lugar:
            del self.lugares[lugar.vaga]
            self.sala.sair(lugar.vaga)
            self.mostrar(f'Jogador {lugar.vaga} saiu da sala.')
            self.avisar_todos()

    def _receber(self, lugar, tipo, dados):
        epoca = self.sala.epoca_da_vaga(lugar.vaga)
        try:
            if epoca is None:
                raise RecusaDaSala('WRONG_STATUS')
            if tipo == 'mp.input':
                if not lugar.controles.tirar():
                    raise RecusaDaSala('RATE_LIMITED')
                self.sala.receber_controle(lugar.vaga, epoca, dados)
            else:
                if not lugar.acoes.tirar():
                    raise RecusaDaSala('RATE_LIMITED')
                self.sala.receber_acao(lugar.vaga, epoca, dados)
        except RecusaDaSala as recusa:
            self._mandar(lugar, 'mp.refused', {'tipo': tipo, 'codigo': recusa.codigo})

    # --------------------------------------------------------------- rodada
    def _talvez_comecar(self):
        if (self.comecar_com is not None and self.sala.status == 'lobby' and
                len(self.lugares) >= self.comecar_com):
            self.comecar()

    def comecar(self):
        try:
            relatorio = self.sala.comecar()
        except RecusaDaSala as recusa:
            if recusa.codigo == 'NOT_ENOUGH_PLAYERS':
                self.mostrar(f'Ainda faltam pessoas: a partida precisa de pelo menos '
                             f'{self.sala.minimo_de_jogadores}.')
                return False
            raise
        except ErroDoKernel as erro:
            self.mostrar(f'O kernel não abriu a rodada: {erro}')
            self.avisar_todos()
            return False
        self.rodada += 1
        self.mostrar(f'Rodada {self.rodada} começou com {len(self.sala.jogadores)} jogadores.')
        self.avisar_todos()
        self._entregar(relatorio)
        return True

    def recomecar(self):
        if self.sala.status in ('running', 'paused'):
            self.sala.recomecar()
            # Quem esperava entrar (e a partida não aceitou no meio) joga a próxima rodada.
            for lugar in self.lugares.values():
                self.sala.ocupar(lugar.vaga, lugar.ocupante)
            self.rodada += 1
            self.mostrar('A rodada acabou. Aperte Enter para começar a próxima.')
            self.avisar_todos()
            self._talvez_comecar()

    def _entregar(self, relatorio):
        if self.registro is not None:
            resultado = relatorio['resultado']
            self.registro.escrever(tick=resultado['publicState']['tick'], hash=resultado['publicHash'])
        for vaga, _epoca, visao, _urgente in relatorio['entregas']:
            lugar = self.lugares.get(vaga)
            if lugar is None:
                continue
            # MP-58: na versão 2, o delta sobre a entrega anterior desta conexão (e o retrato
            # inteiro de referência a cada segundo); na 1, o retrato inteiro, como antes.
            remetente = lugar.remetente
            tipo, dados = remetente.planejar(visao) if remetente is not None else ('mp.snapshot', visao)
            if self._mandar(lugar, tipo, dados) and remetente is not None:
                remetente.enviado(visao, tipo)

    def _vencer_quedas(self):
        agora = time.monotonic()
        for lugar in list(self.lugares.values()):
            if lugar.escritor is None and lugar.caiu_em is not None and agora - lugar.caiu_em > PRAZO_PARA_VOLTAR:
                self._liberar(lugar)

    async def laco(self):
        proximo = asyncio.get_running_loop().time()
        while not self._fechada.is_set():
            proximo += TICK
            self._vencer_quedas()
            if self.sala.status == 'running':
                try:
                    relatorio = self.sala.passo()
                except ErroDoKernel as erro:
                    self.mostrar(f'A partida parou: o kernel recusou o passo ({erro.codigo}).')
                    self.avisar_todos()
                    relatorio = None
                if relatorio is not None:
                    self._entregar(relatorio)
                    for vaga, _ in relatorio['sairam']:
                        self.mostrar(f'O jogador {vaga} saiu da partida.')
                    for vaga, codigo in relatorio['recusados']:
                        self.mostrar(f'O jogador {vaga} entra na próxima rodada ({codigo}).')
            espera = proximo - asyncio.get_running_loop().time()
            if espera < -1:
                proximo = asyncio.get_running_loop().time()
            await asyncio.sleep(max(0, espera))

    async def abrir(self):
        """Escuta no endereço da rede de casa e no próprio computador, na MESMA porta."""
        enderecos = [self.endereco] if self.endereco == '127.0.0.1' else [self.endereco, '127.0.0.1']
        self._servidores = []
        try:
            for endereco in enderecos:
                servidor = await asyncio.start_server(self.atender, endereco, self.porta,
                                                      limit=protocolo.LIMITE_DO_JOGADOR + 64)
                self._servidores.append(servidor)
                # Com a porta 0, o sistema escolhe uma livre; o segundo endereço usa a mesma.
                self.porta = servidor.sockets[0].getsockname()[1]
        except OSError:
            for servidor in self._servidores:
                servidor.close()
            self._servidores = []
            raise
        return self

    @property
    def sockets(self):
        return [sock for servidor in self._servidores for sock in servidor.sockets]

    async def fechar(self):
        if self._fechada.is_set():
            return
        self._fechada.set()
        for lugar in list(self.lugares.values()):
            self._mandar(lugar, 'mp.room', self._sala_para(lugar.vaga))
            self._desligar(lugar, 'fechada')
        for escritor in list(self._abertas):
            escritor.close()
        self.sala.fechar()
        for servidor in self._servidores:
            servidor.close()
            try:
                await asyncio.wait_for(servidor.wait_closed(), 5)
            except asyncio.TimeoutError:
                pass

    async def esperar_fechar(self):
        await self._fechada.wait()

    def comando(self, linha):
        """Os comandos do terminal de quem abriu a sala."""
        linha = linha.strip().lower()
        if linha == '':
            if self.sala.status == 'lobby':
                self.comecar()
            elif self.sala.status == 'paused':
                self.sala.continuar()
                self.mostrar('A partida continuou.')
                self.avisar_todos()
        elif linha == 'r':
            self.recomecar()
        elif linha == 'p' and self.sala.status == 'running':
            self.sala.pausar()
            self.mostrar('Partida pausada. Aperte Enter para continuar.')
            self.avisar_todos()
        elif linha == 's':
            return False
        return True


async def principal(argumentos):
    try:
        jogo = carregar_jogo(PASTA, conferir_fontes=False)
    except ErroDoJogo as erro:
        print(erro)
        return 2
    endereco = '127.0.0.1' if argumentos.so_este_computador else endereco_da_casa()
    registro = Registro(argumentos.registro) if argumentos.registro else None
    servidor = Servidor(jogo, endereco=endereco, porta=argumentos.porta,
                        comecar_com=argumentos.comecar_com, registro=registro)
    for tentativa in range(10):
        try:
            await servidor.abrir()
            break
        except OSError:
            if argumentos.porta == 0 or tentativa == 9:
                print('Não consegui abrir a sala: a porta está ocupada. Tente com --porta 48000.')
                return 2
            servidor.porta += 1
    print()
    print('Sala aberta!')
    print(f'Endereço da sala: {servidor.texto_do_endereco}')
    print('Em cada computador da casa (inclusive neste), quem vai jogar roda:')
    print(f'    python jogar_em_rede.py {servidor.texto_do_endereco}')
    if argumentos.comecar_com:
        print(f'A partida começa sozinha quando {argumentos.comecar_com} pessoas entrarem.')
    else:
        print('Quando todos entrarem, aperte Enter aqui para começar.')
    print('r + Enter recomeça · p + Enter pausa · s + Enter fecha a sala')
    if argumentos.anunciar:
        # Para os testes e para quem abre a sala por outro programa: o endereço numa linha JSON.
        print(json.dumps({'sala': servidor.texto_do_endereco}), flush=True)
    sys.stdout.flush()
    laco = asyncio.create_task(servidor.laco())
    terminal = None if argumentos.sem_terminal else asyncio.create_task(_ler_terminal(servidor))
    try:
        await servidor.esperar_fechar()
    finally:
        laco.cancel()
        if terminal is not None:
            terminal.cancel()
        await servidor.fechar()
        if registro is not None:
            registro.fechar()
    print('Sala fechada.')
    return 0


async def _ler_terminal(servidor):
    while True:
        linha = await asyncio.to_thread(sys.stdin.readline)
        if linha == '' or not servidor.comando(linha):
            await servidor.fechar()
            return


def main(argv=None):
    leitor = argparse.ArgumentParser(description='Abre a sala da partida na rede de casa.')
    leitor.add_argument('--porta', type=int, default=PORTA_PADRAO, help='porta da sala (padrão 47900)')
    leitor.add_argument('--comecar-com', type=int, choices=(2, 3, 4),
                        help='começa sozinha quando este número de pessoas entrar')
    leitor.add_argument('--so-este-computador', action='store_true',
                        help='aceita só janelas deste computador (127.0.0.1)')
    leitor.add_argument('--sem-terminal', action='store_true', help=argparse.SUPPRESS)
    leitor.add_argument('--anunciar', action='store_true', help=argparse.SUPPRESS)
    # Para os ensaios: uma linha JSON por tick com o hash público do kernel (`registro.py`).
    leitor.add_argument('--registro', help=argparse.SUPPRESS)
    argumentos = leitor.parse_args(argv)
    try:
        return asyncio.run(principal(argumentos))
    except KeyboardInterrupt:
        print('Sala fechada.')
        return 0


if __name__ == '__main__':
    sys.exit(main())
