"""Receitas dos vídeos de criação de jogos da Faísca: o Estúdio da Cena Viva funciona dentro do vídeo.

    python scripts/cursos/estudio/receita_cena_viva.py

Escreve art/aulas/receitas/criacao-de-jogos-faisca/*.json. A tela é a do editor (arte_cena_viva.py): a mão toca, a gaveta
abre, o bloco sai dela e encaixa, e o jogo roda no palco. Todas as posições vêm de cena-viva-medidas.json.
"""
import json

from arte_cena_viva import CASA, DEDO, MEDIDAS
from arte_oi_gato import BANDEIRA, CARTAO, CENA_EM, CHAO, JOGO, K
from receita_trilha import Cena, Clipe, T, mais, salto

TODAS = json.loads(MEDIDAS.read_text(encoding='utf8'))
ORDEM = ['fundo', 'painel', 'pe', 'meia', 'tenis', 'por-cima', 'cartao', 'gato-do-cartao', 'jogo-pronto', 'palco-grande', 'grande-', 'moldura', 'base', 'selo', 'palco', 'cena', 'ator', 'fantasma', 'bloco', 'vaga', 'gaveta', 'aberta', 'contorno', 'sai', 'pergunta', 'verificar', 'toque', 'mao']
CHEIA = (288, 45, 1.05)       # a tela sozinha no quadro
AO_LADO = (650, 70, .94)       # a tela com a Helena à esquerda
MAO = .62


class Tela(Cena):
    """Uma cena com o Estúdio. `onde`: (x, y, escala) da tela de 1280 × 800 no quadro."""
    def montar(self, aula, onde, cenario, rodando=False):
        self.aula, self.m, (self.x0, self.y0, self.e) = aula, TODAS[aula], onde
        x, y, k = onde
        self.peca('moldura', 'moldura', x - 24 * k, y - 24 * k, k)
        self.parte('base', f'{aula}-base')
        self.parte('selo', f'{aula}-selo-' + ('rodando' if rodando else 'parado'))
        self.parte('palco', f'{aula}-palco')
        cx, cy, ck = self.m['cena']
        self.peca('cena', f'cenario-{cenario}', *self.p(cx, cy), round(ck * self.e, 5))
        return self

    def peca(self, *a, **campos):
        """A mão e os blocos param em pontos exatos: o trajeto não é encurtado pelo ritmo da fala."""
        p = super().peca(*a, **campos)
        p.pop('ajustarAoRitmoDaFala', None)
        # A arte de outro curso entra com o nome inteiro.
        p['arte'] = p['arte'].removeprefix('faisca-cv-') if a[1].startswith('faisca-') else p['arte']
        return p

    def p(self, x, y):
        return self.x0 + self.e * x, self.y0 + self.e * y

    def parte(self, id, nome, dx=0, dy=0, de_aula=None, **campos):
        m = TODAS[de_aula or self.aula][nome]
        return self.peca(id, nome, *self.p(m[0] + dx, m[1] + dy), self.e, seca=True, **campos)

    def casa(self, col, lin):
        """O canto da figura que fica na casa (coluna, linha), a partir de 0."""
        cx, cy, ck = self.m['cena']
        return self.p(cx + ck * (CASA[0] * (col + .5) - 55), cy + ck * (CASA[1] * (lin + .5) - 54))

    def ator(self, id, col, lin, **campos):
        return self.peca('ator-' + id, 'ator-' + id, *self.casa(col, lin), round(self.m['cena'][2] * self.e, 5), **campos)

    def meio(self, nome, dx=.5, dy=.5, desloca=(0, 0), de_aula=None):
        x, y, w, h = TODAS[de_aula or self.aula][nome]
        return self.p(x + desloca[0] + w * dx, y + desloca[1] + h * dy)

    def anel(self, id, x, y, k, de, pulsos):
        """O contorno redondo que cresce e volta no lugar (o `pulsar` da receita faz a peça pular)."""
        def passo(em, q, duracao):
            return dict(em=em, x=round(x - 60 * k * q, 2), y=round(y - 60 * k * q, 2), duracao=duracao, arco=0, proporcao=q)
        mover = [passo(mais(de, .1), .875, .24)]
        for em in pulsos:
            mover += [passo(em, 1, .2), passo(mais(em, .24), .875, .3)]
        self.peca(id, 'contorno-redondo', x - 60 * k, y - 60 * k, k, de=de, seca=True, mover=mover)

    def mao(self, entra, *paradas, sai=None, fora=(1500, 1120)):
        """A mão chega, toca e segue. `paradas`: (instante da chegada, (x, y), toca?)."""
        canto = lambda p: (p[0] - DEDO[0] * MAO, p[1] - DEDO[1] * MAO)
        x, y = canto(fora)
        passos = []
        for em, ponto, toca in paradas:
            a, b = canto(ponto)
            passos.append(dict(em=mais(em, -.55), x=round(a, 2), y=round(b, 2), duracao=.5, arco=0))
            if toca:
                self.peca(f'toque{len(self.ids)}', 'toque', ponto[0] - 42, ponto[1] - 42, .7, de=em, ate=mais(em, .3), seca=True)
                self.k.som(em, 'clique', .55)
        if sai:
            passos.append(dict(em=sai, x=round(x, 2), y=round(y, 2), duracao=.5, arco=0))
        self.peca('mao', 'mao', x, y, MAO, de=entra, mover=passos, bordaLivre=True)


