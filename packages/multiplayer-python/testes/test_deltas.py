"""MP-58: o estado em deltas na rede de casa (`delta.py`) e o protocolo 2 com quem ainda fala o 1.

- O `delta.py` aplica os deltas que o Core escreveu (`testes/deltas-do-core.generated.json`, gerado pelo
  `scripts/gerar.ts`) e chega ao mesmo estado, e o delta que ele escreve volta ao mesmo estado: a mesma
  conta da sala online.
- Na sala de verdade (o servidor e o kernel pelo wasmtime), quem fala o protocolo 2 recebe deltas e
  quem fala o 1 (um download anterior) recebe o retrato inteiro, na mesma sala, com o mesmo estado.
- O pacote novo entra na sala de um download anterior, e o download anterior entra na sala nova:
  `testes/protocolo1/` são os arquivos do protocolo 1 como saíram no lançamento anterior (a sala, o
  cliente e o protocolo), postos por cima de uma cópia do download.

Uso: SZ_MP_ENSAIO=<exportação Turtle cooperativa> python -I -B -X utf8 testes/test_deltas.py
"""
import importlib
import json
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import unittest
from pathlib import Path

AQUI = Path(__file__).resolve().parent
sys.path.insert(0, str(AQUI))
from apoio import PASTA, SalaDeEnsaio, chave, conectar, esperar  # noqa: E402
from test_servidor import ultimo  # noqa: E402

from sistemazero_multiplayer import delta, protocolo  # noqa: E402
from sistemazero_multiplayer.cliente import Conexao  # noqa: E402
from sistemazero_multiplayer.registro import Registro, json_js  # noqa: E402

PROTOCOLO_1 = AQUI / 'protocolo1'


def texto(estado):
    """O JSON do estado como o kernel escreve (ordem dos campos e números do JavaScript)."""
    return json_js(estado)


class ContaDoCore(unittest.TestCase):
    """O `delta.py` e o Core (`snapshot-delta.ts`) fazem a mesma conta."""

    def setUp(self):
        self.casos = json.loads((AQUI / 'deltas-do-core.generated.json').read_text(encoding='utf-8'))

    def test_o_delta_do_core_aplicado_em_python_chega_ao_mesmo_estado(self):
        self.assertGreater(len(self.casos), 30)
        maiusculas = novas = numeros = 0
        for caso in self.casos:
            aplicado = delta.aplicar(caso['base'], caso['delta'])
            self.assertIsNotNone(aplicado, caso['seguinte']['publicState']['tick'])
            self.assertEqual(texto(aplicado), texto(caso['seguinte']))
            for item in caso['delta'].get('e', []):
                if type(item) is int:
                    numeros += 1
                elif '+' in item:
                    novas += 1
                elif {'P', 'V', 'W'} & set(item):
                    maiusculas += 1
        # Os casos passam por todas as formas: o número, a entidade nova e o vetor em 32 bits.
        self.assertGreater(numeros, 0)
        self.assertGreater(novas, 0)
        self.assertGreater(maiusculas, 0)

    def test_o_delta_do_python_volta_ao_mesmo_estado_e_tem_o_mesmo_formato(self):
        for caso in self.casos:
            proprio = delta.codificar(caso['base'], caso['seguinte'])
            self.assertIsNotNone(proprio)
            self.assertEqual(texto(delta.aplicar(caso['base'], proprio)), texto(caso['seguinte']))
            # As mesmas chaves e os mesmos itens que o Core escreveu (os números pelo valor).
            self.assertEqual(texto(proprio), texto(caso['delta']))

    def test_delta_de_outra_base_ou_adulterado_nao_e_aplicado(self):
        primeiro, segundo = self.casos[0], self.casos[1]
        # Perdido o primeiro, o segundo não casa com a base do primeiro.
        self.assertIsNone(delta.aplicar(primeiro['base'], segundo['delta']))
        self.assertIsNone(delta.aplicar(primeiro['base'], {**primeiro['delta'], 'z': 1}))
        self.assertIsNone(delta.aplicar(primeiro['base'], {**primeiro['delta'], 'e': [999]}))
        self.assertIsNone(delta.aplicar(primeiro['base'], {**primeiro['delta'], 'b': [1, 2]}))
        self.assertIsNone(delta.aplicar(primeiro['base'], {**primeiro['delta'], 'x': []}))

    def test_o_remetente_manda_o_retrato_a_cada_segundo_e_o_delta_sobre_o_que_saiu(self):
        remetente = delta.Remetente()
        destinatario = delta.Destinatario()
        tipos = []
        for numero, caso in enumerate(self.casos):
            estado = caso['seguinte']
            tipo, dados = remetente.planejar(estado)
            tipos.append(tipo)
            if numero % 9 == 4:
                # A mensagem não saiu (a conexão estava cheia): a base continua a anterior.
                continue
            remetente.enviado(estado, tipo)
            recebido = destinatario.retrato(dados) if tipo == 'mp.snapshot' else destinatario.delta(dados)
            self.assertEqual(texto(recebido), texto(estado))
        self.assertEqual(tipos[0], 'mp.snapshot')
        self.assertGreater(tipos.count('mp.delta'), tipos.count('mp.snapshot') * 4)


