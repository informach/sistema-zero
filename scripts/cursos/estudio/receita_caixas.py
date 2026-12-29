"""Receitas da Educação Financeira 4 da Faísca (a caixa de guardar e a caixa com cadeado).

    python scripts/cursos/estudio/receita_caixas.py

Escreve art/aulas/receitas/olitef-faisca-fundamentos/olitef-faisca-fundamentos-a04-{p01,p02}.json. A caixa é sempre montada em
camadas: fundo com a tampa levantada, fichas e frente. Fechada, a tampa entra por cima. As medidas vêm de arte_caixas.py,
as mesmas da atividade.
"""
from arte_caixas import CADEADO_EM, CALENDARIO_EM, FICHA, SOIS, VAGAS
from receita_barracas import ATORES, MEIO, disco, so
from receita_trilha import Cena, Clipe, T, mais, salto

ORDEM = ['fundo', 'carrinho', 'pipoca', 'pedido', 'mesa', 'opcao', 'bandeja', 'origem', 'calendario', 'dia', 'sol', 'caixa-fundo', 'ponto', 'ficha', 'caixa-frente', 'caixa-tampa', 'cadeado', 'anel', 'certo']
CAIXA = (694, 388, .95)                                # a caixa sozinha, no meio da mesa
DUAS = dict(a=(150, 342, 1.05), b=(1182, 342, 1.05))   # as duas, no quadro inteiro
PERTO = (638, 306, 1.15)                               # a do cadeado, sozinha
NA_PRACA = dict(a=(64, 408, .54), b=(392, 408, .54))   # em cima da mesinha
AO_LADO = dict(a=(760, 390, .95), b=(1330, 390, .95))  # ao lado de quem fala
ORIGEM = (1360, 850)                                   # a ficha na mesa, na frente da Debinha


class CenaCaixa(Cena):
    def mesa(self):
        self.comum('mesa', 'mesa-larga', 0, 0, fundoIntegral=True)

    def na_frente(self, id, arte, x, y, k=1, **campos):
        return self.peca(id, arte, x, y, round(k, 4), frente=True, **campos)

    def caixa(self, lugar, fichas=2, aberta=True, abre=None, fecha=None, q='', vagas=None, surge=None):
        """`fichas`: quantas estão dentro. `vagas`: o arranjo (a ficha que entra depois já tem o lugar dela)."""
        x, y, k = lugar
        inicio, fim = (abre, fecha) if aberta is False else (None, fecha)
        if aberta or abre:
            vida = {**(dict(de=inicio) if inicio else {}), **(dict(ate=fim) if fim else {}), 'seca': True}
            self.na_frente(f'caixa-fundo{q}', 'caixa-fundo', x, y, k, **vida)
            for i in range(fichas):
                v = VAGAS[vagas or fichas][i]
                self.na_frente(f'ficha{q}{i + 1}', 'ficha', *disco(x + k * v[0], y + k * v[1], k * FICHA / 166), k * FICHA / 166, **vida)
        self.na_frente(f'caixa-frente{q}', 'caixa-frente-lisa' if q == 'b' else 'caixa-frente', x, y, k)   # a b é a do cadeado
        if not aberta:
            self.na_frente(f'caixa-tampa{q}', 'caixa-tampa', x, y, k, **(dict(ate=abre) if abre else {}), seca=True)
        if fecha:
            self.na_frente(f'caixa-tampa-desce{q}', 'caixa-tampa', x, y, k, de=fecha, seca=True)
        for t in (abre, fecha):
            if t:
                self.k.som(t, 'madeira', .5)

    def tranca(self, lugar, q='b', cadeado=None, dias=None):
        x, y, k = lugar
        entra = lambda t: dict(de=t, entrada='crescer') if t else {}
        self.na_frente(f'calendario{q}', 'calendario', x + k * CALENDARIO_EM[0], y + k * CALENDARIO_EM[1], k, **entra(dias))
        for i, (a, b) in enumerate(SOIS):
            self.na_frente(f'sol{q}{i + 1}', 'sol-do-dia', x + k * (CALENDARIO_EM[0] + a - 60), y + k * (CALENDARIO_EM[1] + b - 60), k, **entra(mais(dias, .12 * (i + 1)) if dias else None))
        self.na_frente(f'cadeado{q}', 'cadeado', x + k * CADEADO_EM[0], y + k * CADEADO_EM[1], k, **entra(cadeado))
        if cadeado:
            self.k.som(mais(cadeado, .08), 'clique', .6)

    def acende(self, lugar, *tempos, q='b'):
        """Conta os dias: o quadro de cada sol fica amarelo e continua assim."""
        x, y, k = lugar
        for i, t in enumerate(tempos):
            a, b = SOIS[i]
            self.na_frente(f'dia{q}{i + 1}', 'dia-aceso', x + k * (CALENDARIO_EM[0] + a - 64), y + k * (CALENDARIO_EM[1] + b - 57), k, de=t, entrada='crescer')

    def pulsar(self, id, *tempos):
        next(p for p in self.k.r['pecas'] if p['id'] == f'{id}-{self.n}').setdefault('pulsar', []).extend(tempos)

    def entra_na_caixa(self, id, onde, lugar, vaga, em, dur, altura, some=None, **espera):
        """A ficha espera em `onde`, sobe e desce por trás da frente da caixa. `espera`: a entrada ou o pulso antes do salto."""
        x, y, k = lugar
        e = k * FICHA / 166
        a, b = disco(*onde, e), disco(x + k * vaga[0], y + k * vaga[1], e)
        self.na_frente(id, 'ficha', *a, e, ate=em, **(espera if 'entrada' in espera else {'seca': True, **espera}))
        self.na_frente(f'{id}-indo', 'ficha', *a, e, de=em, seca=True, mover=salto(*a, *b, altura, em, dur), **(dict(ate=some) if some else {}))
        self.k.som(mais(em, dur), 'clique', .5)


