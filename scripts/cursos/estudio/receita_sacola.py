"""Receitas da Matemática 11 da Faísca (a caixa, o saco e a sacola do jogo).

    python scripts/cursos/estudio/receita_sacola.py

Escreve art/aulas/receitas/matematica-olimpica-faisca/video-11-{ideia,exemplo}.json. O Dedé, a mão, a caixa e o saco
têm uma posição só no quadro. Cada plano leva esse conjunto inteiro para outro lugar (`grupos`), e os brinquedos vão
junto. O braço que entra por cima fica entre o fundo e a frente do recipiente.
"""
from receita_trilha import Cena, Clipe, T, mais, salto

CX, CY = 620, 510          # canto da caixa
SX, SY, SE = 770, 455, .95  # canto e escala do saco
CARRO, BOLA = .72, .46
LUGAR = {'carro1': (664, 743), 'bola1': (850, 740), 'carro2': (955, 743), 'bola2': (1141, 740)}
NO_SACO = {'esfera1': (850, 706), 'esfera2': (962, 706), 'esfera3': (906, 611)}
MAO = (1044, 640)         # com a caixa, o braço descansa ao lado do corpo, escondido atrás dela
MAO_SACO = (1032, 512)
ALTO = (989, 432)
SOLTA = (1016, 438)       # o punho para inteiro acima da borda; o carrinho cai pela abertura
ALTO_SACO = (1187, 238)   # o braço esticado levanta a bola; o punho cobre a base dela
ORDEM = ['fundo', 'mesa', 'prateleira', 'dentro', 'carro', 'bola', 'esfera', 'braco', 'frente', 'mostra', 'sacola-dentro', 'ficha', 'sacola-frente', 'cesto', 'cartao', 'anel', 'sinal', 'balao', 'punho', 'mao']
ATRAS = ['fundo', 'mesa', 'mao', *(o for o in ORDEM if o not in ('fundo', 'mesa', 'mao'))]  # na caixa, a mão fica atrás
DENTRO = {'caixa': ('caixa-dentro', 'caixa-frente'), 'saco': ('saco-dentro', 'saco-frente')}


class CenaSacola(Cena):
    def __init__(self, *a):
        super().__init__(*a)
        self.grupo = {'caixa': [], 'saco': []}

    def por(self, onde, id, arte, x, y, escala, **k):
        self.grupo[onde].append(f'{id}-{self.n}')
        return self.peca(id, arte, x, y, escala, frente=True, **k)

    def recipiente(self, onde):
        if onde == 'caixa':
            self.comum('caixa-dentro', 'sacola-caixa-fundo', CX, CY)
            self.comum('caixa-frente', 'sacola-caixa-frente', CX, CY)
        else:
            self.comum('saco-dentro', 'sacola-saco-fundo', SX, SY, SE)
            self.comum('saco-frente', 'sacola-saco-frente', SX, SY, SE)

    def caixa(self, fora=(), pulsar=None, mover=None):
        """A caixa com os quatro brinquedos. `pulsar`: {brinquedo: [tempos]}."""
        self.recipiente('caixa')
        for nome, (x, y) in LUGAR.items():
            if nome in fora:
                continue
            carro = nome.startswith('carro')
            campos = {}
            if pulsar and nome in pulsar:
                campos['pulsar'] = pulsar[nome]
            if mover and nome in mover:
                x, y, passos = mover[nome]
                campos['mover'] = passos
            self.por('caixa', nome, ('sacola-carro-vermelho' if nome == 'carro1' else 'sacola-carro-verde') if carro else 'sacola-bola', x, y, CARRO if carro else BOLA, **campos)

    def saco(self, fora=(), mover=None):
        self.recipiente('saco')
        for nome, (x, y) in NO_SACO.items():
            if nome in fora:
                continue
            campos = {}
            if mover and nome in mover:
                x, y, passos = mover[nome]
                campos['mover'] = passos
            self.por('saco', nome, 'sacola-bola', x, y, .52, **campos)

    def quadro(self, plano, alvo, zoom=1, x=960, y=540, conjuntos=(), dede=None, braco=None, livres=(), **k):
        """`conjuntos`: (recipiente, escala, dx, dy). `dede`: o recipiente que ele segura. O Dedé e a mão vão junto."""
        self.plano(plano, alvo, zoom, x, y, **k)
        compor = self.planos[-1]['compor']
        for onde, e, dx, dy in conjuntos:
            ids = [*DENTRO[onde], *self.grupo[onde]] + (['dede-crianca', 'mao'] if dede == onde else [])
            if (e, dx, dy) != (1, 0, 0):
                compor.append(dict(ids=ids, dx=round(dx, 2), dy=round(dy, 2), escala=e))
        if braco:
            compor.append(dict(ids=[f'{braco}-{self.n}'], dx=0, dy=-900, escala=2))
        for ids, e, dx, dy in livres:
            compor.append(dict(ids=ids, dx=dx, dy=dy, escala=e))


