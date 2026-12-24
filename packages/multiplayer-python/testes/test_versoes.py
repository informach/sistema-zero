"""MP-53: versão do pacote de rede, kernel adulterado e o download antigo depois de uma atualização.

O download é a exportação REAL montada pelo `scripts/testar-nativo.ts` (`SZ_MP_ENSAIO`); o kernel
roda pelo wasmtime e a sala é o servidor de verdade. A "versão seguinte" (N+1) é um lançamento
candidato: outro número de versão e outro kernel, como o próximo `releases/<versão>.json` teria.

Uso: SZ_MP_ENSAIO=<exportação Turtle cooperativa> python -I -B -X utf8 testes/test_versoes.py
"""
import json
import os
import shutil
import socket
import struct
import tempfile
import threading
import unittest
import uuid
from pathlib import Path

import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from apoio import PASTA, SalaDeEnsaio, chave, conectar, esperar  # noqa: E402
from test_servidor import campo, comando, ultimo  # noqa: E402

from sistemazero_multiplayer import protocolo, versao  # noqa: E402
from sistemazero_multiplayer.cliente import Conexao, RecusaDaConexao  # noqa: E402
from sistemazero_multiplayer.jogo import ErroDoJogo, carregar_jogo  # noqa: E402
from sistemazero_multiplayer.kernel import FRASE_KERNEL_ALTERADO  # noqa: E402

KERNEL_DE_OUTRA_VERSAO = 'e' * 64


def copiar_download(destino):
    """Uma cópia do download, como a família guardaria numa pasta."""
    alvo = Path(destino) / 'jogo'
    shutil.copytree(PASTA, alvo, ignore=shutil.ignore_patterns('__pycache__'))
    return alvo


def arquivo_do_kernel(pasta, hash_do_kernel):
    return pasta / 'sistemazero_multiplayer' / 'kernel' / f'multiplayer_sim-{hash_do_kernel}.wasm'


def ler_json(caminho):
    return json.loads(caminho.read_text(encoding='utf-8'))


