"""A versão deste pacote de rede (o lançamento do Multiplayer) e o que ela exige do computador.

O `versao.json` ao lado foi gerado do manifesto do lançamento (`SdkReleaseManifest`): a versão, o
protocolo da rede de casa, o hash do kernel que esta versão roda e a versão mínima de Python, que é
uma versão que o Sistema Zero testou de verdade (Windows, macOS e Linux).

Este arquivo usa só o básico do Python de propósito: quem tem um Python antigo recebe a frase
pedindo a versão certa, não um erro de sintaxe.
"""
import json
import sys
from pathlib import Path

ARQUIVO = Path(__file__).resolve().parent / 'versao.json'


def ler(arquivo=ARQUIVO):
    return json.loads(Path(arquivo).read_text(encoding='utf-8'))


def _numeros(texto):
    return tuple(int(parte) for parte in texto.split('.'))


def python_atende(versao=None, info=None):
    """O Python que está rodando é a versão mínima testada ou mais novo?"""
    versao = versao or ler()
    atual = tuple(info or sys.version_info)[:3]
    return atual >= _numeros(versao['python']['minimo'])


def frase_do_python(versao=None):
    versao = versao or ler()
    return ('Este jogo precisa do Python {} ou mais novo (a versão que o Sistema Zero testou). '
            'Instale essa versão, como diz o LEIA-ME, e rode de novo.').format(versao['python']['minimo'])