class ClipeSacola(Clipe):
    ordem = ORDEM

    def cena(self, de, ate, antes=None, elenco=()):
        c = CenaSacola(self, len(self.cenas) + 1, de, ate, False, antes, elenco)
        self.cenas.append(c)
        c.comum('mesa', 'sacola-mesa', 0, 0, fundoIntegral=True)
        if 'dede-crianca' in elenco:
            c.usa.append('mao')
        return c

    def fechar(self, nome):
        self.comuns.append('mao')
        chave = lambda p: next(i for i, o in enumerate(self.ordem) if p['id'].startswith(o) or (o in ('dentro', 'frente') and p['id'].endswith('-' + o) and not p['id'].startswith('sacola')))
        self.r['pecas'].sort(key=chave)
        super().fechar(nome)


def tela(x, y):
    """Posição do braço na receita. A câmera o mostra no dobro do tamanho e 900 px acima."""
    return round(x / 2, 2), round((y + 900) / 2, 2)


BRACO = .45


def descer(em, x, y0, y1, dur):
    a, b = tela(x, y0), tela(x, y1)
    return dict(em=em, x=b[0], y=b[1], duracao=dur, arco=0)


def det(onde, esquerda, e, chao=884):
    """Leva o recipiente para a esquerda do quadro, em close, com o pé em `chao`."""
    x0, pe = (CX, CY + 360) if onde == 'caixa' else (SX, SY + 440 * SE)
    return onde, e, esquerda - x0 * e, chao - pe * e


def para_tela(g, x, y):
    return x * g[1] + g[2], y * g[1] + g[3]


# ── Parte 1 ─────────────────────────────────────────────────────────────────────────────────
def mao(k, x, y, mover=()):
    k.r['pecas'].append(dict(id='mao', arte='faisca-mat-sacola-mao', x=x, y=y, escala=1.5, entrada='fixa', frente=True,
                             pegada=dict(ator='dede-crianca', x=34, y=21), **(dict(mover=list(mover), ajustarAoRitmoDaFala=True) if mover else {})))


def cartao(c, nome, x=1240, y=470, k=1.25, de=None):
    return c.peca('cartao', f'sacola-cartao-{nome}', x, y, k, de=de, frente=True, **({'entrada': 'crescer'} if de else {}))


def sinal(c, tipo, x, y, de, k=1.5, id='sinal'):
    c.k.som(mais(de, .05), 'clique', .45)
    return c.peca(id, f'sacola-sinal-{tipo}', x, y, k, de=de, frente=True, entrada='crescer')


