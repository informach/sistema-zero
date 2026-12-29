"""Receitas dos vídeos de criação de jogos da Faísca: o Estúdio da Cena Viva funciona dentro do vídeo.

    python scripts/cursos/estudio/receita_cena_viva.py

Escreve art/aulas/receitas/criacao-de-jogos-faisca/*.json. A tela é a do editor (arte_cena_viva.py): a mão toca, a gaveta
abre, o bloco sai dela e encaixa, e o jogo roda no palco. Todas as posições vêm de cena-viva-medidas.json.
"""
import json
import re

from arte_barra_estudio import VERIFICAR, gerar_barras
from arte_cena_viva import CASA, DEDO, MEDIDAS
from arte_oi_gato import BANDEIRA, CENA_EM, K
from receita_trilha import Cena, Clipe, T, mais, salto

TODAS = json.loads(MEDIDAS.read_text(encoding='utf8'))
ORDEM = ['fundo', 'painel', 'pe', 'meia', 'tenis', 'por-cima', 'cartao', 'gato-do-cartao', 'jogo-pronto', 'palco-grande', 'grande-', 'moldura', 'base', 'selo', 'palco', 'cena', 'ator', 'fantasma', 'bloco', 'vaga', 'gaveta', 'aberta', 'contorno', 'sai', 'pergunta', 'verificar', 'toque', 'mao']
CHEIA = (288, 45, 1.05)       # a tela sozinha no quadro
AO_LADO = (650, 70, .94)       # a tela com a Helena à esquerda
MAO = .62


class Tela(Cena):
    """Uma cena com o Estúdio. `onde`: (x, y, escala) da tela de 1280 × 800 no quadro."""
    def montar(self, aula, onde, cenario, rodando=False, parte=None):
        self.aula, self.m, (self.x0, self.y0, self.e) = aula, TODAS[aula], onde
        x, y, k = onde
        if parte:
            self.peca('moldura', f'estudio-{parte}' if isinstance(parte, str) else f'estudio-p{parte}', *self.p(-37, -77), k)
        else:
            self.peca('moldura', 'moldura', x - 24 * k, y - 24 * k, k)
        self.parte('base', f'{aula}-base')
        self.parte('selo', f'{aula}-selo-' + ('rodando' if rodando else 'parado'))
        self.parte('palco', f'{aula}-palco')
        cx, cy, ck = self.m['cena']
        self.peca('cena', f'cenario-{cenario}', *self.p(cx, cy), round(ck * self.e, 5))
        return self

    def foco(self, nome, dimensoes, de, ate=None):
        x, y, w, h = dimensoes
        self.peca('contorno-'+nome, 'foco-'+nome, *self.p(x-14,y-14), self.e, de=de, ate=ate, seca=True)
        return self.p(x+w*.76, y+h*.72)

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

    def mao(self, entra, *paradas, sai=None, fora=(1500, 1120), id='mao', ate=None):
        """A mão chega, toca e segue. `paradas`: (instante da chegada, (x, y), toca?, segundos do trajeto = .5)."""
        canto = lambda p: (p[0] - DEDO[0] * MAO, p[1] - DEDO[1] * MAO)
        x, y = canto(fora)
        passos = []
        for em, ponto, toca, *leva in paradas:
            a, b = canto(ponto)
            leva = leva[0] if leva else .5
            passos.append(dict(em=mais(em, -leva - .05), x=round(a, 2), y=round(b, 2), duracao=leva, arco=0))
            if toca:
                self.peca(f'toque{len(self.ids)}', 'toque', ponto[0] - 42, ponto[1] - 42, .7, de=em, ate=mais(em, .3), seca=True)
                self.k.som(em, 'clique', .55)
        if sai:
            passos.append(dict(em=sai, x=round(x, 2), y=round(y, 2), duracao=.5, arco=0))
        self.peca(id, 'mao', x, y, MAO, de=entra, mover=passos, bordaLivre=True, **(dict(ate=ate, seca=True) if ate else {}))


# A mão antiga fica só nas sete aulas do Faísca gravadas com ela. Todo vídeo novo usa a nova (mao.test.ts confere).
MAO_NOVA = 'explorador-cv-mao'
COM_A_MAO_ANTIGA = re.compile(r'criacao-de-jogos-faisca-a0[1-7]-p\d\d$')


