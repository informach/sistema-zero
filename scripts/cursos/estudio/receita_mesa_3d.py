"""Meu jogo na mesa 3D. Tempos do áudio já alinhado, incluindo a margem inicial de corte e as pausas.

    python -B scripts/cursos/estudio/receita_mesa_3d.py

As posições dos blocos, das gavetas e da mesa foram lidas no Estúdio de 1280 × 800, passo a passo.
"""
from math import degrees

from arte_barra_estudio import CONFIRMAR, ENVIAR
from arte_mesa_3d import AO_LADO, CARTAO, FIGURA, JANELA, PE, TOPO, ZOOM, casa
from receita_cena_viva import ClipeJogo, GUIA, lisa, quadro
from receita_estrela import DESVIOS, anel, corte, mao, mov, t, verificar
from receita_pega_tres import fechar as fechar_partes
from receita_trilha import salto

A = 'meu-jogo-na-mesa-3d'
ID = 'criacao-de-jogos-faisca-a07-p0'
H, D, DD, Z = 'helena', 'debinha-crianca', 'dede-crianca', 'zappy'
COMECAR, ANDAR, ENCOSTAR, GANHAR, SOM, TOCAR, PULAR, CARINHA = [
    f'{A}-bloco-0{i}-{nome}' for i, nome in enumerate(['comecar', 'andar', 'encostar', 'estrela', 'som', 'tocar', 'pular', 'cara'])]
UM = A + '-um-andar'
# A gaveta de cada bloco, a cor do botão (y) e a altura do bloco dentro dela.
GAVETAS = {ANDAR: ('mover', 262, 95), UM: ('mover', 262, 95), PULAR: ('mover', 262, 201), CARINHA: ('jeito', 366, 95), SOM: ('som', 470, 95),
           GANHAR: ('cena', 574, 95), TOCAR: ('quando', 158, 197), ENCOSTAR: ('quando', 158, 299)}
# Onde cada bloco para: na primeira aula, na segunda e depois que a mesa sobe.
AULA1 = {COMECAR: (169, 127), ANDAR: (169, 197), UM: (169, 197), ENCOSTAR: (169, 319), GANHAR: (169, 389), SOM: (169, 454)}
AULA2 = {COMECAR: (153, 111), ANDAR: (153, 181), ENCOSTAR: (153, 347), GANHAR: (153, 417), SOM: (153, 482), TOCAR: (153, 604), PULAR: (153, 674)}
SUBIU = {k: (x, y - 20) for k, (x, y) in AULA2.items()}
CARA = {k: (x, y - 18) for k, (x, y) in SUBIU.items()} | {CARINHA: (153, 701)}
TODOS = [COMECAR, ANDAR, ENCOSTAR, GANHAR, SOM, TOCAR, PULAR]
FORA = 1140                   # a mão espera embaixo, fora do quadro
GATO = (1018, 380)            # onde a mão toca no gato, ao lado da estrela


# As marcas de tempo de cada tomada, conferidas pelo som: a boca, a legenda e a pausa seguem a palavra inteira.
VOZES = {
    1: dict(sha256='e2e02011b8f34c12a24b85d45b7051595ef24d705d8aae3bebd4d58ed1d1736e', tempos=[
        [0, 0], [0.19, 0.04], [0.5, 0.5], [4.78, 4.78], [4.94, 5.35], [5.35, 5.36], [15.03, 15.03], [15.72, 15.45],
        [15.78, 15.78], [17.79, 17.79], [18.12, 18.58], [18.58, 18.59], [28.1, 28.1], [28.51, 28.73], [29.1, 29.1], [42.27, 42.27],
        [42.69, 42.77], [42.89, 42.89], [45.63, 45.63], [45.72, 45.88], [45.79, 46.14], [46.2, 46.2], [47.34, 47.34],
    ]),
    2: dict(sha256='7bb07a34feff7ad7298e8f24a820f9d63af9e88b5c33ae9fcc230abd4e7ed2a0', tempos=[
        [0, 0], [0.5, 0.05], [0.61, 0.61], [7.59, 7.59], [8.28, 8.06], [8.65, 8.65], [9.07, 9.07], [9.4, 9.58],
        [9.88, 9.73], [9.93, 9.93], [10.78, 10.78], [11.5, 11.3], [11.63, 11.63], [12.39, 12.39], [12.85, 12.69], [12.99, 12.99],
        [21.63, 21.63], [22.22, 22.07], [22.31, 22.31], [24.05, 24.05], [24.51, 24.6], [25.02, 25.02], [31.67, 31.67], [32.03, 32.19],
        [32.4, 32.4], [36.66, 36.66], [37.07, 36.97], [37.39, 37.55], [37.61, 37.61], [42.6, 42.6], [43.42, 43.02], [43.64, 43.64],
        [44.18, 44.18], [44.19, 44.45], [44.47, 44.57], [45.08, 45.08], [54.88, 54.88], [55.22, 55.38], [55.78, 55.78], [57.23, 57.23],
        [57.8, 57.67], [57.95, 57.95], [59.6, 59.6],
    ]),
    3: dict(sha256='bfa695c52bfaa3eac65d41a0b1f39ff5134df8db60a0472fb0e94857ad06385a', tempos=[
        [0, 0], [0.08, 0.08], [0.24, 0.56], [0.56, 0.57], [1.68, 1.68], [1.77, 2.63], [3.29, 3.17], [3.74, 3.74],
        [5.92, 5.92], [6.53, 6.36], [6.63, 6.63], [15.31, 15.31], [15.75, 15.46], [16.18, 16.18], [22.94, 22.94], [23.27, 23.37],
        [23.78, 23.78], [26.85, 26.85], [27.15, 27.33], [27.46, 27.46], [28.85, 28.85], [29.42, 29.59], [29.64, 29.64], [29.92, 29.92],
        [30.46, 30.55], [30.81, 30.81], [34.36, 34.36], [34.84, 34.56], [35.35, 35.35], [36.76, 36.76], [37.03, 36.9], [37.07, 37.07],
        [38.01, 38.01], [38.61, 38.72], [39.03, 39.03], [44.23, 44.23], [44.66, 44.66], [47.25, 47.25], [47.61, 47.7], [48.19, 48.19],
        [49.06, 49.06], [49.27, 49.51], [49.94, 49.94], [51.3, 51.3], [51.92, 51.72], [52.01, 52.01], [53.6, 53.6],
    ]),
    4: dict(sha256='c4cebb9513f9b1e958377eac739c6bec05d79bd6235fef2cde40c98dec3407d8', tempos=[
        [0, 0], [0.18, 0.02], [0.44, 0.44], [3.3, 3.3], [3.65, 3.8], [4.07, 4.07], [5.83, 5.83], [6.03, 5.94],
        [6.48, 6.48], [6.6, 6.6], [7.01, 7.12], [7.37, 7.25], [7.6, 7.6], [7.8, 7.93], [8.4, 8.4], [10.64, 10.64],
        [11.18, 11], [11.53, 11.53], [16.84, 16.84], [17.45, 17.3], [17.55, 17.55], [20.53, 20.53], [20.61, 21.08], [21.13, 21.13],
        [33.67, 33.67], [33.98, 33.84], [34.25, 34.25], [35.81, 35.81], [35.89, 36.27], [36.27, 36.28], [37.31, 37.31], [37.84, 37.72],
        [37.94, 37.94], [38.36, 38.36], [38.52, 39.24], [39.34, 39.34], [42.31, 42.31], [42.7, 42.81], [43.32, 43.32], [51.38, 51.38],
        [51.74, 51.74], [53.07, 53.07], [53.76, 53.59], [53.85, 53.85], [54.66, 54.66], [55.06, 55.28], [55.44, 55.44],
    ]),
    5: dict(sha256='80156a29b588d96450896085f51052fbf08106a55f981140e4af7736c9e50d5b', tempos=[
        [0, 0], [0.09, 0.09], [0.15, 1.01], [1.11, 1.11], [1.53, 1.53], [1.68, 1.82], [2.3, 2.3], [5.01, 5.01],
        [5.12, 5.64], [5.73, 5.73], [7.71, 7.71], [7.79, 8.22], [8.39, 8.39], [11.2, 11.2], [11.33, 11.69], [12.08, 12.08],
        [15.66, 15.66], [16.05, 16.13], [16.3, 16.3], [22.44, 22.44], [22.89, 22.93], [23.2, 23.2], [26.37, 26.37], [26.67, 26.7],
        [27.37, 27.37], [27.64, 27.64], [27.91, 28], [28.38, 28.38], [33.78, 33.78], [34.41, 34.13], [34.6, 34.6], [36.19, 36.19],
        [36.26, 36.65], [36.65, 36.66], [41.6, 41.6], [41.89, 42], [42.05, 42.05], [47.12, 47.12], [47.51, 47.31], [47.64, 47.64],
        [50.88, 50.88], [51.1, 51.1], [53.03, 53.03], [53.45, 53.45], [58.24, 58.24],
    ]),
}


