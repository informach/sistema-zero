"""Devolve às palavras a fala que o alinhador marcou como silêncio.

O MFA às vezes põe um silêncio onde há voz e espreme a palavra vizinha em poucos centésimos. No vídeo,
a boca ficaria fechada enquanto a pessoa fala. Aqui, cada silêncio é comparado com o som da tomada:
o trecho com voz volta para as palavras ao lado, na proporção dos fonemas de cada uma. O silêncio de
verdade (a pausa) não muda.
"""
import wave
import numpy as np

QUADRO = .01     # segundos por medida
BAIXO = -36      # dB: abaixo disso é silêncio
PAUSA = .13      # um silêncio de verdade dura pelo menos isto; menos que isso é consoante
VOZ = .08        # fala que vale devolver
CURTO, LONGO = .035, .13    # segundos por fonema de uma palavra plausível
VAZIO = {'words': '<eps>', 'phones': 'sil'}


def volume(som):
    with wave.open(str(som)) as f:
        hz = f.getframerate()
        x = np.frombuffer(f.readframes(f.getnframes()), dtype='<i2') / 32768
    n = round(hz * QUADRO)
    x = x[:len(x) // n * n].reshape(-1, n)
    return 20 * np.log10(np.sqrt((x ** 2).mean(axis=1)) + 1e-6)


def pausas(db):
    """Os silêncios de verdade, em quadros: [(início, fim)]."""
    quieto = np.concatenate([[False], db < BAIXO, [False]])
    muda = np.flatnonzero(quieto[1:] != quieto[:-1])
    return [(a, b) for a, b in zip(muda[::2], muda[1::2]) if (b - a) * QUADRO >= PAUSA]


def solta(dados, som):
    """Muda `dados` no lugar e devolve quantos trechos voltaram para a fala."""
    db, camadas = volume(som), dados['tiers']
    calado = [(a * QUADRO, b * QUADRO) for a, b in pausas(db)]
    fones = [list(p) for p in camadas['phones']['entries'] if p[2] != 'sil']
    palavras = [dict(a=a, b=b, w=w, f=[p for p in fones if p[0] >= a - .001 and p[1] <= b + .001])
                for a, b, w in camadas['words']['entries'] if w != '<eps>']
    if sum(len(p['f']) for p in palavras) != len(fones):
        raise ValueError('Fonema fora de palavra')
    fim = dados['end']

    def separadas(a, b):
        """Há uma pausa de verdade entre as palavras a e b?"""
        return any(min(palavras[b]['a'], y) - max(palavras[a]['b'], x) > PAUSA / 2 for x, y in calado)

    def espalha(ini, ate, quais):
        total = sum(max(1, len(palavras[i]['f'])) for i in quais)
        t = ini
        for i in quais:
            p = palavras[i]
            novo = t + (ate - ini) * max(1, len(p['f'])) / total
            escala = (novo - t) / (p['b'] - p['a'])
            for f in p['f']:
                f[0], f[1] = t + (f[0] - p['a']) * escala, t + (f[1] - p['a']) * escala
            p['a'], p['b'] = t, novo
            t = novo

    def ritmo(ini, ate, quais):
        return (ate - ini) / sum(max(1, len(palavras[i]['f'])) for i in quais)

    def espremida(i):
        return ritmo(palavras[i]['a'], palavras[i]['b'], [i]) < CURTO

    voltas = 0
    for i in range(len(palavras) + 1):
        a = palavras[i - 1]['b'] if i else 0
        b = palavras[i]['a'] if i < len(palavras) else fim
        if b - a < VOZ:
            continue
        dentro = [(max(a, x), min(b, y)) for x, y in calado if min(b, y) - max(a, x) > PAUSA / 2]
        # Sem pausa nenhuma ali, a fala é do começo da palavra seguinte.
        antes, depois = (dentro[0][0], dentro[-1][1]) if dentro else (a, a)
        if i < len(palavras) and b - depois >= VOZ:
            quais, ate = [i], palavras[i]['b']
            while (j := quais[-1] + 1) < len(palavras) and not separadas(j - 1, j) and (
                    espremida(j) or ritmo(depois, ate, quais) > LONGO):
                quais.append(j)
                ate = palavras[j]['b']
            # A última não entra na pausa que vem depois dela.
            ate = next((x for x, y in calado if depois + .05 < x < ate <= y + .05), ate)
            espalha(depois, ate, quais)
            voltas += 1
        if i and antes - a >= VOZ:
            quais, de = [i - 1], palavras[i - 1]['a']
            while (j := quais[0] - 1) >= 0 and not separadas(j, j + 1) and (
                    espremida(j) or ritmo(de, antes, quais) > LONGO):
                quais.insert(0, j)
                de = palavras[j]['a']
            espalha(de, antes, quais)
            voltas += 1

    def refaz(itens, vazio):
        linha, t = [], 0
        for a, b, w in itens:
            a, b = round(a, 4), round(b, 4)
            if a - t > .0005:
                linha.append([t, a, vazio])
            linha.append([max(a, t), b, w])
            t = b
        if fim - t > .0005:
            linha.append([t, fim, vazio])
        return linha

    camadas['phones']['entries'] = refaz(fones, 'sil')
    camadas['words']['entries'] = refaz([(p['a'], p['b'], p['w']) for p in palavras], '<eps>')
    return voltas