def ideia():
    k = ClipeSacola('faisca-mat-sacola-quarto', [dict(id='helena', x=430, y=96, escala=1.3), dict(id='dede-crianca', x=960, y=36, escala=1.5),
                                                 dict(id='zappy', x=1480, y=84, escala=1.12, de=T('e uma boneca', -.4), ate=T('olhe dentro da caixa', .25))])
    k.ordem = ATRAS
    k.r['dialogos'] = [dict(ator='zappy', fala='E uma boneca, pode sair?', tomada='fala-zappy-matematica-11')]

    a = T('agora ele vai', -.12)
    c = k.cena(None, a, elenco=['helena', 'dede-crianca'])
    chao = CY + 372
    mover = {}
    # Os brinquedos esperam na mesa, dos dois lados da caixa, e entram um por vez.
    for nome, x0, em in (('carro1', 440, T('guardou', .02)), ('carro2', 1312, T('carrinhos', .02)), ('bola1', 335, T('bolas nesta', -.06)), ('bola2', 1500, T('nesta caixa', 0))):
        x, y = LUGAR[nome]
        y0 = chao - (124 * CARRO if nome.startswith('carro') else 186 * BOLA)
        em = em if em['offset'] >= 0 else T('carrinhos e bolas', .74)
        mover[nome] = (x0, y0, salto(x0, y0, x, y, 330, em, .56))
        k.som(mais(em, .55), 'madeira', .5)
    c.caixa(mover=mover)
    g = ('caixa', .8, 1330 - 960 * .8, 872 - 870 * .8)
    c.quadro('conjunto', 'caixa-frente', conjuntos=[g], dede='caixa', atores=[('helena', 420, 96, 1.34)])
    k.gesto('helena', .3, 'apresentar', 2.1)

    b = T('pode sair um carrinho', -.12)
    c = k.cena(a, b, elenco=['dede-crianca'])
    c.caixa()
    c.quadro('medio', 'dede-crianca', 1.24, 960, 482, conjuntos=[('caixa', 1, 0, 0)], dede='caixa')
    k.gesto('dede-crianca', T('fechar os olhos', .3), 'piscar', 3.6)

    d = T('e uma boneca', -.1)
    c = k.cena(b, d)
    c.fundo('sacola-parede')
    c.caixa(pulsar={'carro1': [T('este carrinho', .2)], 'carro2': [T('este aqui', .24)]})
    g = det('caixa', 120, 1.32)
    cartao(c, 'carrinho')
    sinal(c, 'pode', 1530, 420, T('porque tem carrinho', .08))
    x1, y1 = para_tela(g, LUGAR['carro1'][0] + 86, LUGAR['carro1'][1])
    x2, _ = para_tela(g, LUGAR['carro2'][0] + 86, 0)
    alto, baixo = -900, y1 - 893 - 26
    p0 = tela(x1 - 90, alto)
    c.peca('braco', 'sacola-braco', *p0, BRACO, frente=True, mover=[
        descer(T('a mão dele pode', .1), x1 - 90, alto, baixo, .75), descer(T('ou este', .02), x2 - 90, baixo, baixo, .42),
        descer(T('aqui', .22), x2 - 90, baixo, alto, .42)])
    k.som(T('a mão dele pode', .2), 'tecido', .4)
    c.quadro('detalhe', 'caixa-frente', conjuntos=[g], braco='braco')

    e = T('não pode zappy', .02)
    c = k.cena(d, e, elenco=['zappy'])
    c.fundo('sacola-parede')
    c.caixa()
    cartao(c, 'boneca', 832, 556, 1.05)
    c.quadro('conjunto', 'zappy', conjuntos=[det('caixa', 90, 1.02)], atores=[('zappy', 1520, 170, 1.32)])

    f = T('olhe dentro da caixa', -.06)
    c = k.cena(e, f, antes=T('uma boneca', 0), elenco=['zappy', 'helena'])
    c.fundo('sacola-parede')
    c.quadro('medio', 'helena', 1.12, 960, 500, atores=[('helena', 640, 74, 1.62), ('zappy', 1400, 190, 1.25)])
    k.gesto('helena', T('zappy olhe', .05), 'apresentar', .85)

    h = T('vamos ver', -.1)
    c = k.cena(f, h)
    c.fundo('sacola-parede')
    c.caixa(pulsar={'carro1': [T('dentro da caixa', .1)], 'bola1': [T('da caixa não', .42)], 'carro2': [T('não tem nenhuma', .22)], 'bola2': [T('nenhuma boneca', .3)]})
    for i, em in enumerate([T('dentro da caixa', .1), T('da caixa não', .42), T('não tem nenhuma', .22), T('nenhuma boneca', .3)]):
        k.som(em, 'clique', .3)
    cartao(c, 'boneca')
    sinal(c, 'nao', 1530, 420, T('não está lá', .1))
    perto = [det('caixa', 120, 1.32)]
    c.quadro('detalhe', 'caixa-frente', 1.6, 600, 700, conjuntos=perto, ate=T('o que não está', -.1))
    c.quadro('comparacao', 'caixa-frente', conjuntos=perto, de=T('o que não está', -.1))

    j = T('ele tirou um', -.04)
    c = k.cena(h, j)
    c.fundo('sacola-parede')
    g = det('caixa', 480, 1.4, 896)
    x, y = LUGAR['carro2']
    x1, y1 = para_tela(g, x + 86, y)
    baixo = y1 - 893 + 30
    sobe = T('dedé ele tirou', .06)
    alvo = -900
    c.caixa(mover={'carro2': (x, y, [dict(em=sobe, x=x, y=round(y - (baixo + 760) / g[1], 2), duracao=.62, arco=0)])})
    p0 = tela(x1 - 100, alvo)
    c.peca('braco', 'sacola-braco-pega', *p0, BRACO, frente=True, mover=[
        descer(T('vamos ver', .04), x1 - 100, alvo, baixo, .72), descer(sobe, x1 - 100, baixo, -760, .62)])
    k.som(T('vamos ver', .1), 'tecido', .4)
    k.som(mais(sobe, .02), 'madeira', .4)
    c.quadro('detalhe', 'caixa-frente', conjuntos=[g], braco='braco')

    m = T('responda com', -.12)
    c = k.cena(j, m, elenco=['dede-crianca'])
    segura = (ALTO[0] - 128, ALTO[1] - 12)
    solta = T('depois guardou', .62)
    x, y = LUGAR['carro2']
    borda = (SOLTA[0] - 128, SOLTA[1] - 12)
    c.caixa(mover={'carro2': (*segura, [dict(em=solta, x=borda[0], y=borda[1], duracao=.42, arco=0),
                                        dict(em=mais(solta, .46), x=x, y=y, duracao=.3, arco=0)])})
    # O punho passa na frente do carrinho só enquanto o segura. O braço inteiro continua atrás da caixa.
    leva = dict(em=solta, x=SOLTA[0], y=SOLTA[1], duracao=.42, arco=0)
    c.peca('punho', 'sacola-mao', *ALTO, 1.5, ate=mais(solta, .8), frente=True, mover=[leva])
    k.som(mais(solta, .76), 'madeira', .6)
    k.som(T('um carrinho depois', .05), 'motivo-tres-notas', .3)
    c.quadro('medio', 'dede-crianca', 1.24, 960, 482, conjuntos=[('caixa', 1, 0, 0)], dede='caixa')
    k.gesto('dede-crianca', T('dedé ele tirou', .1), 'piscar', 1.5)
    k.gesto('dede-crianca', T('carrinho depois', .34), 'surpresa', .9)
    mao(k, *MAO, mover=[dict(em=T('dedé ele tirou', 0), x=ALTO[0], y=ALTO[1], duracao=.3, arco=0),
                        leva, dict(em=mais(solta, 1.02), x=MAO[0], y=MAO[1], duracao=.45, arco=0)])

    o = T('agora pode sair', -.1)
    c = k.cena(m, o, elenco=['helena'])
    c.quadro('medio', 'helena', 1.4, 960, 440, atores=[('helena', 960, 60, 1.5)])
    k.gesto('helena', T('responda com', .3), 'apresentar', 1.3)

    q = T('e se ele guardar', -.12)
    c = k.cena(o, q)
    c.fundo('sacola-parede')
    c.caixa(pulsar={'bola1': [T('tem bola na', .2)], 'bola2': [T('na caixa e se', .1)]})
    cartao(c, 'bola')
    sinal(c, 'pode', 1530, 420, T('pode sim tem', .12))
    c.quadro('detalhe', 'caixa-frente', conjuntos=[det('caixa', 120, 1.32)])

    c = k.cena(q, None, elenco=['dede-crianca'])
    c.fundo('sacola-parede')
    c.caixa()
    c.peca('balao', 'sacola-balao', 1040, 96, 1.06, T('ele guardar só', .1), entrada='crescer', frente=True)
    k.som(T('guardar só bolas', .1), 'clique', .4)
    c.quadro('proximo', 'dede-crianca', 1.04, 960, 520, conjuntos=[('caixa', 1.06, 590 - 960 * 1.06, 884 - 870 * 1.06)], dede='caixa')
    k.gesto('dede-crianca', T('e se ele guardar', .3), 'pensar', 1.6)

    k.r['situacoes'] = [dict(acao='Guardar carrinhos e bolas na caixa', ilustracao='carro1-1'), dict(acao='Procurar a boneca dentro da caixa', ilustracao='cartao-6'),
                        dict(acao='Tirar um brinquedo da caixa sem olhar', ilustracao='braco-7')]
    k.fechar('video-11-ideia')