# Quanto a fala andou, em segundos, a partir de cada instante, depois de corrigir as marcas acima.
FALA = {2: [(15.3, .2)], 3: [(31.95, .09)], 4: [(15.2, .18), (46.65, .11)], 5: [(27.4, .66), (29.5, -.083)]}


# Tempo do filme em que uma cena entra no corte, por parte.
CORTES = {1: [36.92], 4: [.55, 48.47]}


def fechar(k, parte, acao, id):
    k.r['tratamentoVoz'] = VOZES[parte]
    # Na cena que só entra no corte (`antes`), tudo aparece de uma vez. Sem isso, o quarto pisca atrás da parede que surge.
    for p in k.r['pecas']:
        if p.get('de') in CORTES.get(parte, []) and p['id'].startswith(('fundo-', 'moldura-', 'cena-', 'ator-estrela-', 'jogo-pronto-')):
            p['seca'] = True
    fechar_partes(k, parte, acao, id, ID)


def clipe(todos=False):
    atores = [dict(id=H, x=295, y=78, escala=1.14)]
    if todos:
        atores += [dict(id=DD, x=567, y=150, escala=1), dict(id=D, x=875, y=187, escala=.99), dict(id=Z, x=1230, y=192, escala=1.08)]
    k = ClipeJogo('faisca-fin-quarto', atores)
    k.r['esperaViva'] = True
    return k


def so_helena(k, de, ate, zoom=1.91):
    c = k.cena(t(de) if de else None, t(ate) if ate else None, elenco=[H])
    lisa(c)
    c.plano('medio-da-professora', H, zoom, 960, max(325, round(540 / zoom + .1, 1)), atores=[(H, 960, 50, 1.16)])
    return c


def editor(k, n, de=None, ate=None, antes=None):
    """`antes`: quando a cena vem logo depois de uma pausa, as peças entram só no corte."""
    c = k.cena(t(de) if de else None, t(ate) if ate else None, elenco=[H], antes=t(antes) if antes else None)
    c.montar(A, GUIA, 'mesa-do-jogo', parte={2: 2, 3: 3, 4: 'dois', 5: 'dois-envio'}[n])
    chao = k.r['pecas'][-1]
    x, y = c.p(*JANELA[:2])
    chao.update(x=round(x, 2), y=round(y, 2), escala=c.e)
    lisa(c)
    return c


def bloco(c, arte, onde, de=None, ate=None, nome=''):
    c.peca('bloco-' + arte.split('-')[-1] + nome, arte, *c.p(*onde[arte]), c.e, de=t(de) if de else None, ate=t(ate) if ate else None, seca=True)


def gaveta(c, arte, onde, abre, toca):
    """Abre a gaveta do bloco e toca nele. O bloco sai dela e encaixa sozinho."""
    nome, y, dentro = GAVETAS[arte]
    x1, y1 = onde[arte]
    anel(c, 'gaveta-' + nome, 65, y, abre - .62, abre, 1)
    c.parte('gaveta-' + nome, f'{A}-gaveta-{nome}', de=t(abre), ate=t(toca))
    c.peca('aberta-' + nome, 'gaveta-escolhida', *c.p(16, y - 49), c.e, de=t(abre), ate=t(toca), seca=True)
    anel(c, 'item-' + nome, 180, dentro + 36, abre + .1, toca, .64)
    c.peca('sai-' + nome, arte, *c.p(145, dentro), c.e, de=t(toca), ate=t(toca + .46), seca=True, mover=[mov(toca + .04, c.p(x1, y1), .41)])
    c.k.som(t(toca + .44), 'madeira', .43)
    return [(abre, 65, y), (toca, 180, dentro + 36)]


Q = 1 / 30


def quadro_de(s):
    return round(t(s) * 30)


def trilha(f0, f1, onde):
    """O trajeto quadro a quadro, de `f0` a `f1`: a figura anda na mesma velocidade e não para entre as casas."""
    return [dict(em=round((f - 1) * Q, 4), x=round(x, 2), y=round(y, 2), duracao=.033, arco=0)
            for f in range(f0 + 1, f1 + 1) for x, y in [onde((f - f0) / (f1 - f0))]]


class NoCartao:
    """A mesma mesa dentro do cartão do jogo pronto."""
    def __init__(self, c, x, y, k):
        self.c, self.x, self.y, self.z, self.e = c, x, y, k, ZOOM * k
        self.placar = (x + 795 * k, y + 26 * k)

    def p(self, x, y):
        return tuple(o + self.z * (q + ZOOM * (v - topo)) for o, q, v, topo in zip((self.x, self.y), CARTAO, (x, y), TOPO))

    def __getattr__(self, nome):
        return getattr(self.c, nome)


