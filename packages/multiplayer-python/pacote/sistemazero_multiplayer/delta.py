"""O estado confirmado em deltas (MP-58), a mesma conta da sala online.

A sala manda a cada computador só o que mudou desde o último estado que ela MANDOU a ele, e o
retrato inteiro uma vez por segundo, na entrada e na volta. Quem recebe aplica o delta sobre o último
estado que tem e chega ao MESMO estado (as chaves na ordem do kernel e os mesmos números). O formato
é o do Core (`packages/core/src/multiplayer/snapshot-delta.ts`), descrito lá:

- `b`: `[tick, revisão, rodada]` do estado público da base;
- `u` / `q`: as chaves do estado público / privado (fora `entities`) que mudaram;
- `e` / `k`: a lista de entidades do público / privado, na ordem nova. Cada item: o número (a mesma
  da base); `{"@": número, ...}` (a da base com as partes que mudaram, pelas chaves curtas);
  `{"+": número, "g": geração, "d": modelo, ...}` (a entidade nova inteira, na ordem do kernel); ou a
  entidade como o kernel escreve. Os vetores da física podem ir em maiúscula (`P`, `R`, `V`, `W`): o
  decimal curto do número de 32 bits, que quem recebe arredonda para 32 bits;
- `x` / `o`: os efeitos e os resultados do tick.

Um delta que não casa com o estado de quem recebe é descartado inteiro; o retrato seguinte põe em dia.
"""
import json
import struct

from .limites import LIMITES

TICKS_ENTRE_REFERENCIAS = max(1, round(LIMITES['authoritativeHz'] / LIMITES['referenceSnapshotHz']))

CHAVES_DA_ENTIDADE = {
    'position': 'p',
    'rotation': 'r',
    'velocity': 'v',
    'angularVelocity': 'w',
    'fields': 'f',
    'ownerSlot': 'o',
    'playerBinding': 'b',
    'transformEpoch': 't',
}
_IDENTIDADE = {'entityId': '+', 'generation': 'g', 'definitionId': 'd'}
_VETORES = frozenset(('position', 'rotation', 'velocity', 'angularVelocity'))
_CURTA = {**_IDENTIDADE, **CHAVES_DA_ENTIDADE}
_LONGA = {curta: longa for longa, curta in _CURTA.items()}
_EM_32_BITS = {CHAVES_DA_ENTIDADE[longa].upper(): longa for longa in _VETORES}
_FORMATO_DA_ENTIDADE = frozenset(_CURTA)
_ENVELOPE = ('version', 'simulationId', 'processGeneration', 'kernelHash', 'rulesHash')
_CHAVES_DO_DELTA = frozenset(('b', 'u', 'e', 'q', 'k', 'x', 'o'))
_FLOAT = struct.Struct('<f')


def _texto(valor):
    # Igualdade estrita pelo JSON: 1, 1.0 e True são valores diferentes no estado.
    return json.dumps(valor, ensure_ascii=False, allow_nan=False, separators=(',', ':'))


def _igual(a, b):
    return a is b or (type(a) is type(b) and _texto(a) == _texto(b))


def _inteiro(valor):
    return type(valor) is int


def _em_32_bits(valor):
    return _FLOAT.unpack(_FLOAT.pack(valor))[0]


def _numero_curto(valor):
    """O decimal mais curto que volta ao mesmo número de 32 bits, ou None."""
    if type(valor) is int:
        try:
            return valor if _em_32_bits(float(valor)) == valor else None
        except (OverflowError, struct.error):
            return None
    if type(valor) is not float:
        return None
    try:
        if _em_32_bits(valor) != valor:
            return None
    except (OverflowError, struct.error):
        return None
    if valor.is_integer():
        return valor
    for algarismos in range(6, 10):
        candidato = float(f'{valor:.{algarismos}g}')
        if _em_32_bits(candidato) == valor:
            return candidato
    return None


def _vetor_curto(valor):
    if type(valor) is not list:
        return None
    curto = []
    for numero in valor:
        item = _numero_curto(numero)
        if item is None:
            return None
        curto.append(item)
    return curto if len(_texto(curto)) < len(_texto(valor)) else None


