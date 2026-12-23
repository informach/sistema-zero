"""Receitas da Matemática 12 da Faísca (carrinhos, bonecas e os pares).

    python scripts/cursos/estudio/receita_pares.py

Escreve art/aulas/receitas/matematica-olimpica-faisca/video-12-{ideia,exemplo}.json. O tapetinho tem um desenho só: na
mesa ele aparece com .6 do tamanho, e nos closes cobre o quadro. As posições vêm de arte_pares.py.
"""
from arte_pares import ARRANJO, BAIXO, BONECA, CARRO, CARROS, CIMA, CLOSE, CORES, MESA
from receita_trilha import Cena, Clipe, T, mais, salto

ORDEM = ['fundo', 'mesa', 'painel', 'seta', 'carro', 'boneca', 'linha', 'cartao', 'flor', 'borboleta']
NOMES = ('fila', 'roda', 'espalhadas', 'montinho')


class CenaPares(Cena):
    """Os planos parados dividem as mesmas peças (`-mesa` ou `-close`): a cena do EdiSVG aceita até 2.000 objetos.
    Só o que anda, pula ou é traçado tem peça própria no plano."""

    def tapetinho(self, lugar, pares=False, conta=None, pulsar=None, arranjo='fila', chega=None, pula=None, bonecas=True, surge=None):
        """`conta`: quando cada linha é traçada. `pulsar`: {'carro2': tempo}. `chega`: quando cada carrinho entra andando.
        `pula`: [(arranjo, tempo)] para as bonecas. `surge`: quando elas aparecem, uma por uma."""
        ox, oy, e = MESA if lugar == 'mesa' else CLOSE
        pulsar = pulsar or {}

        def comum(id, arte, x, y, k):
            nome = f'{id}-{lugar}'
            self.comum(nome, arte, x, y, round(k, 4))
            if id in pulsar:
                peca = next(p for p in self.k.r['pecas'] if p['id'] == nome)
                peca.setdefault('pulsar', []).append(pulsar[id])

        k = CARRO * e
        for i, (cx, cy) in enumerate(CARROS):
            id, arte, x, y = f'carro{i + 1}', f'carro-{CORES[i]}', ox + cx * e - 120 * k, oy + cy * e - 62 * k
            if chega:
                self.peca(id, arte, x, y, round(k, 4), frente=True, de=chega[i], entradaX=-330)
            else:
                comum(id, arte, x, y, k)
        k = BONECA * e
        canto = lambda p: (ox + p[0] * e - 110 * k, oy + p[1] * e - 141 * k)
        for i in range(4 if bonecas else 0):
            id, (x, y) = f'boneca{i + 1}', canto(ARRANJO[arranjo][i])
            passos = []
            for nome, em in pula or []:
                x1, y1 = canto(ARRANJO[nome][i])
                x0, y0 = (passos[-1]['x'], passos[-1]['y']) if passos else (x, y)
                passos += salto(x0, y0, x1, y1, 36 * e, mais(em, .16 * i), .5)
            if surge:
                self.peca(id, 'pares-boneca', x, y, round(k, 4), frente=True, de=mais(surge, .3 * i), entrada='crescer')
            elif passos or arranjo != 'fila':
                self.peca(id, 'pares-boneca', x, y, round(k, 4), frente=True, **({'mover': passos} if passos else {'pulsar': [pulsar[id]]} if id in pulsar else {}))
            else:
                comum(id, 'pares-boneca', x, y, k)
        for i in range(4):
            if conta:
                self.peca(f'linha{i + 1}', f'pares-linha-{i + 1}', ox, oy, e, frente=True, de=conta[i], tracarS=.34)
            elif pares:
                comum(f'linha{i + 1}', f'pares-linha-{i + 1}', ox, oy, e)

    def close(self, **k):
        self.comum('fundo-close', 'pares-close', 0, 0, fundoIntegral=True)
        self.tapetinho('close', **k)
        self.alvo = 'fundo-close'

    def na_mesa(self, **k):
        self.comum('mesa', 'pares-mesa', 0, 0, fundoIntegral=True)
        self.tapetinho('mesa', **k)
        self.alvo = 'boneca2-mesa' if k.get('bonecas', True) and k.get('arranjo', 'fila') == 'fila' else 'mesa'

    def parede(self):
        self.comum('fundo-parede', 'pares-parede', 0, 0, fundoIntegral=True)

    def fundo(self, arte):
        return self.peca('fundo', arte, 0, 0, fundoIntegral=True, frente=True)


