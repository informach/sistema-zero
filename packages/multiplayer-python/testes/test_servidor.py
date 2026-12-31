"""O servidor da sala de verdade: quatro pessoas, o quinto recusado, reconexão e recusas.

Uso: SZ_MP_ENSAIO=<exportação Turtle cooperativa> python -I -B -X utf8 testes/test_servidor.py
"""
import json
import shutil
import socket
import struct
import sys
import tempfile
import time
import unittest
import uuid
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from apoio import PASTA, SalaDeEnsaio, chave, conectar, esperar, servidor_da_sala  # noqa: E402

from sistemazero_multiplayer import cliente, protocolo  # noqa: E402
from sistemazero_multiplayer.cliente import Conexao, RecusaDaConexao  # noqa: E402
from sistemazero_multiplayer.jogo import ErroDoJogo, carregar_jogo  # noqa: E402
from sistemazero_multiplayer.kernel import ErroDoKernel, Kernel  # noqa: E402
from sistemazero_multiplayer.registro import Registro, hash_publico, numero_js  # noqa: E402


def ultimo(conexao, guardados):
    """O último estado recebido por esta conexão (guarda os já retirados da fila)."""
    estados = conexao.retirar_estados()
    if estados:
        guardados[id(conexao)] = estados[-1]
    return guardados.get(id(conexao))


def campo(estado, nome):
    return next(c['value'] for c in estado['publicState']['globals'] if c['fieldId'] == nome)


def comando(estado, acao, operacao=None):
    publico = estado['publicState']
    return {'operationId': operacao or str(uuid.uuid4()), 'expectedRevision': publico['revision'],
            'action': acao, 'entityId': None, 'values': [], 'viewTick': publico['tick']}


