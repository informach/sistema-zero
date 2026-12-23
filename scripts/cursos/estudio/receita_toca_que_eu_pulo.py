"""Toca que eu pulo · as quatro partes. Rode com python -B scripts/cursos/estudio/receita_toca_que_eu_pulo.py.

A mão toca o controle de verdade, um destaque por vez, e os blocos entram na mesa como saem da gaveta.
"""
import sys

from arte_barra_estudio import CONFIRMAR, ENVIAR, VERIFICAR, gerar_barras
from arte_cena_viva import CASA
from arte_oi_gato import BANDEIRA, CENA_EM, K
from arte_toca_que_eu_pulo import gerar
from receita_cena_viva import AO_LADO, CHEIA, GUIA, ClipeJogo, T, lisa, mais, quadro, salto, Tela

AULA = 'toca-que-eu-pulo'
ID = 'criacao-de-jogos-faisca-a02-p0'
CASA_DO_GATO = (2, 2)
GATO = (958, 450)                 # onde o dedo toca o gato, na tela de 1280 × 800
VERDE = (765, 199)
NA_GAVETA = (145, 95)             # o primeiro bloco de cada gaveta
CAMPO_SOM, CAMPO_GATO = (281, 255), (335.8, 118.5)
# bloco: (medida na mesa, arte, contorno, gaveta)
BLOCOS = dict(tocar=('bloco-00-tocar', 'bloco-00-tocar', 'tocar', 'quando'), pular=('bloco-01-pular', 'bloco-01-pular', 'pular', 'mover'),
              som=('bloco-02-som', 'som-palma', 'som', 'som'), cara=('bloco-03-cara', 'cara-feliz', 'cara', 'jeito'))


def lugar(c, bloco):
    return c.m[f'{AULA}-{BLOCOS[bloco][0]}'][:2]


def bloco(c, nome, **campos):
    c.peca('bloco-' + nome, f'{AULA}-{BLOCOS[nome][1]}', *c.p(*lugar(c, nome)), c.e, seca=True, **campos)


def contorno(c, id, forma, x, y, de, ate=None):
    c.peca('contorno-' + id, 'contorno-' + forma, *c.p(x - 7, y - 7), c.e, de=de, ate=ate, seca=True)


def no_bloco(c, id, nome, de, ate=None):
    contorno(c, id, BLOCOS[nome][2], *lugar(c, nome), de, ate)


def roda(c, id, centro, k, de, ate=None):
    x, y = c.p(*centro)
    c.peca('contorno-' + id, 'contorno-redondo', x - 60 * k * c.e, y - 60 * k * c.e, round(k * c.e, 4), de=de, ate=ate, seca=True)


def abrir(c, nome, avisa, abre, fecha):
    """O botão ganha um contorno, a mão toca e a gaveta abre. Devolve o ponto do toque."""
    gaveta = f'{AULA}-gaveta-{nome}'
    x, y, w, h = c.m[gaveta + '-botao']
    roda(c, 'botao-' + nome, (x + w / 2, y + h / 2), 1, avisa, abre)
    c.parte('gaveta-' + nome, gaveta, de=abre, ate=fecha)
    c.peca('aberta-' + nome, 'gaveta-escolhida', *c.p(x - 6, y - 6), c.e, de=abre, ate=fecha, seca=True)
    return c.p(x + w * .6, y + h * .66)


def sair(c, nome, pega, voo=.42):
    """O bloco tocado sai da gaveta e encaixa na mesa. Devolve o ponto do toque."""
    x, y = c.p(*lugar(c, nome))
    c.peca('sai-' + nome, f'{AULA}-{BLOCOS[nome][1]}', *c.p(*NA_GAVETA), c.e, de=pega, ate=mais(pega, voo + .08), seca=True,
           mover=[dict(em=mais(pega, .04), x=round(x, 2), y=round(y, 2), duracao=voo, arco=0)])
    bloco(c, nome, de=mais(pega, voo + .06))
    c.k.som(mais(pega, voo + .02), 'madeira', .5)
    return c.p(NA_GAVETA[0] + 74, NA_GAVETA[1] + 50)