class ClipeJogo(Clipe):
    pasta, prefixo, firme = 'criacao-de-jogos-faisca', 'faisca-cv-', True

    def cena(self, de, ate, antes=None, elenco=()):
        c = Tela(self, len(self.cenas) + 1, de, ate, True, antes, elenco)
        self.cenas.append(c)
        return c

    def fechar(self, nome):
        posicao = lambda p: max((len(o), i) for i, o in enumerate(ORDEM) if p['id'].startswith(o))[1]
        self.r['pecas'].sort(key=posicao)
        for i, c in enumerate(self.cenas):      # quem não está na cena fica escondido
            c.frente = False
        super().fechar(nome)


def quadro(k, x, y, w):
    """Zoom e centro para uma largura `w` de quadro, sem passar das bordas."""
    z = 1920 / w
    meio_x, meio_y = 960 / z, 540 / z
    return round(z, 3), round(min(max(x, meio_x), 1920 - meio_x), 1), round(min(max(y, meio_y), 1080 - meio_y), 1)


ANDAR_DA_GAVETA = (146 - 153, 95 - 181)      # do lugar encaixado até o lugar do bloco na gaveta


# ── Aula 1 · Oi, Gato! ─────────────────────────────────────────────────────────────────────
def lisa(c):
    """A parede sem janela nem estante, atrás de quem está na cena."""
    c.peca('fundo', 'parede', 0, 0, fundoIntegral=True, frente=False)