class ServidorDaSala(unittest.TestCase):
    def setUp(self):
        self.sala = SalaDeEnsaio()
        self.conexoes = []
        self.guardados = {}

    def tearDown(self):
        for conexao in self.conexoes:
            conexao.fechar(avisar=False)
        self.sala.fechar()

    def entrar_quatro(self):
        for numero in range(1, 5):
            self.conexoes.append(conectar(self.sala, chave(numero)))
        return [c.vaga for c in self.conexoes]

    def comecar(self):
        self.sala.comando('')
        for conexao in self.conexoes:
            esperar(lambda c=conexao: ultimo(c, self.guardados), mensagem='o primeiro estado')

    # ------------------------------------------------------------------ negativas
    def test_o_quinto_recebe_recusa_clara_e_a_sala_segue_com_quatro(self):
        self.assertEqual(sorted(self.entrar_quatro()), [1, 2, 3, 4])
        quinto = Conexao(self.sala.endereco, jogo=self.sala.jogo.regras_hash,
                         kernel=self.sala.jogo.kernel_hash, chave=chave(5))
        with self.assertRaises(RecusaDaConexao) as recusa:
            quinto.entrar()
        self.assertEqual(recusa.exception.motivo, 'cheia')
        self.assertEqual(str(recusa.exception), 'A sala já tem quatro pessoas. Espere alguém sair para entrar.')
        self.comecar()
        for conexao in self.conexoes:
            estado = ultimo(conexao, self.guardados)
            self.assertEqual(estado['privateState']['playerSlot'], conexao.vaga)
            self.assertEqual(estado['publicState']['players'], [1, 2, 3, 4])
        # Depois de começar, o quinto continua recusado.
        with self.assertRaises(RecusaDaConexao):
            Conexao(self.sala.endereco, jogo=self.sala.jogo.regras_hash,
                    kernel=self.sala.jogo.kernel_hash, chave=chave(6)).entrar()

    def test_reconexao_volta_ao_mesmo_lugar_sem_placar_duplicado(self):
        self.entrar_quatro()
        self.comecar()
        primeira = self.conexoes[0]
        operacao = str(uuid.uuid4())
        self.assertTrue(primeira.enviar('mp.command', comando(ultimo(primeira, self.guardados), 'marcar', operacao)))
        esperar(lambda: campo(ultimo(primeira, self.guardados), 'contador') == 1, mensagem='o contador em 1')
        vaga = primeira.vaga
        # A rede cai de repente (sem mp.leave): a biblioteca volta sozinha com a mesma chave.
        primeira._sock.shutdown(socket.SHUT_RDWR)
        esperar(lambda: not primeira.conectada, mensagem='a queda')
        esperar(lambda: primeira.conectada, mensagem='a volta')
        self.assertEqual(primeira.vaga, vaga)
        self.assertEqual(self.sala.ler(lambda s: sorted(s.lugares)), [1, 2, 3, 4])
        # O reenvio da MESMA ação (o jogo não sabia se tinha chegado) não conta duas vezes.
        estado = esperar(lambda: ultimo(primeira, self.guardados), mensagem='o estado depois da volta')
        self.assertTrue(primeira.enviar('mp.command', comando(estado, 'marcar', operacao)))
        tick = estado['publicState']['tick']
        esperar(lambda: ultimo(primeira, self.guardados)['publicState']['tick'] > tick + 10,
                mensagem='dez ticks')
        self.assertEqual(campo(ultimo(primeira, self.guardados), 'contador'), 1)
        self.assertEqual(ultimo(primeira, self.guardados)['publicState']['players'], [1, 2, 3, 4])
        # Uma ação nova conta normalmente.
        self.assertTrue(primeira.enviar('mp.command', comando(ultimo(primeira, self.guardados), 'marcar')))
        esperar(lambda: campo(ultimo(primeira, self.guardados), 'contador') == 2, mensagem='o contador em 2')
        for outra in self.conexoes[1:]:
            esperar(lambda o=outra: campo(ultimo(o, self.guardados), 'contador') == 2,
                    mensagem='os outros veem o mesmo placar')

    def test_a_volta_antes_do_fim_do_tcp_registra_uma_unica_queda(self):
        # O computador percebeu o silêncio e voltou antes que a sala percebesse
        # o fim da conexão anterior. A saída tardia dela não afeta a nova.
        self.entrar_quatro()
        self.comecar()
        anterior = self.conexoes[2]
        vaga = anterior.vaga
        nova = conectar(self.sala, chave(3))
        self.conexoes.append(nova)
        anterior.fechar(avisar=False)
        self.assertEqual(nova.vaga, vaga)
        esperar(lambda: self.entradas_da_vaga(vaga) == 2, mensagem='a volta na mesma vaga')
        primeiro = esperar(lambda: ultimo(nova, self.guardados), mensagem='a conexão nova')
        tick = primeiro['publicState']['tick']
        esperar(lambda: ultimo(nova, self.guardados)['publicState']['tick'] > tick + 10,
                mensagem='os estados depois da troca de conexão')
        quedas = [m for m in self.sala.mensagens if m.startswith(f'Jogador {vaga} caiu.')]
        self.assertEqual(len(quedas), 1)
        self.assertEqual(self.sala.ler(lambda s: sorted(s.lugares)), [1, 2, 3, 4])

    def test_a_conexao_lenta_cai_aparece_no_terminal_e_volta_pela_chave(self):
        # Ensaio da rede de casa (28/12): a rede de um computador sumiu 30 s, os estados se
        # acumularam, a sala derrubou a conexão lenta e ele voltou pela chave, mas o terminal da sala
        # não disse que ele tinha caído (só "Jogador N na sala" na volta).
        self.entrar_quatro()
        self.comecar()
        segunda = self.conexoes[1]
        vaga = segunda.vaga

        def derrubar(servidor):
            servidor._cair(servidor.lugares[vaga], 'lenta')
        self.sala.ler(derrubar)
        esperado = f'Jogador {vaga} caiu. O lugar fica guardado por 60 segundos.'
        esperar(lambda: esperado in self.sala.mensagens, mensagem='a queda no terminal')
        self.assertEqual(self.sala.mensagens.count(esperado), 1)
        # A biblioteca recebe a recusa "lenta" e volta sozinha com a mesma chave, ao mesmo lugar.
        entradas = lambda: sum(m.startswith(f'Jogador {vaga} na sala (') for m in self.sala.mensagens)  # noqa: E731
        esperar(lambda: entradas() >= 2, mensagem='a volta pela chave')
        esperar(lambda: segunda.conectada, mensagem='a conexão de volta')
        self.assertEqual(segunda.vaga, vaga)
        self.assertEqual(self.sala.ler(lambda s: sorted(s.lugares)), [1, 2, 3, 4])

    def entradas_da_vaga(self, vaga):
        return sum(m.startswith(f'Jogador {vaga} na sala (') for m in self.sala.mensagens)

    def test_a_rede_que_some_sem_fechar_e_percebida_pelo_silencio_e_ele_volta_pela_chave(self):
        # Ensaio da rede de casa (28/12): o Wi-Fi que cai não fecha a conexão; o computador só
        # percebia quando a rede voltava e o TCP retransmitia (52 s para voltar de 30 s sem rede).
        # Aqui a sala segue "mandando" para a conexão antiga, mas nada chega: como a rede que sumiu.
        self.entrar_quatro()
        self.comecar()
        terceira = self.conexoes[2]
        vaga = terceira.vaga

        def calar(servidor):
            escritor = servidor.lugares[vaga].escritor
            escritor.write = lambda dados: None
        self.sala.ler(calar)
        calada = time.monotonic()
        esperar(lambda: self.entradas_da_vaga(vaga) >= 2, tempo=cliente.SILENCIO_MAXIMO + 5,
                mensagem='a volta pela chave depois do silêncio')
        self.assertGreaterEqual(time.monotonic() - calada, cliente.SILENCIO_MAXIMO)
        esperar(lambda: terceira.conectada, mensagem='a conexão de volta')
        self.assertEqual(terceira.vaga, vaga)
        self.assertEqual(self.sala.ler(lambda s: sorted(s.lugares)), [1, 2, 3, 4])
        # Os estados voltam a chegar pela conexão nova.
        tick = ultimo(terceira, self.guardados)['publicState']['tick']
        esperar(lambda: ultimo(terceira, self.guardados)['publicState']['tick'] > tick + 10,
                mensagem='os estados depois da volta')

    def test_no_saguao_e_na_pausa_a_sala_calada_nao_derruba_ninguem(self):
        # Controle do vigia: sem rodada correndo, a sala não manda estados e ninguém caiu.
        self.entrar_quatro()
        time.sleep(cliente.SILENCIO_MAXIMO + 1)
        self.comecar()
        self.sala.comando('p')
        self.assertEqual(self.sala.ler(lambda s: s.sala.status), 'paused')
        time.sleep(cliente.SILENCIO_MAXIMO + 1)
        for conexao in self.conexoes:
            self.assertTrue(conexao.conectada)
            self.assertEqual(self.entradas_da_vaga(conexao.vaga), 1)
        self.sala.comando('')
        tick = ultimo(self.conexoes[0], self.guardados)['publicState']['tick']
        esperar(lambda: ultimo(self.conexoes[0], self.guardados)['publicState']['tick'] > tick + 10,
                mensagem='a partida de volta depois da pausa')

    def test_a_volta_acha_a_sala_em_ate_um_segundo_depois_que_a_rede_volta(self):
        # Antes, as esperas dobravam até 8 s: com a rede fora por 8 s, a volta só vinha 7,75 s depois
        # de a rede voltar. Agora, até o prazo da sala, uma tentativa a cada segundo.
        self.entrar_quatro()
        self.comecar()
        primeira = self.conexoes[0]
        vaga = primeira.vaga
        sem_rede_ate = [float('inf')]
        conectar_de_verdade = primeira._conectar

        def conectar_pela_rede(endereco, timeout):
            if time.monotonic() < sem_rede_ate[0]:
                raise OSError('a rede deste computador está fora')
            return conectar_de_verdade(endereco, timeout=timeout)
        primeira._conectar = conectar_pela_rede
        primeira._sock.shutdown(socket.SHUT_RDWR)
        esperar(lambda: not primeira.conectada, mensagem='a queda')
        sem_rede_ate[0] = time.monotonic() + 8
        esperar(lambda: time.monotonic() >= sem_rede_ate[0], tempo=10, mensagem='a rede de volta')
        esperar(lambda: primeira.conectada, tempo=2.5,
                mensagem='a volta logo depois de a rede voltar')
        self.assertEqual(primeira.vaga, vaga)
        self.assertEqual(self.entradas_da_vaga(vaga), 2)

    def test_quem_caiu_e_nao_voltou_libera_o_lugar_depois_do_prazo(self):
        prazo = servidor_da_sala.PRAZO_PARA_VOLTAR
        servidor_da_sala.PRAZO_PARA_VOLTAR = 0.5
        try:
            self.entrar_quatro()
            self.comecar()
            quarta = self.conexoes.pop()
            quarta._fechada = True  # sem voltar
            quarta._sock.shutdown(socket.SHUT_RDWR)
            esperar(lambda: self.sala.ler(lambda s: sorted(s.lugares)) == [1, 2, 3], mensagem='o lugar livre')
            esperar(lambda: ultimo(self.conexoes[0], self.guardados)['publicState']['players'] == [1, 2, 3],
                    mensagem='a saída no kernel')
            nova = conectar(self.sala, chave(9))
            self.conexoes.append(nova)
            self.assertEqual(nova.vaga, 4)
        finally:
            servidor_da_sala.PRAZO_PARA_VOLTAR = prazo

    def test_quem_cai_sem_avisar_para_de_andar_e_o_lugar_fica(self):
        # Como a sala online (lote E do passo 3 e lote F): a soltura da seta ia na conexão morta; sem a
        # sala soltar o movimento, a tartaruga corria sozinha a queda inteira.
        self.entrar_quatro()
        self.comecar()
        primeira = self.conexoes[0]
        vaga = primeira.vaga

        def altura():
            estado = self.sala.ler(lambda s: s.sala.estado)
            tartaruga = next(e for e in estado['entities']
                             if e['playerBinding'] and e['ownerSlot'] == vaga)
            return estado['tick'], tartaruga['position'][1]

        estado = ultimo(primeira, self.guardados)
        partida = altura()[1]
        seq = (estado['privateState']['lastInputSeq'] or 0) + 1
        self.assertTrue(primeira.enviar('mp.input', {
            'seq': seq, 'tick': estado['publicState']['tick'], 'action': 'move', 'values': [0, 1]}))
        esperar(lambda: altura()[1] > partida + 0.3, mensagem='a tartaruga andando')
        primeira._fechada = True  # cai sem mp.leave e sem voltar
        primeira._sock.shutdown(socket.SHUT_RDWR)
        esperar(lambda: self.sala.ler(lambda s: s.lugares[vaga].escritor is None), mensagem='a queda')
        tick, _ = altura()
        esperar(lambda: altura()[0] >= tick + 5, mensagem='a soltura no quadro')
        tick, parada = altura()
        esperar(lambda: altura()[0] >= tick + 15, mensagem='meio segundo de partida')
        self.assertEqual(altura()[1], parada)
        # O lugar segue guardado (a volta pela mesma chave encontra a vaga).
        self.assertEqual(self.sala.ler(lambda s: sorted(s.lugares)), [1, 2, 3, 4])
        self.conexoes.pop(0)

    def test_outro_jogo_e_recusado(self):
        conexao = Conexao(self.sala.endereco, jogo='0' * 64, kernel=self.sala.jogo.kernel_hash,
                          chave=chave(1))
        with self.assertRaises(RecusaDaConexao) as recusa:
            conexao.entrar()
        self.assertEqual(recusa.exception.motivo, 'outro-jogo')
        self.assertEqual(self.sala.ler(lambda s: len(s.lugares)), 0)

    def _bruto(self):
        sock = socket.create_connection(self.sala.endereco, timeout=5)
        return sock, sock.makefile('rb')

    def _resposta(self, arquivo):
        try:
            return protocolo.decodificar(protocolo.ler_do_socket(arquivo, protocolo.LIMITE_DA_SALA),
                                         protocolo.TIPOS_DA_SALA)
        except EOFError:
            return None

    def _fechou(self, arquivo):
        try:
            while True:
                if self._resposta(arquivo) is None:
                    return True
        except OSError:
            return True

    def test_mensagens_fora_do_protocolo_encerram_a_conexao(self):
        oi = {'jogo': self.sala.jogo.regras_hash, 'kernel': self.sala.jogo.kernel_hash, 'chave': chave(1)}
        ruins = [
            protocolo.codificar('executar', {'comando': 'rm -rf /'}),
            protocolo.codificar('mp.input', {'seq': 1, 'tick': 1, 'action': 'move', 'values': [1, 0],
                                             'url': 'http://exemplo'}),
            protocolo.codificar('mp.command', {'operationId': 'ABC', 'expectedRevision': 0,
                                               'action': 'marcar', 'entityId': None, 'values': [],
                                               'viewTick': 0}),
            protocolo.codificar('mp.input', {'seq': 1, 'tick': 1, 'action': '__import__',
                                             'values': []}),
            struct.pack('>I', protocolo.LIMITE_DO_JOGADOR + 1) + b'{',
            struct.pack('>I', 13) + b'{"v":2,"tipo"',
            (lambda corpo: struct.pack('>I', len(corpo)) + corpo)(
                b'{"v":1,"tipo":"mp.input","dados":{"seq":1,"tick":1,"action":"move","values":[NaN,0]}}'),
        ]
        for ruim in ruins:
            with self.subTest(ruim=ruim[:40]):
                sock, arquivo = self._bruto()
                try:
                    sock.sendall(protocolo.codificar('oi', oi))
                    tipo, _ = self._resposta(arquivo)
                    self.assertEqual(tipo, 'bem-vindo')
                    sock.sendall(ruim)
                    tipos = []
                    while True:
                        resposta = self._resposta(arquivo)
                        if resposta is None:
                            break
                        tipos.append(resposta)
                    recusas = [dados for tipo, dados in tipos if tipo == 'recusado']
                    self.assertEqual(recusas[-1]['motivo'], 'protocolo')
                finally:
                    sock.close()
        # Nada disso derrubou a sala: o lugar ficou guardado para a mesma chave.
        self.assertEqual(self.sala.ler(lambda s: sorted(s.lugares)), [1])
        self.assertEqual(conectar(self.sala, chave(1)).vaga, 1)

    def test_entrada_sem_oi_ou_com_chave_ruim_e_recusada(self):
        for primeira in (protocolo.codificar('mp.leave', {}),
                         protocolo.codificar('oi', {'jogo': self.sala.jogo.regras_hash,
                                                    'kernel': self.sala.jogo.kernel_hash,
                                                    'chave': 'curta'})):
            sock, arquivo = self._bruto()
            try:
                sock.sendall(primeira)
                tipo, dados = self._resposta(arquivo)
                self.assertEqual((tipo, dados['motivo']), ('recusado', 'protocolo'))
            finally:
                sock.close()
        self.assertEqual(self.sala.ler(lambda s: len(s.lugares)), 0)

    def test_so_a_rede_de_casa_e_este_computador(self):
        for endereco in ('192.168.0.12', '10.1.2.3', '172.16.5.4', '127.0.0.1', '::1', 'fe80::1',
                         '::ffff:192.168.0.3'):
            self.assertTrue(servidor_da_sala.da_casa(endereco), endereco)
        for endereco in ('8.8.8.8', '200.160.2.3', '::ffff:8.8.8.8', '2001:4860:4860::8888',
                         '0.0.0.0', 'exemplo.com'):
            self.assertFalse(servidor_da_sala.da_casa(endereco), endereco)
        casa = servidor_da_sala.endereco_da_casa()
        import ipaddress
        ip = ipaddress.ip_address(casa)
        self.assertTrue(ip.is_private or ip.is_loopback, casa)
        self.assertEqual({s.getsockname()[0] for s in self.sala.servidor.sockets}, {'127.0.0.1'})


    def test_rede_de_casa_e_este_computador_na_mesma_porta(self):
        import asyncio
        casa = servidor_da_sala.endereco_da_casa()

        async def abrir_e_fechar():
            servidor = servidor_da_sala.Servidor(self.sala.jogo, endereco=casa, porta=0, mostrar=lambda _: None)
            await servidor.abrir()
            try:
                return sorted(s.getsockname()[:2] for s in servidor.sockets), servidor.porta
            finally:
                await servidor.fechar()

        enderecos, porta = asyncio.run(abrir_e_fechar())
        esperados = [('127.0.0.1', porta)] if casa == '127.0.0.1' else sorted([(casa, porta), ('127.0.0.1', porta)])
        self.assertEqual(enderecos, esperados)


