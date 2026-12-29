"""Receitas da Educação Financeira 3 da Faísca (as barracas do Sol e da Lua e a trilha da bola).

    python scripts/cursos/estudio/receita_barracas.py

Escreve art/aulas/receitas/olitef-faisca-fundamentos/olitef-faisca-fundamentos-a03-{p01,p02}.json. As barracas e a
trilha têm um desenho e uma posição só na receita. Cada plano leva o conjunto inteiro para outro lugar (`mudar`). As
medidas vêm de arte_barracas.py, as mesmas da atividade.
"""
from arte_barracas import BOLA, EMBLEMA, FICHA, FICHAS_Y, LAPIS, LAPIS_K, LUGARES, PLACA, PLACA_X, PLACA_Y
from receita_trilha import Cena, Clipe, T, mais, salto

ORDEM = ['fundo', 'cavalete', 'papel', 'caminho', 'lugar', 'chegada', 'barraca', 'emblema', 'placa', 'verso', 'vira', 'etiqueta', 'bola', 'bandeja', 'opcao',
         'mesinha', 'lapis', 'par', 'ficha', 'guardada', 'nova', 'anel', 'conta', 'certo']
K = .95
BASE = {'sol': (150, 116), 'lua': (1048, 116)}
TX, TY, TK = 510, 132, 1.7           # a trilha com a bandeja ao lado
BX, BY, BK = 28, 430, 1.1            # a bandeja
FT = 1.04                            # a ficha na trilha
NA_BANDEJA = [(BX + BK * 118, BY + BK * 103), (BX + BK * 302, BY + BK * 103)]


def centro(qual, i):
    x, y = BASE[qual]
    return x + K * (PLACA_X[qual] + PLACA[0] / 2), y + K * FICHAS_Y[i]


def no_lugar(i):
    x, y = LUGARES[i]
    return TX + TK * x, TY + TK * y


def disco(x, y, k):
    """Canto da ficha com o centro em (x, y)."""
    return x - 100 * k, y - 101 * k