class SalaComDeltas(unittest.TestCase):
    """O protocolo 2 e o 1 na mesma sala de verdade."""

    def setUp(self):
        self.sala = SalaDeEnsaio()
        self.conexoes = []

    def tearDown(self):
        for conexao in self.conexoes:
            conexao.fechar(avisar=False)
        self.sala.fechar()

    def test_quem_fala_o_2_recebe_deltas_e_quem_fala_o_1_o_retrato_com_o_mesmo_estado(self):
        nova = conectar(self.sala, chave(1))
        self.conexoes.append(nova)
        self.assertEqual(nova.versao, 2)
        recebidos = {}

        def recolher():
            for estado in nova.retirar_estados():
                recebidos[estado['publicState']['tick']] = estado['publicState']
            return max(recebidos, default=0)
        # O computador com o download anterior: o `oi` no envelope 1.
        oi = {'jogo': self.sala.jogo.regras_hash, 'kernel': self.sala.jogo.kernel_hash, 'chave': chave(2)}
        sock = socket.create_connection(self.sala.endereco, timeout=10)
        arquivo = sock.makefile('rb')
        try:
            sock.sendall(protocolo.codificar('oi', oi, 1))
            versao, tipo, _ = protocolo.decodificar_com_versao(
                protocolo.ler_do_socket(arquivo, protocolo.LIMITE_DA_SALA), protocolo.TIPOS_DA_SALA)
            self.assertEqual((versao, tipo), (1, 'bem-vindo'))
            self.sala.comando('')
            antigos = {}
            tipos = []
            fim = time.monotonic() + 20
            while len(antigos) < 120 and time.monotonic() < fim:
                versao, tipo, dados = protocolo.decodificar_com_versao(
                    protocolo.ler_do_socket(arquivo, protocolo.LIMITE_DA_SALA), protocolo.TIPOS_DA_SALA)
                self.assertEqual(versao, 1)
                tipos.append(tipo)
                if tipo == 'mp.snapshot':
                    antigos[dados['publicState']['tick']] = dados['publicState']
                recolher()
            # A sala responde na versão de quem entrou: só o retrato inteiro, nunca delta.
            self.assertNotIn('mp.delta', tipos)
            self.assertGreaterEqual(len(antigos), 120)
            esperar(lambda: recolher() >= max(antigos), mensagem='o computador novo no mesmo tick')
        finally:
            sock.close()
        # O mesmo estado público nos ticks que os dois receberam (o novo, montado pelos deltas).
        comuns = set(antigos) & set(recebidos)
        self.assertGreater(len(comuns), 100)
        for tick in comuns:
            self.assertEqual(texto(recebidos[tick]), texto(antigos[tick]), tick)

    def test_o_computador_novo_recebe_quase_tudo_em_delta(self):
        pasta = Path(tempfile.mkdtemp(prefix='sz-deltas-'))
        registro = Registro(pasta / 'pc1.jsonl')
        try:
            nova = conectar(self.sala, chave(1))
            self.conexoes.append(nova)
            self.conexoes.append(conectar(self.sala, chave(2)))
            contagem = {'mp.snapshot': 0, 'mp.delta': 0}
            ler = nova._ler

            def contar(arquivo):
                tipo, dados = ler(arquivo)
                if tipo in contagem:
                    contagem[tipo] += 1
                return tipo, dados
            nova._ler = contar
            nova.registro = registro
            self.sala.comando('')
            guardados = {}
            esperar(lambda: (ultimo(nova, guardados) or {}).get('publicState', {}).get('tick', 0) > 100,
                    mensagem='cem ticks')
            # Um retrato a cada segundo (30 ticks), deltas no resto.
            self.assertGreater(contagem['mp.delta'], contagem['mp.snapshot'] * 10)
            linhas = [json.loads(linha) for linha in
                      (pasta / 'pc1.jsonl').read_text(encoding='utf-8').splitlines()]
            self.assertTrue(linhas)
            for linha in linhas:
                self.assertNotIn('erro', linha)
        finally:
            registro.fechar()
            shutil.rmtree(pasta, ignore_errors=True)