class ClipeJogo(Clipe):
    pasta, prefixo, firme = 'criacao-de-jogos-faisca', 'faisca-cv-', True

    def cena(self, de, ate, antes=None, elenco=()):
        c = Tela(self, len(self.cenas) + 1, de, ate, True, antes, elenco)
        self.cenas.append(c)
        return c

    def fechar(self, nome):
        posicao = lambda p: max((len(o), i) for i, o in enumerate(ORDEM) if p['id'].startswith(o))[1]
        self.r['pecas'].sort(key=posicao)
        if not COM_A_MAO_ANTIGA.match(nome):
            for p in self.r['pecas']:
                if p['arte'] == 'faisca-cv-mao':
                    p['arte'] = MAO_NOVA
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
        dict(id='zappy', x=1190, y=120, escala=1.1, de=T('este é o zappy', -.15), ate=T('hoje você vai', .3)),
    ])
    k.r['dialogos'] = [dict(ator='zappy', fala='Eu também quero fazer um jogo!', tomada='fala-zappy-oi-gato-1')]
    k.r['situacoes'] = [dict(acao='primeiro a meia e depois o tênis', ilustracao='tenis-5'), dict(acao='o tênis primeiro deixa a meia por cima', ilustracao='por-cima-6')]

    a = T('este é o zappy', -.1)
    c = k.cena(None, a, elenco=['helena'])
    c.plano('medio-da-professora', 'helena', 1.97, 960, 324, atores=[('helena', 960, 53, 1.16)])
    k.gesto('helena', .3, 'aceno', 1.35)

    b = T('hoje você vai', -.08)
    c = k.cena(a, b, elenco=['helena', 'zappy'])
    c.plano('conjunto', 'zappy', atores=[('helena', 640, 70, 1.3)])
    k.gesto('helena', T('este é o zappy', .1), 'apontar-d', 1.2, 'zappy')
    k.gesto('helena', T('eu também quero', 0), 'olhar', 1.8, 'zappy')
    k.gesto('helena', T('vai fazer zappy', .05), 'comemorar', .9)

    # O convite apresenta só este jogo. A sequência completa fica para a descoberta.
    d = T('vamos começar', -.05)
    c = k.cena(b, d, elenco=['helena'])
    lisa(c)
    c.peca('palco-grande', 'cenario-praia', 656, 155, 1)
    gx, gy = 656 + CASA[0] * 3 - 121, 155 + CASA[1] * 2.5 - 131
    pula = T('depois é você quem', .06)
    c.peca('grande-gato', 'ator-gato', gx, gy, 2.2, mover=salto(gx, gy, gx, gy, 112, pula, .66))
    k.som(mais(pula, .63), 'passo', .45)
    perto = T('e você escolhe', .1)
    c.plano('conjunto', 'helena', ate=mais(perto, -.58))
    c.plano('proximo', 'grande-gato', *quadro(k, gx + 121, gy + 80, 1070), de=perto, entra=.56)
    k.gesto('helena', T('hoje você vai', .2), 'apresentar', 1.6)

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
    k.gesto('helena', T('primeiro a meia depois', .32), 'apresentar', 1.25)

    g = T('no jogo também é', .3)
    # Trocado: o tênis entra primeiro e fica; a meia só cabe esticada por cima dele.
    c = k.cena(f, g, elenco=['helena'])
    cobre = T('olha que confusão', .25)
    pe_e_roupas(c, cobre, T('se eu trocar', .5), 'meia')
    c.peca('por-cima', 'meia-esticada', px, py, pk, de=mais(cobre, .59), seca=True)
    c.plano('detalhe', 'painel')
    k.gesto('helena', T('olha que confusão', .22), 'surpresa', 1.1)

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


GUIA = (670, 118, .86)