class EnderecoDaCasa(unittest.TestCase):
    """O endereço que a sala mostra, também numa rede de casa sem saída para a internet."""

    class SemRota:
        """Um computador sem rota padrão (rede de casa sem internet): a sonda UDP não acha placa."""

        def __init__(self, *_):
            pass

        def connect(self, _alvo):
            raise OSError(101, 'Network is unreachable')

        def close(self):
            pass

    class ComSonda:
        """A sonda acha a placa com este endereço."""

        endereco = '0.0.0.0'

        def __init__(self, *_):
            pass

        def connect(self, _alvo):
            pass

        def getsockname(self):
            return (self.endereco, 5000)

        def close(self):
            pass

    def endereco(self, sonda, do_nome):
        from unittest import mock
        modulo = servidor_da_sala.socket
        nomes = [(2, 1, 6, '', (ip, 0)) for ip in do_nome]
        with mock.patch.object(modulo, 'socket', sonda), \
                mock.patch.object(modulo, 'gethostname', return_value='pc1'), \
                mock.patch.object(modulo, 'getaddrinfo', return_value=nomes):
            return servidor_da_sala.endereco_da_casa()

    def test_sem_rota_padrao_vale_o_endereco_privado_do_nome_do_computador(self):
        # A rede Docker interna do ensaio dos quatro computadores (sem rota para fora) era assim:
        # a sala mostrava 127.0.0.1 e ninguém de outro computador conseguia entrar.
        self.assertEqual(self.endereco(self.SemRota, ['172.30.57.11']), '172.30.57.11')
        self.assertEqual(self.endereco(self.SemRota, ['127.0.1.1', '192.168.0.12']), '192.168.0.12')

    def test_sem_rede_de_casa_fica_so_neste_computador(self):
        self.assertEqual(self.endereco(self.SemRota, []), '127.0.0.1')
        self.assertEqual(self.endereco(self.SemRota, ['127.0.1.1', '169.254.3.4', '8.8.8.8']), '127.0.0.1')

    def test_a_sonda_continua_valendo_quando_acha_a_rede_de_casa(self):
        class Casa(self.ComSonda):
            endereco = '10.0.0.7'
        self.assertEqual(self.endereco(Casa, ['192.168.0.12']), '10.0.0.7')

        class Publico(self.ComSonda):
            endereco = '200.160.2.3'
        # Ligado direto na internet: a sala nunca mostra o endereço público.
        self.assertEqual(self.endereco(Publico, ['192.168.0.12']), '192.168.0.12')
        self.assertEqual(self.endereco(Publico, []), '127.0.0.1')


