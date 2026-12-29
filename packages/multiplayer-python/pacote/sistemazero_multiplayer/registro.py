"""O registro de conferência de uma partida (só para ensaios; nada disto vai para a rede).

Com `--registro <arquivo>`, a sala (`servidor_da_sala.py`) escreve uma linha JSON por tick com o
`publicHash` que o kernel calculou, e cada computador (`jogar_em_rede.py`) escreve uma linha por
estado que recebeu com o hash que ELE recalculou a partir do estado público que chegou. Se os
dois baterem em cada tick, todos viram o mesmo estado que o kernel produziu.

O hash do kernel é o SHA-256 do JSON do estado público na ordem dos campos que o kernel escreveu
(o `json.loads` guarda a ordem) e com os números escritos como no JavaScript
(`canonical::json` do kernel, `ryu_js`).
"""
import decimal
import hashlib
import json
import math
import time


def numero_js(valor):
    """O número como o `Number.prototype.toString` do JavaScript o escreve."""
    if type(valor) is int:
        return str(valor)
    if not math.isfinite(valor):
        raise ValueError('número não finito no estado')
    if valor == 0:
        return '0'
    sinal = '-' if valor < 0 else ''
    # `repr` dá os dígitos mais curtos que voltam ao mesmo número (o mesmo critério do ryu).
    _, digitos, expoente = decimal.Decimal(repr(abs(valor))).as_tuple()
    texto = ''.join(map(str, digitos))
    sem_zeros = texto.rstrip('0')
    expoente += len(texto) - len(sem_zeros)
    texto = sem_zeros.lstrip('0')
    k = len(texto)
    n = k + expoente
    if k <= n <= 21:
        corpo = texto + '0' * (n - k)
    elif 0 < n <= 21:
        corpo = f'{texto[:n]}.{texto[n:]}'
    elif -6 < n <= 0:
        corpo = '0.' + '0' * (-n) + texto
    else:
        e = n - 1
        mantissa = texto if k == 1 else f'{texto[0]}.{texto[1:]}'
        corpo = f"{mantissa}e{'+' if e > 0 else '-'}{abs(e)}"
    return sinal + corpo


def json_js(valor):
    """O JSON do kernel: sem espaços, na ordem dos campos e com os números do JavaScript."""
    if valor is None:
        return 'null'
    if valor is True:
        return 'true'
    if valor is False:
        return 'false'
    if type(valor) in (int, float):
        return numero_js(valor)
    if type(valor) is str:
        return json.dumps(valor, ensure_ascii=False)
    if type(valor) is list:
        return '[' + ','.join(json_js(item) for item in valor) + ']'
    if type(valor) is dict:
        return '{' + ','.join(f'{json.dumps(chave, ensure_ascii=False)}:{json_js(item)}'
                              for chave, item in valor.items()) + '}'
    raise TypeError(f'valor fora do JSON: {type(valor).__name__}')


def hash_publico(estado_publico):
    """O `publicHash` do kernel, recalculado a partir do estado público recebido."""
    return hashlib.sha256(json_js(estado_publico).encode('utf-8')).hexdigest()


class Registro:
    """Um arquivo de linhas JSON, escrito na hora (cada linha completa)."""

    def __init__(self, caminho):
        self._arquivo = open(caminho, 'a', encoding='utf-8', buffering=1)
        self._inicio = time.monotonic()

    def escrever(self, **dados):
        dados['t'] = round(time.monotonic() - self._inicio, 3)
        self._arquivo.write(json.dumps(dados, ensure_ascii=False) + '\n')

    def fechar(self):
        self._arquivo.close()