def a01_p01():
    """Primeiro e depois: o convite, a meia e o tênis na ordem, e a bandeira verde que começa o jogo."""
    k = ClipeJogo('faisca-fin-quarto', [
        dict(id='helena', x=330, y=70, escala=1.16),
        dict(id='zappy', x=1190, y=120, escala=1.1, de=T('este é o zappy', -.15), ate=T('nestas aulas você', .3)),
    ])
    k.r['dialogos'] = [dict(ator='zappy', fala='Eu também quero fazer um jogo!', tomada='fala-zappy-oi-gato-1')]
    k.r['situacoes'] = [dict(acao='primeiro a meia e depois o tênis', ilustracao='tenis-5'), dict(acao='o tênis primeiro deixa a meia por cima', ilustracao='por-cima-6')]

    a = T('este é o zappy', -.1)
    c = k.cena(None, a, elenco=['helena'])
    c.plano('medio-da-professora', 'helena', 1.97, 960, 324, atores=[('helena', 960, 53, 1.16)])
    k.gesto('helena', .3, 'aceno', 1.35)

    b = T('nestas aulas você', -.08)
    c = k.cena(a, b, elenco=['helena', 'zappy'])
    c.plano('conjunto', 'zappy', atores=[('helena', 640, 70, 1.3)])
    k.gesto('helena', T('este é o zappy', .1), 'apontar-d', 1.2, 'zappy')
    k.gesto('helena', T('eu também quero', 0), 'olhar', 1.8, 'zappy')
    k.gesto('helena', T('vai fazer zappy', .05), 'comemorar', .9)

    # Os três cartões: cada um entra na sua frase e mostra a coisa acontecendo.
    d, toca = T('vamos começar', -.05), T('depois é você quem', .35)
    c = k.cena(b, d, elenco=['helena'])
    lisa(c)
    X, Y, V = [642, 1053, 1464], 256, 1.05
    entra = [T('você vai fazer um', -.15), T('acender uma luz', -.2), T('pegar estrelas', -.2)]
    c.peca('cartao-gato', 'cartao-gato', X[0], Y, V, de=entra[0], entradaX=X[0] + 60)
    gk = 1.75 * V
    gx, gy = X[0] + V * CARTAO[0] / 2 - 55 * gk, Y + V * CHAO - 102 * gk
    pula = [*salto(gx, gy, gx, gy, 108, T('gato pular acender', .3), .6), *salto(gx, gy, gx, gy, 108, mais(toca, .06), .6)]
    c.peca('gato-do-cartao', 'ator-gato', gx, gy, round(gk, 4), de=entra[0], entradaX=gx + 60, mover=pula)
    acende = mais(entra[1], .55)
    c.peca('cartao-lampada', 'cartao-lampada', X[1], Y, V, de=entra[1], ate=mais(acende, .1), entradaX=X[1] + 60)
    c.peca('cartao-acesa', 'cartao-lampada-acesa', X[1], Y, V, de=acende, seca=True)
    c.peca('cartao-estrela', 'cartao-estrela', X[2], Y, V, de=entra[2], entradaX=X[2] + 60)
    # O dedo encosta no lado do gato, sem cobrir o rosto.
    dedo = (X[0] + V * (CARTAO[0] / 2 + 54), Y + V * 292)
    c.mao(T('primeiro a gente assiste', .9), (toca, dedo, True), sai=mais(toca, .75))
    perto = T('e depois é você', .28)
    c.plano('conjunto', 'helena', ate=mais(perto, -.46))
    c.plano('proximo', 'cartao-gato', *quadro(k, 1237, 482, 1270), de=perto, entra=.45)
    k.gesto('helena', T('nestas aulas você', .2), 'apresentar', 1.6)

    e = T('olha o meu pé', -.3)
    c = k.cena(d, e, elenco=['helena'])
    c.plano('medio-da-professora', 'helena', 1.97, 960, 324, atores=[('helena', 960, 53, 1.16)])
    k.gesto('helena', T('vamos começar', .05), 'comemorar', .8)

    # O pé fica no painel azul; a meia e o tênis esperam ao lado. Cada um chega e FICA no pé: a criança
    # vê a meia vestida, depois o tênis por cima, e só então tudo volta para a outra ordem.
    f = T('se eu trocar', .34)
    px, py, pk = 700, 250, 1.06
    lado = dict(meia=(1270, 58), tenis=(1270, 388))
    rota = dict(meia=(px + 230, 58), tenis=(px + 470, py))

    def pe_e_roupas(c, veste, calca, ultima, **pulsa):
        lisa(c)
        c.peca('painel', 'faisca-ordem-painel', 640, 116, 1.05)
        c.peca('pe', 'faisca-ordem-pe', px, py, pk)
        for nome, vai in (('meia', veste), ('tenis', calca)):
            onde = lado[nome]
            chega = mais(vai, .62)
            c.peca(nome + '-solto', 'faisca-ordem-' + nome, *onde, pk, ate=mais(vai, .04), seca=True, **({'pulsar': [pulsa[nome]]} if nome in pulsa else {}))
            # Na ordem trocada, a última vem pela frente do que já está no pé.
            c.peca('por-cima-vem' if nome == ultima else nome, 'faisca-ordem-' + nome, *onde, pk, de=vai, seca=True, **({'ate': chega} if nome == ultima else {}),
                   mover=[dict(em=mais(vai, .04), x=rota[nome][0], y=rota[nome][1], duracao=.24, arco=0), dict(em=mais(vai, .29), x=px, y=py, duracao=.3, arco=0)])
            k.som(mais(vai, .5), dict(meia='tecido', tenis='madeira')[nome], dict(meia=.5, tenis=.35)[nome])

    c = k.cena(e, f, elenco=['helena'])
    pe_e_roupas(c, T('primeiro a meia depois', .16), T('depois o tênis se', .1), None, meia=T('a meia ou', .1), tenis=T('o tênis primeiro', .12))
    c.plano('detalhe', 'pe')
    k.gesto('helena', T('olha o meu pé', .1), 'apontar-d', 1.3, 'pe-5')
    k.gesto('helena', T('primeiro a meia depois', .2), 'apresentar', 1.6)

    g = T('no jogo também é', .3)
    # Trocado: o tênis entra primeiro e fica; a meia só cabe esticada por cima dele.
    c = k.cena(f, g, elenco=['helena'])
    cobre = T('olha que confusão', .25)
    pe_e_roupas(c, cobre, T('se eu trocar', .5), 'meia')
    c.peca('por-cima', 'meia-esticada', px, py, pk, de=mais(cobre, .59), seca=True)
    c.plano('detalhe', 'painel')
    k.gesto('helena', T('olha que confusão', .1), 'surpresa', 2)

    # O jogo pronto, igual ao que está embaixo do vídeo: o gato espera e a bandeira pulsa.
    c = k.cena(g, None, elenco=['helena'])
    lisa(c)
    jx, jy, jk = 676, 116, 1.2
    c.peca('jogo-pronto', 'jogo-pronto', jx, jy, jk)
    s = jk * K
    c.peca('ator-gato', 'ator-gato', jx + jk * CENA_EM[0] + s * (CASA[0] * 1.5 - 55), jy + jk * CENA_EM[1] + s * (CASA[1] * 2.5 - 54), s)
    bx, by = jx + jk * BANDEIRA[0], jy + jk * BANDEIRA[1]
    fala = T('esta é a bandeira', .2)
    c.anel('contorno-bandeira', bx, by, 1.12, fala, [T('quando você toca', .4), T('toque na bandeira', .2), T('o que ele faz', .1)])
    volta = T('agora é a sua', -.05)
    chega = mais(fala, .4)
    c.plano('conjunto', 'jogo-pronto', ate=mais(chega, -.46))
    c.plano('proximo', 'contorno-bandeira', *quadro(k, 1200, 405, 1120), de=chega, ate=mais(volta, -.4), entra=.45, sai=.38)
    c.plano('conjunto', 'jogo-pronto', de=volta)
    k.gesto('helena', T('uma coisa vem primeiro', .05), 'apresentar', 1.8)
    k.gesto('helena', T('agora é a sua', .3), 'apresentar', 1.3)
    k.fechar('criacao-de-jogos-faisca-a01-p01')


