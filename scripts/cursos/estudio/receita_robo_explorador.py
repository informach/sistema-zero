"""O robô explorador, aula 1 da trilha de jogos do Explorador.

    python -B scripts/cursos/estudio/receita_robo_explorador.py

Os tempos são os segundos da fala alinhada com as pausas já somadas, sem o segundo e meio que sobra antes e depois
de cada parte. A tela é a do Kids (arte_explorador.py): uma mesa só por parte, e a câmera anda sobre ela.
"""
import json
import re

from arte_cena_viva import CASA
from arte_explorador import CENA_PRONTA, MEDIDAS
from arte_robo_explorador import COLUNAS, PES
from receita_cena_viva import Tela, quadro
from receita_trilha import RAIZ, Cena, Clipe, T, salvar_json

M = json.loads(MEDIDAS.read_text(encoding='utf8'))['o-robo-explorador']
CURSO = 'o-robo-explorador-'
ID = 'criacao-de-jogos-explorador-a01-p0'
MESA = (700, 124, .8)          # a tela de 1366 × 965 ao lado da Helena
DEDE, DEBINHA = 'dede-inventor', 'debinha-crianca'
DO_FAISCA = re.compile(r'(ator|cenario)-|(contorno-redondo|toque|mao)$')
ORDEM = ['fundo', 'poca', 'porta', 'seta', 'anda', 'grande-palco', 'grande-robo', 'grande', 'moldura', 'base', 'selo', 'palco', 'cena',
         'casa', 'ator-robo', 'ator', 'bloco', 'gaveta', 'menu', 'contorno', 'sai', 'escuro', 'envio', 'janela', 'toque', 'mao']
FIXAS = ('fundo', 'moldura', 'base', 'palco', 'cena', 'ator-cachorro', 'ator-foguete', 'bloco')


def tamanho(arte):
    svg = (RAIZ / f'art/aulas/estudio/{arte}.svg').read_text(encoding='utf8')
    return [float(v) for v in re.search(r'viewBox="0 0 ([\d.]+) ([\d.]+)"', svg).groups()]


class Mesa(Tela):
    """Uma cena com a tela do Explorador. As posições são as da tela de 1366 × 965."""
    def __init__(self, *a):
        super().__init__(*a)
        (self.x0, self.y0, self.e), self.m, self.cortes = MESA, M, []

    def peca(self, id, arte, x, y, escala=1, de=None, ate=None, **campos):
        p = Cena.peca(self, id, arte, x, y, escala, de, ate, **campos)
        p.pop('ajustarAoRitmoDaFala', None)
        p['arte'] = ('faisca-cv-' if DO_FAISCA.match(arte) else 'explorador-cv-') + arte
        return p

    def parte(self, id, nome, dx=0, dy=0, **campos):
        x, y, *_ = M[CURSO + nome]
        return self.peca(id, CURSO + nome, *self.p(x + dx, y + dy), self.e, seca=True, **campos)

    def lisa(self):
        self.peca('fundo', 'robo-parede', 0, 0, fundoIntegral=True, frente=False)

    def montar(self, parte, foguete=(4, 2)):
        self.lisa()
        self.peca('moldura', 'robo-moldura', *self.p(-20, -20), self.e)
        self.parte('base', f'base-{parte}')
        self.parte('selo', 'selo-parado')
        self.parte('palco', 'palco')
        cx, cy, ck = M['cena']
        self.peca('cena', 'cenario-floresta', *self.p(cx, cy), round(ck * self.e, 5))
        self.ator('cachorro', 2, 2)
        if foguete:
            self.ator('foguete', *foguete)
        return self

    def aula(self, toca, sai):
        """A tela da aula antes de abrir o Estúdio, só em volta do botão Expandir."""
        self.lisa()
        self.peca('moldura', 'robo-moldura', *self.p(-20, -20), self.e)
        self.parte('base-aula', 'aula')
        self.foco('expandir', 'botao-expandir', None)
        self.dedo([(toca, *self.centro('botao-expandir'))], sai)

    def centro(self, nome, dx=.5, dy=.6):
        x, y, w, h = M[CURSO + nome]
        return x + w * dx, y + h * dy

    def foco(self, arte, nome, de, ate=None, id=None):
        """O contorno de um alvo da tela. `nome`: a medida ou o canto dele."""
        x, y = M[CURSO + nome][:2] if isinstance(nome, str) else nome
        self.peca(id or 'contorno-' + arte + str(len(self.ids)), 'robo-foco-' + arte, *self.p(x - 14, y - 14), self.e, de, ate, seca=True)

    def anel(self, x, y, k, de, ate=None):
        self.peca('contorno-anel' + str(len(self.ids)), 'contorno-redondo', *self.p(x - 60 * k, y - 60 * k), round(k * self.e, 4), de, ate, seca=True)

    def alvo(self, col, lin):
        cx, cy, k = M['cena']
        return cx + CASA[0] * (col + .5) * k, cy + CASA[1] * (lin + .5) * k

    def marca(self, col, lin, de, ate=None):
        """O contorno de uma casa do palco."""
        cx, cy, k = M['cena']
        self.peca('casa' + str(len(self.ids)), 'robo-foco-casa', *self.p(cx + CASA[0] * col * k - 14, cy + CASA[1] * lin * k - 14), self.e, de, ate, seca=True)

    def conta(self, col, lin, de, ate=None):
        """Uma casa contada fica pintada por dentro."""
        cx, cy, k = M['cena']
        self.peca('casa' + str(len(self.ids)), 'robo-casa-contada', *self.p(cx + CASA[0] * col * k, cy + CASA[1] * lin * k), self.e, de, ate, seca=True)
        self.k.som(de, 'clique', .3)

    def dedo(self, passos, sai, id='mao', entra=None, fora=(965, 1110)):
        """A mão. `passos`: (instante, x, y[, toca?[, segundos do trajeto]]) na tela."""
        lista = [(s, self.p(x, y), *(mais[:1] or (True,)), *mais[1:]) for s, x, y, *mais in passos]
        self.mao(entra if entra is not None else passos[0][0] - .62, *lista, sai=sai, fora=fora, id=id)

    def anda(self, passos, inicio=(0, 2), de=None, ate=None, dur=.36, id='ator-robo'):
        """O robô. `passos`: (instante, coluna, linha[, segundos])."""
        mover = [mov(s, self.casa(x, y), mais[0] if mais else dur) for s, x, y, *mais in passos]
        c = self.peca(id, 'ator-robo', *self.casa(*inicio), round(M['cena'][2] * self.e, 5), de, ate, seca=True, **({'mover': mover} if mover else {}))
        for s, *_ in passos:
            if s > 0:
                self.k.som(s + .1, 'passo', .3)
        return c

    def rodar(self, em, anel=True):
        """A bandeira verde: o contorno antes, e o selo depois do toque."""
        if anel:
            self.anel(816, 328, .66, em - .75, em + .15)
        self.parte('selo-jogo' + str(len(self.ids)), 'selo-rodando', de=em)
        return (em, 816, 334)

    def gaveta(self, nome, abre, toca, bloco, destino, contorno, antes=.7):
        """Abre a gaveta, toca no bloco e ele encaixa. `bloco`: a arte que chega; `destino`: o canto dela."""
        self.foco('gaveta', 'escolhida-' + nome, abre - antes, abre)
        self.parte('gaveta-' + str(len(self.ids)), 'gaveta-' + nome, de=abre, ate=toca)
        self.foco(contorno, (119, 153), abre + .08, toca)
        x, y = destino
        self.peca('sai-' + str(len(self.ids)), CURSO + bloco, *self.p(119, 153), self.e, toca, toca + .46, seca=True, mover=[mov(toca + .04, self.p(x, y), .41)])
        self.k.som(toca + .44, 'madeira', .43)
        return [(abre, *self.centro('escolhida-' + nome)), (toca, 119 + 90, 153 + 50)]

    def menu(self, abre, escolhe, campo, menu, item):
        """O menu de um campo do bloco: toca no campo e na opção."""
        tipo = 'numero' if campo.startswith('campo-casas') else 'seta'
        self.foco(tipo, campo, abre - .6, abre)
        self.parte('menu-' + str(len(self.ids)), menu, de=abre, ate=round(escolhe + .1, 3))
        self.foco('item', item, abre + .1, escolhe)
        return [(abre, *self.centro(campo)), (escolhe, *self.centro(item))]

    def verificar(self, toca):
        self.foco('verificar', 'botao-verificar', toca - .85)
        return (toca, *self.centro('botao-verificar', .7, .7))

    def corta(self, *cortes, fim=None):
        """Os planos seguidos. ('H',) é a tela com a Helena; os outros são (instante, x, y, largura[, segundos de movimento])."""
        self.cortes, self.fim = list(cortes), fim