def gato(c, *pulos):
    x, y = c.casa(*CASA_DO_GATO)
    mover = [passo for em in pulos for passo in salto(x, y, x, y, 58 * c.e, em, .54)]
    c.ator('gato', *CASA_DO_GATO, **({'mover': mover} if mover else {}))
    for em in pulos:
        c.k.som(mais(em, .5), 'passo', .4)


def rodar(c, verde, toque, palma=False):
    """A bandeira verde começa o jogo e só o toque no gato faz alguma coisa. O pulo vem antes do som, como no motor."""
    roda(c, 'verde', VERDE, .64, mais(verde, -.7), mais(verde, .18))
    c.parte('selo-rodando', f'{AULA}-selo-rodando', de=verde)
    roda(c, 'gato', (GATO[0], GATO[1] - 26), .8, mais(verde, .72), toque)
    gato(c, mais(toque, .08))
    if palma:
        c.k.som(mais(toque, .66), 'palma-do-jogo', .95)
    return [(verde, c.p(*VERDE), True), (toque, c.p(*GATO), True), (mais(toque, .62), c.p(740, 655), False)]


def verificar(c, ver):
    x, y = c.foco('verificar', VERIFICAR, ver)
    return mais(ver, 1.42), (x, y)


def perto_do_palco(c):
    return quadro(c.k, *c.p(1000, 340), 960)


def guiar(c, comeca, palco, ver, clique, paradas):
    """A câmera mostra a mesa inteira, chega no jogo e termina no botão, sem tirar nada do lugar."""
    c.mao(comeca, *paradas, sai=mais(clique, .32), fora=(874, 1100))
    c.plano('conjunto', 'helena', ate=mais(palco, -.5))
    c.plano('proximo', 'palco', *perto_do_palco(c), de=palco, ate=mais(ver, -.55), entra=.5)
    c.plano('proximo', 'contorno-verificar', *quadro(c.k, *c.p(1080, 789), 640), de=ver, entra=.55)
    c.k.gesto('helena', T('agora é a sua vez', .3), 'apresentar', 1.2)