class ClipePares(Clipe):
    def cena(self, de, ate, antes=None, elenco=()):
        c = CenaPares(self, len(self.cenas) + 1, de, ate, False, antes, elenco)
        self.cenas.append(c)
        return c

    def fechar(self, nome):
        self.r['pecas'].sort(key=lambda p: next(i for i, o in enumerate(ORDEM) if p['id'].startswith(o)))
        super().fechar(nome)


ATORES = [dict(id='helena', x=960, y=56, escala=1.2), dict(id='dede-crianca', x=560, y=70, escala=1.2), dict(id='debinha-crianca', x=1360, y=70, escala=1.2)]


# ── Parte 1 ─────────────────────────────────────────────────────────────────────────────────
def ideia():
    k = ClipePares('faisca-mat-pares-sala', [dict(a) for a in ATORES])
    k.r['dialogos'] = [dict(ator='dede-crianca', fala='Olha, tem mais carrinhos!', tomada='fala-dede-matematica-12')]

    a = T('a debinha pôs', -.1)
    c = k.cena(None, a, elenco=['dede-crianca', 'debinha-crianca'])
    chega = [.4, T('pôs os carrinhos', .05), T('carrinhos bem', .05), T('separados numa', .05)]
    # O da direita vai primeiro, para ninguém passar por cima do outro.
    c.na_mesa(chega=chega[::-1], bonecas=False)
    for i in range(4):
        k.som(mais(chega[i], .85), 'clique', .35)
    c.plano('conjunto', c.alvo)
    k.gesto('dede-crianca', T('fila comprida', .1), 'comemorar', 1.3)

    b = T('olha tem mais', -.1)
    c = k.cena(a, b)
    c.close(surge=T('debinha pôs', .1))
    for i in range(4):
        k.som(T('debinha pôs', .1 + .3 * i + .1), 'clique', .35)
    c.plano('superior', c.alvo)

    d = T('será tem mais', .02)
    c = k.cena(b, d, elenco=['dede-crianca'])
    c.na_mesa()
    c.plano('proximo', 'dede-crianca', 1.16, 960, 520, atores=[('dede-crianca', 960, 44, 1.42)])

    e = T('vamos descobrir', .02)
    c = k.cena(d, e)
    c.close()
    c.plano('detalhe', c.alvo)

    f = T('um par dois', -.12)
    c = k.cena(e, f, antes=T('carrinhos do que bonecas', 0), elenco=['helena', 'dede-crianca', 'debinha-crianca'])
    c.na_mesa()
    c.plano('conjunto', c.alvo, 1.04, 960, 552, atores=[('helena', 960, 40, 1.24), ('dede-crianca', 420, 120, 1.08), ('debinha-crianca', 1500, 120, 1.08)])
    k.gesto('helena', T('vamos descobrir', .3), 'apresentar', 1.6)

    g = T('ninguém tem uma', .02)
    c = k.cena(f, g)
    conta = [T('um par dois', .02), T('dois pares três', .02), T('três pares quatro', .02), T('quatro pares sobrou', .02)]
    c.close(conta=conta)
    for t in conta:
        k.som(mais(t, .1), 'clique', .5)
    c.plano('detalhe', c.alvo)

    h = T('a fila dos carrinhos', -.1)
    c = k.cena(g, h, antes=T('sobrou alguém sem', 0), elenco=['dede-crianca', 'debinha-crianca'])
    c.na_mesa(pares=True)
    c.plano('conjunto', c.alvo, 1.04, 960, 552)
    k.som(T('ninguém tem uma', .1), 'motivo-tres-notas', .3)
    k.gesto('dede-crianca', T('ninguém tem uma', .3), 'comemorar', 1.5)
    k.gesto('debinha-crianca', T('é o mesmo tanto', 0), 'comemorar', 1.3)

    i = T('agora mostre você', -.1)
    c = k.cena(h, i)
    c.close(pares=True)
    for n, t in enumerate([T('eles estão longe', .1), T('estão longe um', .3), T('longe um do', .34)]):
        meio = (CARROS[n][0] + CARROS[n + 1][0]) / 2
        c.peca(f'seta{n + 1}', 'pares-seta', CLOSE[0] + meio - 65, CLOSE[1] + CARROS[0][1] - 30, 1, de=t, frente=True, entrada='crescer')
        k.som(mais(t, .05), 'clique', .4)
    c.plano('detalhe', c.alvo)

    j = T('aponte um carrinho', -.06)
    c = k.cena(i, j, elenco=['helena'])
    c.na_mesa(pares=True)
    c.plano('medio', 'helena', 1.12, 960, 500, atores=[('helena', 960, 40, 1.24)])

    m = T('será que dá', -.1)
    c = k.cena(j, m)
    brilha = [T('cada linha mostra', .26), T('linha mostra um', .28), T('mostra um par', .26), T('um par será', .2)]
    c.close(pares=True, pulsar={f'{q}{n + 1}': t for n, t in enumerate(brilha) for q in ('carro', 'boneca')})
    for t in brilha:
        k.som(t, 'clique', .35)
    c.plano('detalhe', c.alvo)

    c = k.cena(m, None, elenco=['helena'])
    c.na_mesa(pares=True)
    c.plano('medio', 'helena', 1.12, 960, 500, atores=[('helena', 960, 40, 1.24)])

    k.r['situacoes'] = [dict(acao='Pôr os carrinhos longe um do outro', ilustracao='carro1-1'), dict(acao='Pôr as bonecas bem juntas', ilustracao='boneca1-2'),
                        dict(acao='Ligar cada carrinho a uma boneca', ilustracao='linha1-6')]
    k.fechar('video-12-ideia')