def mov(em, ponto, dur=.4, arco=0):
    return dict(em=round(em, 3), x=round(ponto[0], 2), y=round(ponto[1], 2), duracao=dur, arco=arco)


class ClipeRobo(Clipe):
    pasta, prefixo, firme = 'criacao-de-jogos-explorador', 'explorador-cv-', True

    def __init__(self, *atores):
        super().__init__('explorador-cv-robo-sala', [dict(id='helena', x=328, y=78, escala=1.16), *atores])
        self.r['esperaViva'] = True

    def cena(self, de, ate, antes=None, elenco=('helena',)):
        c = Mesa(self, len(self.cenas) + 1, de, ate, True, antes, elenco)
        self.cenas.append(c)
        return c

    def oi(self, ate):
        """O cumprimento: a Helena sozinha, de perto, acenando desde o começo."""
        c = self.cena(None, ate)
        c.plano('medio-da-professora', 'helena', 1.97, 960, 324, atores=[('helena', 960, 53, 1.16)])
        self.gesto('helena', T('oi', -.95), 'aceno', 1.5)

    def fundir(self):
        """As peças paradas que se repetem viram uma só, e quem não usa esconde."""
        juntas = {}
        for c in self.cenas:
            for id in list(c.ids):
                nome = id.rsplit('-', 1)[0]
                p = next(p for p in self.r['pecas'] if p['id'] == id)
                if not nome.startswith(FIXAS) or p.get('mover') or p.get('de') != c.entra or p.get('ate') != c.sai:
                    continue
                chave = (nome, p['arte'], p['x'], p['y'], p['escala'])
                c.ids.remove(id)
                if chave in juntas:
                    self.r['pecas'].remove(p)
                else:
                    juntas[chave] = p
                    self.comuns.append(id)
                    p.pop('ate', None)
                c.usa.append(juntas[chave]['id'])

    def alvos(self, c, de, ate, x, y, z):
        """O que a câmera acompanha: a peça inteira no quadro que fica mais tempo. Quando ela sai, o mesmo quadro segue com outra."""
        meio_w, meio_h = 960 / z, 540 / z
        t, fim, saida = -9 if de is None else de, 999 if ate is None else ate, []
        while t < fim:
            boas = []
            for p in self.r['pecas']:
                if p['id'] not in c.ids and p['id'] not in c.usa or p.get('fundoIntegral') or p.get('de', -9) > t or p.get('ate', 999) <= t:
                    continue
                if p['id'].startswith('mao') or p.get('mover') and p['mover'][0]['em'] <= t:
                    continue
                lw, lh = (v * p['escala'] for v in tamanho(p['arte']))
                if x - meio_w <= p['x'] and p['x'] + lw <= x + meio_w and y - meio_h <= p['y'] and p['y'] + lh <= y + meio_h:
                    boas.append((min(p.get('ate', 999), fim), lw * lh, p['id']))
            if not boas:
                raise SystemExit(f'sem alvo em {t} (plano {de} a {ate}, cena {c.n})')
            sai, _, id = max(boas)
            saida.append((None if t == -9 else t, None if sai == 999 else sai, id))
            t = sai
        return saida

    def atrasar(self, depois, segundos):
        """A tomada de um personagem dura mais que a voz-guia: tudo o que vem depois dela anda junto."""
        def anda(o):
            if isinstance(o, dict):
                for k, v in o.items():
                    if k in ('de', 'ate', 'em') and isinstance(v, (int, float)) and v >= depois:
                        o[k] = round(v + segundos, 3)
                    elif k == 'pulsar':
                        o[k] = [round(t + segundos * (t >= depois), 3) for t in v]
                    else:
                        anda(v)
            elif isinstance(o, list):
                for v in o:
                    anda(v)
        anda(self.r)

    def fechar(self, nome, atraso=None):
        self.fundir()
        posicao = lambda p: max((len(o), i) for i, o in enumerate(ORDEM) if p['id'].startswith(o))[1]
        self.r['pecas'].sort(key=posicao)
        for c in self.cenas:
            c.frente = False
            for i, (de, *q) in enumerate(c.cortes):
                prox = c.cortes[i + 1] if i + 1 < len(c.cortes) else None
                ate = prox[0] - (prox[4] if len(prox) > 4 else 0) if prox else c.ate
                if q == ['H']:
                    c.plano('conjunto', 'helena', de=de, ate=ate)
                    continue
                x, y, w, *entra = q
                z, x, y = quadro(self, *c.p(x, y), w)
                for j, (t0, t1, alvo) in enumerate(self.alvos(c, de, ate, x, y, z)):
                    c.plano('proximo', alvo if alvo in self.comuns else alvo.rsplit('-', 1)[0], z, x, y, de=t0, ate=t1, entra=entra[0] if entra and not j else 0)
        Clipe.fechar(self, nome)
        if atraso:
            self.atrasar(*atraso)
            salvar_json(RAIZ / f'art/aulas/receitas/{self.pasta}/{nome}.json', self.r)