class Jogo:
    """O que acontece na mesa 3D de uma cena, na ordem em que o motor desenha.

    O gato é um desenho por pose. Cada desenho entra uma vez na cena e encolhe até sumir enquanto outra pose aparece:
    assim o filme cabe no limite de objetos do editor.
    """
    def __init__(self, c, col=1, lin=1, estrela=3):
        self.c, self.comeco, self.col, self.lin, self.estrela = c, col, col, lin, estrela
        self.trechos = [dict(de=None, pose='gato', em=self.chao(col), passos=[])]
        self.passos, self.agindo, self.frente = [], [], []
        self.voltas, self.selos, self.encontros, self.passada = [], [], [], 0

    def chao(self, col):
        """Onde o gato pisa. Na casa da estrela, ele para ao lado dela."""
        x, y = casa(col, self.lin)
        return x - AO_LADO * (col == self.estrela), y

    def canto(self, ponto):
        return self.c.p(ponto[0] - PE[0] * FIGURA, ponto[1] - PE[1] * FIGURA)

    def roda(self, ponto):
        return self.c.p(ponto[0] - 50, ponto[1] - 25 - 86)

    def poe(self, de, pose, em, onde=None, ate=None):
        """O gato troca de pose no quadro `de`. Com `onde`, ele se move até o quadro `ate`."""
        self.trechos = [q for q in self.trechos if q['de'] is None or q['de'] < de]
        self.trechos.append(dict(de=de, pose=pose, em=em, passos=trilha(de, ate, lambda u: self.canto(onde(u))) if onde else []))

    def comeca(self, s, roda=True):
        """A bandeira verde: tudo volta ao começo. Sem `roda`, é a volta à mesa para montar: o palco fica parado."""
        self.voltas.append(s)
        if roda and (not self.selos or self.selos[-1][1]):
            self.selos.append([s, None])
        elif not roda and self.selos and not self.selos[-1][1]:
            self.selos[-1][1] = s
        self.col = self.comeco
        self.poe(quadro_de(s), 'gato', self.chao(self.col))

    def anda(self, *chegadas):
        roda = dict(de=chegadas[0] - .36, ate=chegadas[-1] + .34, nome='andar', em=self.chao(self.col), mover=[])
        for s in chegadas:
            a, b = self.chao(self.col), self.chao(self.col + 1)
            self.passos.append((self.col, s - .3))
            self.col += 1
            onde = lambda u, a=a, b=b: (a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u)
            f1 = quadro_de(s)
            f0, meio = f1 - 10, f1 - 5
            # Uma passada abre as patas da frente, a outra abre as de trás. No meio delas, o gato junta as patas.
            self.poe(f0, 'gato-anda-' + '13'[self.passada % 2], a, lambda u: onde(u / 2), meio)
            self.poe(meio, 'gato-anda-2', onde(.5), lambda u: onde(.5 + u / 2), f1)
            self.poe(f1, 'gato', b)
            self.passada += 1
            roda['mover'] += trilha(f0, f1, lambda u: self.roda(onde(u)))
            if self.col == self.estrela:
                self.encontros.append(f1)
            self.c.k.som(t(s - .06), 'passo', .5)
        self.agindo.append(roda)

    def ganha(self, s):
        c, e = self.c, self.c.e
        x, y = c.p(1041 - 36, 352 - 36) if not hasattr(c, 'placar') else c.p(casa(self.col, self.lin)[0] - 36, casa(self.col, self.lin)[1] - 92)
        # No cartão, as estrelas do placar são menores perto da mesa do que no Estúdio.
        fim, k = getattr(c, 'placar', c.p(1120, 177)), .9167 * (1.04 / ZOOM if hasattr(c, 'placar') else 1)
        self.frente.append(lambda: c.peca(f'ator-ganha{len(c.ids)}', 'tres-ponto', x, y, round(1.5 * e, 4), de=t(s), ate=t(s + .52), seca=True,
                                          mover=[dict(mov(s + .06, fim, .45), proporcao=round(k / 1.5, 4))]))

        def ponto():
            volta = next((v for v in self.voltas if v > s), None)
            c.peca(f'ator-ponto{len(c.ids)}', 'tres-ponto', *fim, round(k * e, 4), de=t(s + .5), ate=t(volta) if volta else None, seca=True)
        self.frente.append(ponto)
        c.k.som(t(s + .42), 'sinal', .4)

    def palma(self, s):
        self.toca(s, 'palma', 'palma-do-jogo')

    def toca(self, s, nome, som):
        self.agindo.append(dict(de=s, ate=s + .72, nome=nome, em=self.chao(self.col), mover=[]))
        self.c.k.som(t(s), som, .69)

    def pula(self, s, dur=.52, alto=47):
        x, y = self.chao(self.col)
        no_ar = lambda u: (x, y - 4 * alto * u * (1 - u))
        f0 = quadro_de(s)
        n = round(dur * 30)
        meio = n // 2
        self.poe(f0, 'gato-pula-1', (x, y), lambda u: no_ar(u * meio / n), f0 + meio)
        self.poe(f0 + meio, 'gato-pula-2', no_ar(meio / n), lambda u: no_ar((meio + u * (n - meio)) / n), f0 + n)
        # As patas dobram um instante quando ele pousa.
        self.poe(f0 + n, 'gato-pula-3', (x, y))
        self.poe(f0 + n + 3, 'gato', (x, y))
        self.agindo.append(dict(de=s, ate=s + dur + .2, nome='pular', em=(x, y), mover=trilha(f0, f0 + n, lambda u: self.roda(no_ar(u)))))
        self.passos.append(('sombra', s, s + dur, self.c.p(x - 17, y - 8)))
        self.c.k.som(t(s + dur - .03), 'passo', .5)

    def sorri(self, s):
        self.poe(quadro_de(s), 'gato-feliz', self.chao(self.col))
        self.toca(s, 'cara', 'sinal')

    def desenha(self):
        c = self.c
        if not hasattr(c, 'placar'):
            for i, (de, ate) in enumerate(self.selos):
                c.parte(f'selo-jogo{i or ""}', A + '-selo-rodando', de=t(de), ate=t(ate) if ate else None)
        # As marcas de por onde o gato passou, no chão. A mais nova é a mais forte.
        for i, p in enumerate(self.passos):
            if p[0] == 'sombra':
                c.peca(f'ator-sombra{i}', 'mesa-sombra-pulo', *p[3], c.e, de=t(p[1]), ate=t(p[2]), seca=True)
                continue
            col, s = p
            x, y = casa(col, self.lin + .28)
            volta = next((v for v in self.voltas if v > s), None)
            outro = next((q[1] for q in self.passos[i + 1:] if q[0] != 'sombra' and (volta is None or q[1] < volta)), None)
            c.peca(f'ator-passo{i}', 'mesa-passo', *c.p(x - 11, y - 6), c.e, de=t(s), ate=t(outro or volta) if outro or volta else None, seca=True)
            if outro:
                c.peca(f'ator-passo{i}b', 'mesa-passo-antigo', *c.p(x - 11, y - 6), c.e, de=t(outro), ate=t(volta) if volta else None, seca=True)

        escala = round(FIGURA * c.e, 5)
        ate = [q['de'] for q in self.trechos[1:]] + [None]

        def pose(nome):
            meus = [(q, fim) for q, fim in zip(self.trechos, ate) if q['pose'] == nome]
            if not meus:
                return
            primeiro, x0, y0 = meus[0][0], *self.canto(meus[0][0]['em'])
            vai = lambda f, x, y: dict(em=round((f - 1) * Q, 4), x=round(x, 2), y=round(y, 2), duracao=.033, arco=0)
            mover = []
            for i, (q, fim) in enumerate(meus):
                if i:
                    mover.append(dict(vai(q['de'], *self.canto(q['em'])), proporcao=1))
                mover += [m for m in q['passos'] if fim is None or round(m['em'] * 30) + 1 < fim]
                if fim is not None and i + 1 < len(meus) and meus[i + 1][0]['de'] > fim:
                    mover.append(dict(vai(fim, x0, y0), proporcao=.001))
            fim = meus[-1][1]
            c.peca('ator-' + nome, 'mesa-' + nome, x0, y0, escala, de=round(primeiro['de'] * Q, 4) if primeiro['de'] is not None else None,
                   ate=round(fim * Q, 4) if fim is not None else None, seca=True, mover=mover)
        for nome in ('gato', 'gato-anda-1', 'gato-anda-2', 'gato-anda-3', 'gato-feliz'):
            pose(nome)
        # A estrela chega um pouco para o lado quando o gato entra na casa dela, e volta com a bandeira.
        x, y = casa(self.estrela, self.lin)
        mover = []
        for f in self.encontros:
            mover += trilha(f - 7, f, lambda u: self.canto((x + AO_LADO * u, y)))
            volta = next((quadro_de(v) for v in self.voltas if quadro_de(v) > f), None)
            if volta:
                mover += trilha(volta - 1, volta, lambda u: self.canto((x, y)))
        c.peca('ator-estrela', 'mesa-estrela', *self.canto((x, y)), escala, mover=mover)
        # No alto do pulo, o gato fica na frente da estrela.
        for nome in ('gato-pula-1', 'gato-pula-2', 'gato-pula-3'):
            pose(nome)
        for i, q in enumerate(self.agindo):
            c.peca(f'ator-agindo{i}', 'mesa-agindo-' + q['nome'], *self.roda(q['em']), c.e, de=round(quadro_de(q['de']) * Q, 4),
                   ate=round(quadro_de(q['ate']) * Q, 4), seca=True, mover=q['mover'])
        for faz in self.frente:
            faz()