# ── Parte 2 ─────────────────────────────────────────────────────────────────────────────────
JOGO = dict(sacola=(90, 146, 1.6), pode=(790, 432, 1.5), nao=(1340, 432, 1.5), estrela=(980, 90, .94), lua=(1346, 90, .94))
FICHA = [(66, 252), (186, 238), (124, 334)]


def jogo(c, entra=None, pulsar=None, prateleira=False):
    """As peças do primeiro desafio, no estado em que a atividade começa. `entra`: quando cada peça aparece."""
    x, y, e = JOGO['sacola']
    entra = entra or {}
    ids = []

    def solta(id, arte, px, py, k):
        c.peca(id, arte, px, py, k, de=entra.get(id), frente=True, **({'entrada': 'crescer'} if id in entra else {}))
        ids.append(id)

    if prateleira:
        solta('prateleira', 'sacola-prateleira', 733, 378, 1)
    c.peca('sacola-dentro', 'sacola-sacola-fundo', x, y, e, frente=True)
    for i, (fx, fy) in enumerate(FICHA):
        c.peca(f'ficha{i + 1}', 'sacola-ficha-estrela', x + fx * e, y + fy * e, 1.06 * e, frente=True, **({'pulsar': [pulsar[i]]} if pulsar else {}))
        ids.append(f'ficha{i + 1}')
    c.peca('sacola-frente', 'sacola-sacola-frente', x, y, e, frente=True)
    for nome in ('pode', 'nao'):
        solta('cesto-' + nome, 'sacola-cesto-' + nome, *JOGO[nome])
    for nome in ('estrela', 'lua'):
        solta('cartao-' + nome, 'sacola-cartao-' + nome, *JOGO[nome])
    return [f'{i}-{c.n}' for i in [*ids, 'sacola-dentro', 'sacola-frente']]