# Enquadramentos da tela: centro e largura no quadro.
TODA = (683, 478, 1330)
PALCO, PERTO = (1020, 492, 620), (1057, 535, 480)
BLOCOS = (400, 300, 640)
EXPANDIR = (1085, 350, 480)
GAVETAS = (250, 300, 520)
BAIXO = (1120, 830, 560)

COMECAR, UM, DOIS, TRES, SOM = (146, 189), (146, 269.5), (146, 354.6), (146, 439.7), (146, 524.8)
B_COMECAR, B_DIREITA, B_CIMA = 'bloco-um-0-sz-frame-cv-comecar', 'bloco-um-1-sz-cv-andar', 'bloco-dois-1-sz-cv-andar'
B_DOIS, B_QUATRO = 'bloco-dois-2-sz-cv-andar', 'bloco-chega-2-sz-cv-andar'
B_TRES, B_BAIXO, B_SOBE, B_SOM = 'bloco-tres-3-sz-cv-andar', 'bloco-chega-3-sz-cv-andar', 'bloco-jeito-3-sz-cv-andar', 'bloco-chega-4-sz-cv-som'


def caminho(comeca, passo, *casas):
    """Uma casa por vez, seguidas."""
    return [(round(comeca + i * passo, 3), x, y, round(passo - .02, 3)) for i, (x, y) in enumerate(casas)]


def pronto(c, x, y, k, robo=(), tudo=True):
    """O jogo pronto da primeira parte. Devolve onde ficam a bandeira e as casas."""
    c.peca('palco-pronto', CURSO + 'pronto', x, y, k)
    dx, dy, s = CENA_PRONTA[0] - 727, CENA_PRONTA[1] - 204, CENA_PRONTA[2]
    c.peca('cena-pronta', 'cenario-floresta', x + dx * k, y + dy * k, round(s * k, 5))
    centro = lambda col, lin: (x + k * (dx + s * CASA[0] * (col + .5)), y + k * (dy + s * CASA[1] * (lin + .5)))
    canto = lambda col, lin: tuple(a - b * s * k for a, b in zip(centro(col, lin), (55, 54)))
    trilho = [mov(em, canto(a, b), d) for em, a, b, d in robo]
    c.peca('ator-robo-pronto', 'ator-robo', *canto(0, 1), round(s * k, 5), **({'mover': trilho} if trilho else {}))
    c.peca('ator-cachorro-pronto', 'ator-cachorro', *canto(2, 1), round(s * k, 5))
    c.peca('ator-foguete-pronto', 'ator-foguete', *canto(4, 1), round(s * k, 5))
    return (x + 56 * k, y + 50 * k), centro


def nosso_jogo(c):
    """O palco do jogo que a criança vai montar, grande, ao lado da Helena."""
    c.lisa()
    x, y = 660, 190
    c.peca('grande-palco', 'cenario-floresta', x, y, 1)
    canto = lambda col, lin, k: (x + CASA[0] * (col + .5) - 55 * k, y + CASA[1] * (lin + .5) - 54 * k)
    return canto