def bandeira(c, jogo, s):
    """A mão toca na bandeira verde: o jogo volta ao começo."""
    anel(c, 'verde' + str(len(c.ids)), 765, 199, s - .6, s + .15, .66)
    jogo.comeca(s)
    return [(s, 765, 199), (s + .65, 690, FORA, False)]


def marca(c, nome, onde, arte, dx, dy, de, ate, k=.6):
    """Um contorno num campo do bloco, medido do canto dele."""
    x, y = onde[arte]
    anel(c, nome, x + dx, y + dy, de, ate, k)


def andamento(em, dur):
    """Trechos de dois quadros que desaceleram no fim: (instante, duração, quanto já andou)."""
    n = round(dur * 15)
    return [(em + i * dur / n, round(dur / n - .002, 4), 1 - (1 - (i + 1) / n) ** 2) for i in range(n)]


def deslizar(x0, x1, y, em, dur):
    return [mov(s, (x0 + (x1 - x0) * u, y), d) for s, d, u in andamento(em, dur)]


def rolar(x0, y, x1, em, dur):
    """A bola rola sem escorregar. O desenho dela tem a origem no meio, então gira no lugar."""
    return [dict(m, graus=round(degrees((m['x'] - x0) / 93), 2)) for m in deslizar(x0, x1, y, em, dur)]


# ── Aula 1 · O gato ganha a estrela ─────────────────────────────────────────────────────────
def parte1():
    DESVIOS[:] = FALA.get(1, [])
    k = clipe()
    c = k.cena(None, t(29.2), elenco=[H])
    hx, hy, hs = 1395, 92, 1.14
    c.peca('painel', 'mesa-de-brinquedos', 0, 0, fundoIntegral=True)
    perto, longe, chao = 700, 118, 836
    c.peca('painel-lugar', 'mesa-lugar', longe - 10, chao - 26, de=t(17.3), seca=True)
    c.peca('painel-sombra-livro', 'mesa-contato', 884, chao - 20, 2.2)
    c.peca('painel-sombra-copo', 'mesa-contato', 1306, chao - 14, 1)
    c.peca('painel-sombra-bola', 'mesa-contato', longe, chao - 16, 1, mover=deslizar(longe, perto, chao - 16, 17.3, 1.1))
    c.peca('cartao-livro', 'mesa-livro', 896, chao - 164, 1.12)
    c.peca('cartao-ursinho', 'mesa-ursinho', 922, chao - 150 - 352, 1.8)
    c.peca('cartao-copo', 'mesa-copo', 1310, chao - 222, .7)
    c.peca('cartao-bola', 'mesa-bola', longe + 100, chao - 96, 1, mover=rolar(longe + 100, chao - 96, perto + 100, 17.3, 1.1))
    k.som(t(17.4), 'madeira', .35)
    c.plano('medio-da-professora', H, 1.91, 960, 325, ate=t(2.2), atores=[(H, 960, 50, 1.16)])
    c.planos[-1]['compor'].append(dict(ids=[i for i in c.ids], ocultar=True, firme=True))
    na_mesa = [(H, hx + 240 * hs, hy, hs)]
    c.plano('conjunto', H, de=t(2.2), ate=t(7.35), atores=na_mesa)
    c.plano('proximo', 'cartao-ursinho', *quadro(k, 1100, 610, 1120), de=t(7.35), ate=t(12.3), atores=na_mesa)
    c.plano('conjunto', H, de=t(12.3), ate=t(15.2), atores=na_mesa)
    c.plano('conjunto', H, de=t(15.2), ate=t(18.45), atores=na_mesa)
    c.plano('proximo', 'cartao-ursinho', *quadro(k, 960, 600, 1420), de=t(18.45), ate=t(29.2), atores=na_mesa)
    k.gesto(H, .1, 'aceno', .7)
    k.gesto(H, t(2.4), 'apresentar', 1.4)
    k.gesto(H, t(12.6), 'olhar', 2, 'cartao-bola-1')
    k.gesto(H, t(17.2), 'olhar', 1.2, 'cartao-bola-1')
    k.gesto(H, t(19.3), 'cara-curiosa', 4.6, junto=True)
    k.gesto(H, t(24.4), 'cara-feliz', 1.3)
    for nome, x, y, r, a, b in [('ursinho', 1102, 470, 3.35, 7.7, 8.9), ('livro', 1102, 742, 2.1, 9.2, 9.9), ('copo', 1404, 742, 2, 10.1, 12.0), ('bola', longe + 100, chao - 96, 1.95, 12.95, 14.9), ('fica', 1102, 470, 3.35, 27.2, 28.9)]:
        if nome == 'livro':
            continue
        c.peca('contorno-' + nome, 'contorno-redondo', x - 60 * r, y - 60 * r, r, de=t(a), ate=t(b), seca=True)

    c = so_helena(k, 29.2, 38.42, 1.72)
    for s, junto in [(31.75, False), (34.75, True), (36.65, True)]:
        extra = dict(junto=True) if junto else {}
        k.gesto(H, t(s), 'abracar', .95, **extra)
        k.gesto(H, t(s + 1.05), 'bracos-abertos', .8, **extra)
    k.gesto(H, t(34.5), 'cara-feliz', 3.7, junto=True)

    c = k.cena(t(38.42), None, elenco=[H], antes=t(38.42))
    lisa(c)
    jx, jy, jk = 676, 116, 1.2
    c.peca('jogo-pronto', 'mesa-pronto', jx, jy, jk)
    mesa = NoCartao(c, jx, jy, jk)
    j = Jogo(mesa, 0, 2)
    (gx, gy), (ex, ey) = (mesa.p(*casa(col, 2)) for col in (0, 3))
    verde = (jx + 56 * jk, jy + 50 * jk)
    # O jogo pronto roda inteiro: a bandeira, as três casas, a estrela, a palma e o pulo.
    bandeira_verde, toca_no_gato, sua_vez = 50.2, 55.1, 56.74
    j.comeca(bandeira_verde)
    j.anda(50.85, 51.19, 51.53)
    j.ganha(51.6)
    j.palma(51.95)
    j.pula(toca_no_gato + .12)
    j.comeca(sua_vez, roda=False)
    j.desenha()
    perto = mesa.p(GATO[0] - casa(3, 1)[0] + casa(3, 2)[0], GATO[1] - casa(3, 1)[1] + casa(3, 2)[1])
    for i, (a, b, x, y, r) in enumerate([(42.45, 43.0, gx, gy - 55, 1.6), (43.4, 44.2, ex, ey - 55, 1.3), (46.1, 47.0, gx, gy - 55, 1.6), (48.0, 48.8, ex, ey - 55, 1.3),
                                         (49.3, bandeira_verde + .12, *verde, .98), (54.45, toca_no_gato + .1, *perto, 1.5), (sua_vez + .2, 59.8, *verde, .98)]):
        c.peca('contorno-pista' + str(i), 'contorno-redondo', x - r * 60, y - r * 60, r, de=t(a), ate=t(b), seca=True)
    for i, arte in enumerate((COMECAR, 'mesa-andar-tres')):
        c.peca(f'bloco-mesmo{i}', arte, 698, 698 + 59.5 * i, .85, de=t(44.35), ate=t(46.0))
    fora = (jx + 420, 1120)
    c.mao(t(49.2), (t(bandeira_verde), (verde[0], verde[1] + 6), True), (t(bandeira_verde + .7), fora, False), (t(toca_no_gato), perto, True), sai=t(toca_no_gato + .25), fora=fora)
    c.plano('conjunto', H, de=t(38.42), ate=t(41.7))
    c.plano('proximo', 'ator-gato', *quadro(k, 1230, 520, 1180), de=t(41.7), ate=t(48.75))
    c.plano('proximo', 'jogo-pronto', *quadro(k, 1200, 478, 1350), de=t(48.75), ate=t(sua_vez))
    c.plano('conjunto', H, de=t(sua_vez))
    # A fala espera, e o jogo continua.
    for q in k.r['pecas']:
        if q['id'].endswith(f'-{c.n}') and (q.get('mover') or q['id'].startswith(('ator-', 'toque'))):
            q['junto'] = True
    for som in k.r['som']['efeitos']:
        if som['em'] > t(bandeira_verde) - .01:
            som['junto'] = True
    k.gesto(H, t(38.7), 'apresentar', 1.7)
    k.gesto(H, t(sua_vez + .35), 'cara-feliz', 2.2)
    k.gesto(H, t(sua_vez + .35), 'apresentar', 1.4)
    fechar(k, 1, 'Comparar perto e longe na mesa de brinquedos', 'cartao-ursinho-1')


