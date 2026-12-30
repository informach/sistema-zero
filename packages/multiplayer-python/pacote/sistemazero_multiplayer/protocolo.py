"""O protocolo da sala na rede de casa.

Cada mensagem é um JSON com a versão, o tipo e os dados, precedido do seu tamanho (4 bytes). A
sala só aceita os tipos desta lista, com os campos exatos de cada um: controles e ações do jogo.
Não existe mensagem com endereço, comando, código ou nome de arquivo, e nada que chega pela rede
é executado. Uma mensagem fora do formato ou maior que o limite encerra a conexão de quem mandou.

Os formatos de `mp.input` e `mp.command` são os mesmos da sala online da plataforma
(`packages/multiplayer-client/src/room-protocol.ts`).
"""
import json
import math
import re
import struct

from .limites import LIMITES

VERSAO = 2
# As versões do protocolo que esta biblioteca entende: a dela e a do lançamento anterior (política
# N/N-1 do `versao.json`). Outra versão na entrada recebe a recusa clara `outra-versao`, não "mensagem
# fora do protocolo".
#
# MP-58: na versão 2 a sala manda o estado em deltas (`mp.delta`, `delta.py`) e o retrato inteiro
# (`mp.snapshot`) de referência uma vez por segundo, na entrada e na volta. A versão de cada conexão
# é a do envelope do `oi`: a sala responde na mesma versão, e quem entrou com a 1 (um pacote de um
# download anterior) recebe o retrato inteiro a cada tick, como antes. O computador com o pacote novo
# pede a 2; a sala de um download anterior recusa com `outra-versao`, e ele entra de novo com a 1.
VERSOES_ACEITAS = frozenset((1, 2))
VERSAO_COM_DELTA = 2
FRASE_OUTRA_VERSAO = ('Este computador tem outra versão do pacote de rede do Sistema Zero. Baixe o '
                      'mesmo projeto pelo Estúdio em todos os computadores.')
# O que um jogador pode mandar: o envelope de controle da plataforma (4 KiB).
LIMITE_DO_JOGADOR = LIMITES['maxControlEnvelopeBytes']
# O que a sala manda: o estado confirmado de um jogador cabe no buffer do kernel (2 MiB).
LIMITE_DA_SALA = 2 * 1024 * 1024 + 4096

TIPOS_DO_JOGADOR = frozenset(('oi', 'mp.input', 'mp.command', 'mp.leave'))
TIPOS_DA_SALA = frozenset(('bem-vindo', 'recusado', 'mp.room', 'mp.snapshot', 'mp.delta', 'mp.refused'))
# O que só existe a partir de uma versão: quem entrou com a 1 nunca recebe delta.
_TIPOS_DESDE = {'mp.delta': VERSAO_COM_DELTA}

_ACAO = re.compile(r'[a-z][a-z0-9_-]*', re.ASCII)
_OPERACAO = re.compile(r'[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}', re.ASCII)
_HASH = re.compile(r'[0-9a-f]{64}', re.ASCII)
_CHAVE = re.compile(r'[A-Za-z0-9_-]{24,64}', re.ASCII)
_CABECALHO = struct.Struct('>I')


class ErroDeProtocolo(ValueError):
    """A mensagem não é do protocolo da sala."""


class VersaoDiferente(ErroDeProtocolo):
    """O envelope está certo, mas é de outra versão do protocolo (outro lançamento do pacote)."""


def _inteiro(valor, minimo=0, maximo=None):
    maximo = LIMITES['maxUint32'] if maximo is None else maximo
    return type(valor) is int and minimo <= valor <= maximo


def _acao(valor):
    return type(valor) is str and 1 <= len(valor) <= LIMITES['maxActionIdChars'] and _ACAO.fullmatch(valor)


def _valores(valor):
    limite = LIMITES['maxNumericMagnitude']
    return (type(valor) is list and len(valor) <= LIMITES['maxActionValues'] and
            all(type(item) in (int, float) and math.isfinite(item) and -limite <= item <= limite
                for item in valor))


def _chaves(dados, nomes):
    return type(dados) is dict and set(dados) == set(nomes)