# ── Parte 1 ─────────────────────────────────────────────────────────────────────────────────
def parte1():
    k = ClipeRobo(dict(id='zappy', x=1190, y=120, escala=1.1, de=1.5, ate=6.9), dict(id=DEDE, x=COLUNAS[0], y=PES[0] - 710 * .62, escala=.62, de=11.9, ate=25))
    k.r['dialogos'] = [dict(ator='zappy', fala='Hoje eu quero ajudar um robô!', tomada='fala-zappy-robo-1')]
    k.oi(1.84)

    c = k.cena(1.84, 6.56, elenco=('helena', 'zappy'))
    c.plano('conjunto', 'zappy', ate=4.2, atores=[('helena', 640, 70, 1.3)])
    c.plano('proximo', 'zappy', *quadro(k, 1090, 400, 1240), de=4.2, atores=[('helena', 640, 70, 1.3)])
    k.gesto('helena', 2.0, 'apontar-d', 1.5, 'zappy')
    k.gesto('helena', 4.35, 'olhar', 1.7, 'zappy')

    # O jogo da criança: o robô, o cachorro no meio e o foguete. O caminho não aparece.
    c = k.cena(6.56, 11.62)
    canto = nosso_jogo(c)
    x, y = canto(0, 2, 1.5)
    pulo = [mov(8.5, (x, y - 34), .16), mov(8.67, (x, y), .16)]
    c.peca('grande-robo', 'ator-robo', x, y, 1.5, mover=pulo)
    c.peca('grande-cachorro', 'ator-cachorro', *canto(2, 2, 1.5), 1.5)
    c.peca('grande-foguete', 'ator-foguete', *canto(4, 2, 1.5), 1.5, pulsar=[10.85])
    k.som(8.8, 'passo', .4)
    k.som(10.9, 'sinal', .3)
    c.plano('conjunto', 'helena', ate=8.34)
    c.plano('proximo', 'grande-foguete', *quadro(k, 1250, 545, 1200), de=8.34)
    k.gesto('helena', 6.8, 'apresentar', 1.4)

    c = k.cena(11.62, 13.5)
    c.plano('medio-da-professora', 'helena', 1.97, 960, 324, atores=[('helena', 960, 53, 1.16)])
    k.gesto('helena', 11.66, 'comemorar', .78)

    corredor(k)

    c = k.cena(28.56, None)
    c.lisa()
    # O dedo toca na bandeira e segue o robô, casa por casa, até o sino da chegada.
    casas = [(0, 2), (1, 2), (2, 2), (3, 2), (4, 2), (4, 1)]
    anda = [(round(37.5 + .5 * i, 2), *casa) for i, casa in enumerate(casas)]
    bandeira, centro = pronto(c, 700, 160, 1.85, robo=[(*passo, .42) for passo in anda])
    q = 1.4
    c.peca('contorno-bandeira', 'contorno-redondo', bandeira[0] - 60 * q, bandeira[1] - 60 * q, q, 35.5, 37.04, seca=True)
    no_robo = lambda col, lin: (centro(col, lin)[0], centro(col, lin)[1] + 34)
    c.mao(35.9, (36.9, bandeira, True), (37.47, no_robo(0, 1), False, .42),
          *[(em + .47, no_robo(*casa), False, .42) for em, *casa in anda], sai=41.0)
    for em, *_ in anda:
        k.som(em + .1, 'passo', .3)
    k.som(40.46, 'sino-do-jogo', .8)
    c.plano('conjunto', 'helena', ate=30.9)
    c.plano('proximo', 'ator-cachorro-pronto', *quadro(k, 1190, 560, 920), de=30.9, ate=33.2)
    c.plano('proximo', 'palco-pronto', *quadro(k, 1241, 500, 1330), de=33.2, ate=35.5)
    c.plano('proximo', 'contorno-bandeira', *quadro(k, 1010, 400, 940), de=35.5, ate=37.02)
    c.plano('proximo', 'palco-pronto', *quadro(k, 1241, 500, 1330), de=37.02)
    k.gesto('helena', 28.75, 'apontar-d', 1.9, 'palco-pronto-6')
    k.som(35.55, 'sinal', .3)
    k.r['situacoes'] = [dict(acao='dar a volta na poça, um quadrado por vez', ilustracao='poca-5'),
                        dict(acao='seguir o robô no jogo pronto', ilustracao='palco-pronto-6')]
    k.fechar(ID + '1', atraso=(6.5, .21))