# ── Parte 2 ─────────────────────────────────────────────────────────────────────────────────
def jogo(c, o, entra=None):
    """As fichas do primeiro desafio, no estado em que a atividade começa. `o`: canto e escala da área do jogo."""
    ox, oy, e = o
    entra = entra or {}
    for tipo, pts in (('flor', CIMA), ('borboleta', BAIXO)):
        for i, (x, y) in enumerate(pts):
            t = entra.get(tipo)
            c.peca(f'{tipo}{i + 1}', f'pares-{tipo}', ox + (x - 48) * e, oy + (y - 46) * e, round(.96 * e, 4), frente=True,
                   **(dict(de=mais(t, .13 * i), entrada='crescer') if t else {}))


def exemplo():
    k = ClipePares('faisca-mat-pares-sala', [dict(a) for a in ATORES if a['id'] != 'dede-crianca'])
    k.r['dialogos'] = [dict(ator='debinha-crianca', fala='Eu fiz os pares, e ninguém sobrou!', tomada='fala-debinha-matematica-12')]

    a = T('olhe o que', -.1)
    c = k.cena(None, a, elenco=['helena'])
    pulsa = {}
    for i in range(4):
        pulsa[f'carro{i + 1}'] = T('quatro carrinhos', .1 + .24 * i)
        pulsa[f'boneca{i + 1}'] = T('quatro bonecas', .1 + .24 * i)
        k.som(T('quatro carrinhos', .1 + .24 * i), 'clique', .3)
        k.som(T('quatro bonecas', .1 + .24 * i), 'clique', .3)
    c.na_mesa(pulsar=pulsa)
    c.plano('medio', 'helena', 1.08, 960, 560, atores=[('helena', 960, 40, 1.24)])

    b = T('uma roda depois', -.12)
    c = k.cena(a, b, elenco=['debinha-crianca'])
    c.na_mesa()
    c.plano('medio', 'debinha-crianca', 1.08, 960, 560, atores=[('debinha-crianca', 960, 60, 1.24)])

    d = T('não ninguém tirou', .02)
    c = k.cena(b, d)
    pulos = [('roda', T('uma roda depois', .02)), ('espalhadas', T('ela espalhou', 0)), ('montinho', T('fez um montinho', 0))]
    c.close(pula=pulos)
    for _, t in pulos:
        k.som(mais(t, .5), 'madeira', .4)
        k.som(mais(t, .9), 'madeira', .4)
    c.plano('superior', c.alvo)

    e = T('o mesmo tanto pode', -.1)
    c = k.cena(d, e, antes=T('menos bonecas não', 0))
    brilha = [T('ninguém tirou e', .1), T('tirou e ninguém', .2), T('ninguém pôs', .1), T('pôs boneca', .2)]
    c.close(arranjo='montinho', pulsar={f'boneca{n + 1}': t for n, t in enumerate(brilha)})
    for t in brilha:
        k.som(t, 'clique', .35)
    c.plano('detalhe', 'boneca3', 1.2, 960, 505)

    f = T('e como você mostra', -.08)
    c = k.cena(e, f)
    c.parede()
    for nome, x, t in (('roda', 90, T('o mesmo tanto pode', -.38)), ('espalhadas', 690, T('pode ficar de', .1)), ('montinho', 1290, T('muitos jeitos', .1))):
        c.peca(f'cartao-{nome}', f'pares-cartao-{nome}', x, 200, 1, de=t, frente=True, entrada='crescer')
        k.som(mais(t, .06), 'clique', .4)
    c.plano('comparacao', 'fundo-parede')

    g = T('dá para apontar', .02)
    c = k.cena(f, g, elenco=['helena'])
    c.na_mesa(arranjo='montinho')
    c.plano('medio', 'helena', 1.12, 960, 500, atores=[('helena', 960, 40, 1.24)])

    h = T('eu fiz os pares', -.08)
    c = k.cena(g, h, antes=T('que é o mesmo tanto dá', 0))
    c.parede()
    for nome, x, t in (('apontar', 90, T('dá para apontar', .04)), ('dedos', 690, T('dá para contar', .1)), ('falar', 1290, T('dá para falar', .1))):
        c.peca(f'cartao-{nome}', f'pares-cartao-{nome}', x, 200, 1, de=t, frente=True, entrada='crescer')
        k.som(mais(t, .06), 'clique', .4)
    c.plano('comparacao', 'fundo-parede')

    i = T('muito bem debinha', -.1)
    c = k.cena(h, i, elenco=['debinha-crianca'])
    c.na_mesa(pares=True)
    c.plano('medio', 'debinha-crianca', 1.16, 960, 520, atores=[('debinha-crianca', 960, 60, 1.24)])

    j = T('agora olhe esta', -.1)
    c = k.cena(i, j, elenco=['debinha-crianca', 'helena'])
    c.na_mesa(pares=True)
    c.plano('conjunto', 'helena', 1.04, 960, 552, atores=[('helena', 640, 40, 1.24), ('debinha-crianca', 1290, 110, 1.1)])
    k.gesto('debinha-crianca', T('bem debinha', .2), 'comemorar', .9)

    m = T('agora é a sua vez', .02)
    c = k.cena(j, m)
    c.fundo('pares-jardim')
    entra = {'flor': T('fila de flores', .06), 'borboleta': T('as borboletas estão', .06)}
    jogo(c, (0, 80, 1.66667), entra)
    for t in entra.values():
        for n in range(5):
            k.som(mais(t, .13 * n + .05), 'clique', .3)
    c.plano('conjunto', 'fundo')

    c = k.cena(m, None, antes=T('mais flores do que', 0), elenco=['helena'])
    Cena.fundo(c, 'pares-parede')
    c.peca('painel', 'pares-jardim-painel', 716, 196, 1, frente=True)
    jogo(c, (730, 210, 1))
    c.plano('medio', 'helena', atores=[('helena', 320, 96, 1.6)])
    k.gesto('helena', T('agora é a sua vez', .4), 'apresentar', 1.3)

    k.r['situacoes'] = [dict(acao='Mudar as bonecas de lugar', ilustracao='boneca1-3'), dict(acao='Mostrar os pares de três jeitos', ilustracao='cartao-apontar-7'),
                        dict(acao='Fazer pares de flores e borboletas', ilustracao='flor1-10')]
    k.fechar('video-12-exemplo')


if __name__ == '__main__':
    ideia()
    exemplo()