class CenaFin(Cena):
    def __init__(self, *a):
        super().__init__(*a)
        self.grupo = {'sol': [], 'lua': [], 'trilha': []}

    def do(self, onde, id, arte, x, y, k, **campos):
        self.grupo[onde].append(id)
        self.comum(id, arte, x, y, round(k, 4), **campos)

    def cena_peca(self, onde, id, arte, x, y, k, **campos):
        self.grupo[onde].append(f'{id}-{self.n}')
        return self.peca(id, arte, x, y, round(k, 4), frente=True, **campos)

    def pulsar(self, id, *tempos):
        next(p for p in self.k.r['pecas'] if p['id'] == id).setdefault('pulsar', []).extend(tempos)

    def barraca(self, qual, lapis=True, placa='precos', surge=None, pares=False):
        """`placa`: precos, vazia, verso ou None (o plano desenha a sua)."""
        x, y = BASE[qual]
        em = lambda p: (x + K * p[0], y + K * p[1])
        self.do(qual, f'barraca-{qual}', f'barraca-{qual}', x, y, K)
        self.do(qual, f'emblema-{qual}', f'emblema-{qual}', *em((EMBLEMA[0] - 91.3, EMBLEMA[1] - 91.3)), K * .913)
        if lapis:
            self.do(qual, f'lapis-{qual}', 'lapis', *em(LAPIS[qual]), K * LAPIS_K)
        px, py = em((PLACA_X[qual], PLACA_Y))
        if placa == 'verso':
            self.do(qual, f'verso-{qual}', 'placa-verso', px, py, K)
        elif placa:
            self.do(qual, f'placa-{qual}', 'placa', px, py, K)
        if placa == 'precos':
            k = K * FICHA / 166
            for i in range(2 if qual == 'sol' else 3):
                t = surge[qual][i] if surge else None
                self.do(qual, f'ficha-{qual}{i + 1}', 'ficha', *disco(*centro(qual, i), k), k, **(dict(de=t, entrada='crescer') if t else {}))

    def barracas(self, **k):
        for qual in ('sol', 'lua'):
            self.barraca(qual, **k)
        self.alvo = 'barraca-sol'

    def virar(self, em):
        """As duas placas giram ao mesmo tempo e param no verso."""
        for qual, q in (('sol', 2), ('lua', 3)):
            x, y = BASE[qual][0] + K * PLACA_X[qual], BASE[qual][1] + K * PLACA_Y
            self.cena_peca(qual, f'placa-de-{qual}', f'placa-preco-{q}', x, y, K, ate=em, seca=True)
            for i in range(4):
                self.cena_peca(qual, f'vira{i + 1}-{qual}', f'placa-{qual}-{i + 1}', x, y, K, de=mais(em, .1 * i), ate=mais(em, .1 * (i + 1)), seca=True)
            self.cena_peca(qual, f'verso-de-{qual}', 'placa-verso', x, y, K, de=mais(em, .4), seca=True)
        self.k.som(em, 'madeira', .5)

    def trilha(self, guardadas=2, cavalete=False, surge=None, bola=True):
        if cavalete:
            self.comum('cavalete', 'trilha-cavalete', *CAVALETE)
        self.do('trilha', 'papel', 'trilha-papel', TX, TY, TK)
        s = surge or {}
        self.do('trilha', 'caminho', 'trilha-caminho', TX, TY, TK, **(dict(de=s['caminho'], tracarS=.8) if s else {}))
        for i in range(6):
            x, y = no_lugar(i)
            self.do('trilha', f'lugar{i + 1}', 'trilha-lugar', x - 60 * TK, y - 60 * TK, TK, **(dict(de=mais(s['lugares'], .13 * i), entrada='crescer') if s else {}))
        self.do('trilha', 'chegada', 'trilha-chegada', TX + TK * (BOLA[0] - 90), TY + TK * (BOLA[1] - 90), TK, **(dict(de=s['bola'], entrada='crescer') if s else {}))
        for i in range(guardadas):
            self.do('trilha', f'guardada{i + 1}', 'ficha', *disco(*no_lugar(i), FT), FT)
        self.alvo = 'papel'

    def bandeja(self):
        self.comum('bandeja', 'trilha-bandeja', BX, BY, BK)

    def quadro(self, plano, alvo=None, zoom=1, x=960, y=540, sol=None, lua=None, trilha=None, atores=(), **k):
        """`sol`, `lua` e `trilha`: (x, y, escala) do conjunto neste plano."""
        self.plano(plano, alvo or self.alvo, zoom, x, y, atores=atores, **k)
        for onde, lugar, (x0, y0, k0) in (('sol', sol, (*BASE['sol'], K)), ('lua', lua, (*BASE['lua'], K)), ('trilha', trilha, (TX, TY, TK))):
            if lugar:
                e = lugar[2] / k0
                self.planos[-1]['compor'].append(dict(ids=self.grupo[onde], dx=round(lugar[0] - x0 * e, 2), dy=round(lugar[1] - y0 * e, 2), escala=round(e, 4)))


class ClipeFin(Clipe):
    pasta, prefixo = 'olitef-faisca-fundamentos', 'faisca-'

    def cena(self, de, ate, antes=None, elenco=()):
        c = CenaFin(self, len(self.cenas) + 1, de, ate, False, antes, elenco)
        self.cenas.append(c)
        return c

    def fechar(self, nome):
        proprios = ('barraca-', 'emblema-', 'placa', 'trilha-', 'pracinha', 'mesa-cima', 'par-', 'anel-', 'cartao-', 'mesinha', 'certo')
        for p in self.r['pecas']:
            arte = p['arte'].removeprefix('faisca-')
            if arte.startswith(proprios):
                p['arte'] = 'faisca-fin-' + arte
        self.r['pecas'].sort(key=lambda p: next(i for i, o in enumerate(ORDEM) if p['id'].startswith(o)))
        super().fechar(nome)


ATORES = [dict(id='helena', x=430, y=40, escala=1.3), dict(id='debinha-crianca', x=960, y=60, escala=1.24)]
MEIO = dict(helena=('helena', 960, 40, 1.24), debinha=('debinha-crianca', 960, 60, 1.24))
AO_LADO = dict(sol=(800, 330, .7), lua=(1352, 330, .7))          # as barracas ao lado da Helena
CAVALETE = (880, 176, 1.16)                                      # a trilha no cavalete