# ── Parte 1 · Estátua! ─────────────────────────────────────────────────────────────────────
def p01():
    chao, longe = 175, ('debinha-crianca', 1600, 175, 1.05)
    k = ClipeJogo('faisca-voo-jardim', [dict(id='helena', x=390, y=70, escala=1.16), dict(id='dede-crianca', x=1080, y=chao, escala=1.05),
                                        dict(id='debinha-crianca', x=1392, y=chao, escala=1.05)])
    k.r['dialogos'] = [dict(ator='dede-crianca', fala='Aqui eu só pulo quando alguém toca!', tomada='fala-dede-toca-1')]
    k.r['situacoes'] = [dict(acao='a Debinha toca no ombro e só então o Dedé pula', ilustracao='contorno-toque-3'),
                        dict(acao='o gato do jogo espera o toque', ilustracao='ator-gato-7')]
    todos, dupla = ['helena', 'dede-crianca', 'debinha-crianca'], ['dede-crianca', 'debinha-crianca']
    ombro = (1126, 460)
    perto = quadro(k, 1240, 526, 1484)

    a = T('ele só pode pular', -.1)
    c = k.cena(None, a, elenco=todos)
    c.plano('conjunto', 'helena', atores=[longe])
    k.gesto('helena', T('o dedé e a', .1), 'apresentar', 1.7)

    b = T('ela chega perto', -.12)
    c = k.cena(a, b, elenco=dupla)
    c.peca('contorno-ombro', 'contorno-redondo', ombro[0] - 48, ombro[1] - 48, .8, de=T('toca no ombro dele', .02), seca=True)
    c.plano('proximo', 'dede-crianca', *perto, atores=[longe])

    def toca_e_pula(c, toca, pula):
        c.peca('contorno-toque', 'contorno-redondo', ombro[0] - 48, ombro[1] - 48, .8, de=toca, ate=mais(toca, .42), seca=True)
        k.som(toca, 'clique', .5)
        k.gesto('debinha-crianca', mais(toca, .02), 'apontar-e', .5, f'contorno-toque-{c.n}')
        k.gesto('dede-crianca', pula, 'pular', .57)
        k.som(mais(pula, .46), 'passo', .5)

    d = T('se ninguém tocar', -.12)
    c = k.cena(b, d, elenco=dupla)
    toca_e_pula(c, T('toca e ele pula', .06), T('ele pula aqui', .06))
    c.plano('proximo', 'dede-crianca', *perto)

    e = T('tocou aconteceu', -.08)
    c = k.cena(d, e, elenco=todos)
    c.plano('conjunto', 'helena', atores=[longe])
    k.gesto('helena', T('o que ele faz', .06), 'escuta')
    k.gesto('helena', T('fica parado', .34), 'apresentar', 1.3)

    f = T('não tocou não', -.14)
    c = k.cena(e, f, elenco=dupla)
    toca_e_pula(c, T('tocou aconteceu', .16), T('aconteceu não tocou', .08))
    c.plano('proximo', 'dede-crianca', *perto)

    g = T('o gato do jogo', -.12)
    c = k.cena(f, g, elenco=dupla)
    c.plano('proximo', 'dede-crianca', *perto, atores=[longe])

    # O jogo pronto, igual ao que fica embaixo do vídeo: a bandeira primeiro e o gato depois.
    c = k.cena(g, None, elenco=['helena'])
    jx, jy, jk = 676, 116, 1.2
    c.peca('jogo-pronto', 'jogo-pronto', jx, jy, jk)
    s = jk * K
    gx, gy = jx + jk * CENA_EM[0] + s * CASA[0] * 2.5, jy + jk * CENA_EM[1] + s * CASA[1] * 2.5
    c.peca('ator-gato', 'ator-gato', gx - 55 * s, gy - 54 * s, s)
    bx, by = jx + jk * BANDEIRA[0], jy + jk * BANDEIRA[1]
    fala, troca, fim = T('na bandeira verde para', .02), T('toque no gato', .02), T('o que será que', -.02)
    c.peca('contorno-bandeira', 'contorno-redondo', bx - 67, by - 67, 1.12, de=fala, ate=troca, seca=True)
    c.peca('contorno-gato', 'contorno-redondo', gx - 96, gy - 96, 1.6, de=troca, ate=fim, seca=True)
    chega = T('toque na bandeira', .1)
    c.plano('conjunto', 'jogo-pronto', ate=mais(chega, -.5))
    c.plano('proximo', 'jogo-pronto', *quadro(k, jx + 576, jy + 345, 1360), de=chega, entra=.5)
    k.gesto('helena', T('o gato do jogo', .3), 'apresentar', 1.3)
    k.fechar(ID + '1')