def _parte(item, longa, valor):
    curta = _CURTA[longa]
    curto = _vetor_curto(valor) if longa in _VETORES else None
    if curto is not None:
        item[curta.upper()] = curto
    else:
        item[curta] = valor


def _identidade(estado):
    publico = estado['publicState']
    return [publico['tick'], publico['revision'], publico['round']]


def _nova(entidade):
    if len(entidade) != len(_FORMATO_DA_ENTIDADE):
        return entidade
    item = {}
    for longa, valor in entidade.items():
        _parte(item, longa, valor)
    return item


def _item_da_entidade(base, nova):
    if type(nova) is not dict or any(chave not in _FORMATO_DA_ENTIDADE for chave in nova):
        return None
    if base is None or list(base) != list(nova):
        return _nova(nova)
    if _texto(base) == _texto(nova):
        return nova['entityId']
    if any(not _igual(base[chave], nova[chave]) for chave in _IDENTIDADE):
        return _nova(nova)
    parcial = {'@': nova['entityId']}
    for longa in CHAVES_DA_ENTIDADE:
        if not _igual(base[longa], nova[longa]):
            _parte(parcial, longa, nova[longa])
    return parcial


def _lista(base, nova):
    """A lista do delta; `...` quando é a mesma da base; None quando foge do formato."""
    por_numero = {}
    for entidade in base:
        if type(entidade) is not dict or not _inteiro(entidade.get('entityId')):
            return None
        por_numero[entidade['entityId']] = entidade
    if len(por_numero) != len(base):
        return None
    itens = []
    vistos = set()
    mesma = len(base) == len(nova)
    for indice, entidade in enumerate(nova):
        if type(entidade) is not dict or not _inteiro(entidade.get('entityId')):
            return None
        numero = entidade['entityId']
        if numero in vistos:
            return None
        vistos.add(numero)
        item = _item_da_entidade(por_numero.get(numero), entidade)
        if item is None:
            return None
        if not _inteiro(item) or indice >= len(base) or base[indice]['entityId'] != item:
            mesma = False
        itens.append(item)
    return ... if mesma else itens


def _escalares(base, novo):
    if list(base) != list(novo):
        return None
    return {chave: novo[chave] for chave in novo
            if chave != 'entities' and not _igual(base[chave], novo[chave])}


def codificar(base, novo):
    """O delta de `novo` sobre `base`, ou None quando só o retrato inteiro serve."""
    if list(base) != list(novo) or any(not _igual(base[chave], novo[chave]) for chave in _ENVELOPE):
        return None
    pb, pn = base['publicState'], novo['publicState']
    qb, qn = base['privateState'], novo['privateState']
    if pn['round'] != pb['round'] or pn['tick'] <= pb['tick'] or qn['playerSlot'] != qb['playerSlot']:
        return None
    u = _escalares(pb, pn)
    q = _escalares(qb, qn)
    if u is None or q is None:
        return None
    e = _lista(pb['entities'], pn['entities'])
    k = _lista(qb['entities'], qn['entities'])
    if e is None or k is None:
        return None
    delta = {'b': _identidade(base)}
    if u:
        delta['u'] = u
    if e is not ...:
        delta['e'] = e
    if q:
        delta['q'] = q
    if k is not ...:
        delta['k'] = k
    if novo['effects']:
        delta['x'] = novo['effects']
    if novo['outcomes']:
        delta['o'] = novo['outcomes']
    return delta


def _partes(item, pular):
    partes = {}
    for curta, valor in item.items():
        if curta == pular:
            continue
        longa = _EM_32_BITS.get(curta)
        if longa is not None:
            if type(valor) is not list or any(type(numero) not in (int, float) for numero in valor):
                return None
            try:
                valor = [numero if type(numero) is int and _em_32_bits(float(numero)) == numero
                         else _em_32_bits(float(numero)) for numero in valor]
            except (OverflowError, struct.error):
                return None
        else:
            longa = _LONGA.get(curta)
        if longa is None or longa in partes:
            return None
        partes[longa] = valor
    return partes