def corredor(k):
    c = k.cena(13.5, 28.56, antes=11.9, elenco=('helena', DEDE))
    c.peca('fundo', 'robo-corredor', 0, 0, fundoIntegral=True, frente=False)
    c.peca('poca', 'robo-poca', 950, 640)
    s = .62
    canto = lambda col, lin: (COLUNAS[col] - 240 * s, PES[lin] - 710 * s)
    # Um passo para o lado, três para a frente e um de volta. Cada passo deixa a seta no chão.
    passos = [(24.9, .58, 0, 1), (25.92, .36, 1, 1), (26.3, .36, 2, 1), (26.68, .5, 3, 1), (27.2, .5, 3, 0)]
    setas = [('baixo', COLUNAS[0], 798)] + [('direita', COLUNAS[i] + 165, 866) for i in range(3)] + [('cima', COLUNAS[3] - 118, 790)]
    onde, parou = (0, 0), 13.0
    parado = lambda de, ate: c.peca('anda-parado' + str(len(c.ids)), 'robo-dede-parado', *canto(*onde), s, de, ate, seca=True)
    for i, ((em, dur, col, lin), (nome, x, y)) in enumerate(zip(passos, setas)):
        if em - parou > .05:
            parado(None if i == 0 else parou, em)
        c.peca('anda-passo' + str(i), f'robo-dede-passo-{1 + i % 2}', *canto(*onde), s, em, round(em + dur, 3), seca=True,
               mover=[mov(em + .03, canto(col, lin), round(dur - .05, 3), 14)])
        onde, parou = (col, lin), round(em + dur, 3)
        c.peca('seta-' + str(i), 'robo-seta-' + nome, x - 55 * .86, y - 50 * .86, .86, round(em + dur * .55, 3), seca=True)
        k.som(round(em + dur - .06, 3), 'passo', .55)
    parado(parou, None)
    c.peca('porta-fechada', 'robo-porta-fechada', COLUNAS[3] - 134, 166)
    c.peca('porta', 'robo-porta-aberta', COLUNAS[3] - 134, 166, 1, 27.86, seca=True)
    k.som(27.86, 'madeira', .4)

    figura = [p['id'] for p in k.r['pecas'] if p['id'].startswith('anda')]

    def some(*quem):
        c.planos[-1]['compor'].append(dict(ids=[*quem], ocultar=True, firme=True))
    professora = [('helena', 236, 130, 1.12)]
    c.plano('conjunto', DEDE, ate=16.62, atores=professora)
    some(*figura)
    c.plano('proximo', 'poca', *quadro(k, 1010, 560, 1240), de=16.62, ate=18.0, atores=professora)
    some(*figura)
    c.plano('conjunto', DEDE, de=18.0, ate=22.68, atores=professora)
    some(*figura)
    c.plano('proximo', DEDE, *quadro(k, 760, 520, 980), de=22.68, ate=24.76)
    some('helena', *figura)
    c.plano('conjunto', 'poca', *quadro(k, 1190, 600, 1450), de=24.76)
    some(DEDE, 'helena')
    k.gesto(DEDE, 14.2, 'apontar-d', 1.8, 'porta-fechada-5')
    k.gesto(DEDE, 16.9, 'cara-preocupada', 1.4)
    k.gesto('helena', 14.0, 'olhar', 1.8, DEDE)
    k.gesto(DEDE, 18.6, 'cara-curiosa', 4.0, junto=True)
    k.gesto(DEDE, 19.9, 'e-agora', 1.2, junto=True)
    k.gesto(DEDE, 22.93, 'comemorar', 1.1)


# ── Parte 2 ─────────────────────────────────────────────────────────────────────────────────
def primeira_ordem(c, amarela, comecar, azul, andar, seta, cima, antes=.7):
    p = c.gaveta('quando', amarela, comecar, B_COMECAR, COMECAR, 'ordem-comecar', antes)
    c.parte('bloco-comecar', B_COMECAR, de=comecar + .45)
    q = c.gaveta('mover', azul, andar, B_DIREITA, UM, 'ordem')
    c.parte('bloco-direita', B_DIREITA, de=andar + .45, ate=cima)
    r = c.menu(seta, cima, 'campo-seta-setas-1', 'menu-setas-1', 'item-setas-1-2-cima')
    c.parte('bloco-cima', B_CIMA, de=cima)
    return p, q, r


def parte2():
    k = ClipeRobo()
    k.oi(.66)

    c = k.cena(.66, 3.42)
    c.lisa()
    robo = caminho(.9, .36, (0, 2), (1, 2), (2, 2), (3, 2), (4, 2), (4, 1))
    _, centro = pronto(c, 700, 160, 1.85, robo)
    for em, *_ in robo:
        k.som(em + .1, 'passo', .3)
    c.plano('proximo', 'palco-pronto', *quadro(k, 1241, 500, 1330))

    c = k.cena(3.42, 5.62)
    canto = nosso_jogo(c)
    for nome, col in (('robo', 0), ('cachorro', 2), ('foguete', 4)):
        c.peca('grande-' + nome, 'ator-' + nome, *canto(col, 2, 1.5), 1.5)
    c.plano('conjunto', 'helena')
    c = k.cena(5.62, 7.94)
    c.plano('medio-da-professora', 'helena', *quadro(k, 960, 380, 1240), atores=[('helena', 960, 53, 1.16)])
    k.gesto('helena', 3.6, 'apresentar', 1.7)
    k.gesto('helena', 5.8, 'bracos-abertos', 1.7)

    c = k.cena(7.94, 10.42)
    c.aula(9.9, 10.2)
    c.corta((7.94, 1000, 420, 660), (9.0, *EXPANDIR, .4))

    c = k.cena(10.42, 45.56).montar('passo-1')
    for nome, de, ate in (('quando', 14.2, 15.5), ('mover', 15.5, 16.4), ('som', 16.4, 17.36)):
        c.foco('gaveta', 'escolhida-' + nome, de, ate)
    abre, toca = 18.4, 20.72
    p, q, r = primeira_ordem(c, abre, toca, 25.36, 26.4, 41.5, 42.2, 1.04)
    c.anel(407, 230, .72, 21.4, 22.7)
    c.anel(*c.alvo(0, 2), .62, 23.0, 24.5)
    c.foco('seta', 'campo-seta-setas-1', 27.2, 28.95)
    c.foco('numero', 'campo-casas-setas-1', 29.1, 31.2)
    for i, casa in enumerate([(1, 0), (3, 1), (5, 1)]):
        c.marca(*casa, 31.6 + i * .6, 33.75)
    c.anel(*c.alvo(2, 2), .62, 34.0, 36)
    c.dedo(p, 21.0)
    c.dedo(q, 26.75, id='mao-azul')
    c.dedo([*r, c.rodar(42.98)], 43.25, id='mao-seta', entra=40.95)
    c.anda([(43.2, 0, 1)])
    c.corta((10.42, *TODA), (12.62, *PALCO), (14.2, *GAVETAS), (15.5, *GAVETAS), (16.4, *GAVETAS), (17.36, *BLOCOS), (21.18, 330, 240, 480), (22.76, *PALCO), (24.62, *BLOCOS), (26.98, 340, 290, 480),
            (31.26, *PALCO), (33.8, *PERTO), (36.12, 'H'), (40.91, 390, 450, 700), (42.4, *PALCO), (43.66, *PERTO))
    k.gesto('helena', 36.3, 'e-agora', 1.4)
    k.gesto('helena', 38.2, 'cara-curiosa', 2.6, junto=True)

    c = k.cena(45.56, None).montar('passo-1')
    p, q, r = primeira_ordem(c, 47.86, 48.98, 50.3, 51.3, 52.5, 53.16, .86)
    c.dedo([*p, *q, *r, c.rodar(54.42)], 54.6)
    c.dedo([c.verificar(58.2)], 58.5, id='mao-verifica')
    c.anda([(54.6, 0, 1)])
    c.anel(*c.alvo(0, 1), .62, 56.3, 57.3)
    c.corta((45.56, 'H'), (47.0, *BLOCOS), (51.9, 390, 450, 700), (53.7, *PALCO), (56.14, *PERTO), (57.36, *BAIXO))
    k.gesto('helena', 45.75, 'apresentar', 1.2)
    k.r['situacoes'] = [dict(acao='escolher a seta que manda o robô para cima', ilustracao='bloco-cima-6')]
    k.fechar(ID + '2')