def montar_andar(c, jogo, flag, azul, andar, numero, dois, verde, passos, teste=None):
    c.parte('fantasma', A + '-fantasma', ate=t(flag))
    anel(c, 'iniciar', 202, 153, flag - .8, flag, .82)
    bloco(c, COMECAR, AULA1, flag)
    p = [(flag, 202, 153)]
    p += gaveta(c, UM, AULA1, azul, andar)
    bloco(c, UM, AULA1, andar + .45, dois, '-um')
    if teste:
        p += [(andar + .7, 520, FORA, False), *bandeira(c, jogo, teste[0])]
        jogo.anda(*teste[1])
        jogo.comeca(dois, roda=False)
    x, y = AULA1[UM]
    anel(c, 'numero', x + 280, y + 38, numero - .6, numero, .66)
    c.peca('gaveta-menu', 'mesa-menu-casas', *c.p(x - 8, y + 83), c.e, de=t(numero), ate=t(dois), seca=True)
    anel(c, 'dois', x + 166, y + 141, numero + .1, dois, .8)
    bloco(c, ANDAR, AULA1, dois)
    c.k.som(t(dois + .02), 'madeira', .3)
    p += [(numero, x + 280, y + 38), (dois, x + 166, y + 141)]
    p += bandeira(c, jogo, verde)
    jogo.anda(*passos)
    return p


def parte2():
    DESVIOS[:] = FALA.get(2, [])
    k = clipe()
    c = editor(k, 2, ate=48.95)
    j = Jogo(c)
    p = montar_andar(c, j, 22.9, 27.1, 28.35, 42.12, 43.4, 44.85, [46.0, 46.9], (35.72, [36.65]))
    # A mão conta as casas antes de tocar no lugar dos blocos.
    x1, y1 = casa(2, 1)
    x2, y2 = casa(3, 1)
    mao(c, [(18.1, x1 + 4, y1 + 26, False), (19.03, x2 + 4, y2 + 26, False), (21.2, 250, 222, False), p[0], (23.6, 520, FORA, False), *p[1:]], 46.0)
    for i, (x, y, s) in enumerate([(x1, y1, 18.05), (x2, y2, 18.98)], 1):
        c.peca('ator-casa' + str(i), f'mesa-casa-{i}', *c.p(x - 44, y - 24), c.e, de=t(s), ate=t(20.0), seca=True)
        k.som(t(s), 'sinal', .28)
    c.peca('ator-falta', 'mesa-casa-1', *c.p(x2 - 44, y2 - 24), c.e, de=t(39.2), ate=t(40.75), seca=True)
    c.peca('ator-seta', 'mesa-seta', *c.p(casa(1, 1)[0] + 12, casa(1, 1)[1] + 2), .6 * c.e, de=t(29.75), ate=t(31.3), seca=True)
    j.desenha()
    anel(c, 'gato', 958, 340, 3.2, 3.82, .6)
    anel(c, 'estrela', 1040, 375, 3.86, 4.42, .52)
    marca(c, 'quem', AULA1, COMECAR, 217, 37, 24.75, 25.5)
    marca(c, 'seta', AULA1, UM, 188, 38, 28.95, 29.8)
    marca(c, 'um', AULA1, UM, 280, 38, 31.5, 33.2, .66)
    c.plano('conjunto', H, ate=t(2.75))
    k.gesto(H, t(1.95), 'apresentar', .75)
    corte(c, 'palco', 981, 342, 742, 2.75, 6.12)
    corte(c, 'fantasma', 400, 330, 840, 6.12, 9.5)
    corte(c, 'ator-estrela', 998, 385, 500, 9.5, 11.95)
    c.plano('conjunto', H, de=t(11.95), ate=t(15.28))
    k.gesto(H, t(12.1), 'cara-curiosa', 3.1, junto=True)
    corte(c, 'ator-estrela', 998, 385, 500, 15.28, 20.0)
    corte(c, 'fantasma', 310, 217, 614, 20.0, 22.9)
    corte(c, 'bloco-comecar', 330, 200, 520, 22.9, 25.75)
    corte(c, 'bloco-comecar', 300, 262, 690, 25.75, 28.82)
    corte(c, 'bloco-comecar', 345, 225, 520, 28.82, 29.72)
    corte(c, 'ator-estrela', 998, 385, 500, 29.72, 31.32)
    corte(c, 'bloco-comecar', 345, 225, 520, 31.32, 33.45)
    c.plano('conjunto', H, de=t(33.45), ate=t(34.7))
    k.gesto(H, t(33.6), 'apresentar', 1)
    corte(c, 'palco', 981, 342, 742, 34.7, 36.12)
    corte(c, 'ator-estrela', 998, 385, 500, 36.12, 40.75)
    corte(c, 'bloco-comecar', 380, 275, 640, 40.75, 43.8)
    corte(c, 'palco', 981, 342, 742, 43.8, 45.5)
    corte(c, 'ator-estrela', 998, 385, 500, 45.5)

    c = editor(k, 2, de=48.95)
    j = Jogo(c)
    p = montar_andar(c, j, 52.75, 54.28, 55.2, 56.5, 57.25, 58.95, [60.2, 60.85])
    j.desenha()
    c.plano('conjunto', H, ate=t(50.65))
    k.gesto(H, t(49.25), 'apresentar', 1.2)
    corte(c, 'fantasma', 315, 236, 740, 50.65, 52.75)
    corte(c, 'bloco-comecar', 300, 262, 690, 52.75, 55.68)
    corte(c, 'bloco-comecar', 380, 275, 640, 55.68, 57.6)
    corte(c, 'palco', 981, 342, 742, 57.6, 61.72)
    verificar(c, p, 62.95)
    fechar(k, 2, 'Contar as casas e levar o gato até a estrela', 'bloco-andar-1')


def premio(c, amarela, encosta, verde, ganha, rosa, som):
    p = []
    for arte, abre, toca in [(ENCOSTAR, amarela, encosta), (GANHAR, verde, ganha), (SOM, rosa, som)]:
        p += gaveta(c, arte, AULA1, abre, toca)
        bloco(c, arte, AULA1, toca + .45)
    return p