def so(k, de, ate, quem, plano='medio', zoom=1.12, y=500, antes=None):
    c = k.cena(de, ate, antes=antes, elenco=['helena' if quem == 'helena' else 'debinha-crianca'])
    c.plano(plano, MEIO[quem][0], zoom, 960, y, atores=[MEIO[quem]])
    return c


def compra(c, k, paga=None, leva=None):
    """Debinha atrás da mesinha dela, ao lado da barraca do Sol. As fichas vão para o balcão e o lápis vem para a mesa."""
    c.barraca('sol', lapis=False)
    c.comum('mesinha', 'mesinha', 1210, 690, 1)
    fim = (1212, 390)
    if leva:
        x, y = 210 + LAPIS['sol'][0], 70 + LAPIS['sol'][1]
        c.peca('lapis', 'lapis', x, y, LAPIS_K, frente=True, ate=leva, seca=True)
        c.peca('lapis-indo', 'lapis', x, y, LAPIS_K, frente=True, de=leva, seca=True, mover=salto(x, y, *fim, 90, leva, .6))
        for i, t in enumerate(paga):
            a, b = disco(1262 + 116 * i, 642, .6), disco(560 + 120 * i, 706, .6)
            c.peca(f'ficha-paga{i + 1}', 'ficha', *a, .6, frente=True, mover=salto(*a, *b, 160, t, .5))
            k.som(mais(t, .5), 'clique', .5)
        k.som(mais(leva, .6), 'madeira', .4)
    else:
        c.peca('lapis', 'lapis', *fim, LAPIS_K, frente=True)
    c.quadro('proximo', 'barraca-sol', sol=(210, 70, 1), atores=[('debinha-crianca', 1660, 80, 1.24)])