# ── Parte 3 ─────────────────────────────────────────────────────────────────────────────────
def pergunta(k, de, ate):
    """A Helena pergunta de perto. O resultado certo é a criança que descobre."""
    c = k.cena(de, ate)
    c.plano('medio-da-professora', 'helena', *quadro(k, 960, 380, 1240), atores=[('helena', 960, 53, 1.16)])
    k.gesto('helena', round(de + .1, 2), 'e-agora', 1.4)
    k.gesto('helena', round(de + .1, 2), 'cara-curiosa', round(ate - de - .2, 2))


def parte3():
    k = ClipeRobo()
    k.oi(.62)
    c = k.cena(.62, 32.94).montar('passo-2')
    c.parte('bloco-comecar', B_COMECAR)
    c.parte('bloco-cima', B_CIMA)
    c.dedo([c.rodar(1.45, False)], 1.7, id='mao-roda', entra=.82)
    # O programa mudou: o robô volta para a primeira casa.
    c.anda([(1.75, 0, 1), (9.86, 0, 2, .3), (23.2, 0, 1, .28), (23.52, 1, 1, .28), (25.5, 0, 1, .3)])
    c.anel(*c.alvo(2, 2), .62, 4.4, 5.72)
    c.marca(4, 1, 5.9, 7.98)
    p = c.gaveta('mover', 8.62, 9.36, B_DOIS, DOIS, 'ordem')
    c.parte('bloco-dois', B_DOIS, de=9.81)
    c.dedo(p, 9.65)
    c.foco('ordem', UM, 14.1, 15.2)
    c.foco('ordem', DOIS, 15.25, 16.9)
    c.foco('numero', 'campo-casas-casas-2', 17.5, 18.55)
    c.dedo([c.rodar(23.02, False) + (True, .34)], 23.2, id='mao-teste', entra=22.6)
    c.anel(*c.alvo(4, 2), .62, 24.2, 25.2)
    c.foco('numero', 'campo-casas-casas-2', 27.2, 28.45)
    for i, em in enumerate((30.55, 31.05, 31.6, 32.1)):
        c.conta(i + 1, 1, em)
    c.corta((.62, *PALCO), (3.24, *PERTO), (8.06, *BLOCOS), (11.8, 340, 320, 480), (16.98, 370, 390, 480), (18.4, 'H'), (22.58, *PALCO), (23.86, *PERTO),
            (25.28, 360, 320, 520), (28.5, *PERTO))
    k.gesto('helena', 18.5, 'e-agora', 1.05)
    k.gesto('helena', 19.9, 'cara-curiosa', 2.6, junto=True)

    c = k.cena(32.94, 34.62).montar('passo-2')
    c.parte('bloco-comecar', B_COMECAR)
    c.parte('bloco-cima', B_CIMA)
    c.anda([])
    c.corta((32.94, 'H'))
    k.gesto('helena', 33.1, 'apresentar', 1.25)
    c = k.cena(34.62, 36.3)
    c.aula(35.4, 35.8)
    c.corta((34.62, *EXPANDIR))

    c = k.cena(36.3, 45.1).montar('passo-2')
    c.parte('bloco-comecar', B_COMECAR)
    c.parte('bloco-cima', B_CIMA)
    p = c.gaveta('mover', 37.04, 38.0, B_DOIS, DOIS, 'ordem')
    c.parte('bloco-dois', B_DOIS, de=38.45)
    # O dedo conta no ar, sem número escrito. A resposta fica com a criança.
    conta = [(em, *c.alvo(i + 1, 1), False, .34) for i, em in enumerate((39.6, 40.05, 40.5, 40.95))]
    c.marca(4, 1, 40.95, 41.95)
    abre = 42.56
    c.foco('numero', 'campo-casas-casas-2', 41.98, abre)
    c.parte('menu-casas', 'menu-casas-2', de=abre, ate=43.74)
    c.dedo([*p, *conta, (abre, *c.centro('campo-casas-casas-2')), c.rodar(44.3)], 44.6)
    c.anda([(44.5, 0, 1)])
    c.corta((36.3, *BLOCOS), (38.84, *PALCO), (41.86, 440, 420, 640), (43.74, *PALCO))
    pergunta(k, 45.1, 47.2)
    c = k.cena(47.2, None).montar('passo-2')
    c.anda([])
    c.dedo([c.verificar(48.02)], 48.3)
    c.corta((47.2, *BAIXO))
    k.r['situacoes'] = [dict(acao='trocar o número do Andar para passar o cachorro', ilustracao='bloco-dois-2')]
    k.fechar(ID + '3')