# ── Parte 2 · Tocou, pulou ─────────────────────────────────────────────────────────────────
def p02():
    k = ClipeJogo('faisca-fin-quarto', [dict(id='helena', x=330, y=70, escala=1.16)])
    k.r['situacoes'] = [dict(acao='o gato pula quando alguém toca nele', ilustracao='bloco-tocar-4'), dict(acao='sem bloco nenhum, o toque não faz nada', ilustracao='ator-gato-3')]

    # O jogo que veio pronto. Depois dele, a mesa nova.
    a = T('agora vamos montar', -.1)
    c = k.cena(None, a, elenco=['helena'])
    lisa(c)
    e, px, py = .98, 640, 190
    gx, gy = px + e * (CASA[0] * 2.5 - 55), py + e * (CASA[1] * 2.5 - 54)
    toque = T('o toque já veio', .12)
    c.peca('palco-grande', 'cenario-praia', px, py, e)
    c.peca('grande-gato', 'ator-gato', gx, gy, e, mover=salto(gx, gy, gx, gy, 100, mais(toque, .08), .56))
    c.mao(T('o gato que pulava', -1.2), (toque, (gx + 62, gy + 84), True), (mais(toque, .62), (gx + 330, gy + 210), False), sai=mais(toque, .9), fora=(1700, 1120))
    k.som(mais(toque, .6), 'passo', .4)
    c.plano('conjunto', 'palco-grande')

    b = T('eu toco na bandeira', -.12)
    c = k.cena(a, b, elenco=['helena']).montar(AULA, AO_LADO, 'praia')
    lisa(c)
    gato(c)
    contorno(c, 'mesa', 'mesa', 139, 98, T('olha a mesa vazia', .02))
    c.plano('conjunto', 'helena')
    k.gesto('helena', T('agora vamos montar', .3), 'apresentar', 1.5)

    d = T('falta um bloco que', -.02)
    c = k.cena(b, d).montar(AULA, CHEIA, 'praia')
    lisa(c)
    gato(c)
    verde, toque = T('na bandeira verde e', .5), T('no gato e nada', .4)
    roda(c, 'verde', VERDE, .64, T('na bandeira verde e', 0), mais(verde, .18))
    c.parte('selo-rodando', f'{AULA}-selo-rodando', de=verde)
    abre = T('o que está faltando', .56)
    c.mao(T('eu toco na bandeira', -.02), (verde, c.p(*VERDE), True), (toque, c.p(*GATO), True), (mais(toque, .75), c.p(1060, 590), False),
          sai=mais(abre, -.5), fora=(1500, 1110))
    c.plano('proximo', 'palco', *quadro(k, *c.p(1000, 340), 1000), ate=mais(abre, -.5))
    c.plano('conjunto', 'base', de=abre, entra=.5)

    f = T('agora é a sua vez', -.06)
    c = k.cena(d, f, antes=T('o que está faltando', .1)).montar(AULA, CHEIA, 'praia')
    lisa(c)
    gato(c)
    abre1, pega1 = T('gaveta amarela', .5), T('no bloco e ele', .3)
    abre2, pega2 = T('gaveta azul eu', .56), T('no pular ele encaixa', .42)
    p1 = abrir(c, 'quando', T('ele fica na gaveta', .1), abre1, mais(pega1, .05))
    contorno(c, 'na-gaveta-tocar', 'tocar', *NA_GAVETA, T('e tem uma mãozinha', .05), pega1)
    t1 = sair(c, 'tocar', pega1)
    roda(c, 'gato-do-palco', (GATO[0], GATO[1] - 26), .8, T('o gato já está', .05), T('está nele', .28))
    contorno(c, 'gato-do-bloco', 'campo', *CAMPO_GATO, T('está nele', .28), T('agora falta o que', .1))
    p2 = abrir(c, 'mover', T('na gaveta azul', 0), abre2, mais(pega2, .05))
    contorno(c, 'na-gaveta-pular', 'pular', *NA_GAVETA, mais(abre2, .08), pega2)
    t2 = sair(c, 'pular', pega2)
    no_bloco(c, 'encaixou', 'pular', T('embaixo da mãozinha pronto', .02), T('pronto o gato vai', -.05))
    no_bloco(c, 'resposta', 'tocar', T('vai esperar ele só', .02), T('agora é a sua vez', -.12))
    c.mao(T('falta um bloco que', .5), (abre1, p1, True), (T('e tem uma mãozinha', .4), (t1[0] + 90, t1[1] + 110), False), (pega1, t1, True),
          (mais(pega1, .7), c.p(440, 640), False), (abre2, p2, True), (mais(abre2, .56), (t2[0] + 60, t2[1] + 60), False), (pega2, t2, True),
          sai=mais(pega2, .25), fora=(1300, 1110))
    # A mesa e o palco inteiros na pergunta; perto só na hora de tocar.
    perto = quadro(k, *c.p(400, 330), 1130)
    c.plano('conjunto', 'moldura', ate=T('ele fica na gaveta', -.42))
    # A câmera fica parada: só o alvo muda, porque cada peça existe num trecho.
    c.plano('proximo', 'contorno-botao-quando', *perto, de=T('ele fica na gaveta', .12), ate=abre1, entra=.54)
    c.plano('proximo', 'aberta-quando', *perto, de=abre1, ate=pega1)
    c.plano('proximo', 'sai-tocar', *perto, de=pega1, ate=mais(pega1, .49))
    c.plano('proximo', 'bloco-tocar', *perto, de=mais(pega1, .49), ate=T('repare o gato', -.12))
    c.plano('conjunto', 'moldura', de=T('repare o gato', .4), ate=T('na gaveta azul', -.6), entra=.52)
    c.plano('proximo', 'bloco-tocar', *perto, de=T('na gaveta azul', -.05), ate=T('pronto o gato vai', -.08), entra=.55)
    c.plano('conjunto', 'moldura', de=T('pronto o gato vai', .42), entra=.5)

    c = k.cena(f, None, elenco=['helena']).montar(AULA, GUIA, 'praia', parte=2)
    lisa(c)
    abre1, pega1, abre2, pega2 = T('ponha a mãozinha', -.12), T('mãozinha e embaixo', .2), T('embaixo dela o', .32), T('o pular toque', .22)
    verde, toque = T('na bandeira verde e', .5, 2), T('toque no gato funcionou', .56)
    ver = T('toque em verificar projeto', -.1)
    p1 = abrir(c, 'quando', mais(abre1, -.6), abre1, mais(pega1, .05))
    contorno(c, 'na-gaveta-tocar', 'tocar', *NA_GAVETA, mais(abre1, .06), pega1)
    t1 = sair(c, 'tocar', pega1)
    p2 = abrir(c, 'mover', mais(abre2, -.45), abre2, mais(pega2, .05))
    contorno(c, 'na-gaveta-pular', 'pular', *NA_GAVETA, mais(abre2, .06), pega2)
    t2 = sair(c, 'pular', pega2)
    jogo = rodar(c, verde, toque)
    clique, botao = verificar(c, ver)
    guiar(c, T('agora é a sua vez', .1), mais(verde, -.3), ver, clique,
          [(abre1, p1, True), (pega1, t1, True), (abre2, p2, True), (pega2, t2, True), *jogo, (clique, botao, True)])
    k.fechar(ID + '2')