class RegistroDaPartida(unittest.TestCase):
    """O `--registro` dos ensaios: o hash que cada computador recalcula é o do kernel."""

    def test_numeros_como_no_javascript(self):
        casos = {0.0: '0', -0.0: '0', 1.0: '1', 3.5: '3.5', 0.1: '0.1', 1e-7: '1e-7', 1e-6: '0.000001',
                 1e20: '100000000000000000000', 1e21: '1e+21', 1.5e21: '1.5e+21', -2.25: '-2.25',
                 0.30000000000000004: '0.30000000000000004', 7: '7', -3: '-3'}
        for valor, esperado in casos.items():
            self.assertEqual(numero_js(valor), esperado, repr(valor))

    def test_o_hash_de_cada_computador_e_o_publicHash_do_kernel_em_cada_tick(self):
        pasta = Path(tempfile.mkdtemp(prefix='sz-registro-'))
        try:
            sala = SalaDeEnsaio(registro=Registro(pasta / 'sala.jsonl'))
            conexoes = []
            try:
                for numero in range(1, 5):
                    conexao = conectar(sala, chave(numero))
                    conexao.registro = Registro(pasta / f'pc{numero}.jsonl')
                    conexoes.append(conexao)
                sala.comando('')
                guardados = {}
                primeira = conexoes[0]
                esperar(lambda: ultimo(primeira, guardados), mensagem='o primeiro estado')
                # Um ponto no placar no meio: o estado muda de verdade, não só o tick.
                primeira.enviar('mp.command', comando(ultimo(primeira, guardados), 'marcar'))
                esperar(lambda: (ultimo(primeira, guardados) or {}).get('publicState', {}).get('tick', 0) > 90,
                        mensagem='noventa ticks')
            finally:
                for conexao in conexoes:
                    conexao.fechar(avisar=False)
                sala.fechar()

            def linhas(nome):
                return [json.loads(linha) for linha in
                        (pasta / nome).read_text(encoding='utf-8').splitlines()]

            do_kernel = {}
            entradas = []
            for linha in linhas('sala.jsonl'):
                if 'entrou' in linha:
                    entradas.append((linha['entrou'], linha['de']))
                else:
                    self.assertNotIn(linha['tick'], do_kernel)
                    do_kernel[linha['tick']] = linha['hash']
            self.assertEqual(sorted(v for v, _ in entradas), [1, 2, 3, 4])
            self.assertEqual({de for _, de in entradas}, {'127.0.0.1'})
            self.assertGreater(len(do_kernel), 90)
            # Controle: dois ticks diferentes têm hashes diferentes (o hash não é constante).
            self.assertGreater(len(set(do_kernel.values())), 80)
            for numero in range(1, 5):
                vistos = linhas(f'pc{numero}.jsonl')
                self.assertGreater(len(vistos), 80, numero)
                for linha in vistos:
                    self.assertNotIn('erro', linha)
                    self.assertEqual(linha['hash'], do_kernel[linha['tick']], (numero, linha['tick']))
            # Controle negativo: um estado alterado (um tick a mais) não tem o hash do kernel.
            estado = dict(ultimo(primeira, guardados)['publicState'])
            certo = hash_publico(estado)
            self.assertEqual(certo, do_kernel[estado['tick']])
            estado['tick'] += 1
            self.assertNotEqual(hash_publico(estado), certo)
        finally:
            shutil.rmtree(pasta, ignore_errors=True)