def parte3():
    DESVIOS[:] = FALA.get(3, [])
    k = clipe()
    c = editor(k, 3, ate=42.95)
    bloco(c, COMECAR, AULA1)
    bloco(c, ANDAR, AULA1)
    j = Jogo(c)
    antes = bandeira(c, j, 2.2)
    j.anda(2.72, 3.2)
    p = premio(c, 9.0, 10.55, 18.15, 19.9, 23.62, 24.8)
    j.comeca(10.6, roda=False)
    fim = bandeira(c, j, 35.75)
    j.anda(36.85, 38.15)
    j.ganha(39.65)
    j.palma(41.0)
    j.desenha()
    mao(c, [*antes[:1], (2.85, 640, FORA, False), *p[:2], (11.3, 610, FORA, False), *p[2:4], (20.6, 610, FORA, False), *p[4:], (25.5, 610, FORA, False), *fim], 36.8)
    for i in range(3):
        anel(c, 'vazio' + str(i), 1142 + 49 * i, 199, 3.5 + .3 * i, 5.3, .39)
    marca(c, 'gato', AULA1, ENCOSTAR, 228, 37, 11.9, 12.5)
    marca(c, 'estrela', AULA1, ENCOSTAR, 354, 37, 12.6, 13.35)
    marca(c, 'espera-gato', AULA1, ENCOSTAR, 228, 37, 14.75, 16.0)
    marca(c, 'espera-estrela', AULA1, ENCOSTAR, 354, 37, 14.75, 16.0)
    marca(c, 'palma', AULA1, SOM, 167, 38, 27.4, 28.15)
    c.plano('conjunto', H, ate=t(1.95))
    corte(c, 'palco', 981, 342, 742, 1.95, 5.4)
    c.plano('conjunto', H, de=t(5.4), ate=t(7.65))
    k.gesto(H, t(5.6), 'apresentar', 1.3)
    k.gesto(H, t(6.95), 'cara-feliz', .65)
    corte(c, 'bloco-comecar', 330, 280, 800, 7.65, 11.05)
    corte(c, 'bloco-encostar', 380, 340, 560, 11.05, 16.1)
    corte(c, 'bloco-encostar', 330, 372, 960, 16.1, 20.35)
    corte(c, 'bloco-estrela', 370, 390, 560, 20.35, 22.45)
    corte(c, 'bloco-estrela', 320, 372, 960, 22.45, 25.25)
    corte(c, 'bloco-som', 370, 430, 560, 25.25, 28.22)
    c.plano('conjunto', H, de=t(28.22), ate=t(34.96))
    k.gesto(H, t(28.4), 'apresentar', 1.4)
    k.gesto(H, t(30.1), 'cara-curiosa', 4.8, junto=True)
    corte(c, 'palco', 981, 342, 742, 34.96, 36.2)
    corte(c, 'ator-estrela', 998, 370, 540, 36.2, 39.5)
    corte(c, 'ator-estrela', 1005, 310, 660, 39.5)

    c = editor(k, 3, de=42.95)
    bloco(c, COMECAR, AULA1)
    bloco(c, ANDAR, AULA1)
    j = Jogo(c)
    p = premio(c, 45.95, 47.1, 48.28, 49.72, 50.92, 51.72)
    fim = bandeira(c, j, 53.45)
    j.anda(54.55, 55.1)
    j.ganha(55.3)
    j.palma(55.72)
    j.desenha()
    c.plano('conjunto', H, ate=t(44.6))
    k.gesto(H, t(43.25), 'apresentar', 1.1)
    corte(c, 'bloco-comecar', 330, 280, 800, 44.6, 47.6)
    corte(c, 'bloco-encostar', 330, 372, 960, 47.6, 52.2)
    corte(c, 'palco', 981, 342, 742, 52.2, 56.39)
    verificar(c, [*p, *fim], 57.62)
    fechar(k, 3, 'Ganhar a estrela e ouvir a palma quando o gato encosta', 'bloco-encostar-1')


# ── Aula 2 · O jogo do seu jeito ────────────────────────────────────────────────────────────
def mesa_da_aula2(c, onde, blocos, de=None, ate=None, nome=''):
    for arte in blocos:
        bloco(c, arte, onde, de, ate, nome)


def tocar_e_pular(c, amarela, tocar, azul, pular):
    p = gaveta(c, TOCAR, AULA2, amarela, tocar)
    encaixa = pular + .45
    mesa_da_aula2(c, AULA2, TODOS[:5], ate=encaixa)
    bloco(c, TOCAR, AULA2, tocar + .45, encaixa)
    # Com o Pular, o editor sobe a mesa para o grupo inteiro caber na tela.
    p += gaveta(c, PULAR, SUBIU, azul, pular)
    mesa_da_aula2(c, SUBIU, TODOS, encaixa, nome='-subiu')
    return p


def tocar_no_gato(c, s):
    anel(c, 'dedo' + str(len(c.ids)), *GATO, s - .4, s + .12, .6)
    return [(s, GATO[0], GATO[1] + 4), (s + .66, 1130, FORA, False)]


def parte4():
    DESVIOS[:] = FALA.get(4, [])
    k = clipe()
    so_helena(k, None, 2.05)
    k.gesto(H, .1, 'aceno', .5)
    c = editor(k, 4, 2.05, 44.05, antes=2.05)
    j = Jogo(c)
    inicio = bandeira(c, j, 5.02)
    j.anda(6.35, 7.15)
    j.ganha(8.85)
    j.palma(9.38)
    p = tocar_e_pular(c, 22.42, 23.75, 29.85, 31.05)
    j.comeca(23.8, roda=False)
    verde = bandeira(c, j, 36.3)
    j.anda(37.35, 37.8)
    j.ganha(37.95)
    j.palma(38.5)
    um, dois = 40.5, 42.1
    j.pula(um + .12)
    j.pula(dois + .1)
    j.desenha()
    mao(c, inicio, 6.4)
    mao_dois = [(15.8, GATO[0], GATO[1] + 4), (16.7, 900, FORA, False), *p[:2], (24.5, 600, FORA, False), *p[2:], (31.8, 600, FORA, False),
                *verde, *tocar_no_gato(c, um), *tocar_no_gato(c, dois)]
    anel(c, 'nada', *GATO, 15.3, 15.9, .6)
    mao(c, mao_dois, 42.9)
    k.r['pecas'][-1]['id'] = 'mao-dois-2'
    c.ids[-1] = 'mao-dois-2'
    marca(c, 'mao', AULA2, TOCAR, 34, 38, 24.35, 25.4)
    marca(c, 'com-gato', AULA2, TOCAR, 212, 38, 25.6, 26.4)
    marca(c, 'espera', AULA2, TOCAR, 34, 38, 27.0, 27.9)
    c.plano('conjunto', H, ate=t(4.15))
    k.gesto(H, t(2.35), 'apresentar', 1.4)
    corte(c, 'palco', 981, 342, 742, 4.15, 9.75)
    c.plano('conjunto', H, de=t(9.75), ate=t(15.14))
    k.gesto(H, t(9.95), 'cara-curiosa', 5.1, junto=True)
    corte(c, 'ator-estrela', 1010, 380, 520, 15.14, 18.1)
    corte(c, 'bloco-encostar', 350, 340, 900, 18.1, 20.1)
    c.plano('conjunto', H, de=t(20.1), ate=t(21.25))
    k.gesto(H, t(20.2), 'comemorar', .95)
    corte(c, 'bloco-encostar', 330, 400, 1100, 21.25, 24.25)
    corte(c, 'bloco-tocar', 350, 610, 560, 24.25, 28.05)
    corte(c, 'bloco-encostar', 330, 400, 1100, 28.05, 31.5)
    corte(c, 'bloco-pular-subiu', 350, 640, 560, 31.5, 33.5)
    c.plano('conjunto', H, de=t(33.5), ate=t(35.2))
    k.gesto(H, t(33.7), 'apresentar', 1.2)
    corte(c, 'palco', 981, 342, 742, 35.2, 38.95)
    corte(c, 'ator-estrela', 1010, 370, 540, 38.95)

    so_helena(k, 44.05, 49.68, 1.62)
    k.gesto(H, t(45.6), 'pular', .57)
    k.gesto(H, t(46.7), 'cara-feliz', 2.8, junto=True)
    for s in (46.95, 48.25):
        k.gesto(H, t(s), 'pular', .57, junto=True)
        k.som(t(s + .47), 'passo', .5, junto=True)
    k.som(t(46.07), 'passo', .5)

    c = editor(k, 4, 49.68, antes=49.68)
    j = Jogo(c)
    p = tocar_e_pular(c, 52.12, 53.05, 54.12, 54.98)
    p += bandeira(c, j, 56.55)
    j.anda(57.1, 57.5)
    j.ganha(57.62)
    j.palma(58.0)
    toque = 58.75
    p += tocar_no_gato(c, toque)
    j.pula(toque + .12)
    j.desenha()
    c.plano('conjunto', H, ate=t(50.95))
    k.gesto(H, t(49.95), 'apresentar', .9)
    corte(c, 'bloco-encostar', 330, 400, 1100, 50.95, 55.43)
    corte(c, 'palco', 981, 342, 742, 55.43, 59.99)
    verificar(c, p, 61.22)
    fechar(k, 4, 'Tocar no gato e ver o pulo na mesa', 'bloco-tocar-2')