# ── Parte 3 · Tocou, fez um som ────────────────────────────────────────────────────────────
def p03():
    k = ClipeJogo('faisca-fin-quarto', [dict(id='helena', x=330, y=70, escala=1.16)])
    k.r['situacoes'] = [dict(acao='um toque só e duas respostas: o pulo e o som', ilustracao='bloco-som-3')]

    a = T('bate palma comigo', -.12)
    c = k.cena(None, a, elenco=['helena']).montar(AULA, AO_LADO, 'praia', rodando=True)
    lisa(c)
    bloco(c, 'tocar')
    bloco(c, 'pular')
    toque = T('tocou pulou', -.02)
    gato(c, T('pulou agora', 0))
    c.mao(T('tocou pulou', -1.3), (toque, c.p(*GATO), True), (mais(toque, .66), c.p(1060, 590), False), sai=mais(toque, .9), fora=(1500, 1110))
    c.plano('conjunto', 'helena')
    k.gesto('helena', T('agora o seu gato', .3), 'apresentar', 1.4)

    b = T('os sons moram', -.02)
    c = k.cena(a, b, elenco=['helena'])
    c.plano('medio-da-professora', 'helena', 1.72, 960, 350, atores=[('helena', 960, 70, 1.16)])
    k.gesto('helena', T('uma duas', .06), 'palma')
    k.gesto('helena', T('duas os sons', -.06), 'palma')
    # Na pausa, ela bate as duas palmas de novo, devagar, com a criança.
    k.r['esperaViva'] = True
    juntas = [T('duas os sons', .95), T('duas os sons', 1.95)]
    for i, em in enumerate(juntas, 1):
        k.gesto('helena', em, 'palma', junto=True)
        c.peca(f'sai-junto-{i}', f'conta-{i}', 1290, 190, .82, de=mais(em, -.05), ate=mais(em, .93), seca=True, junto=True)
    k.gesto('helena', T('duas os sons', 2.65), 'repouso', junto=True)
    k.gesto('helena', T('duas os sons', .3), 'cara-feliz', 2.85, junto=True)

    d = T('agora é a sua vez', -.06)
    c = k.cena(b, d, antes=T('uma duas', -.6)).montar(AULA, CHEIA, 'praia')
    lisa(c)
    gato(c)
    bloco(c, 'tocar')
    bloco(c, 'pular')
    abre, pega = T('gaveta rosa a', .46), T('toco nele e ele', .12)
    p = abrir(c, 'som', T('os sons moram', .1), abre, mais(pega, .05))
    contorno(c, 'na-gaveta-som', 'som', *NA_GAVETA, T('este bloco com', .02), pega)
    t = sair(c, 'som', pega)
    no_bloco(c, 'encaixou', 'som', T('embaixo do pular olha', 0), T('olha o toque é', -.05))
    no_bloco(c, 'um-so', 'tocar', T('o toque é um', .02), T('embaixo da mãozinha', -.02))
    apaga = T('que duas coisas', -.02)
    no_bloco(c, 'primeira', 'pular', T('agora são duas', .02), apaga)
    no_bloco(c, 'segunda', 'som', T('coisas que duas', -.04), apaga)
    no_bloco(c, 'pula', 'pular', T('ele pula e', .02), T('e faz um som', -.02))
    no_bloco(c, 'soa', 'som', T('e faz um som', -.02))
    c.mao(T('os sons moram', .1), (abre, p, True), (T('este bloco com', .35), (t[0] + 110, t[1] + 110), False), (pega, t, True),
          sai=mais(pega, .3), fora=(1300, 1110))
    perto = quadro(k, *c.p(400, 330), 1130)
    abre_quadro = T('que duas coisas', .5)
    c.plano('proximo', 'bloco-pular', *perto, ate=mais(abre_quadro, -.5))
    c.plano('conjunto', 'moldura', de=abre_quadro, ate=T('ele pula e', .06), entra=.5)
    c.plano('proximo', 'bloco-pular', *perto, de=T('ele pula e', .5), entra=.44)

    c = k.cena(d, None, elenco=['helena']).montar(AULA, GUIA, 'praia', parte='dois')
    lisa(c)
    bloco(c, 'tocar')
    bloco(c, 'pular')
    abre, pega = T('ponha o som embaixo', -.05), T('embaixo do pular toque', .2)
    verde, toque = T('na bandeira verde e', .5), T('no gato funcionou', .22)
    ver = T('toque em verificar projeto', .16)
    p = abrir(c, 'som', mais(abre, -.62), abre, mais(pega, .05))
    contorno(c, 'na-gaveta-som', 'som', *NA_GAVETA, mais(abre, .06), pega)
    t = sair(c, 'som', pega)
    jogo = rodar(c, verde, toque, palma=True)
    clique, botao = verificar(c, ver)
    guiar(c, T('agora é a sua vez', .1), mais(verde, -.3), ver, clique, [(abre, p, True), (pega, t, True), *jogo, (clique, botao, True)])
    k.fechar(ID + '3')