# ── Parte 1 ─────────────────────────────────────────────────────────────────────────────────
def p01():
    k = ClipeFin('faisca-fin-pracinha', [dict(a) for a in ATORES])

    a = T('olha só tem', -.08)
    c = k.cena(None, a, elenco=['helena', 'debinha-crianca'])
    c.plano('medio', 'helena', 1.06, 960, 540, atores=[('helena', 620, 40, 1.26), ('debinha-crianca', 1310, 120, 1.14)])
    k.gesto('helena', .3, 'aceno', 1.35)
    k.gesto('debinha-crianca', T('comprar um lápis', .1), 'comemorar', 1.1)

    b = T('olhe bem os', -.1)
    c = k.cena(a, b, elenco=['debinha-crianca'])
    c.barracas(placa='vazia')
    c.pulsar('emblema-sol', T('a barraca do sol', .7))
    c.pulsar('emblema-lua', T('a barraca da lua', .6))
    c.quadro('conjunto', sol=(36, 250, .79), lua=(1284, 250, .79), atores=[('debinha-crianca', 960, 150, 1.12)])

    d = T('então o que', -.1)
    c = k.cena(b, d)
    c.peca('fundo', 'mesa-cima', 0, 0, fundoIntegral=True, frente=True)
    for qual, x, lado in (('sol', 390, -700), ('lua', 1130, 1950)):
        c.peca(f'emblema-de-{qual}', f'emblema-{qual}', x - 90, 90, 1.1, frente=True)
        c.peca(f'lapis-de-{qual}', 'lapis', x, 230, 3.2, frente=True, de=mais(b, .1), entradaX=lado)
    c.plano('comparacao', 'fundo')
    k.som(T('são iguaizinhos', .2), 'motivo-tres-notas', .3)

    e = T('a debinha quer', -.08)
    c = so(k, d, e, 'helena')
    k.gesto('helena', T('então o que', .3), 'pensar', 1.8)
    k.gesto('helena', T('o preço a', .05), 'apresentar', 1)
    f = T('na barraca do sol o', -.1)
    so(k, e, f, 'debinha')

    g = T('quer ver um', -.1)
    surge = {'sol': [T('custa duas fichas', .36), T('custa duas fichas', .66)], 'lua': [T('custa três quer', .3), T('custa três quer', .52), T('custa três quer', .74)]}
    c = k.cena(f, g)
    c.barracas(surge=surge)
    for t in surge['sol'] + surge['lua']:
        k.som(mais(t, .1), 'clique', .4)
    c.quadro('comparacao')

    h = T('uma ficha do sol', -.12)
    c = k.cena(g, h, elenco=['helena'])
    c.barracas()
    c.quadro('conjunto', 'helena', atores=[('helena', 420, 60, 1.3)], **AO_LADO)
    k.gesto('helena', T('vamos fazer pares', .1), 'apresentar', 1.1)

    pares = [T('um par agora', -.02), T('dois pares sobrou', 0)]
    brilha = {'ficha-sol1': T('uma ficha do sol', .3), 'ficha-lua1': T('uma ficha da lua', .3), 'ficha-sol2': T('mais uma de', .5), 'ficha-lua2': T('mais uma de', 1.0)}

    def ligadas(c):
        c.barracas()
        for i, t in enumerate(pares):
            x, y = centro('sol', i)
            c.comum(f'par{i + 1}', f'par-{i + 1}', x + 50, y - 30, 1, de=t, tracarS=.4)

    i = T('sobrou uma ficha', -.1)
    c = k.cena(h, i)
    ligadas(c)
    for id, t in brilha.items():
        c.pulsar(id, t)
    for t in pares:
        k.som(mais(t, .1), 'clique', .5)
    c.quadro('detalhe', 'placa-sol', 1.45, 960, 500)

    j = T('ficou do lado da', .02)
    c = k.cena(i, j)
    ligadas(c)
    c.quadro('comparacao')

    m = T('então no sol', -.1)
    c = k.cena(j, m, antes=T('ficou aponte', .9))
    ligadas(c)
    x, y = centro('lua', 2)
    c.peca('anel', 'anel-ficha', x - 82, y - 82, 1, de=T('ficou do lado da', .3), frente=True, entrada='crescer')
    k.som(T('ficou do lado da', .35), 'clique', .5)
    c.quadro('comparacao', ate=T('a lua pede', -.1))
    c.quadro('detalhe', 'placa-lua', 1.5, 1120, 500, de=T('a lua pede', -.1))

    n = T('mas espera aí', -.1)
    c = k.cena(m, n, elenco=['debinha-crianca'])
    compra(c, k, [T('paga duas fichas', .15), T('paga duas fichas', .55)], T('e leva o', .1))
    k.gesto('debinha-crianca', T('leva o lápis', .5), 'comemorar', .9)

    o = T('as placas começaram', -.1)
    c = so(k, n, o, 'helena')
    k.gesto('helena', T('mas espera aí', .1), 'surpresa', 1.2)

    q = T('será que a barraca', -.1)
    c = k.cena(o, q)
    c.barracas(placa=None)
    c.virar(T('começaram a virar', .3))
    c.quadro('comparacao')

    c = k.cena(q, None, elenco=['helena'])
    c.barracas(placa='verso')
    c.pulsar('verso-sol', T('olhar os preços', .3))
    c.pulsar('verso-lua', T('olhar os preços', .3))
    c.quadro('medio', 'helena', atores=[('helena', 420, 60, 1.3)], **AO_LADO)
    k.gesto('helena', T('guarde o seu', .45), 'apresentar', 1.2)

    k.r['situacoes'] = [dict(acao='Fazer pares com as fichas dos dois preços', ilustracao='par1'), dict(acao='Comprar o lápis na barraca que pede menos', ilustracao='barraca-sol')]
    k.fechar('olitef-faisca-fundamentos-a03-p01')