def exemplo():
    k = ClipeSacola('faisca-mat-sacola-quarto', [dict(id='helena', x=430, y=96, escala=1.3), dict(id='dede-crianca', x=960, y=36, escala=1.5)])
    k.r['dialogos'] = [dict(ator='dede-crianca', fala='Eu vou pegar uma coisa sem olhar!', tomada='fala-dede-matematica-11')]

    a = T('agora ele guardou', -.12)
    c = k.cena(None, a, elenco=['helena'])
    c.fundo('sacola-parede')
    c.caixa(pulsar={'carro1': [T('carrinho e bola', .16), T('sair um ou', .4)], 'bola2': [T('bola sem olhar', .14), T('sair o outro', .34)]})
    for em in (T('carrinho e bola', .16), T('bola sem olhar', .14), T('sair um ou', .4), T('sair o outro', .34)):
        k.som(em, 'clique', .3)
    c.quadro('medio', 'helena', conjuntos=[det('caixa', 850, 1.34, 890)], atores=[('helena', 400, 84, 1.7)])
    k.gesto('helena', .34, 'apresentar', 1.7)

    b = T('eu vou pegar', -.14)
    c = k.cena(a, b, elenco=['dede-crianca'])
    mover = {}
    for i, (nome, x0, em) in enumerate((('esfera1', 420, T('ele guardou', .3)), ('esfera2', 1360, T('guardou só', .36)), ('esfera3', 560, T('bolas num', 0)))):
        x, y = NO_SACO[nome]
        y0 = 872 - 186 * .52
        mover[nome] = (x0, y0, salto(x0, y0, x, y, 420, em, .56))
        k.som(mais(em, .55), 'tecido', .5)
    c.saco(mover=mover)
    c.quadro('conjunto', 'dede-crianca', 1.1, 960, 528, conjuntos=[('saco', 1, 0, 0)], dede='saco')

    d = T('o que vai sair', -.1)
    c = k.cena(b, d, elenco=['dede-crianca'])
    c.saco()
    c.quadro('proximo', 'dede-crianca', 1.6, 960, 400, conjuntos=[('saco', 1, 0, 0)], dede='saco')
    k.gesto('dede-crianca', T('sem olhar o', .1), 'piscar', 1.4)

    e = T('uma bola com certeza', .02)
    c = k.cena(d, e)
    c.fundo('sacola-parede')
    g = det('saco', 690, 1.42, 900)
    x1, _ = para_tela(g, SX + 200 * SE, 0)
    _, y1 = para_tela(g, 0, NO_SACO['esfera3'][1])
    p0 = tela(x1 - 90, -900)
    c.saco()
    c.peca('braco', 'sacola-braco', *p0, BRACO, frente=True, mover=[descer(T('o que vai sair', .08), x1 - 90, -900, y1 - 893 + 8, .8)])
    k.som(T('o que vai sair', .16), 'tecido', .4)
    c.quadro('detalhe', 'saco-frente', conjuntos=[g], braco='braco')

    f = T('se só tem bola', -.08)
    c = k.cena(e, f, antes=T('sair do saco', 0), elenco=['dede-crianca'])
    c.saco(fora=['esfera3'])
    c.por('saco', 'mostra', 'sacola-bola', ALTO_SACO[0] - 22, ALTO_SACO[1] - 76, .52)
    k.som(T('uma bola com certeza', .1), 'motivo-tres-notas', .3)
    c.quadro('medio', 'dede-crianca', 1.24, 960, 482, conjuntos=[('saco', 1, 0, 0)], dede='saco')
    k.gesto('dede-crianca', T('com certeza', .02), 'surpresa', .9)
    # A mão sobe com a bola enquanto o plano mostra só o saco.
    mao(k, *MAO_SACO, mover=[dict(em=T('o que vai sair', .1), x=ALTO_SACO[0], y=ALTO_SACO[1], duracao=.4, arco=0)])

    h = T('e na caixa misturada', -.12)
    c = k.cena(f, h)
    c.fundo('sacola-parede')
    c.saco(fora=['esfera3'])
    g = det('saco', 480, 1.38, 896)
    c.peca('esfera7', 'sacola-bola', 1150, 772 - 28, .52 * 1.38, frente=True)
    sinal(c, 'vai', 1118, 420, T('vai sair bola', .1), 2.1)
    c.quadro('detalhe', 'saco-frente', conjuntos=[g])

    i = T('agora olhe dentro', -.12)
    c = k.cena(h, i)
    c.fundo('sacola-parede')
    c.saco()
    c.caixa(pulsar={'bola1': [T('pode sair bola mas', .5)], 'bola2': [T('pode sair bola mas', .5)], 'carro1': [T('sair carrinho', .3)], 'carro2': [T('sair carrinho', .3)]})
    gs, gc = det('saco', 200, 1.1, 890), det('caixa', 900, 1.24, 890)
    c.peca('sinal-vai', 'sacola-sinal-vai', 325, 196, 1.7, frente=True)
    sinal(c, 'talvez', 1236, 196, T('talvez', .08), 1.7)
    k.som(T('pode sair bola mas', .5), 'clique', .3)
    k.som(T('sair carrinho', .3), 'clique', .3)
    c.quadro('comparacao', 'caixa-frente', conjuntos=[gs, gc])

    j = T('agora é a sua vez', .02)
    c = k.cena(i, j)
    c.fundo('sacola-palco')
    c.usa.remove('mesa')
    conta = [T('três estrelas', .16), T('estrelas este', .12), T('estrelas este', .56)]
    entra = {'cesto-pode': T('este cesto é', .06), 'cesto-nao': T('o cesto do xis', .04), 'cartao-estrela': T('qual destas', .04), 'cartao-lua': T('destas figuras', .06)}
    jogo(c, entra, conta)
    for em in (*conta, *(mais(t, .06) for t in entra.values())):
        k.som(em, 'clique', .35)
    c.quadro('detalhe', 'sacola-frente', 1.3, 739, 540, ate=T('este cesto é', -.12))
    c.quadro('conjunto', 'sacola-frente', de=T('este cesto é', -.12))

    c = k.cena(j, None, antes=T('qual destas figuras', 0), elenco=['helena'])
    c.fundo('sacola-parede')
    ids = jogo(c, prateleira=True)
    c.quadro('medio', 'helena', atores=[('helena', 320, 84, 1.75)], livres=[(ids, .64, 680, 312)])
    k.gesto('helena', T('agora é a sua vez', .4), 'apresentar', 1.2)
    k.gesto('helena', T('olhe dentro da sacola', .1), 'apresentar', 1.9)

    k.r['situacoes'] = [dict(acao='Guardar só bolas no saco', ilustracao='esfera1-2'), dict(acao='Comparar o saco só de bolas com a caixa misturada', ilustracao='carro1-7'),
                        dict(acao='Conhecer a sacola, os cartões e os cestos do jogo', ilustracao='cesto-pode-8')]
    k.fechar('video-11-exemplo')


if __name__ == '__main__':
    ideia()
    exemplo()