def gravar_json(caminho, dados):
    caminho.write_text(json.dumps(dados, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


class KernelAdulterado(unittest.TestCase):
    """O pacote local recusa o kernel com hash diferente do manifesto, com frase clara."""

    def test_bytes_do_kernel_trocados_sao_recusados_com_a_frase(self):
        with tempfile.TemporaryDirectory() as temporario:
            pasta = copiar_download(temporario)
            jogo = carregar_jogo(pasta, conferir_fontes=False)
            arquivo = arquivo_do_kernel(pasta, jogo.kernel_hash)
            dados = bytearray(arquivo.read_bytes())
            dados[len(dados) // 3] ^= 0x5A
            arquivo.write_bytes(bytes(dados))
            with self.assertRaises(ErroDoJogo) as erro:
                carregar_jogo(pasta, conferir_fontes=False)
            self.assertEqual(str(erro.exception), FRASE_KERNEL_ALTERADO)

    def test_kernel_trocado_por_inteiro_nao_e_o_do_manifesto(self):
        """Arquivo, nome e partida.json coerentes entre si, mas o kernel não é o do lançamento."""
        with tempfile.TemporaryDirectory() as temporario:
            pasta = copiar_download(temporario)
            jogo = carregar_jogo(pasta, conferir_fontes=False)
            outro = bytearray(jogo.kernel_bytes)
            outro[-1] ^= 0x01
            import hashlib
            hash_outro = hashlib.sha256(bytes(outro)).hexdigest()
            arquivo_do_kernel(pasta, jogo.kernel_hash).unlink()
            arquivo_do_kernel(pasta, hash_outro).write_bytes(bytes(outro))
            partida = pasta / 'sistemazero_multiplayer' / 'partida.json'
            dados = ler_json(partida)
            dados['kernel']['sha256'] = hash_outro
            gravar_json(partida, dados)
            with self.assertRaises(ErroDoJogo) as erro:
                carregar_jogo(pasta, conferir_fontes=False)
            lancamento = versao.ler()
            self.assertEqual(
                str(erro.exception),
                f"O kernel deste jogo não é o da versão {lancamento['versao']} do pacote de rede do "
                'Sistema Zero. Baixe o projeto de novo pelo Estúdio.')

    def test_o_manifesto_do_pacote_descreve_o_kernel_do_download(self):
        lancamento = versao.ler()
        jogo = carregar_jogo(PASTA, conferir_fontes=False)
        self.assertEqual(jogo.kernel_hash, lancamento['kernel'])
        self.assertIn(protocolo.VERSAO, lancamento['protocolosLocaisAceitos'])
        self.assertEqual(protocolo.VERSAO, lancamento['protocoloLocal'])
        self.assertEqual(sorted(protocolo.VERSOES_ACEITAS), lancamento['protocolosLocaisAceitos'])


class PythonMinimo(unittest.TestCase):
    def test_so_a_versao_testada_ou_mais_nova(self):
        lancamento = versao.ler()
        minimo = tuple(int(parte) for parte in lancamento['python']['minimo'].split('.'))
        self.assertIn(lancamento['python']['minimo'], lancamento['python']['qualificados'])
        self.assertTrue(versao.python_atende(lancamento, minimo))
        self.assertTrue(versao.python_atende(lancamento, (minimo[0], minimo[1] + 1, 0)))
        self.assertFalse(versao.python_atende(lancamento, (minimo[0], minimo[1], minimo[2] - 1)
                                              if minimo[2] else (minimo[0], minimo[1] - 1, 99)))
        self.assertFalse(versao.python_atende(lancamento, (3, 12, 0)))
        self.assertIn(lancamento['python']['minimo'], versao.frase_do_python(lancamento))
        # Este processo roda no Python qualificado do CI.
        self.assertTrue(versao.python_atende())


class VersoesNaRedeDeCasa(unittest.TestCase):
    """N/N-1 na rede de casa: mesmo protocolo e mesmo kernel jogam; o resto recebe frase clara."""

    def setUp(self):
        self.sala = SalaDeEnsaio()
        self.conexoes = []

    def tearDown(self):
        for conexao in self.conexoes:
            conexao.fechar(avisar=False)
        self.sala.fechar()

    def test_computador_com_outra_versao_do_protocolo_recebe_frase_clara(self):
        oi = {'jogo': self.sala.jogo.regras_hash, 'kernel': self.sala.jogo.kernel_hash, 'chave': chave(1)}
        corpo = json.dumps({'v': max(protocolo.VERSOES_ACEITAS) + 1, 'tipo': 'oi', 'dados': oi}).encode()
        sock = socket.create_connection(self.sala.endereco, timeout=5)
        try:
            sock.sendall(struct.pack('>I', len(corpo)) + corpo)
            arquivo = sock.makefile('rb')
            tipo, dados = protocolo.decodificar(protocolo.ler_do_socket(arquivo, protocolo.LIMITE_DA_SALA),
                                                protocolo.TIPOS_DA_SALA)
        finally:
            sock.close()
        self.assertEqual((tipo, dados['motivo'], dados['mensagem']),
                         ('recusado', 'outra-versao', protocolo.FRASE_OUTRA_VERSAO))
        self.assertEqual(self.sala.ler(lambda s: len(s.lugares)), 0)

    def test_computador_com_o_kernel_de_outra_versao_recebe_frase_clara(self):
        conexao = Conexao(self.sala.endereco, jogo=self.sala.jogo.regras_hash,
                          kernel=KERNEL_DE_OUTRA_VERSAO, chave=chave(2))
        with self.assertRaises(RecusaDaConexao) as recusa:
            conexao.entrar()
        self.assertEqual(recusa.exception.motivo, 'outro-jogo')
        self.assertEqual(str(recusa.exception),
                         'Este computador tem outra versão do jogo. Baixe o mesmo projeto pelo Estúdio.')
        self.assertEqual(self.sala.ler(lambda s: len(s.lugares)), 0)


class SalaDeOutraVersao(unittest.TestCase):
    def test_o_jogador_recebe_frase_clara_quando_a_sala_e_de_outra_versao(self):
        """A sala responde com um protocolo que esta biblioteca não aceita (lançamento novo)."""
        servidor = socket.socket()
        servidor.bind(('127.0.0.1', 0))
        servidor.listen(1)

        def responder():
            conexao, _ = servidor.accept()
            with conexao:
                arquivo = conexao.makefile('rb')
                protocolo.ler_do_socket(arquivo, protocolo.LIMITE_DO_JOGADOR)
                corpo = json.dumps({'v': max(protocolo.VERSOES_ACEITAS) + 1, 'tipo': 'bem-vindo',
                                    'dados': {'vaga': 1}}).encode()
                conexao.sendall(struct.pack('>I', len(corpo)) + corpo)

        tarefa = threading.Thread(target=responder, daemon=True)
        tarefa.start()
        try:
            conexao = Conexao(servidor.getsockname(), jogo='a' * 64, kernel='b' * 64, chave=chave(3))
            with self.assertRaises(RecusaDaConexao) as recusa:
                conexao.entrar()
            self.assertEqual((recusa.exception.motivo, str(recusa.exception)),
                             ('outra-versao', protocolo.FRASE_OUTRA_VERSAO))
        finally:
            tarefa.join(10)
            servidor.close()


class DownloadAntigoDepoisDaAtualizacao(unittest.TestCase):
    """O download de N continua abrindo e jogando depois que o Sistema Zero lança N+1."""

    def test_o_download_antigo_joga_sozinho_e_recusa_com_frase_quem_tem_a_versao_nova(self):
        with tempfile.TemporaryDirectory() as temporario:
            antigo = copiar_download(temporario)
            # A atualização: o lançamento N+1 existe (outra pasta, outro kernel). O download antigo
            # não lê nada fora da própria pasta: roda de outro diretório de trabalho.
            novo = Path(temporario) / 'lancamento-novo'
            novo.mkdir()
            gravar_json(novo / 'versao.json', {**versao.ler(), 'versao': '99.0.0',
                                                'kernel': KERNEL_DE_OUTRA_VERSAO})
            anterior = os.getcwd()
            os.chdir(novo)
            try:
                jogo = carregar_jogo(antigo)
                self.assertEqual(jogo.kernel_hash, ler_json(
                    antigo / 'sistemazero_multiplayer' / 'versao.json')['kernel'])
                sala = SalaDeEnsaio(jogo=jogo)
                conexoes = []
                try:
                    for numero in (1, 2):
                        conexoes.append(conectar(sala, chave(numero)))
                    sala.comando('')
                    guardados = {}
                    primeira = conexoes[0]
                    estado = esperar(lambda: ultimo(primeira, guardados), mensagem='o primeiro estado')
                    self.assertTrue(primeira.enviar('mp.command', comando(estado, 'marcar', str(uuid.uuid4()))))
                    for conexao in conexoes:
                        esperar(lambda c=conexao: campo(ultimo(c, guardados), 'contador') == 1,
                                mensagem='o placar nos dois computadores')
                    # Um computador com o download da versão nova (outro kernel) não entra na sala
                    # do download antigo, e recebe a frase.
                    with self.assertRaises(RecusaDaConexao) as recusa:
                        Conexao(sala.endereco, jogo=jogo.regras_hash, kernel=KERNEL_DE_OUTRA_VERSAO,
                                chave=chave(3)).entrar()
                    self.assertEqual(recusa.exception.motivo, 'outro-jogo')
                    self.assertEqual(sala.ler(lambda s: sorted(s.lugares)), [1, 2])
                finally:
                    for conexao in conexoes:
                        conexao.fechar(avisar=False)
                    sala.fechar()
            finally:
                os.chdir(anterior)

    def test_biblioteca_nova_copiada_por_cima_do_download_antigo_e_recusada_com_frase(self):
        """Quem copia a pasta `sistemazero_multiplayer` da versão nova para o projeto antigo."""
        with tempfile.TemporaryDirectory() as temporario:
            antigo = copiar_download(temporario)
            arquivo = antigo / 'sistemazero_multiplayer' / 'versao.json'
            gravar_json(arquivo, {**ler_json(arquivo), 'versao': '99.0.0', 'kernel': KERNEL_DE_OUTRA_VERSAO})
            with self.assertRaises(ErroDoJogo) as erro:
                carregar_jogo(antigo, conferir_fontes=False)
            self.assertEqual(
                str(erro.exception),
                'O kernel deste jogo não é o da versão 99.0.0 do pacote de rede do Sistema Zero. '
                'Baixe o projeto de novo pelo Estúdio.')


if __name__ == '__main__':
    unittest.main(verbosity=2)