# ── Parte 4 ─────────────────────────────────────────────────────────────────────────────────
VAI = [(0, 1), (1, 1), (2, 1), (3, 1), (4, 1)]


def tres_blocos(c):
    c.parte('bloco-comecar', B_COMECAR)
    c.parte('bloco-cima', B_CIMA)
    c.parte('bloco-quatro', B_QUATRO)


def chegada(c, azul, andar, seta, baixo, rosa, som):
    p = c.gaveta('mover', azul, andar, B_TRES, TRES, 'ordem')
    c.parte('bloco-tres', B_TRES, de=andar + .45, ate=baixo)
    p += c.menu(seta, baixo, 'campo-seta-setas-3', 'menu-setas-3', 'item-setas-3-3-baixo')
    c.parte('bloco-baixo', B_BAIXO, de=baixo)
    p += c.gaveta('som', rosa, som, B_SOM, SOM, 'ordem-som')
    c.parte('bloco-som', B_SOM, de=som + .45)
    return p


def parte4():
    k = ClipeRobo()
    k.oi(.64)
    c = k.cena(.64, 21.82).montar('passo-3')
    tres_blocos(c)
    p = chegada(c, 10.02, 10.72, 12.2, 13.24, 14.72, 15.7)
    c.anel(*c.alvo(4, 1), .62, 2.7, 3.9)
    c.marca(4, 2, 8.95, 9.7)
    c.foco('ordem-som', SOM, 16.2, 17.5)
    c.dedo(p[:2], 10.95, entra=9.25)
    c.dedo(p[2:4], 13.5, id='mao-seta', entra=11.56)
    c.dedo(p[4:], 15.95, id='mao-som')
    c.dedo([c.rodar(18.0)], 18.25, id='mao-roda')
    c.anda([*caminho(.85, .33, *VAI), (17.4, 0, 2, .2), (18.4, 0, 1, .4), *caminho(19.0, .22, *VAI[1:]), (19.98, 4, 2, .4)])
    k.som(20.55, 'palma-do-jogo', .8)
    c.corta((.64, *PALCO), (2.62, *PERTO), (3.94, 'H'), (8.71, *PERTO), (9.72, *BLOCOS), (11.3, 400, 610, 760), (14.0, 400, 370, 760), (16.2, 370, 460, 560), (17.62, *PALCO), (19.9, *PERTO))
    k.gesto('helena', 4.1, 'e-agora', 1.4)
    k.gesto('helena', 6.0, 'cara-curiosa', 2.5, junto=True)

    c = k.cena(21.82, 23.4).montar('passo-3')
    tres_blocos(c)
    c.anda([])
    c.corta((21.82, 'H'))
    k.gesto('helena', 21.95, 'apresentar', 1.2)
    c = k.cena(23.4, 25.06)
    c.aula(24.16, 24.55)
    c.corta((23.4, *EXPANDIR))

    c = k.cena(25.06, None).montar('passo-3')
    tres_blocos(c)
    p = chegada(c, 25.8, 26.9, 28.2, 28.92, 30.42, 31.4)
    c.dedo(p[:2], 27.12)
    c.dedo(p[2:4], 29.15, id='mao-seta')
    c.dedo([*p[4:], c.rodar(32.62)], 32.85, id='mao-som')
    c.dedo([c.verificar(35.36)], 35.65, id='mao-verifica')
    c.anda([(32.75, 0, 1, .2), *caminho(32.97, .17, *VAI[1:]), (33.66, 4, 2, .2)])
    k.som(33.9, 'palma-do-jogo', .8)
    c.corta((25.06, *BLOCOS), (27.44, 400, 610, 760), (29.5, 400, 370, 760), (31.96, *PALCO), (33.4, *PERTO), (34.6, *BAIXO))
    k.r['situacoes'] = [dict(acao='escolher a seta que faz o robô descer até o foguete', ilustracao='bloco-baixo-2')]
    k.fechar(ID + '4')


# ── Parte 5 ─────────────────────────────────────────────────────────────────────────────────
def programa(c, troca=None):
    """O programa inteiro. `troca`: quando a última seta passa de baixo para cima."""
    tres_blocos(c)
    c.parte('bloco-baixo', B_BAIXO, ate=troca)
    c.parte('bloco-som', B_SOM)
    if troca:
        c.parte('bloco-sobe', B_SOBE, de=troca)


def leva(c, pega, solta, de, para, dur):
    """O foguete vai com o dedo de uma casa para outra."""
    c.anel(*c.alvo(*de), .62, pega - .7, pega)
    c.peca('ator-foguete-vai', 'ator-foguete', *c.casa(*de), round(M['cena'][2] * c.e, 5), seca=True, mover=[mov(solta - dur, c.casa(*para), dur)])
    c.k.som(solta, 'madeira', .4)
    x, y = c.alvo(*para)
    return [(pega, *c.alvo(*de)), (solta, x, y, False, dur)]