def conferir_do_jogador(tipo, dados):
    """Confere uma mensagem que chegou de um jogador. Devolve os dados ou lança ErroDeProtocolo."""
    if tipo == 'oi':
        if (not _chaves(dados, ('jogo', 'kernel', 'chave')) or
                type(dados['jogo']) is not str or not _HASH.fullmatch(dados['jogo']) or
                type(dados['kernel']) is not str or not _HASH.fullmatch(dados['kernel']) or
                not (dados['chave'] is None or
                     type(dados['chave']) is str and _CHAVE.fullmatch(dados['chave']))):
            raise ErroDeProtocolo('oi')
        return dados
    if tipo == 'mp.input':
        if (not _chaves(dados, ('seq', 'tick', 'action', 'values')) or not _inteiro(dados['seq']) or
                not _inteiro(dados['tick']) or not _acao(dados['action']) or
                not _valores(dados['values'])):
            raise ErroDeProtocolo('mp.input')
        return dados
    if tipo == 'mp.command':
        if (not _chaves(dados, ('operationId', 'expectedRevision', 'action', 'entityId', 'values',
                                'viewTick')) or
                type(dados['operationId']) is not str or not _OPERACAO.fullmatch(dados['operationId']) or
                not _inteiro(dados['expectedRevision']) or not _acao(dados['action']) or
                not (dados['entityId'] is None or _inteiro(dados['entityId'])) or
                not _valores(dados['values']) or not _inteiro(dados['viewTick'])):
            raise ErroDeProtocolo('mp.command')
        return dados
    if tipo == 'mp.leave':
        if dados != {}:
            raise ErroDeProtocolo('mp.leave')
        return dados
    raise ErroDeProtocolo('tipo')


def codificar(tipo, dados, versao=VERSAO):
    if versao not in VERSOES_ACEITAS or _TIPOS_DESDE.get(tipo, 1) > versao:
        raise ValueError(f'{tipo} não existe na versão {versao} do protocolo')
    corpo = json.dumps({'v': versao, 'tipo': tipo, 'dados': dados}, ensure_ascii=False,
                       allow_nan=False, separators=(',', ':')).encode('utf-8')
    return _CABECALHO.pack(len(corpo)) + corpo


def decodificar(corpo, tipos):
    """Lê o envelope `{v, tipo, dados}`. Versão não aceita ou tipo fora da lista é recusado."""
    _, tipo, dados = decodificar_com_versao(corpo, tipos)
    return tipo, dados


def decodificar_com_versao(corpo, tipos):
    """O mesmo, com a versão do envelope (a sala responde na versão do `oi` de cada conexão)."""
    try:
        mensagem = json.loads(corpo.decode('utf-8'), parse_constant=_sem_constante)
    except (UnicodeDecodeError, ValueError, RecursionError):
        raise ErroDeProtocolo('json') from None
    if type(mensagem) is not dict or set(mensagem) != {'v', 'tipo', 'dados'}:
        raise ErroDeProtocolo('envelope')
    if type(mensagem['v']) is not int:
        raise ErroDeProtocolo('envelope')
    if mensagem['v'] not in VERSOES_ACEITAS:
        raise VersaoDiferente(f"versão {mensagem['v']}")
    if mensagem['tipo'] not in tipos or _TIPOS_DESDE.get(mensagem['tipo'], 1) > mensagem['v']:
        raise ErroDeProtocolo('envelope')
    return mensagem['v'], mensagem['tipo'], mensagem['dados']


def _sem_constante(nome):
    # NaN e Infinity não são JSON: o Python aceitaria por padrão.
    raise ValueError(nome)


async def ler(leitor, limite):
    """Lê uma mensagem do asyncio. Tamanho zero ou acima do limite encerra a conexão."""
    cabecalho = await leitor.readexactly(_CABECALHO.size)
    (tamanho,) = _CABECALHO.unpack(cabecalho)
    if not 0 < tamanho <= limite:
        raise ErroDeProtocolo('tamanho')
    return await leitor.readexactly(tamanho)


def ler_do_socket(arquivo, limite):
    """O mesmo, para o socket comum (com `makefile('rb')`) da biblioteca do jogo."""
    cabecalho = arquivo.read(_CABECALHO.size)
    if len(cabecalho) != _CABECALHO.size:
        raise EOFError
    (tamanho,) = _CABECALHO.unpack(cabecalho)
    if not 0 < tamanho <= limite:
        raise ErroDeProtocolo('tamanho')
    corpo = arquivo.read(tamanho)
    if len(corpo) != tamanho:
        raise EOFError
    return corpo