# ── Parte 2 ─────────────────────────────────────────────────────────────────────────────────
def p02():
    k = ClipeFin('faisca-fin-pracinha', [*(dict(a) for a in ATORES), dict(id='zappy', x=430, y=170, escala=1.1, de=T('já dá pra', -.5), ate=T('boa pergunta zappy', .3))])
    k.r['dialogos'] = [dict(ator='zappy', fala='Já dá pra levar a bola?', tomada='fala-zappy-financas-3-1')]

    a = T('mas e quando', -.12)
    c = k.cena(None, a, elenco=['debinha-crianca'])
    compra(c, k)
    c.pulsar('emblema-sol', T('barraca que pedia', .1))
    k.gesto('debinha-crianca', T('a debinha comprou', .2), 'comemorar', 1.3)

    b = T('olha só essa', -.1)
    so(k, a, b, 'helena')
    k.gesto('helena', T('ainda não dão', .1), 'apresentar', 1.3)

    d = T('então ela teve', -.1)
    c = k.cena(b, d, elenco=['debinha-crianca'])
    c.peca('bola', 'trilha-chegada', 1060, 60, 2.6, frente=True)
    c.peca('etiqueta', 'trilha-etiqueta', 1014, 556, 1.3, frente=True, de=T('ela custa seis', .1), entrada='crescer')
    k.som(T('ela custa seis', .15), 'clique', .4)
    c.peca('bandeja-dela', 'trilha-bandeja', 330, 720, .96, frente=True, de=T('a debinha só tem', .05), entrada='crescer')
    for i in range(2):
        t = T('tem duas então', .1 + .3 * i)
        c.peca(f'ficha{i + 1}', 'ficha', *disco(330 + .96 * (118 + 184 * i), 720 + .96 * 103, .86), .86, frente=True, de=t, entrada='crescer')
        k.som(mais(t, .1), 'clique', .4)
    c.quadro('proximo', 'debinha-crianca', atores=[('debinha-crianca', 530, 60, 1.24)])
    k.gesto('debinha-crianca', T('a debinha adorou', .2), 'comemorar', 1.2)

    e = T('desenhou uma trilha', -.1)
    so(k, d, e, 'debinha')
    k.gesto('debinha-crianca', T('teve uma ideia', .1), 'surpresa', 1.1)

    f = T('já dá pra', -.1)
    c = k.cena(e, f)
    c.comum('fundo-mesa', 'mesa-cima', 0, 0, fundoIntegral=True)
    surge = {'caminho': T('desenhou uma trilha', .15), 'lugares': T('com seis lugares', .1), 'bola': T('a bola no', .05)}
    c.trilha(0, surge=surge)
    for i in range(6):
        k.som(mais(surge['lugares'], .13 * i + .05), 'clique', .3)
    k.som(mais(surge['bola'], .1), 'motivo-tres-notas', .3)
    c.bandeja()
    for i in range(2):
        # A da direita sai primeiro, para nenhuma passar por cima da outra.
        x, y = disco(*NA_BANDEJA[1 - i], FT)
        vai = T('as duas fichas que', .3 + .75 * i)
        c.peca(f'ficha{i + 1}', 'ficha', x, y, FT, frente=True, mover=salto(x, y, *disco(*no_lugar(i), FT), 60, vai, .6))
        k.som(mais(vai, .6), 'madeira', .45)
    c.pulsar('lugar1', T('ocupa um lugar', .3))
    c.quadro('superior')

    g = T('boa pergunta zappy', -.08)
    c = k.cena(f, g, elenco=['zappy'])
    c.trilha(cavalete=True)
    c.quadro('conjunto', 'papel', trilha=CAVALETE)
    h = T('olhe a trilha', -.12)
    c = k.cena(g, h, elenco=['helena'])
    c.trilha(cavalete=True)
    c.quadro('conjunto', 'helena', trilha=CAVALETE, atores=[('helena', 440, 60, 1.3)])

    def perto(c):
        c.comum('fundo-mesa', 'mesa-cima', 0, 0, fundoIntegral=True)
        c.trilha()

    i = T('ainda não a', .02)
    c = k.cena(h, i)
    perto(c)
    c.quadro('superior', trilha=(200, 84, 1.9))

    j = T('quantos lugares ainda', -.1)
    c = k.cena(i, j, antes=T('olhe a trilha', .7), elenco=['helena'])
    c.trilha(cavalete=True)
    c.quadro('conjunto', 'helena', trilha=CAVALETE, atores=[('helena', 440, 60, 1.3)])

    m = T('ela vai guardando', -.1)
    c = k.cena(j, m)
    perto(c)
    for n, t in enumerate([T('um dois três', .04), T('dois três', .04), T('três quatro', .04), T('quatro faltam', .04)]):
        x, y = no_lugar(n + 2)
        c.cena_peca('trilha', f'conta{n + 1}', f'trilha-conta-{n + 1}', x - 72 * TK, y - 72 * TK, TK, de=t, entrada='crescer')
        k.som(mais(t, .05), 'clique', .5)
    conta = f'conta1-{c.n}'
    c.quadro('superior', trilha=(200, 84, 1.9))

    n = T('e olha o', -.1)
    c = k.cena(m, n, elenco=['debinha-crianca'])
    c.trilha(cavalete=True)
    c.pulsar('chegada', T('deixa a bola', .5))
    c.quadro('conjunto', 'debinha-crianca', trilha=CAVALETE, atores=[('debinha-crianca', 440, 90, 1.24)])
    k.gesto('debinha-crianca', T('a bola mais', .1), 'comemorar', 1.1)

    def com_novas(c, de=None):
        perto(c)
        c.bandeja()
        for q in range(2):
            c.comum(f'nova{q + 1}', 'ficha', *disco(*NA_BANDEJA[q], FT), FT, **(dict(de=mais(de, .3 * q), entrada='crescer') if de else {}))
        c.quadro('superior')

    o = T('agora é a sua', -.1)
    c = k.cena(n, o)
    chegam = T('mais duas fichas', .1)
    com_novas(c, chegam)
    for q in range(2):
        k.som(mais(chegam, .3 * q + .1), 'clique', .5)

    q = T('toque na que', -.1)
    c = k.cena(o, q, elenco=['helena'])
    c.barracas()
    c.quadro('conjunto', 'helena', atores=[('helena', 420, 60, 1.3)], **AO_LADO)
    k.gesto('helena', T('é a sua vez', .1), 'apresentar', 1.2)
    r = T('quando as placas', -.1)
    c = k.cena(q, r)
    c.barracas()
    c.quadro('comparacao')
    s = T('depois ajude a', -.12)
    c = k.cena(r, s)
    c.barracas(placa=None)
    c.virar(T('virarem olhe', .1))
    c.quadro('comparacao')

    u = T('conte só os', -.1)
    c = k.cena(s, u)
    com_novas(c)
    c.pulsar('nova1', T('toque numa depois', .3))
    c.pulsar('nova2', T('depois na outra', .5))
    for t in (T('toque numa depois', .3), T('depois na outra', .5)):
        k.som(t, 'clique', .4)
    c.peca('certo', 'certo', 103, 720, 1.5, frente=True, de=T('toque na marca', .1), entrada='crescer')
    k.som(T('toque na marca', .15), 'clique', .5)

    v = T('toque no cartão', -.1)
    c = k.cena(u, v, elenco=['helena'])
    c.plano('medio', 'helena', 1.12, 960, 500, atores=[MEIO['helena']])
    k.gesto('helena', T('os lugares que', .1), 'apresentar', 1.4)
    w = T('vamos começar pelas', -.1)
    c = k.cena(v, w)
    c.comum('fundo-mesa', 'mesa-cima', 0, 0, fundoIntegral=True)
    for q in (2, 3, 4):
        c.peca(f'opcao{q}', f'cartao-{q}', 60 + 610 * (q - 2), 380, 1.12, frente=True, de=T('toque no cartão', .05 + .18 * (q - 2)), entrada='crescer')
        k.som(T('toque no cartão', .1 + .18 * (q - 2)), 'clique', .35)
    c.plano('comparacao', 'fundo-mesa')

    c = k.cena(w, None, elenco=['helena'])
    c.barracas()
    c.quadro('medio', 'helena', atores=[('helena', 420, 60, 1.3)], **AO_LADO)

    k.r['situacoes'] = [dict(acao='Guardar cada ficha num lugar da trilha', ilustracao='guardada1'), dict(acao='Contar os lugares vazios até a bola', ilustracao=conta)]
    k.fechar('olitef-faisca-fundamentos-a03-p02')


if __name__ == '__main__':
    p01()
    p02()