def parte5():
    k = ClipeRobo(dict(id=DEDE, x=560, y=150, escala=1.12, de=46.2), dict(id=DEBINHA, x=1370, y=216, escala=1.08, de=46.2))
    k.oi(.62)
    c = k.cena(.62, 27.34).montar('do-seu-jeito', None)
    programa(c, 21.1)
    comeco, novo = c.centro('botao-comeco', .5, .55), (4, 0)
    c.anel(*c.centro('botao-comeco', .5, .5), .66, 4.8, 6.1)
    # As idas do robô: a chegada, a volta ao começo, o teste que para no lugar antigo e o teste que chega.
    c.anda([(.9, 4, 1, .3), (1.35, 4, 2, .36), (5.96, 0, 2, .3),
            (15.5, 0, 1, .16), *caminho(15.68, .16, *VAI[1:]), (16.34, 4, 2, .2),
            (20.0, 0, 2, .2), (21.58, 0, 1, .1), *caminho(21.68, .1, *VAI[1:]), (22.09, 4, 0, .15)], inicio=(3, 1))
    c.dedo([(5.9, *comeco), *leva(c, 7.45, 8.62, (4, 2), novo, .8)], 8.95, entra=5.0)
    c.dedo([c.rodar(15.44, False) + (True, .28)], 15.6, id='mao-teste', entra=15.09)
    c.anel(*c.alvo(4, 2), .62, 18.75, 20.0)
    c.dedo([*c.menu(20.54, 21.1, 'campo-seta-setas-baixo-3', 'menu-setas-baixo-3', 'item-setas-baixo-3-2-cima'), c.rodar(21.5, False) + (True, .34)], 21.65, id='mao-troca', entra=19.98)
    k.som(22.35, 'palma-do-jogo', .7)
    # O desafio extra só mostra onde o Pular mora.
    c.foco('gaveta', 'escolhida-mover', 23.6, 24.42)
    c.parte('gaveta-extra', 'gaveta-mover', de=24.42)
    c.foco('pular', (118, 272), 25.0)
    c.dedo([(24.42, *c.centro('escolhida-mover'))], 24.7, id='mao-extra', entra=23.7)
    c.corta((.62, *PERTO), (2.96, *PALCO), (7.0, *PERTO), (9.26, 400, 400, 700), (11.06, 'H'), (15.09, *PALCO), (16.86, 'H'), (18.44, *PERTO), (19.98, 400, 610, 760),
            (21.24, *PALCO), (23.0, 390, 330, 700))
    k.gesto('helena', 11.15, 'e-agora', .9)
    k.gesto('helena', 12.4, 'cara-curiosa', 2.5, junto=True)
    k.gesto('helena', 17.0, 'bracos-abertos', 1.3)

    c = k.cena(27.34, 29.0).montar('do-seu-jeito')
    programa(c)
    c.anda([])
    c.corta((27.34, 'H'))
    k.gesto('helena', 27.5, 'apresentar', 1.2)
    c = k.cena(29.0, 30.72)
    c.aula(29.76, 30.15)
    c.corta((29.0, *EXPANDIR))

    # O foguete da criança pode ir para qualquer casa: aqui ele vai para uma diferente da explicação.
    c = k.cena(30.72, 47.62).montar('do-seu-jeito', None)
    programa(c)
    c.anel(*c.centro('botao-comeco', .5, .5), .66, 30.9, 33.0)
    c.anda([(31.74, 0, 2, .3), (36.72, 0, 1, .24), *caminho(36.98, .24, *VAI[1:]), (37.96, 4, 2, .24), (40.3, 0, 2, .1), (40.52, 0, 1, .22), *caminho(40.76, .22, (0, 0), (1, 0), (2, 0), (3, 0))], inicio=(4, 2))
    leve = leva(c, 34.0, 35.3, (4, 2), (3, 0), .9)
    c.dedo([(31.66, *comeco)], 31.95)
    c.dedo([*leve, c.rodar(36.58)], 36.85, id='mao-leva')
    for i, (arte, onde) in enumerate((('ordem', UM), ('ordem-larga', DOIS), ('ordem', TRES))):
        c.foco(arte, onde, 38.55 + i * .57, 39.12 + i * .57)
    k.som(41.72, 'palma-do-jogo', .5)
    abre, confirma = 44.62, 46.9
    c.foco('enviar', 'botao-enviar', 43.2, abre)
    c.peca('escuro', 'robo-escurecer', *c.p(0, 0), c.e, abre, seca=True)
    c.parte('envio', 'envio', de=abre)
    c.foco('confirmar', 'botao-confirmar', 46.0, id='janela-foco')
    c.dedo([(44.5, *c.centro('botao-enviar', .6, .7)), (confirma, *c.centro('botao-confirmar', .6, .7))], 47.1, id='mao-envia')
    c.corta((30.72, *PALCO), (33.2, *PERTO), (35.9, *PALCO), (38.5, 370, 340, 620), (40.26, *PERTO), (43.2, 1130, 90, 560), (45.2, 683, 530, 800))

    # A janela fecha e a turma comemora de frente.
    c = k.cena(47.62, None, elenco=('helena', DEDE, DEBINHA))
    c.plano('conjunto', 'helena', atores=[('helena', 960, 78, 1.16)])
    for quem, em in (('helena', 48.0), (DEDE, 48.25), (DEBINHA, 48.45)):
        k.gesto(quem, em, 'comemorar', 1.5)
        k.gesto(quem, em, 'cara-feliz', 2.2)
    k.som(48.2, 'motivo-tres-notas', .35)
    k.r['situacoes'] = [dict(acao='mudar uma ordem e testar de novo', ilustracao='bloco-sobe-2')]
    k.fechar(ID + '5')


def gerar():
    import sys
    partes = sys.argv[1:] or '12345'
    for n in partes:
        globals()[f'parte{n}']()


if __name__ == '__main__':
    gerar()