def a01_p02():
    """O gato anda: a bandeira tracejada, a gaveta azul e o bloco que encaixa sozinho."""
    aula, andar = 'oi-gato', 'pega-tres-estrelas-bloco-01-andar'
    k = ClipeJogo('faisca-fin-quarto', [dict(id='helena', x=330, y=70, escala=1.16)])
    k.r['situacoes'] = [dict(acao='o gato anda quando o Andar está embaixo do Começar', ilustracao='bloco-andar-2')]

    # O jogo pronto, como na parte 1: o gato anda duas casas e pula. Depois dele, a mesa nova.
    a = T('agora vamos montar o', -.05)
    c = k.cena(None, a, elenco=['helena'])
    lisa(c)
    e, px, py = .98, 640, 190
    casa = lambda col: (px + e * (CASA[0] * (col + .5) - 55), py + e * (CASA[1] * 2.5 - 54))
    c.peca('palco-grande', 'cenario-praia', px, py, e)
    anda, pula = T('do gato que andou', .4), T('e depois pulou', .3)
    passos = [dict(em=mais(anda, .5 * i), x=round(casa(2 + i)[0], 2), y=round(casa(2 + i)[1], 2), duracao=.45, arco=0) for i in range(2)]
    c.peca('grande-gato', 'ator-gato', *casa(1), e, mover=[*passos, *salto(*casa(3), *casa(3), 95, pula, .6)])
    k.som(anda, 'passo', .5)
    c.plano('conjunto', 'palco-grande')
    k.gesto('helena', T('aquele jogo já estava', .1), 'apresentar', 1.1)

    b = T('agora é a sua vez', .02)
    c = k.cena(a, b).montar(aula, CHEIA, 'praia')
    lisa(c)
    c.ator('gato', 0, 2)
    x0, y0 = c.casa(0, 2)
    c.peca('pergunta', 'interrogacao', x0 + 6, y0 - 66, .4, de=T('como a gente faz o', .05), ate=T('com os blocos', .4), entrada='crescer')
    toca = T('aparece o bloco começar', .15)
    c.parte('fantasma', f'{aula}-fantasma', ate=toca, pulsar=[T('olha a bandeira piscando', .1), T('olha a bandeira piscando', .9)])
    c.parte('bloco-comecar', f'{aula}-bloco-00-comecar', de=toca)
    abre, pega = T('ela abre', -.05), T('ele encaixa sozinho', -.25)
    fecha = mais(pega, .12)
    gaveta = f'{aula}-gaveta-mover'
    c.parte('gaveta', gaveta, de=abre, ate=fecha)
    bx, by, bw, bh = c.m[gaveta + '-botao']
    c.peca('aberta', 'gaveta-escolhida', *c.p(bx - 6, by - 6), c.e, de=abre, ate=fecha, seca=True)
    c.peca('contorno-andar', 'contorno-andar', *c.p(146 - 7, 95 - 7), c.e, de=T('com as pegadas é', .1), ate=pega, seca=True)
    mx, my, *_ = TODAS['pega-tres-estrelas'][andar]
    dx, dy = ANDAR_DA_GAVETA
    fim = c.p(mx, my)
    c.parte('sai-andar', andar, dx, dy, de_aula='pega-tres-estrelas', de=pega, ate=mais(pega, .62),
            mover=[dict(em=mais(pega, .06), x=round(fim[0], 2), y=round(fim[1], 2), duracao=.5, arco=0)])
    c.parte('bloco-andar', andar, de_aula='pega-tres-estrelas', de=mais(pega, .6))
    k.som(mais(pega, .56), 'madeira', .5)
    na_gaveta = c.p(146 + 60, 95 + 58)
    c.mao(T('olha a bandeira piscando', -.2),
          (T('olha a bandeira piscando', .75), c.meio(f'{aula}-fantasma', .62, .75), False),
          (toca, c.meio(f'{aula}-fantasma', .62, .75), True),
          (abre, c.p(bx + bw * .6, by + bh * .7), True),
          (T('com as pegadas é', .5), (na_gaveta[0] + 235, na_gaveta[1] - 6), False),
          (pega, (na_gaveta[0] + 60, na_gaveta[1]), True),
          sai=mais(pega, .35))
    x, y = c.p(430, 330)
    c.plano('conjunto', 'moldura', ate=T('olha a bandeira piscando', -.35), sai=0)
    perto, cx, cy = quadro(k, x, y, 1120)
    volta = T('o gato já sabe', -.05)
    c.plano('proximo', 'fantasma', perto, cx, cy, de=T('olha a bandeira piscando', .25), ate=toca, entra=.6)
    c.plano('proximo', 'bloco-comecar', perto, cx, cy, de=toca, ate=volta, sai=.6)
    c.plano('conjunto', 'base', de=mais(volta, .6))
    bandeira = c.p(765, 199)
    c.peca('contorno-bandeira', 'contorno-redondo', bandeira[0] - 60 * .6, bandeira[1] - 60 * .6, .6, de=T('esta outra bandeira a', .3), seca=True)

    c = k.cena(b, None, antes=T('quando a gente tocar', .6), elenco=['helena']).montar(aula, AO_LADO, 'praia')
    lisa(c)
    c.ator('gato', 0, 2)
    c.parte('fantasma', f'{aula}-fantasma', pulsar=[T('toque na bandeira que', .1), T('toque na bandeira que', .9)])
    # Um alvo por vez, na ordem dos toques: a mesa, a gaveta azul e a bandeira verde.
    bx, by, bw, bh = c.m[gaveta + '-botao']
    verde = T('agora toque na bandeira', .35)
    c.peca('aberta-fim', 'gaveta-escolhida', *c.p(bx - 6, by - 6), c.e, de=T('abra a gaveta azul', .1), ate=mais(verde, -.3), seca=True)
    v = T('toque em verificar projeto', -.1)
    bandeira = c.p(765, 199)
    c.peca('contorno-verde', 'contorno-redondo', bandeira[0] - 60 * .56, bandeira[1] - 60 * .56, .56, de=verde, ate=v, seca=True)
    c.peca('verificar', 'botao-verificar', 1060, 860, 1, de=v, entrada='crescer')
    c.plano('conjunto', 'helena')
    k.gesto('helena', T('agora é a sua vez', .3), 'apresentar', 1.4)
    k.fechar('criacao-de-jogos-faisca-a01-p02')