def download_anterior(destino):
    """Uma cópia do download com a sala, o cliente e o protocolo do lançamento anterior (o 1)."""
    alvo = Path(destino) / 'download-anterior'
    shutil.copytree(PASTA, alvo, ignore=shutil.ignore_patterns('__pycache__'))
    shutil.copyfile(PROTOCOLO_1 / 'servidor_da_sala.py', alvo / 'servidor_da_sala.py')
    for nome in ('cliente.py', 'protocolo.py'):
        shutil.copyfile(PROTOCOLO_1 / nome, alvo / 'sistemazero_multiplayer' / nome)
    (alvo / 'sistemazero_multiplayer' / 'delta.py').unlink()
    return alvo


class DownloadAnteriorNaRedeDeCasa(unittest.TestCase):
    """N/N-1: o pacote novo e o download anterior jogam juntos, nos dois sentidos."""

    def test_o_pacote_novo_entra_na_sala_do_download_anterior(self):
        # No Windows, a pasta da sala que acabou de sair pode ficar presa por um instante (o
        # antivírus lê os arquivos copiados): a limpeza da pasta temporária não decide o teste.
        with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as temporario:
            anterior = download_anterior(temporario)
            sala = subprocess.Popen(
                [sys.executable, '-I', '-B', '-X', 'utf8', str(anterior / 'servidor_da_sala.py'),
                 '--porta', '0', '--so-este-computador', '--sem-terminal', '--anunciar',
                 '--comecar-com', '2'],
                cwd=AQUI, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
                encoding='utf-8')
            conexoes = []
            try:
                endereco = None
                for linha in sala.stdout:
                    if linha.startswith('{'):
                        endereco = json.loads(linha)['sala']
                        break
                self.assertIsNotNone(endereco, sala.stderr.read() if sala.poll() is not None else '')
                host, porta = endereco.rsplit(':', 1)
                from sistemazero_multiplayer.jogo import carregar_jogo
                jogo = carregar_jogo(PASTA, conferir_fontes=False)
                for numero in (1, 2):
                    conexao = Conexao((host, int(porta)), jogo=jogo.regras_hash,
                                      kernel=jogo.kernel_hash, chave=chave(numero))
                    conexao.entrar()
                    conexoes.append(conexao)
                # A sala anterior recusou o 2 (`outra-versao`) e o pacote novo entrou com o 1.
                self.assertEqual([c.versao for c in conexoes], [1, 1])
                guardados = {}
                esperar(lambda: (ultimo(conexoes[0], guardados) or {}).get('publicState', {})
                        .get('tick', 0) > 60, mensagem='sessenta ticks na sala anterior')
            finally:
                for conexao in conexoes:
                    conexao.fechar(avisar=False)
                sala.terminate()
                sala.wait(10)
                sala.stdout.close()
                sala.stderr.close()

    def test_o_download_anterior_entra_na_sala_nova(self):
        with tempfile.TemporaryDirectory() as temporario:
            anterior = download_anterior(temporario)
            # O cliente do download anterior, importado à parte (o pacote dele é outro).
            pacote = Path(temporario) / 'sz_anterior'
            pacote.mkdir()
            (pacote / '__init__.py').write_text('', encoding='utf-8')
            for nome in ('cliente.py', 'protocolo.py', 'limites.py'):
                shutil.copyfile(anterior / 'sistemazero_multiplayer' / nome, pacote / nome)
            sys.path.insert(0, temporario)
            try:
                antigo = importlib.import_module('sz_anterior.cliente')
                sala = SalaDeEnsaio()
                conexoes = []
                try:
                    velha = antigo.Conexao(sala.endereco, jogo=sala.jogo.regras_hash,
                                           kernel=sala.jogo.kernel_hash, chave=chave(1))
                    velha.entrar()
                    conexoes.append(velha)
                    nova = conectar(sala, chave(2))
                    conexoes.append(nova)
                    sala.comando('')
                    guardados = {}
                    esperar(lambda: (ultimo(velha, guardados) or {}).get('publicState', {})
                            .get('tick', 0) > 60, mensagem='sessenta ticks no download anterior')
                    esperar(lambda: (ultimo(nova, guardados) or {}).get('publicState', {})
                            .get('tick', 0) > 60, mensagem='sessenta ticks no pacote novo')
                    self.assertEqual(sala.ler(lambda s: sorted((v, l.versao) for v, l in s.lugares.items())),
                                     [(1, 1), (2, 2)])
                    self.assertIsNone(velha.fim)
                finally:
                    for conexao in conexoes:
                        conexao.fechar(avisar=False)
                    sala.fechar()
            finally:
                sys.path.remove(temporario)
                for nome in [n for n in sys.modules if n.startswith('sz_anterior')]:
                    del sys.modules[nome]


if __name__ == '__main__':
    unittest.main(verbosity=2)