def guiar_montagem(c, parte):
    # Repetir o caminho completo, um toque por vez, sobre o Estúdio da aula.
    p2 = parte == 2
    gaveta = 'oi-gato-gaveta-mover'
    bx, by, bw, bh = c.m[gaveta + '-botao']
    abriu = T('abra a gaveta azul', .68) if p2 else T('ponha o pular', -.12)
    pegou = T('toque nas pegadas', .86) if p2 else T('ponha o pular', .77)
    verde = T('agora toque na bandeira', 1.43) if p2 else T('toque na bandeira verde', .65)
    ver = T('toque em verificar projeto', -.18)
    clique = mais(ver, 1.48)
    inicio = T('agora é a sua vez', .2)
    pontos = []
    if p2:
        primeiro = T('toque na bandeira que', 1.04)
        c.parte('fantasma', 'oi-gato-fantasma', ate=primeiro)
        c.peca('contorno-inicio', 'contorno-redondo', *c.p(156, 94), c.e, de=mais(primeiro,-1.1), ate=primeiro, seca=True)
        pontos.append((primeiro, c.p(216, 154), True))
    c.parte('bloco-comecar', 'oi-gato-bloco-00-comecar', de=primeiro if p2 else None)
    andar = 'pega-tres-estrelas-bloco-01-andar'
    c.parte('bloco-andar', andar, de_aula='pega-tres-estrelas', de=mais(pegou,.46) if p2 else None)
    if not p2:
        c.parte('bloco-pular', 'oi-gato-bloco-02-pular', de=mais(pegou,.46))
    c.peca('contorno-gaveta', 'contorno-redondo', *c.p(bx+bw/2-60, by+bh/2-60), c.e,
           de=mais(abriu,-.79), ate=abriu, seca=True)
    c.parte('gaveta', gaveta, de=abriu, ate=mais(pegou,.05))
    c.peca('aberta', 'gaveta-escolhida', *c.p(bx-6, by-6), c.e, de=abriu, ate=pegou, seca=True)
    x, y = (146, 95) if p2 else (145, 201)
    foco = 'contorno-andar' if p2 else 'contorno-pular'
    c.peca(foco, foco, *c.p(x-7,y-7), c.e, de=mais(abriu,.06), ate=pegou, seca=True)
    nome, fonte = (andar, 'pega-tres-estrelas') if p2 else ('oi-gato-bloco-02-pular','oi-gato')
    mx, my, *_ = TODAS[fonte][nome]
    xf, yf = c.p(mx, my)
    c.parte('sai-bloco', nome, x-mx, y-my, de_aula=fonte, de=pegou, ate=mais(pegou,.47),
            mover=[dict(em=mais(pegou,.04), x=round(xf,2), y=round(yf,2), duracao=.41, arco=0)])
    c.k.som(mais(pegou,.43), 'madeira', .5)
    c.peca('contorno-verde','contorno-redondo', *c.p(727,161), .64*c.e, de=mais(verde,-.77), ate=mais(verde,.18), seca=True)
    cx, cy = c.casa(1,2)
    movimento = [dict(em=mais(verde,.1), x=round(cx,2), y=round(cy,2), duracao=.42, arco=0)]
    c.k.som(mais(verde,.44),'passo',.55)
    if not p2:
        movimento += salto(cx,cy,cx,cy,50*c.e,mais(verde,.55),.54)
        c.k.som(mais(verde,.55),'sinal',.23)
    c.ator('gato',0,2,mover=movimento)
    c.parte('selo-rodando','oi-gato-selo-rodando',de=verde)
    pos = c.foco('verificar', VERIFICAR, ver)
    pontos += [(abriu,c.p(bx+bw/2,by+bh/2),True), (pegou,c.p(x+42,y+42),True),
               (verde,c.p(765,199),True), (mais(verde,.68),c.p(686,475),False), (clique,pos,True)]
    c.mao(inicio, *pontos, sai=mais(clique,.32), fora=(874,1100))
    c.plano('conjunto','helena',ate=mais(ver,-.55))
    c.plano('proximo','contorno-verificar',*quadro(c.k,*c.p(1080,789),640),de=ver,entra=.53)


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

    c = k.cena(b, None, antes=T('quando a gente tocar', .6), elenco=['helena']).montar(aula, GUIA, 'praia', parte=2)
    lisa(c)
    guiar_montagem(c, 2)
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
    k.gesto('helena', T('um pulo', -.32), 'pular', .57)
    # Na pausa, ela faz de novo com a criança: o passinho e, depois, o pulo.
    k.r['esperaViva'] = True
    k.gesto('helena', T('um pulo', .5), 'cara-feliz', 3.9, junto=True)
    k.gesto('helena', T('um pulo', 1.2), 'dedos-andando', 1, junto=True)
    k.gesto('helena', T('um pulo', 2.85), 'pular', .57, junto=True)
    k.som(T('um pulo', 3.3), 'passo', .5, junto=True)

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
    troca, apaga = T('o de baixo vem', 0), T('qual dos dois blocos', .05)
    c.peca('contorno-de-cima', 'contorno-andar', *c.p(mx - 7, my - 7), c.e, de=T('o de cima acontece', .05), ate=troca, seca=True)
    c.peca('contorno-de-baixo', 'contorno-pular', *c.p(px - 7, py - 7), c.e, de=troca, ate=apaga, seca=True)
    # A pergunta termina e os dois blocos continuam neutros durante toda a pausa.
    resposta = T('é o pular olha', .1)
    c.peca('contorno-resposta', 'contorno-pular', *c.p(px-7,py-7), c.e,
           de=resposta, ate=T('o gato anda e por', .05), seca=True)
    c.peca('contorno-anda', 'contorno-andar', *c.p(mx-7,my-7), c.e,
           de=T('o gato anda e por', .05), ate=T('por último pula', .06), seca=True)
    c.peca('contorno-pula', 'contorno-pular', *c.p(px-7,py-7), c.e,
           de=T('por último pula', .06), seca=True)
    perto, cx, cy = quadro(k, *c.p(430, 330), 1120)
    c.plano('proximo', 'bloco-andar', perto, cx, cy)

    c = k.cena(d, None, antes=T('por último pula', .22), elenco=['helena']).montar(aula, GUIA, 'praia', parte=3)
    lisa(c)
    guiar_montagem(c, 3)
    k.gesto('helena', T('agora é a sua vez', .3), 'apresentar', 1.4)
    k.fechar('criacao-de-jogos-faisca-a01-p03')


if __name__ == '__main__':
    gerar_barras()
    a01_p01()
    a01_p02()
    a01_p03()