def a01_p03():
    """Anda e depois pula: o jogo roda, o Pular encaixa embaixo do Andar e a fila acende na ordem."""
    aula, tres = 'oi-gato', 'pega-tres-estrelas'
    andar, pular = f'{tres}-bloco-01-andar', f'{aula}-bloco-02-pular'
    k = ClipeJogo('faisca-fin-quarto', [dict(id='helena', x=330, y=70, escala=1.16)])
    k.r['situacoes'] = [dict(acao='o gato anda e depois pula', ilustracao='bloco-pular-3')]

    def fila(c):
        c.parte('bloco-comecar', f'{aula}-bloco-00-comecar')
        c.parte('bloco-andar', andar, de_aula=tres)

    a = T('faz comigo um passinho', -.1)
    c = k.cena(None, a, elenco=['helena']).montar(aula, AO_LADO, 'praia', rodando=True)
    lisa(c)
    fila(c)
    x, y = c.casa(1, 2)
    c.ator('gato', 0, 2, mover=[dict(em=T('o seu gato já anda', .35), x=round(x, 2), y=round(y, 2), duracao=.9, arco=0)])
    k.som(T('o seu gato já anda', .35), 'passo', .5)
    c.plano('conjunto', 'helena')

    b = T('o bloco do pulo', .02)
    c = k.cena(a, b, elenco=['helena'])
    c.plano('conjunto', 'helena', atores=[('helena', 960, 60, 1.16)])
    k.gesto('helena', T('um passinho e depois', .1), 'dedos-andando', 1)
    # A criança imita: os pés da Helena saem do chão em "pulo", e ela já pousou quando a pausa começa.
    k.gesto('helena', T('um pulo', -.22), 'pular', .57)

    d = T('agora é a sua vez', .02)
    c = k.cena(b, d, antes=T('e depois um pulo', .6)).montar(aula, CHEIA, 'praia')
    lisa(c)
    fila(c)
    c.ator('gato', 1, 2)
    abre, pega = T('gaveta azul é este', .35), T('ele encaixa embaixo', -.2)
    fecha, gaveta = mais(pega, .12), f'{aula}-gaveta-mover'
    c.parte('gaveta', gaveta, de=abre, ate=fecha)
    bx, by, bw, bh = c.m[gaveta + '-botao']
    c.peca('aberta', 'gaveta-escolhida', *c.p(bx - 6, by - 6), c.e, de=abre, ate=fecha, seca=True)
    px, py, pw, ph = c.m[pular]
    na_gaveta = (145, 201)           # onde o Pular fica na gaveta
    c.peca('contorno-pular', 'contorno-pular', *c.p(na_gaveta[0] - 7, na_gaveta[1] - 7), c.e, de=T('com a setinha para', .05), ate=pega, seca=True)
    fim = c.p(px, py)
    c.parte('sai-pular', pular, na_gaveta[0] - px, na_gaveta[1] - py, de=pega, ate=mais(pega, .62),
            mover=[dict(em=mais(pega, .06), x=round(fim[0], 2), y=round(fim[1], 2), duracao=.5, arco=0)])
    c.parte('bloco-pular', pular, de=mais(pega, .6))
    k.som(mais(pega, .56), 'madeira', .5)
    dedo = c.p(na_gaveta[0] + 105, na_gaveta[1] + 52)
    c.mao(T('o bloco do pulo', .15), (abre, c.p(bx + bw * .6, by + bh * .7), True), (T('com a setinha para', .5), (dedo[0] + 50, dedo[1] + 20), False),
          (pega, dedo, True), sai=mais(pega, .35))
    mx, my, *_ = TODAS[tres][andar]
    troca, apaga = T('o de baixo vem', 0), T('então o que o', .05)
    c.peca('contorno-de-cima', 'contorno-andar', *c.p(mx - 7, my - 7), c.e, de=T('o de cima acontece', .05), ate=troca, seca=True)
    c.peca('contorno-de-baixo', 'contorno-pular', *c.p(px - 7, py - 7), c.e, de=troca, ate=apaga, seca=True)
    perto, cx, cy = quadro(k, *c.p(430, 330), 1120)
    c.plano('proximo', 'bloco-andar', perto, cx, cy)

    c = k.cena(d, None, antes=T('faz por último', .4), elenco=['helena']).montar(aula, AO_LADO, 'praia')
    lisa(c)
    fila(c)
    c.ator('gato', 0, 2)
    v = T('toque em verificar projeto', -.1)
    c.peca('verificar', 'botao-verificar', 1060, 860, 1, de=v, entrada='crescer')
    c.plano('conjunto', 'helena')
    k.gesto('helena', T('agora é a sua vez', .3), 'apresentar', 1.4)
    k.fechar('criacao-de-jogos-faisca-a01-p03')


if __name__ == '__main__':
    a01_p01()
    a01_p02()
    a01_p03()