class ClipeCaixa(Clipe):
    pasta, prefixo = 'olitef-faisca-fundamentos', 'faisca-'

    def cena(self, de, ate, antes=None, elenco=()):
        c = CenaCaixa(self, len(self.cenas) + 1, de, ate, False, antes, elenco)
        self.cenas.append(c)
        return c

    def fechar(self, nome):
        proprios = ('caixa-', 'cadeado', 'calendario', 'sol-do-dia', 'dia-aceso', 'carrinho', 'quarto', 'mesa-', 'mesinha', 'ponto', 'pedido-', 'trilha-', 'anel-', 'cartao-', 'pracinha', 'certo')
        for p in self.r['pecas']:
            arte = p['arte'].removeprefix('faisca-')
            if arte.startswith(proprios):
                p['arte'] = 'faisca-fin-' + arte
        self.r['pecas'].sort(key=lambda p: max((len(o), i) for i, o in enumerate(ORDEM) if p['id'].startswith(o))[1])
        super().fechar(nome)


HELENA, DEBINHA = ('helena', 350, 40, 1.3), ('debinha-crianca', 1560, 70, 1.24)


# ── Parte 1 ─────────────────────────────────────────────────────────────────────────────────
def p01():
    k = ClipeCaixa('faisca-fin-quarto', [*(dict(a) for a in ATORES), dict(id='zappy', x=420, y=96, escala=1.1, de=T('quando abrir vai', -.4), ate=T('hum o que', .3))])
    k.r['dialogos'] = [dict(ator='zappy', fala='Quando abrir, vai ter mais fichas?', tomada='fala-zappy-financas-4-1')]
    perto = dict(zoom=1.55, x=960, y=640)

    a = T('vamos espiar', -.1)
    c = k.cena(None, a, elenco=['helena', 'debinha-crianca'])
    c.mesa()
    c.caixa(CAIXA, aberta=False)
    c.plano('conjunto', 'helena', atores=[HELENA, DEBINHA])
    k.gesto('helena', .3, 'aceno', 1.35)
    k.gesto('debinha-crianca', T('de guardar fichas', .1), 'comemorar', 1)

    b = T('agora ela fecha', -.12)
    c = k.cena(a, b)
    c.mesa()
    c.caixa(CAIXA, aberta=False, abre=T('espiar lá dentro', .25))
    c.pulsar('ficha1', T('uma duas tem', .05))
    c.pulsar('ficha2', T('duas tem duas', .05))
    c.plano('detalhe', 'caixa-frente', **perto)

    d = T('quando abrir vai', -.12)
    c = k.cena(b, d, elenco=['debinha-crianca'])
    noite = T('noite chega', .05)
    c.peca('fundo', 'quarto-noite', 0, 0, fundoIntegral=True, de=noite, seca=True)
    c.mesa()
    c.caixa(CAIXA, fecha=T('fecha a tampa', .5))
    c.plano('conjunto', 'debinha-crianca', atores=[('debinha-crianca', 1500, 70, 1.24)])
    k.som(noite, 'motivo-tres-notas', .25)

    def de_noite(c, **atores):
        c.peca('fundo', 'quarto-noite', 0, 0, fundoIntegral=True)
        c.mesa()
        c.caixa(CAIXA, aberta=False)

    e = T('hum o que', -.1)
    c = k.cena(d, e, elenco=['zappy'])
    de_noite(c)
    c.plano('conjunto', 'caixa-frente')

    f = T('vamos abrir a', .02)
    c = k.cena(e, f, elenco=['helena'])
    de_noite(c)
    c.plano('conjunto', 'helena', atores=[HELENA])

    g = T('a caixa guardou', -.1)
    c = k.cena(f, g, antes=T('que você acha', .35))
    c.mesa()
    c.caixa(CAIXA, aberta=False, abre=T('abrir a caixa', .3))
    c.pulsar('ficha1', T('uma duas continuam', .05))
    c.pulsar('ficha2', T('duas continuam duas', .05))
    c.plano('detalhe', 'caixa-frente', **perto)

    h = T('mas olha só', -.1)
    c = k.cena(g, h, elenco=['helena'])
    c.mesa()
    c.caixa(CAIXA)
    c.plano('medio', 'helena', 1.06, 906, 510, atores=[HELENA])
    k.gesto('helena', T('a caixa guardou', .1), 'apresentar', 1.3)

    # A terceira ficha tem o lugar dela desde o começo: as duas de antes não mudam de posição.
    x, y, e = CAIXA
    slot = VAGAS[3][2]
    alvo = (x + e * slot[0], y + e * slot[1])
    altura, dura = 330, 1.7
    curva = lambda u: (ORIGEM[0] + (alvo[0] - ORIGEM[0]) * u, ORIGEM[1] + (alvo[1] - ORIGEM[1]) * u - 4 * altura * u * (1 - u))

    def trajeto(c, em=None):
        c.na_frente('origem', 'trilha-lugar', ORIGEM[0] - 66, ORIGEM[1] - 66, 1.1, **(dict(de=mais(em, .1), entrada='crescer') if em else {}))
        for i in range(12):
            u = .1 + .07 * i
            a, b = curva(u)
            c.na_frente(f'ponto{i + 1}', 'ponto', a - 14, b - 14, **(dict(de=mais(em, dura * u + .12)) if em else {}))

    i = T('pronto agora a', -.1)
    c = k.cena(h, i, elenco=['debinha-crianca'])
    c.mesa()
    c.caixa(CAIXA, 2, vagas=3)
    chega, vai = T('trouxe mais uma', .1), T('ficha com o', .1)
    c.entra_na_caixa('ficha3', ORIGEM, CAIXA, slot, vai, dura, altura, de=chega, entrada='crescer')
    k.som(mais(chega, .1), 'clique', .45)
    trajeto(c, vai)
    c.plano('conjunto', 'debinha-crianca', atores=[DEBINHA])
    k.gesto('debinha-crianca', T('debinha trouxe mais', .1), 'comemorar', 1.1)

    j = T('de onde veio', -.1)
    c = k.cena(i, j)
    c.mesa()
    c.caixa(CAIXA, 3)
    for n, t in enumerate([.05, .3, .55]):
        c.pulsar(f'ficha{n + 1}', T('três fichas de', t))
    c.plano('detalhe', 'caixa-frente', **perto)

    m = T('ficha nova só', -.1)
    c = k.cena(j, m, elenco=['helena', 'debinha-crianca'])
    c.mesa()
    c.caixa(CAIXA, 3)
    trajeto(c)
    c.na_frente('anel', 'anel-ficha', ORIGEM[0] - 82, ORIGEM[1] - 82, de=T('veio da debinha', .25), entrada='crescer')
    k.som(T('veio da debinha', .3), 'clique', .5)
    c.plano('conjunto', 'helena', atores=[HELENA, DEBINHA])
    k.gesto('debinha-crianca', T('foi ela que', .1), 'comemorar', 1.1)

    o = T('olha a debinha fechou', -.1)
    c = k.cena(m, o, elenco=['helena'])
    c.mesa()
    c.caixa(CAIXA, 3)
    c.plano('medio', 'helena', 1.06, 906, 510, atores=[HELENA])
    k.gesto('helena', T('só entra na', .1), 'apresentar', 1.4)

    p = T('quantas fichas vão', -.1)
    c = k.cena(o, p)
    c.mesa()
    c.caixa(CAIXA, 3, fecha=T('fechou a tampa', .35))
    c.plano('detalhe', 'caixa-frente', **perto)

    c = k.cena(p, None, elenco=['helena'])
    c.mesa()
    c.caixa(CAIXA, aberta=False)
    c.plano('conjunto', 'helena', atores=[HELENA])
    k.gesto('helena', T('guarde o seu', .45), 'apresentar', 1.2)

    k.r['situacoes'] = [dict(acao='Guardar mais uma ficha na caixa', ilustracao='origem-8'), dict(acao='Fechar a tampa e dizer quantas fichas vão aparecer', ilustracao='caixa-frente-11')]
    k.fechar('olitef-faisca-fundamentos-a04-p01')