def _aplicar_lista(base, itens):
    if type(itens) is not list:
        return None
    por_numero = {entidade['entityId']: entidade for entidade in base}
    resultado = []
    for item in itens:
        if _inteiro(item):
            entidade = por_numero.get(item)
            if entidade is None:
                return None
            resultado.append(entidade)
            continue
        if type(item) is not dict:
            return None
        if '@' in item:
            entidade = por_numero.get(item['@']) if _inteiro(item['@']) else None
            mudou = _partes(item, '@') if entidade is not None else None
            if not mudou or any(chave in _IDENTIDADE or chave not in entidade for chave in mudou):
                return None
            # As chaves na ordem da base (a do kernel).
            resultado.append({chave: mudou[chave] if chave in mudou else valor
                              for chave, valor in entidade.items()})
            continue
        if '+' in item:
            # A entidade nova: as chaves na ordem em que vieram (a do kernel).
            partes = _partes(item, None)
            if (partes is None or len(partes) != len(_FORMATO_DA_ENTIDADE) or
                    not _inteiro(partes['entityId'])):
                return None
            resultado.append(partes)
            continue
        if not _inteiro(item.get('entityId')):
            return None
        resultado.append(item)
    return resultado


def _aplicar_estado(base, escalares, entidades):
    if escalares is not None:
        if type(escalares) is not dict or not escalares:
            return None
        if any(chave == 'entities' or chave not in base for chave in escalares):
            return None
    mudou = escalares or {}
    lista = base['entities'] if entidades is None else _aplicar_lista(base['entities'], entidades)
    if lista is None:
        return None
    return {chave: lista if chave == 'entities' else mudou[chave] if chave in mudou else valor
            for chave, valor in base.items()}


def aplicar(base, delta):
    """O estado seguinte, ou None quando o delta não é desta base ou foge do formato."""
    if type(delta) is not dict or any(chave not in _CHAVES_DO_DELTA for chave in delta):
        return None
    identidade = delta.get('b')
    if (type(identidade) is not list or len(identidade) != 3 or
            any(type(valor) is not int for valor in identidade) or identidade != _identidade(base)):
        return None
    for chave in ('x', 'o'):
        if chave in delta and (type(delta[chave]) is not list or not delta[chave]):
            return None
    publico = _aplicar_estado(base['publicState'], delta.get('u'), delta.get('e'))
    privado = _aplicar_estado(base['privateState'], delta.get('q'), delta.get('k'))
    if publico is None or privado is None or publico['tick'] <= base['publicState']['tick']:
        return None
    novo = {}
    for chave, valor in base.items():
        if chave == 'publicState':
            novo[chave] = publico
        elif chave == 'privateState':
            novo[chave] = privado
        elif chave == 'effects':
            novo[chave] = delta.get('x', [])
        elif chave == 'outcomes':
            novo[chave] = delta.get('o', [])
        else:
            novo[chave] = valor
    return novo


class Remetente:
    """O lado da sala, um por computador: retrato inteiro ou delta, e a base de cada um.

    A base só muda com `enviado`, depois que a mensagem saiu de verdade.
    """

    def __init__(self):
        self._base = None
        self._ultimo_retrato = None

    def planejar(self, estado):
        tick = estado['publicState']['tick']
        if (self._base is not None and self._ultimo_retrato is not None and
                tick - self._ultimo_retrato < TICKS_ENTRE_REFERENCIAS):
            delta = codificar(self._base, estado)
            if delta is not None:
                return 'mp.delta', delta
        return 'mp.snapshot', estado

    def enviado(self, estado, tipo):
        self._base = estado
        if tipo == 'mp.snapshot':
            self._ultimo_retrato = estado['publicState']['tick']

    def recomecar(self):
        self._base = None
        self._ultimo_retrato = None


class Destinatario:
    """O lado de quem recebe: o retrato vira a base; o delta aplicado vira o estado seguinte."""

    def __init__(self):
        self.ultimo = None

    def retrato(self, estado):
        self.ultimo = estado
        return estado

    def delta(self, dados):
        if self.ultimo is None:
            return None
        novo = aplicar(self.ultimo, dados)
        if novo is not None:
            self.ultimo = novo
        return novo

    def recomecar(self):
        self.ultimo = None