def persistir(k, c, ids, aparece, ate=None):
    """Os mesmos blocos valem para várias cenas: a câmera os esconde nos planos em que não estão na mesa."""
    ids = [f'{i}-{c.n}' for i in ids]
    for p in k.r['pecas']:
        if p['id'] in ids:
            p.pop('ate', None)
            if ate:
                p['ate'] = t(ate)
    c.ids[:] = [i for i in c.ids if i not in ids]
    for cena in k.cenas:
        for plano in cena.planos:
            if not aparece(cena, plano):
                plano['compor'].append(dict(ids=ids, ocultar=True, firme=True))


def mesmo_gato(k, cenas):
    """O gato e a estrela de várias cenas viram os mesmos desenhos, para o filme caber no limite de objetos do editor."""
    vai = lambda f, q, tamanho: dict(em=round((f - 1) * Q, 4), x=q['x'], y=q['y'], duracao=.033, arco=0, proporcao=tamanho)
    nomes = []
    for nome in ('gato', 'gato-anda-1', 'gato-anda-2', 'gato-anda-3', 'estrela', 'gato-pula-1', 'gato-pula-2', 'gato-pula-3'):
        iguais = [(q, c) for c in cenas for q in k.r['pecas'] if q['id'] == f'ator-{nome}-{c.n}']
        um, dona = iguais[0]
        assert dona is cenas[0]
        for q, c in [*iguais[1:], (None, None)]:
            if 'ate' in um:
                um['mover'].append(vai(round(um.pop('ate') * 30), um, .001))
            if q:
                comeca = q.get('de', c.de)
                um['mover'] += [vai(round(comeca * 30), q, 1), *q['mover']]
                if q.get('ate') is not None:
                    um['ate'] = q['ate']
                k.r['pecas'].remove(q)
                c.ids.remove(q['id'])
        for c in cenas:
            for plano in c.planos:
                if plano['alvo'] == f'ator-{nome}-{c.n}':
                    plano['alvo'] = um['id']
        nomes.append('ator-' + nome)
    # As marcas do chão ficam embaixo do gato em todas as cenas.
    k.r['pecas'].sort(key=lambda q: not q['id'].startswith(('ator-passo', 'ator-sombra')))
    return nomes