class KernelEJogo(unittest.TestCase):
    def setUp(self):
        self.jogo = carregar_jogo(PASTA, conferir_fontes=False)
        self.inicio = {
            'version': 1, 'kernelHash': self.jogo.kernel_hash, 'rulesHash': self.jogo.regras_hash,
            'rules': self.jogo.regras_texto,
            'seed': {'private': [1, 2, 3, 4, 5, 6, 7, 8], 'public': [1, 2, 3, 4]},
            'players': [1, 2], 'hostSlot': 1, 'simulationId': str(uuid.uuid4()),
        }

    def test_kernel_com_hash_diferente_e_recusado(self):
        alterado = bytearray(self.jogo.kernel_bytes)
        alterado[len(alterado) // 2] ^= 0xFF
        with self.assertRaises(ErroDoKernel) as erro:
            Kernel(bytes(alterado), self.jogo.kernel_hash, self.inicio)
        self.assertEqual(erro.exception.codigo, 'PROTOCOL_MISMATCH')
        with tempfile.TemporaryDirectory() as temporario:
            copia = Path(temporario) / 'jogo'
            shutil.copytree(PASTA, copia)
            arquivo = copia / 'sistemazero_multiplayer' / 'kernel' / f'multiplayer_sim-{self.jogo.kernel_hash}.wasm'
            arquivo.write_bytes(bytes(alterado))
            with self.assertRaises(ErroDoJogo):
                carregar_jogo(copia, conferir_fontes=False)
            # Trocar também o hash no partida.json não ajuda: o arquivo do kernel tem o hash no nome.
            dados = json.loads((copia / 'sistemazero_multiplayer' / 'partida.json').read_text(encoding='utf-8'))
            import hashlib
            dados['kernel']['sha256'] = hashlib.sha256(bytes(alterado)).hexdigest()
            (copia / 'sistemazero_multiplayer' / 'partida.json').write_text(json.dumps(dados), encoding='utf-8')
            with self.assertRaises(ErroDoJogo):
                carregar_jogo(copia, conferir_fontes=False)

    def test_regras_alteradas_sao_recusadas(self):
        with tempfile.TemporaryDirectory() as temporario:
            copia = Path(temporario) / 'jogo'
            shutil.copytree(PASTA, copia)
            caminho = copia / 'sistemazero_multiplayer' / 'partida.json'
            dados = json.loads(caminho.read_text(encoding='utf-8'))
            dados['regras']['texto'] = dados['regras']['texto'].replace('"cooperative"', '"turn-based"', 1)
            caminho.write_text(json.dumps(dados), encoding='utf-8')
            with self.assertRaises(ErroDoJogo):
                carregar_jogo(copia, conferir_fontes=False)

    def test_codigo_mudado_depois_da_exportacao_nao_abre_a_partida(self):
        with tempfile.TemporaryDirectory() as temporario:
            copia = Path(temporario) / 'jogo'
            shutil.copytree(PASTA, copia)
            carregar_jogo(copia)
            ambiente = copia / '.venv' / 'Lib'
            ambiente.mkdir(parents=True)
            (copia / '.venv' / 'pyvenv.cfg').write_text('home = x\n', encoding='utf-8')
            (ambiente / 'qualquer.py').write_text('x = 1\n', encoding='utf-8')
            carregar_jogo(copia)
            principal = copia / 'main.py'
            principal.write_bytes(principal.read_bytes() + b'\n# mudei\n')
            with self.assertRaises(ErroDoJogo) as erro:
                carregar_jogo(copia)
            self.assertIn('main.py', str(erro.exception))
            principal.write_bytes(principal.read_bytes()[:-len(b'\n# mudei\n')])
            (copia / 'novo.py').write_text('sz.rules.configure({})\n', encoding='utf-8')
            with self.assertRaises(ErroDoJogo) as erro:
                carregar_jogo(copia)
            self.assertIn('novo.py', str(erro.exception))

    def test_combustivel_limita_o_passo_e_a_instancia_parada_nao_e_reusada(self):
        kernel = Kernel(self.jogo.kernel_bytes, self.jogo.kernel_hash, self.inicio)
        try:
            quadro = json.dumps({'version': 1, 'tick': kernel.estado['tick'] + 1, 'hostSlot': 1,
                                 'inputs': [], 'commands': [], 'events': []}).encode()
            with self.assertRaises(ErroDoKernel) as erro:
                kernel._chamar('sz_step', quadro, 100)
            self.assertEqual(erro.exception.codigo, 'RUNTIME_BUDGET_EXCEEDED')
            with self.assertRaises(ErroDoKernel):
                kernel.passo({'version': 1, 'tick': 1, 'hostSlot': 1, 'inputs': [], 'commands': [],
                              'events': []})
        finally:
            kernel.fechar()

    def test_memoria_presa_e_sem_importacoes(self):
        kernel = Kernel(self.jogo.kernel_bytes, self.jogo.kernel_hash, self.inicio)
        try:
            import wasmtime
            with self.assertRaises(wasmtime.WasmtimeError):
                kernel._memoria.grow(kernel._store, 1)
        finally:
            kernel.fechar()


if __name__ == '__main__':
    unittest.main(verbosity=2)
