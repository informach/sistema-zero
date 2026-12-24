"""O jogo que o Estúdio exportou: regras preparadas, kernel e a lista das fontes.

O arquivo `sistemazero_multiplayer/partida.json` foi escrito pelo Estúdio no "Baixar fonte". Ele
tem as regras da partida já preparadas pelo compilador da plataforma (o mesmo que prepara a sala
online), o hash do kernel e o hash de cada arquivo .py de quando as regras foram preparadas. Nada
aqui tem endereço de servidor, conta ou senha.
"""
import hashlib
import json
import os
from pathlib import Path

from . import versao as _versao
from .kernel import conferir_kernel, ErroDoKernel

MOTORES = ('python-turtle', 'python-pgzero', 'python-pygame', 'python-raylib-2d', 'python-raylib-3d')
_CHAVES = {'formato', 'motor', 'entrada', 'kernel', 'regras', 'minimoDeJogadores', 'apresentacao',
           'fontes'}


class ErroDoJogo(RuntimeError):
    """O pacote do jogo não confere. A mensagem já é a frase para a tela."""


def _hash(dados):
    return hashlib.sha256(dados).hexdigest()


class Jogo:
    def __init__(self, pasta, dados, kernel_bytes):
        self.pasta = pasta
        self.dados = dados
        self.motor = dados['motor']
        self.entrada = dados['entrada']
        self.regras_texto = dados['regras']['texto']
        self.regras_hash = dados['regras']['sha256']
        self.regras = json.loads(self.regras_texto)
        self.kernel_hash = dados['kernel']['sha256']
        self.kernel_bytes = kernel_bytes
        self.minimo_de_jogadores = dados['minimoDeJogadores']


def _ler_json(caminho):
    try:
        return json.loads(caminho.read_text(encoding='utf-8'))
    except (OSError, ValueError):
        raise ErroDoJogo(f'Não consegui ler {caminho.name}. Baixe o projeto de novo pelo Estúdio.') from None


def fontes_mudadas(pasta, fontes):
    """Os arquivos .py que mudaram (ou sumiram, ou apareceram) depois da exportação."""
    esperadas = {item['caminho']: item['sha256'] for item in fontes}
    mudadas = []
    for caminho, esperado in sorted(esperadas.items()):
        arquivo = pasta / caminho
        try:
            atual = _hash(arquivo.read_bytes())
        except OSError:
            mudadas.append(caminho)
            continue
        if atual != esperado:
            mudadas.append(caminho)
    biblioteca = {'jogar_em_rede.py', 'servidor_da_sala.py'}
    for raiz, pastas, arquivos in os.walk(pasta):
        # Ambientes do Python (venv), caches e a própria biblioteca não são do projeto.
        pastas[:] = sorted(p for p in pastas if p not in ('__pycache__', 'sistemazero_multiplayer',
                                                          'site-packages', '.git') and
                           not (Path(raiz) / p / 'pyvenv.cfg').exists())
        for nome in sorted(arquivos):
            if not nome.endswith('.py'):
                continue
            relativo = (Path(raiz) / nome).relative_to(pasta).as_posix()
            if relativo not in esperadas and relativo not in biblioteca:
                mudadas.append(relativo)
    return mudadas


def carregar_jogo(pasta, *, conferir_fontes=True):
    pasta = Path(pasta)
    base = pasta / 'sistemazero_multiplayer'
    dados = _ler_json(base / 'partida.json')
    if (type(dados) is not dict or set(dados) != _CHAVES or dados['formato'] != 1 or
            dados['motor'] not in MOTORES or dados['minimoDeJogadores'] not in (2, 3, 4) or
            type(dados['regras']) is not dict or type(dados['regras'].get('texto')) is not str or
            type(dados['kernel']) is not dict or type(dados['fontes']) is not list):
        raise ErroDoJogo('O arquivo partida.json não é desta versão do jogo. Baixe o projeto de novo pelo Estúdio.')
    if _hash(dados['regras']['texto'].encode('utf-8')) != dados['regras'].get('sha256'):
        raise ErroDoJogo('As regras da partida não conferem. Baixe o projeto de novo pelo Estúdio.')
    try:
        lancamento = _versao.ler(base / 'versao.json')
    except (OSError, ValueError):
        raise ErroDoJogo('Não consegui ler versao.json. Baixe o projeto de novo pelo Estúdio.') from None
    # O kernel do jogo é o do manifesto do lançamento desta biblioteca (o mesmo hash nos dois).
    if dados['kernel'].get('sha256') != lancamento['kernel']:
        raise ErroDoJogo(
            f"O kernel deste jogo não é o da versão {lancamento['versao']} do pacote de rede do "
            'Sistema Zero. Baixe o projeto de novo pelo Estúdio.'
        )
    arquivo = base / 'kernel' / f"multiplayer_sim-{dados['kernel'].get('sha256')}.wasm"
    try:
        kernel_bytes = arquivo.read_bytes()
    except OSError:
        raise ErroDoJogo('Falta o arquivo do kernel da partida. Baixe o projeto de novo pelo Estúdio.') from None
    try:
        conferir_kernel(kernel_bytes, dados['kernel']['sha256'])
    except ErroDoKernel as erro:
        raise ErroDoJogo(str(erro)) from None
    if conferir_fontes:
        mudadas = fontes_mudadas(pasta, dados['fontes'])
        if mudadas:
            raise ErroDoJogo(
                'O código mudou depois que o Estúdio preparou as regras da partida '
                f'({", ".join(mudadas[:5])}). As regras de uma partida em rede são preparadas pelo '
                'Estúdio: abra o projeto lá, faça a mudança e baixe de novo para jogar junto.'
            )
    return Jogo(pasta, dados, kernel_bytes)