# ── Parte 4 · A resposta é sua ─────────────────────────────────────────────────────────────
CARINHAS = [('feliz', 116), ('triste', 214), ('brava', 312), ('surpresa', 410)]


def p04():
    k = ClipeJogo('faisca-fin-quarto', [dict(id='helena', x=330, y=70, escala=1.16),
                                        dict(id='zappy', x=1230, y=120, escala=1.1, de=T('posso escolher qualquer', -.55), ate=T('e o seu gato', .2))])
    k.r['dialogos'] = [dict(ator='zappy', fala='Posso escolher qualquer um?', tomada='fala-zappy-toca-1')]
    k.r['situacoes'] = [dict(acao='escolher a carinha do gato', ilustracao='gaveta-carinhas-9'), dict(acao='escolher outro som', ilustracao='gaveta-sons-2')]

    def pilha(c):
        lisa(c)
        for nome in ('tocar', 'pular', 'som'):
            bloco(c, nome)

    a = T('o gato também pode', -.1)
    c = k.cena(None, a, elenco=['helena'])
    perto = T('mostra para mim', .1)
    c.plano('medio-da-professora', 'helena', 1.62, 960, 372, ate=mais(perto, -.6), atores=[('helena', 960, 62, 1.16)])
    c.plano('medio-da-professora', 'helena', 1.97, 960, 324, de=perto, entra=.6, atores=[('helena', 960, 62, 1.16)])
    k.gesto('helena', T('imagina que alguém', .4), 'pensar', 1.6)
    k.gesto('helena', T('mostra para mim', .3), 'apresentar', 1.05)
    k.r['esperaViva'] = True
    k.gesto('helena', T('você faz eu', .5), 'cara-curiosa', 4.1, junto=True)
    k.gesto('helena', T('surpresa o gato', -.05), 'cara-surpresa', 1.25, boca_apos=.32)

    # Uma tela só para as três explicações: o motor aceita até 2.000 objetos por filme.
    b, d = T('tem feliz triste', -.03), T('e no bloco do', -.05)
    f = T('posso escolher qualquer', -.1)
    c = k.cena(a, f, elenco=['helena']).montar(AULA, CHEIA, 'praia')
    pilha(c)
    gato(c)
    roda(c, 'gato', (GATO[0], GATO[1] - 26), .8, T('o gato também pode', .06), T('as carinhas moram', 0))
    abre = T('gaveta roxa tem', .46)
    p = abrir(c, 'jeito', T('as carinhas moram', .05), abre, b)
    contorno(c, 'na-gaveta-cara', 'cara', *NA_GAVETA, mais(abre, .06), b)
    t = c.p(NA_GAVETA[0] + 60, NA_GAVETA[1] + 52)

    # No corte, a Carinha já está na mesa, com o menu aberto. Só a palavra falada acende; ninguém escolhe pela criança.
    bloco(c, 'cara', de=b)
    # A Helena faz cada carinha ao lado do menu, na palavra em que ela acende.
    rosto = Tela(k, 9, b, d, True, b, ['helena'])
    rosto.sai = d
    rosto.montar(AULA, AO_LADO, 'praia')
    pilha(rosto)
    bloco(rosto, 'cara')
    rosto.peca('gaveta-carinhas', f'{AULA}-escolha-carinhas', *rosto.p(102, 403), rosto.e, seca=True)
    falas = [T('feliz triste brava', .02), T('triste brava e', .02), T('brava e surpresa', .02), T('surpresa e no', .02)]
    caras = ['cara-feliz', 'cara-triste', 'cara-brava', 'cara-surpresa']
    segundos = [.92, .7, .82, 1.06]
    for (nome, x), de, ate, cara, s in zip(CARINHAS, falas, [*falas[1:], mais(d, -.07)], caras, segundos):
        contorno(rosto, nome, 'opcao', x, 417, de, ate)
        k.gesto('helena', de, cara, s, boca_apos=.42)

    palma = T('na palma e', .42)
    no_bloco(c, 'bloco-som', 'som', T('no bloco do som', .02), T('eu toco na palma', .1))
    contorno(c, 'palma', 'campo', *CAMPO_SOM, T('eu toco na palma', .1), palma)
    c.peca('gaveta-sons', f'{AULA}-escolha-sons', *c.p(164, 329), c.e, de=palma, seca=True)
    contorno(c, 'sino', 'opcao', 276, 343, T('o sino e', .06), T('o bicho posso', .06))
    contorno(c, 'bicho', 'opcao', 374, 343, T('o bicho posso', .06))
    c.mao(T('as carinhas moram', .1), (abre, p, True), (mais(abre, .66), t, True), ate=b, fora=(1300, 1110))
    c.mao(T('no bloco do som', .3), (palma, c.p(318, 288), True), sai=mais(palma, .3), fora=(1080, 1000), id='mao-som')
    detalhe = quadro(k, *c.p(330, 320), 860)
    c.plano('conjunto', 'moldura', ate=T('as carinhas moram', -.12))
    c.plano('proximo', 'bloco-tocar', *quadro(k, *c.p(400, 330), 1130), de=T('as carinhas moram', .4), ate=b, entra=.52)
    for p in k.r['pecas']:
        if p['id'] in rosto.ids:
            p['seca'] = True          # entra e sai no corte
    so_o_estudio = c.planos[:]
    rosto.plano('detalhe', 'gaveta-carinhas', *quadro(k, 720, 430, 1032), atores=[('helena', 420, 158, 1.55)])
    rosto.planos[0]['compor'].append(dict(ids=[*c.ids], ocultar=True))
    c.planos += rosto.planos
    c.plano('detalhe', 'bloco-som', *detalhe, de=d)
    for p in [*so_o_estudio, c.planos[-1]]:
        p['compor'].append(dict(ids=['helena'], ocultar=True, firme=True))

    g = T('e o seu gato', -.1)
    c = k.cena(f, g, elenco=['helena', 'zappy'])
    c.plano('conjunto', 'zappy', atores=[('helena', 640, 70, 1.3)])
    k.gesto('helena', T('pode zappy', .02), 'apresentar', 1.3)

    # A pergunta e a vez da criança usam a mesma tela: a mesa com os três blocos que ela já tem.
    c = k.cena(g, None, elenco=['helena']).montar(AULA, GUIA, 'praia', parte='dois-envio')
    pilha(c)
    k.gesto('helena', T('e o seu gato', .3), 'escuta')
    k.gesto('helena', T('tocar nele', .75), 'cara-curiosa', 3, junto=True)
    k.gesto('helena', T('agora é a sua vez', .3), 'apresentar', 1.2)
    abre, fecha = T('outro som ou', -.12), T('ou uma carinha', -.3)
    roxa, solta = T('ou uma carinha', .3), T('toque na bandeira', -.12)
    contorno(c, 'campo-som', 'campo', *CAMPO_SOM, T('experimente outro', .02), abre)
    c.peca('gaveta-sons', f'{AULA}-escolha-sons', *c.p(164, 329), c.e, de=abre, ate=fecha, seca=True)
    p = abrir(c, 'jeito', mais(roxa, -.5), roxa, solta)
    contorno(c, 'na-gaveta-cara', 'cara', *NA_GAVETA, mais(roxa, .06), solta)
    verde, toque = T('na bandeira verde e', .58), T('no gato quando ficar', .3)
    jogo = rodar(c, verde, toque, palma=True)
    envia, confirma = T('toque em enviar meu', -.05), T('se quiser conte', -.12)
    fim = T('toque em enviar', .52, 2)
    enviar = c.foco('enviar', ENVIAR, envia, confirma)
    c.peca('verificar-sombra', 'escurecer-estudio', *c.p(-17, -57), c.e, de=confirma, seca=True)
    c.peca('verificar-janela', 'janela-convite', *c.p(384, 194), c.e, de=confirma, seca=True)
    contorno_da_pergunta = c.p(384 + 12 - 7, 194 + 137 - 7)
    c.peca('verificar-pergunta', 'contorno-pergunta', *contorno_da_pergunta, c.e, de=T('conte como foi', .02), ate=T('depois toque em enviar', -.05), seca=True)
    x, y, w, z = CONFIRMAR
    c.peca('verificar-foco', 'foco-confirmar', *c.p(x - 14, y - 14), c.e, de=T('depois toque em enviar', .05), seca=True)
    campo = c.p(318, 288)
    c.mao(T('agora é a sua vez', .5), (abre, campo, True), (fecha, campo, True), (roxa, p, True), (solta, p, True), *jogo,
          (mais(confirma, -.1), enviar, True), (mais(confirma, .6), c.p(960, 690), False),
          (fim, c.p(x + w * .76, y + z * .72), True), sai=mais(fim, .3), fora=(1410, 1110))
    palco = mais(verde, -.12)
    c.plano('conjunto', 'helena', ate=mais(palco, -.5))
    c.plano('proximo', 'palco', *perto_do_palco(c), de=palco, ate=mais(envia, -.63), entra=.5)
    c.plano('proximo', 'contorno-enviar', *quadro(k, *c.p(1058, 74), 640), de=envia, ate=confirma, entra=.63)
    c.plano('proximo', 'verificar-janela', *quadro(k, *c.p(640, 414), 808), de=confirma)
    k.fechar(ID + '4')


if __name__ == '__main__':
    gerar()
    gerar_barras()
    for parte in sys.argv[1:] or '1234':
        (p01, p02, p03, p04)[int(parte) - 1]()