def parte5():
    DESVIOS[:] = FALA.get(5, [])
    k = clipe(True)
    k.r['dialogos'] = [dict(ator=Z, fala='E se eu quiser outro som?', tomada='fala-zappy-mesa-1')]
    c = primeira = editor(k, 5, ate=10.9)
    mesa_da_aula2(c, SUBIU, TODOS)
    j = Jogo(c)
    p = bandeira(c, j, 4.75)
    j.anda(5.45, 5.9)
    j.ganha(7.35)
    j.palma(7.95)
    p += tocar_no_gato(c, 9.75)
    j.pula(9.95)
    j.desenha()
    mao(c, p[:-1], 10.3)
    for nome, y, a, b in [('comecar', 91, 4.05, 6.15), ('encostar', 327, 6.25, 8.55), ('tocar', 584, 8.65, 10.75)]:
        c.peca('contorno-' + nome, 'mesa-grupo-' + nome, *c.p(153 - 14, y - 15), c.e, de=t(a), ate=t(b), seca=True)
    c.plano('conjunto', H, ate=t(3.95))
    k.gesto(H, t(1.7), 'apresentar', 1.7)
    corte(c, 'palco', 640, 372, 1130, 3.95)

    so_helena(k, 10.9, 13.35)
    k.gesto(H, t(11.7), 'comemorar', 1.1)

    c = monta = editor(k, 5, 13.35, 27.42)
    encaixa = 23.4
    escolhe = 17.2
    x, y = SUBIU[PULAR]
    c.peca('bloco-pular-escolhido', 'mesa-pular-escolhido', *c.p(x, y), c.e, de=t(escolhe), ate=t(encaixa), seca=True)
    anel(c, 'escolher', x + 36, y + 38, escolhe - .6, escolhe + .15, .62)
    anel(c, 'embaixo', x + 60, y + 92, 18.7, 20.3, .5)
    p = [(escolhe, x + 36, y + 38), (18.1, 560, FORA, False)]
    p += gaveta(c, CARINHA, CARA, 21.6, encaixa - .45)
    c.peca('bloco-comecar-cortado', 'mesa-comecar-cortado', *c.p(*CARA[COMECAR]), c.e, de=t(encaixa), seca=True)
    bloco(c, CARINHA, CARA, encaixa)
    # A mesa sobe com a Carinha: os mesmos blocos seguem até o fim, um pouco mais acima.
    for q in k.r['pecas']:
        for arte in TODOS[1:]:
            if q['id'] == f"bloco-{arte.split('-')[-1]}-{primeira.n}":
                q['mover'] = [mov(encaixa, c.p(*CARA[arte]), .034)]
    j = Jogo(c)
    p += bandeira(c, j, 23.9)
    j.anda(24.2, 24.55)
    j.ganha(24.62)
    j.palma(24.95)
    p += tocar_no_gato(c, 25.75)
    j.pula(25.87, .46)
    # O gato sorri antes do "Pulou e sorriu!" e fica assim até o corte: a criança precisa de tempo para ver a carinha.
    j.sorri(26.37)
    j.desenha()
    mao(c, p[:-1], 26.2)
    c.plano('conjunto', H, ate=t(16.4))
    k.gesto(H, t(13.6), 'apresentar', 1.3)
    corte(c, 'bloco-tocar', 340, 660, 640, 16.4, 20.45)
    c.planos[-1]['alvo'] = f'bloco-tocar-{primeira.n}'
    corte(c, 'bloco-encostar', 330, 372, 1050, 20.45, encaixa)
    c.planos[-1]['alvo'] = f'bloco-encostar-{primeira.n}'
    corte(c, 'palco', 981, 342, 742, encaixa, 25.35)
    corte(c, 'ator-estrela', 1010, 370, 540, 25.35)

    c = k.cena(t(27.42), t(31.15), elenco=[H, Z])
    lisa(c)
    c.plano('conjunto', Z, atores=[(H, 640, 76, 1.14), (Z, 1300, 180, 1.12)])
    k.gesto(H, t(27.6), 'olhar', 1.5, Z)
    k.gesto(H, t(29.8), 'cara-feliz', 1.2)

    c = troca = editor(k, 5, 31.15, 35.55)
    j = Jogo(c, 1)
    j.desenha()
    x, y = CARA[SOM]
    toca, sino, azul = 32.45, 33.4, 34.72
    anel(c, 'palma', x + 167, y + 38, toca - .7, toca, .66)
    c.peca('gaveta-menu-sons', A + '-menu-sons', *c.p(x + 11, y + 83), c.e, de=t(toca), ate=t(sino), seca=True)
    anel(c, 'sino', x + 167, y + 141, toca + .3, sino, .8)
    c.peca('bloco-som-sino', 'mesa-som-sino', *c.p(x, y), c.e, de=t(sino), seca=True)
    k.som(t(sino + .02), 'madeira', .3)
    # Pôr mais um Pular: a mão mostra onde ele mora.
    anel(c, 'azul', 65, 262, azul - .6, azul, 1)
    c.parte('gaveta-mover', A + '-gaveta-mover', de=t(azul))
    c.peca('aberta-mover', 'gaveta-escolhida', *c.p(16, 213), c.e, de=t(azul), seca=True)
    anel(c, 'pular', 180, 237, azul + .08, 35.5, .64)
    mao(c, [(toca, x + 167, y + 38), (sino, x + 167, y + 141), (azul, 65, 262)], 35.05)
    corte(c, 'bloco-som', 345, 500, 660, ate=33.8)
    corte(c, 'bloco-som', 330, 400, 1000, 33.8)
    for plano in c.planos:
        plano['alvo'] = f'bloco-som-{primeira.n}'

    so_helena(k, 35.55, 44.62)
    k.gesto(H, t(35.9), 'cara-feliz', 1.3)
    k.gesto(H, t(38.9), 'escuta', 5.8, junto=True)

    c = envio = editor(k, 5, 44.62, 60.55, antes=44.62)
    # Veja como ficou: com o som trocado, quem toca na chegada é o sino.
    j = Jogo(c)
    sua_vez = 49.95
    p = bandeira(c, j, 46.6)
    j.anda(47.05, 47.45)
    j.ganha(47.5)
    j.toca(48.35, 'sino', 'sino-do-jogo')
    j.comeca(sua_vez - .3, roda=False)
    j.desenha()
    c.plano('conjunto', H, ate=t(46.0))
    k.gesto(H, t(44.92), 'apresentar', .95)
    corte(c, 'palco', 640, 372, 1130, 46.0, 48.9)
    c.plano('medio-da-professora', H, 1.91, 960, 325, de=t(48.9), ate=t(sua_vez), atores=[(H, 960, 50, 1.16)])
    fala = c.planos[-1]
    k.gesto(H, t(48.98), 'cara-feliz', .9)
    # Na vez da criança, a mesa é a dela: sem a Carinha, com a palma e o palco parado.
    c.plano('conjunto', H, de=t(sua_vez), ate=t(53.4))
    for q in k.r['pecas']:
        for arte in TODOS[1:]:
            if q['id'] == f"bloco-{arte.split('-')[-1]}-{primeira.n}":
                q['mover'].append(mov(sua_vez - .3, c.p(*SUBIU[arte]), .034))

    envia, janela, confirma = 54.62, 55.05, 60.15
    c.foco('enviar', ENVIAR, t(53.4), t(janela))
    mao(c, [*p, (envia, 1236, -20), (55.85, 947, 612, False), (confirma, 855, 606)], 60.3)
    c.peca('verificar-sombra', 'escurecer-estudio', *c.p(-17, -57), c.e, de=t(janela), seca=True)
    c.peca('verificar-janela', 'janela-convite', *c.p(384, 194), c.e, de=t(janela), seca=True)
    c.peca('verificar-pergunta', 'estrela-convite', *c.p(389, 322), c.e, de=t(56.1), ate=t(58.4), seca=True)
    x, y, _, _ = CONFIRMAR
    c.peca('verificar-foco', 'foco-confirmar', *c.p(x - 14, y - 14), c.e, de=t(58.75), seca=True)
    k.gesto(H, t(50.25), 'apresentar', 1.2)
    corte(c, 'contorno-enviar', 1058, 74, 640, 53.4, janela)
    corte(c, 'verificar-janela', 640, 414, 808, janela)

    c = k.cena(t(60.55), None, elenco=[H, Z, DD, D])
    lisa(c)
    c.plano('conjunto', H, atores=[(H, 345, 76, 1.14), (DD, 815, 196, .97), (D, 1195, 204, .97), (Z, 1590, 210, 1.05)])
    k.gesto(H, t(60.8), 'cara-curiosa', 1.1)
    for quem in (H, DD, D):
        k.gesto(quem, t(62.95), 'comemorar', 1.3)
    antes = lambda plano: plano.get('de', 0) < t(encaixa) - .01
    da_crianca = lambda cena, plano: cena is envio and plano.get('de', 0) > t(sua_vez) - .01
    mudado = lambda cena, plano: cena in (troca, envio) and plano is not fala and not da_crianca(cena, plano)
    persistir(k, primeira, ['bloco-comecar'], lambda cena, plano: cena is primeira or (cena is monta and antes(plano)) or da_crianca(cena, plano))
    persistir(k, primeira, ['bloco-' + a.split('-')[-1] for a in TODOS[1:]], lambda cena, plano: cena in (primeira, monta, troca, envio) and plano is not fala)
    persistir(k, primeira, mesmo_gato(k, [primeira, monta, troca, envio]), lambda cena, plano: cena in (primeira, monta, troca, envio) and plano is not fala)
    persistir(k, monta, ['bloco-comecar-cortado', 'bloco-cara'], lambda cena, plano: mudado(cena, plano) or (cena is monta and not antes(plano)), sua_vez - .3)
    persistir(k, troca, ['bloco-som-sino'], mudado, sua_vez - .3)
# A mesa do Estúdio é uma só no filme inteiro, com o nome da primeira cena.
    mesa = ('moldura', 'base', 'palco', 'cena')
    some = [i for i in envio.ids if i.rsplit('-', 1)[0] not in (*mesa, 'fundo')]
    fala['compor'].append(dict(ids=[*some, *(f'{nome}-{primeira.n}' for nome in mesa)], ocultar=True, firme=True))
    # A mesma parede do começo ao fim: o editor aceita até 2.000 objetos por filme.
    for cena in k.cenas:
        cena.ids.remove(f'fundo-{cena.n}')
    fundos = [q for q in k.r['pecas'] if q['id'].startswith('fundo-')]
    fundos[0].pop('ate', None)
    k.r['pecas'] = [q for q in k.r['pecas'] if q not in fundos[1:]]
    fechar(k, 5, 'Mudar uma coisa e enviar o jogo', 'bloco-cara-3')


def gerar():
    import arte_mesa_3d
    arte_mesa_3d.gerar()
    parte1()
    parte2()
    parte3()
    parte4()
    parte5()


if __name__ == '__main__':
    gerar()