# ── Parte 2 ─────────────────────────────────────────────────────────────────────────────────
def p02():
    k = ClipeCaixa('faisca-fin-pracinha', [dict(a) for a in ATORES])
    k.r['dialogos'] = [dict(ator='debinha-crianca', fala='Eu quero uma pipoca hoje!', tomada='fala-debinha-financas-4-2')]

    a = T('mas será que', -.1)
    c = k.cena(None, a, elenco=['debinha-crianca'])
    c.peca('fundo', 'quarto', 0, 0, fundoIntegral=True)
    c.mesa()
    c.caixa(CAIXA, 3)
    c.plano('conjunto', 'debinha-crianca', atores=[('debinha-crianca', 1500, 70, 1.24)])
    k.gesto('debinha-crianca', T('ela guarda as', .1), 'comemorar', 1.1)

    b = T('olha só agora', -.1)
    so(k, a, b, 'helena')
    k.gesto('helena', T('mas será que', .2), 'pensar', 1.8)

    d = T('olhe os sóis', -.1)
    c = k.cena(b, d)
    c.mesa()
    junta = T('em cada uma', .75)
    for q, x, em in (('a', 880, T('guardou uma ficha', .2)), ('b', 1040, T('uma ficha em', .35))):
        lugar = DUAS[q]
        abre = T('caixa abre hoje', .4) if q == 'a' else None
        c.caixa(lugar, 0, q=q, fecha=junta)
        c.entra_na_caixa(f'ficha-guarda-{q}', (x, 846), lugar, VAGAS[1][0], em, .7, 400, some=junta)
        if abre:
            desce = next(p for p in k.r['pecas'] if p['id'] == f'caixa-tampa-desce{q}-{c.n}')
            desce['ate'] = abre
            x0, y0, e = lugar
            c.na_frente(f'caixa-fundo-outra{q}', 'caixa-fundo', x0, y0, e, de=abre, seca=True)
            s = e * FICHA / 166
            c.na_frente(f'ficha-outra{q}', 'ficha', *disco(x0 + e * 280, y0 + e * 236, s), s, de=abre, seca=True)
            k.som(abre, 'madeira', .5)
    c.tranca(DUAS['b'], cadeado=T('um cadeado ele', .1), dias=T('daqui a três', .1))
    corta = T('esta outra tem', -.08)
    c.plano('comparacao', 'caixa-frenteb', ate=corta)
    c.plano('detalhe', 'caixa-frenteb', 1.7, 1350, 640, de=corta)

    def tranca_de_perto(c, zoom=1.6, y=520):
        c.mesa()
        c.caixa(PERTO, aberta=False, q='b')
        c.tranca(PERTO)
        c.plano('detalhe', 'cadeadob', zoom, 960, y)

    e = T('e lá vem', -.1)
    c = k.cena(d, e)
    tranca_de_perto(c)
    conta = [T('um dois três', .05), T('dois três e', .05), T('três e lá', .05)]
    c.acende(PERTO, *conta)
    for t in conta:
        k.som(t, 'clique', .45)

    def praca(c, chega=None):
        """Mesinha com as duas caixas, o carrinho e a Debinha."""
        c.comum('mesa-pequena', 'mesinha', 60, 688)
        c.caixa(NA_PRACA['b'], aberta=False, q='b')
        c.tranca(NA_PRACA['b'])
        c.na_frente('carrinho', 'carrinho', 740, 178, .98, **(dict(entradaX=-1000, de=chega) if chega else {}))

    f = T('qual caixa ajuda', -.1)
    c = k.cena(e, f, elenco=['debinha-crianca'])
    praca(c, T('lá vem o', .05))
    c.caixa(NA_PRACA['a'], 1, q='a')
    k.som(T('lá vem o', .3), 'motivo-tres-notas', .3)
    c.plano('conjunto', 'debinha-crianca', atores=[('debinha-crianca', 1590, 90, 1.2)])
    k.gesto('debinha-crianca', T('o carrinho de', .1), 'surpresa', .9)

    def duas(c, onde):
        c.mesa()
        c.caixa(onde['a'], 1, q='a')
        c.caixa(onde['b'], aberta=False, q='b')
        c.tranca(onde['b'])

    g = T('a caixa que abre', .02)
    c = k.cena(f, g, elenco=['helena'])
    duas(c, AO_LADO)
    c.plano('conjunto', 'helena', atores=[('helena', 350, 40, 1.3)])

    h = T('e a outra caixa', -.1)
    c = k.cena(g, h, antes=T('hoje aponte', .3), elenco=['debinha-crianca'])
    praca(c)
    c.caixa(NA_PRACA['a'], 0, q='a')
    x, y, e = NA_PRACA['a']
    s = e * FICHA / 166
    vai = T('debinha pega a ficha', .3)
    p, q = disco(x + e * 280, y + e * 236, s), disco(880, 582, s)
    c.na_frente('ficha-paga', 'ficha', *p, s, mover=salto(*p, *q, 230, vai, .8))
    k.som(mais(vai, .8), 'clique', .55)
    pronta = T('compra a pipoca', .05)
    c.na_frente('pipoca', 'pipoca', 1120, 420, .98, de=pronta, entrada='crescer')
    k.som(mais(pronta, .1), 'motivo-tres-notas', .35)
    c.plano('conjunto', 'debinha-crianca', atores=[('debinha-crianca', 1590, 90, 1.2)])
    k.gesto('debinha-crianca', T('a pipoca e', .1), 'comemorar', .9)

    i = T('então antes de', -.1)
    c = k.cena(h, i)
    tranca_de_perto(c, y=560)
    c.pulsar('cadeadob', T('o cadeado ainda', .3))
    c.acende(PERTO, *(T('três sóis então', .05 + .2 * n) for n in range(3)))

    j = T('agora é a sua', -.1)
    so(k, i, j, 'helena')
    k.gesto('helena', T('quando eu vou', .1), 'pensar', 1.6)

    # Como na atividade: a ficha da Debinha de um lado, a caixa do outro e a marca de certo.
    jogo = (980, 300, 1.15)
    m = T('toque no cartão', -.1)
    c = k.cena(j, m)
    c.mesa()
    c.na_frente('bandeja', 'trilha-bandeja', 250, 600, 1.1)
    c.caixa(jogo, 2, vagas=3, q='j', fecha=T('vai fechar', .45))
    pula = T('guardar na caixa', .1)
    c.entra_na_caixa('ficha-nova', (250 + 231, 600 + 113), jogo, VAGAS[3][2], pula, .8, 330, some=T('vai fechar', .45), pulsar=[T('toque na ficha', .3)])
    c.na_frente('certo', 'certo', 726, 816, 1.2, de=T('toque na marca', .1), entrada='crescer')
    k.som(T('toque na marca', .15), 'clique', .5)
    c.plano('comparacao', 'caixa-frentej')

    n = T('depois a debinha', -.1)
    c = k.cena(m, n)
    c.mesa()
    c.caixa((736, 60, .8), aberta=False, q='j')
    for q in (2, 3, 4):
        t = T('toque no cartão', .05 + .18 * (q - 2))
        c.na_frente(f'opcao{q}', f'cartao-{q}', 60 + 610 * (q - 2), 600, 1.12, de=t, entrada='crescer')
        k.som(mais(t, .05), 'clique', .35)
    c.plano('comparacao', 'caixa-frentej')

    o = T('e quando os três', -.1)
    c = k.cena(n, o, elenco=['debinha-crianca'])
    duas(c, AO_LADO)
    c.na_frente('pedido', 'pedido-picole', 640, 60, .98, de=T('querer um picolé', .2), entrada='crescer')
    k.som(T('querer um picolé', .25), 'clique', .45)
    c.pulsar('cadeadob', T('o cadeado e os', .2))
    c.acende(AO_LADO['b'], *(T('os sóis pra', .1 + .15 * q) for q in range(3)))
    c.plano('conjunto', 'debinha-crianca', atores=[('debinha-crianca', 380, 90, 1.24)])

    p = T('você vai descobrir', -.1)
    c = k.cena(o, p)
    tranca_de_perto(c, y=560)
    c.acende(PERTO, *(T('três dias passarem', .05 + .28 * q) for q in range(3)))
    c.pulsar('cadeadob', T('com o cadeado', .2))

    c = k.cena(p, None, elenco=['helena'])
    c.mesa()
    c.caixa((1180, 388, .95), 2, vagas=3, q='j')
    c.na_frente('bandeja', 'trilha-bandeja', 740, 750, .8)
    s = .95 * FICHA / 166
    c.na_frente('ficha-espera', 'ficha', *disco(740 + 168, 750 + 82, s), s)
    c.plano('conjunto', 'helena', atores=[HELENA])

    k.r['situacoes'] = [dict(acao='Usar a ficha da caixa que abre hoje', ilustracao='carrinho-7'), dict(acao='Esperar os três dias da caixa com cadeado', ilustracao='cadeadob-8')]
    k.fechar('olitef-faisca-fundamentos-a04-p02')


if __name__ == '__main__':
    p01()
    p02()
