"""O instante de cada frase de um clipe: a tomada alinhada, a voz do Zappy no lugar da guia e as pausas já somadas.

    t = Relogio('robo-explorador-tempos.json', 3, clipe)
    t.i('eu escolho')   # quando a frase começa
    t.f('eu escolho o quatro')   # quando ela acaba
    t.p('Eu escolho o quatro.')   # quando acaba a pausa que vem depois dela

`clipe`: o clipe de cenas.json, de onde vêm as pausas. Os tempos são os da fala, sem o segundo e meio de antes e depois.
O arquivo de tempos guarda, por parte, a tomada, o fim dela e as palavras com começo e fim.
"""
import json
import re
from pathlib import Path


def palavras(fala):
    return re.findall(r'\w+', fala.lower())


def ajustar(palavras, pontos):
    """Mesma interpolação das marcas de boca em voz.ts, sem esticar a gravação."""
    def tempo(t):
        for (a, b), (c, d) in zip(pontos, pontos[1:]):
            if a <= t <= c:
                return b + (t - a) * (d - b) / (c - a)
        return t
    for p in palavras:
        p[1:] = [tempo(t) for t in p[1:]]


class Relogio:
    def __init__(self, arquivo, parte, clipe, zappy=None, ajuste=None, tomada='zappy', marcas=None, outras=()):
        tempos = json.loads((Path(__file__).parent / arquivo).read_text(encoding='utf8'))
        self.w = [list(p) for p in tempos[str(parte)]['palavras']]
        self.fim = tempos[str(parte)]['fim']
        if ajuste:
            ajustar(self.w, ajuste.get('tempos', []))
            for em, duracao in reversed(ajuste.get('intervalosDeAcao', [])):
                for p in self.w:
                    if p[1] >= em:
                        p[1] += duracao
                        p[2] += duracao
                self.fim += duracao
        # A última substituição entra primeiro para manter as âncoras da gravação original.
        falas = [(zappy, tomada, marcas)] if zappy else []
        for fala, tomada, marcas in sorted([*falas, *outras], key=lambda f: self.acha(f[0])[0], reverse=True):
            i, j = self.acha(fala)
            z = tempos[tomada]
            if marcas:
                ajustar(z['palavras'], marcas)
            a, b = self.w[i][1], self.w[j][2]
            anterior = self.w[i - 1][2] if i else 0
            proxima = self.w[j + 1][1] if j + 1 < len(self.w) else self.fim
            corta_a = max(a - .09, (anterior + a) / 2)
            corta_b = min(b + .09, (b + proxima) / 2)
            anda = z['fim'] - (corta_b - corta_a)
            self.w = self.w[:i] + [[p, corta_a + s, corta_a + e] for p, s, e in z['palavras']] + [[p, s + anda, e + anda] for p, s, e in self.w[j + 1:]]
            self.fim += anda
        self.pausa = {}
        paradas = [(e['ancora'], e.get('ocorrencia', 1), e['pausaS']) for e in clipe['eventos'] if e.get('pausaS')]
        for ancora, vez, s in sorted(paradas, key=lambda p: self.acha(p[0], p[1])[1]):
            j = self.acha(ancora, vez)[1]
            prox = self.w[j + 1][1] if j + 1 < len(self.w) else self.fim
            mais = max(0, s - (prox - self.w[j][2]))
            for p in self.w[j + 1:]:
                p[1] += mais
                p[2] += mais
            self.fim += mais
            self.pausa[j] = s

    def acha(self, fala, vez=None):
        """A frase que aparece mais de uma vez precisa dizer qual delas é."""
        q, todas = palavras(fala), [p[0] for p in self.w]
        onde = [i for i in range(len(todas) - len(q) + 1) if todas[i:i + len(q)] == q]
        if len(onde) < (vez or 1):
            raise SystemExit(f'fala ausente: {fala}')
        if len(onde) > 1 and not vez:
            raise SystemExit(f'fala repetida, diga a vez: {fala}')
        i = onde[(vez or 1) - 1]
        return i, i + len(q) - 1

    def i(self, fala, mais=0., vez=None):
        return round(self.w[self.acha(fala, vez)[0]][1] + mais, 3)

    def f(self, fala, mais=0., vez=None):
        return round(self.w[self.acha(fala, vez)[1]][2] + mais, 3)

    def proxima(self, fala, mais=0., vez=None):
        """Fim do destaque visual, já com a respiração natural ou o tempo de ação, se houver."""
        prox = self.acha(fala, vez)[1] + 1
        return round((self.w[prox][1] if prox < len(self.w) else self.fim) + mais, 3)

    def p(self, fala, mais=.02, vez=None):
        """Quando acaba a pausa que vem depois da frase. Basta o fim da frase que o storyboard marca."""
        fim = self.acha(fala, vez)[1]
        if fim not in self.pausa:
            raise SystemExit(f'fala sem pausa: {fala}')
        return round(self.w[fim][2] + self.pausa[fim] + mais, 3)
