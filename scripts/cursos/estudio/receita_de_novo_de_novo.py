"""De novo, de novo! · as quatro partes. Rode com python -B scripts/cursos/estudio/receita_de_novo_de_novo.py.

O Repetir cresce, muda de número e abraça os blocos como no editor. A mão toca ou leva com o dedo, um destaque por vez.
"""
import math
import sys

from arte_barra_estudio import CONFIRMAR, ENVIAR, VERIFICAR, gerar_barras
from arte_cena_viva import CASA
from arte_de_novo_de_novo import gerar
from arte_oi_gato import BANDEIRA, CENA_EM, K
from receita_cena_viva import AO_LADO, CHEIA, GUIA, ClipeJogo, T, lisa, mais, quadro, salto

AULA = 'de-novo-de-novo'
ID = 'criacao-de-jogos-faisca-a04-p0'
CASA_DO_SAPO = (3, 2)
SAPO = (1042, 424)                # o meio do sapo, na tela de 1280 × 800
VERDE, VERMELHO = (765, 199), (837, 199)
NA_GAVETA = (145, 95)             # o primeiro bloco de cada gaveta
NUMERO = (320, 189)               # o campo do número, no Repetir encaixado
MENU = (155, 264)
OPCAO = dict(dois=169, tres=267, quatro=365, sempre=463)
# bloco: (lugar na mesa, arte, contorno)
BLOCOS = dict(vazio=((153, 181), 'vazio-repetir', 'repetir-vazio'), dois=((153, 181), 'dois-repetir', 'repetir'), tres=((153, 181), 'tres-repetir', 'repetir'),
              sempre=((153, 181), 'sempre-repetir', 'repetir'), cheio=((153, 181), 'cheio-repetir', 'repetir-cheio'), comecar=((153, 111), 'bloco-00-comecar', None),
              pular=((169, 255), 'dois-pular', 'pular'), sino=((153, 352), 'tres-nota', 'nota'), sinodentro=((169, 320), 'cheio-nota', 'nota'))
GAVETAS = dict(repetir='repetir-e-decidir', mover='mover', som='som')


def bloco(c, nome, id=None, **campos):
    (x, y), arte, _ = BLOCOS[nome]
    c.peca('bloco-' + (id or nome), f'{AULA}-{arte}', *c.p(x, y), c.e, seca=True, **campos)


def contorno(c, id, forma, x, y, de, ate=None):
    c.peca('contorno-' + id, 'contorno-' + forma, *c.p(x - 7, y - 7), c.e, de=de, ate=ate, seca=True)


def no_bloco(c, id, nome, de, ate=None):
    contorno(c, id, BLOCOS[nome][2], *BLOCOS[nome][0], de, ate)


def roda(c, id, centro, k, de, ate=None):
    x, y = c.p(*centro)
    c.peca('contorno-' + id, 'contorno-redondo', x - 60 * k * c.e, y - 60 * k * c.e, round(k * c.e, 4), de=de, ate=ate, seca=True)


def abrir(c, nome, avisa, abre, fecha):
    """O botão ganha um contorno, a mão toca e a gaveta abre. Devolve o ponto do toque."""
    gaveta = f'{AULA}-gaveta-{GAVETAS[nome]}'
    x, y, w, h = c.m[gaveta + '-botao']
    if avisa:
        roda(c, 'botao-' + nome, (x + w / 2, y + h / 2), 1, avisa, abre)
    c.parte('gaveta-' + nome, gaveta, de=abre, ate=fecha)
    c.peca('aberta-' + nome, 'gaveta-escolhida', *c.p(x - 6, y - 6), c.e, de=abre, ate=fecha, seca=True)
    return c.p(x + w * .6, y + h * .66)


def sair(c, nome, pega, voo=.42, id=None, ate=None, fica=True):
    """O bloco tocado sai da gaveta e encaixa. Devolve o ponto do toque."""
    x, y = c.p(*BLOCOS[nome][0])
    c.peca('sai-' + (id or nome), f'{AULA}-{BLOCOS[nome][1]}', *c.p(*NA_GAVETA), c.e, de=pega, ate=mais(pega, voo + .08), seca=True,
           mover=[dict(em=mais(pega, .04), x=round(x, 2), y=round(y, 2), duracao=voo, arco=0)])
    if fica:
        bloco(c, nome, id, de=mais(pega, voo + .06), ate=ate)
    c.k.som(mais(pega, voo + .02), 'madeira', .5)
    return c.p(NA_GAVETA[0] + 74, NA_GAVETA[1] + 46)


def levar(c, nome, de_onde, pega, solta, arte=None, dedo=(74, 46)):
    """O dedo segura o bloco, leva devagar e solta. Devolve as paradas da mão."""
    a, b = c.p(*de_onde), c.p(*BLOCOS[nome][0])
    tempo = lambda t0, t1: round(t1['offset'] - t0['offset'], 4) if t0['fala'] == t1['fala'] and t0['vez'] == t1['vez'] else None
    leva = tempo(pega, solta)
    if not leva:
        raise ValueError('Conte o arrasto a partir da mesma fala.')
    anda = round(leva - .3, 3)
    c.peca('sai-leva-' + nome, f'{AULA}-{arte or BLOCOS[nome][1]}', *a, c.e, de=pega, ate=mais(solta, .02), seca=True,
           mover=[dict(em=mais(pega, .2), x=round(b[0], 2), y=round(b[1], 2), duracao=anda, arco=0)])
    c.k.som(solta, 'madeira', .5)
    ponta = lambda p: (p[0] + dedo[0] * c.e, p[1] + dedo[1] * c.e)
    return [(pega, ponta(a), True), (mais(pega, .25 + anda), ponta(b), False, anda)]


def sapo(c, *pulos, conta=()):
    """`conta`: os pulos que ganham o número ao lado. A ordem dos pulos é a do filme."""
    x, y = c.casa(*CASA_DO_SAPO)
    mover = [m for em in pulos for m in salto(x, y, x, y, 58 * c.e, em, .5)]
    c.ator('sapo', *CASA_DO_SAPO, **({'mover': mover} if mover else {}))
    for em in pulos:
        c.k.som(mais(em, .47), 'passo', .4)
    for i, em in enumerate(conta):
        nx, ny = c.p(SAPO[0] + 62, SAPO[1] - 96)
        c.peca(f'sai-conta-{i + 1}', f'conta-{i + 1}', nx, ny, round(.62 * c.e, 4), de=mais(em, .06), ate=mais(conta[i + 1], .06) if i + 1 < len(conta) else mais(em, 1.3), seca=True)


def rodar(c, verde, n, depois=.3):
    """A bandeira verde começa o jogo e o sapo repete. Devolve as paradas da mão e o instante em que o último pulo acaba."""
    roda(c, 'verde', VERDE, .64, mais(verde, -.7), mais(verde, .18))
    c.parte('selo-rodando', f'{AULA}-selo-rodando', de=verde)
    pulos = [mais(verde, depois + .6 * i) for i in range(n)]
    sapo(c, *pulos, conta=pulos)
    return [(verde, c.p(*VERDE), True), (mais(verde, .62), c.p(690, 640), False)], mais(pulos[-1], .52)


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


def quarto(**zappy):
    return ClipeJogo('faisca-fin-quarto', [dict(id='helena', x=330, y=70, escala=1.16), *([dict(id='zappy', x=1775, y=470, escala=.56, **zappy)] if zappy else [])])


def volta_no_repetir(c, t, voltas, segundos, y1=333):
    """O pontinho corre por dentro do Repetir e não passa para o bloco de baixo."""
    cantos = [(161, 246), (425, 246), (425, y1), (161, y1)]
    p = [c.p(x - 13, y - 13) for x, y in cantos]
    lados = [.36, .14, .36, .14]
    mover, em = [], .05
    for _ in range(voltas):
        for i, q in enumerate([p[1], p[2], p[3], p[0]]):
            d = segundos * lados[i]
            mover.append(dict(em=mais(t, em), x=round(q[0], 2), y=round(q[1], 2), duracao=round(d - .004, 4), arco=0))
            em += d
    c.peca('sai-ponto', 'ponto', *p[0], c.e, de=t, ate=mais(t, em + .05), seca=True, mover=mover)


# ── Parte 1 · Faz de novo ──────────────────────────────────────────────────────────────────
def p01():
    k = ClipeJogo('faisca-licenca-sala', [dict(id='helena', x=420, y=86, escala=1.2), dict(id='dede-crianca', x=1190, y=130, escala=1.16)])
    k.r['dialogos'] = [dict(ator='dede-crianca', fala='Essa dança eu faço o dia inteiro!', tomada='fala-dede-de-novo-1')]
    k.r['situacoes'] = [dict(acao='o mesmo passo, três vezes', ilustracao='cartao-passo-1-4'), dict(acao='o sapo do jogo também repete', ilustracao='ator-sapo-6')]
    dupla = ['helena', 'dede-crianca']

    a = T('o dedé inventou', -.12)
    c = k.cena(None, a, elenco=['helena'])
    c.plano('medio-da-professora', 'helena', 1.42, 960, 392, atores=[('helena', 960, 86, 1.16)])
    k.gesto('helena', T('levanta daí', .02), 'maos-ao-alto', 1.5)

    b = T('olha o passo dele', -.12)
    c = k.cena(a, b, elenco=dupla)
    c.plano('conjunto', 'helena')
    k.gesto('helena', T('o dedé inventou', .1), 'apontar-d', 1.5, 'dede-crianca')
    k.gesto('dede-crianca', T('essa dança eu', .1), 'apresentar', 1.5)

    d = T('o passo é sempre igual', -.1)
    c = k.cena(b, d, elenco=['dede-crianca'])
    vezes = [T('braços para cima de', -.08), T('braços para cima e', -.08), T('e de novo o', -.02)]
    for i, em in enumerate(vezes, 1):
        c.peca(f'sai-vez-{i}', f'conta-{i}', 1450, 190, 1.25, de=mais(em, .1), ate=mais(vezes[i], .1) if i < 3 else None, seca=True)
        k.gesto('dede-crianca', em, 'maos-ao-alto', .82 if i < 3 else .8)
        k.som(mais(em, .12), 'tecido', .7)
    c.plano('proximo', 'dede-crianca', *quadro(k, 1200, 560, 1500))

    e = T('agora é você', -.12)
    c = k.cena(d, e, elenco=['helena'])
    x0, passo = 716, 380
    for i in range(3):
        c.peca(f'cartao-passo-{i + 1}', 'dede-passo', x0 + passo * i, 250, 1.02)
    c.peca('contorno-1', 'contorno-cartao-do-passo', x0 - 7, 243, 1.02, de=T('o passo é sempre', .3), ate=T('ele só faz mais', -.02), seca=True)
    c.peca('contorno-2', 'contorno-cartao-do-passo', x0 + passo - 7, 243, 1.02, de=T('ele só faz mais', -.02), ate=T('mais uma vez', .1), seca=True)
    c.peca('contorno-3', 'contorno-cartao-do-passo', x0 + 2 * passo - 7, 243, 1.02, de=T('mais uma vez', .1), seca=True)
    c.plano('conjunto', 'helena', atores=[('helena', 360, 86, 1.2)])
    k.gesto('helena', T('o passo é sempre igual', .1), 'apontar-d', 2.4, 'cartao-passo-1-4')

    f = T('o sapo do jogo', -.12)
    c = k.cena(e, f, elenco=dupla)
    c.plano('conjunto', 'helena')
    k.gesto('helena', T('agora é você', .1), 'apresentar', 1.2)
    k.gesto('helena', T('ufa você repetiu', .7), 'comemorar', 1.5)
    k.gesto('dede-crianca', T('ufa você repetiu', .8), 'maos-ao-alto', 1.3)

    # O jogo pronto, igual ao que fica embaixo do vídeo. O sapo espera a bandeira.
    c = k.cena(f, None, elenco=['helena'])
    jx, jy, jk = 676, 116, 1.2
    c.peca('jogo-pronto', 'jogo-pronto-lagoa', jx, jy, jk)
    s = jk * K
    gx, gy = jx + jk * CENA_EM[0] + s * CASA[0] * 3.5, jy + jk * CENA_EM[1] + s * CASA[1] * 2.5
    c.peca('ator-sapo', 'ator-sapo', gx - 55 * s, gy - 54 * s, s)
    bx, by = jx + jk * BANDEIRA[0], jy + jk * BANDEIRA[1]
    fala, troca = T('na bandeira verde e', .02), T('conte os pulos', .02)
    c.peca('contorno-bandeira', 'contorno-redondo', bx - 67, by - 67, 1.12, de=fala, ate=troca, seca=True)
    c.peca('contorno-sapo', 'contorno-redondo', gx - 96, gy - 96, 1.6, de=troca, seca=True)
    chega = T('toque na bandeira', .1)
    c.plano('conjunto', 'jogo-pronto', ate=mais(chega, -.5))
    c.plano('proximo', 'jogo-pronto', *quadro(k, jx + 576, jy + 345, 1360), de=chega, entra=.5)
    k.gesto('helena', T('o sapo do jogo', .3), 'apresentar', 1.3)
    k.fechar(ID + '1')


# ── Parte 2 · Dentro do Repetir ────────────────────────────────────────────────────────────
def p02():
    k = quarto()
    k.r['situacoes'] = [dict(acao='o que está dentro do Repetir acontece de novo', ilustracao='bloco-pular-3'), dict(acao='o número diz quantas vezes', ilustracao='bloco-dois-3')]

    a = T('ele mora na gaveta', -.1)
    c = k.cena(None, a, elenco=['helena']).montar(AULA, AO_LADO, 'lagoa')
    lisa(c)
    bloco(c, 'comecar')
    sapo(c)
    roda(c, 'sapo', (SAPO[0], SAPO[1] - 4), .8, T('o sapo quer', .3), T('tem um bloco', -.1))
    c.plano('conjunto', 'helena')
    k.gesto('helena', T('o sapo quer pular', .2), 'apontar-d', 1.7, 'palco-1')
    k.gesto('helena', T('tem um bloco que', .15), 'apresentar', 1.2)

    b = T('se você só tocar', -.14)
    c = k.cena(a, b).montar(AULA, CHEIA, 'lagoa')
    lisa(c)
    sapo(c)
    bloco(c, 'comecar')
    abre1, pega1 = T('que dão a volta', .42), T('toco nele e', .14)
    abre2, pega2, solta = T('na gaveta azul levo', .36), T('levo com o dedo', .1), T('levo com o dedo', 1.72)
    p1 = abrir(c, 'repetir', T('gaveta laranja a das', 0), abre1, mais(pega1, .05))
    contorno(c, 'na-gaveta-repetir', 'repetir-vazio', *NA_GAVETA, T('é o repetir eu', .02), pega1)
    t1 = sair(c, 'vazio', pega1, ate=mais(solta, .02))
    no_bloco(c, 'encaixou', 'vazio', T('embaixo do começar', .02), T('olha o repetir com', -.1))
    c.peca('vaga', 'espaco', *c.p(174, 248), c.e, de=T('tem um espaço', .16), ate=T('levo com o dedo', -.05), seca=True)
    p2 = abrir(c, 'mover', T('eu pego o pular', .05), abre2, mais(pega2, .12))
    contorno(c, 'na-gaveta-pular', 'pular', *NA_GAVETA, mais(abre2, .08), pega2)
    leva = levar(c, 'pular', NA_GAVETA, pega2, solta)
    c.peca('vaga-de-novo', 'espaco', *c.p(174, 248), c.e, de=mais(pega2, .12), ate=solta, seca=True)
    bloco(c, 'dois', 'dentro', de=mais(solta, .02))
    bloco(c, 'pular', de=mais(solta, .02))
    c.mao(T('gaveta laranja a das', .1), (abre1, p1, True), (T('é o repetir eu', .5), (t1[0] + 150, t1[1] + 100), False), (pega1, t1, True),
          sai=mais(pega1, .4), fora=(1300, 1110))
    c.mao(T('eu pego o pular', -.02), (abre2, p2, True), *leva, sai=mais(solta, .22), fora=(1300, 1110), id='mao-leva')
    perto = quadro(k, *c.p(400, 330), 1130)
    c.plano('conjunto', 'moldura', ate=T('ele mora na gaveta', .1))
    c.plano('proximo', 'bloco-comecar', *perto, de=T('ele mora na gaveta', .62), ate=T('olha o repetir com', -.08), entra=.52)
    c.plano('detalhe', 'bloco-comecar', *quadro(k, *c.p(380, 270), 780), de=T('olha o repetir com', .44), ate=T('eu pego o pular', -.36), entra=.52)
    c.plano('proximo', 'bloco-comecar', *perto, de=T('eu pego o pular', .1), entra=.46)

    # O outro gesto: só tocar. O Repetir está vazio de novo e a gaveta azul já está aberta.
    d = T('agora é a sua vez', -.1)
    c = k.cena(b, d).montar(AULA, CHEIA, 'lagoa')
    lisa(c)
    sapo(c)
    bloco(c, 'comecar')
    pega = T('tocar no pular ele', .5)
    cheio = mais(pega, .48)
    bloco(c, 'vazio', ate=cheio)
    abrir(c, 'mover', None, mais(b, -.02), mais(pega, .05))
    contorno(c, 'na-gaveta-pular', 'pular', *NA_GAVETA, T('se você só tocar', .1), pega)
    bloco(c, 'dois', de=cheio)
    t = sair(c, 'pular', pega)
    c.mao(T('se você só tocar', -.1), (pega, t, True), sai=mais(pega, .4), fora=(1300, 1110))
    fim = T('e este número', -.06)
    for i, (de, ate) in enumerate([(T('o que está dentro', .06), T('dentro acontece de', .36)), (T('acontece de novo', .3), fim)], 1):
        no_bloco(c, f'dentro-{i}', 'pular', de, ate)
    contorno(c, 'numero', 'campo', *NUMERO, T('e este número', .2), T('dois o repetir faz', .24))
    for i, em in enumerate((T('dois o repetir faz', .24), T('dois o repetir faz', .56))):
        c.peca(f'contorno-bolinha-{i + 1}', 'bolinha', *c.p(337 + 13 * i, 227), round(.5 * c.e, 4), de=em, ate=T('faz o pular duas', -.02), seca=True)
    for i, (de, ate) in enumerate([(T('faz o pular duas', .1), T('duas vezes agora', -.04)), (T('duas vezes agora', .14), None)], 1):
        no_bloco(c, f'vez-{i}', 'pular', de, ate)
    c.plano('proximo', 'bloco-comecar', *quadro(k, *c.p(400, 330), 1130), ate=T('e este número', -.1))
    detalhe = quadro(k, *c.p(380, 270), 780)
    c.plano('detalhe', 'bloco-comecar', *detalhe, de=T('e este número', .42), ate=T('então quantos pulos', -.084), entra=.52)
    c.plano('conjunto', 'moldura', de=T('então quantos pulos', .44), ate=T('dois o repetir faz', 0), entra=.52)
    c.plano('detalhe', 'bloco-comecar', *detalhe, de=T('dois o repetir faz', 0))

    c = k.cena(d, None, elenco=['helena']).montar(AULA, GUIA, 'lagoa', parte=2)
    lisa(c)
    abre1, pega1 = T('ponha o repetir', -.1), T('o repetir e dentro', .3)
    abre2, pega2 = T('dentro dele o', .22, 2), T('o pular toque', .26)
    verde, ver = T('na bandeira verde e', .5), T('toque em verificar projeto', -.02)
    cheio = mais(pega2, .48)
    bloco(c, 'comecar')
    p1 = abrir(c, 'repetir', mais(abre1, -.62), abre1, mais(pega1, .05))
    contorno(c, 'na-gaveta-repetir', 'repetir-vazio', *NA_GAVETA, mais(abre1, .06), pega1)
    t1 = sair(c, 'vazio', pega1, ate=cheio)
    p2 = abrir(c, 'mover', mais(abre2, -.42), abre2, mais(pega2, .05))
    contorno(c, 'na-gaveta-pular', 'pular', *NA_GAVETA, mais(abre2, .06), pega2)
    t2 = sair(c, 'pular', pega2)
    bloco(c, 'dois', de=cheio)
    jogo, _ = rodar(c, verde, 2)
    clique, botao = verificar(c, ver)
    guiar(c, T('agora é a sua vez', .1), mais(verde, -.3), ver, clique,
          [(abre1, p1, True), (pega1, t1, True), (abre2, p2, True), (pega2, t2, True), *jogo, (clique, botao, True)])
    k.fechar(ID + '2')


# ── Parte 3 · Mais vezes ───────────────────────────────────────────────────────────────────
def p03():
    k = quarto()
    k.r['situacoes'] = [dict(acao='repetir com blocos iguais faz uma fila comprida', ilustracao='bloco-fila-1-2'), dict(acao='o número do Repetir muda quantas vezes', ilustracao='gaveta-vezes-3')]

    a = T('eu podia pôr', -.12)
    c = k.cena(None, a, elenco=['helena']).montar(AULA, AO_LADO, 'lagoa')
    lisa(c)
    for nome in ('comecar', 'dois', 'pular'):
        bloco(c, nome)
    verde = T('pulou e pulou', -.28)
    c.parte('selo-rodando', f'{AULA}-selo-rodando', de=verde)
    sapo(c, T('pulou e pulou', .1), T('pulou de novo', .02))
    c.mao(T('pulou e pulou', -1.4), (verde, c.p(*VERDE), True), sai=mais(verde, .3), fora=(1500, 1110))
    c.plano('conjunto', 'helena')
    k.gesto('helena', T('agora ele quer pular', .1), 'comemorar', 1.2)

    # A fila é só uma ideia da Helena: ela cresce até sair do quadro.
    b = T('tem um jeito mais', -.12)
    c = k.cena(a, b, elenco=['helena'])
    lisa(c)
    bx, e = 800, 1.34
    c.peca('painel', 'balao', bx, 44, 1)
    quando = [None, T('outro pular e', .06), T('e outro e', .2), T('e outro que', .24)]
    quando += [T('que fila comprida', round(.02 + .13 * i, 3)) for i in range(5)]
    for i, em in enumerate(quando):
        y = 78 + i * 65 * e
        c.peca(f'bloco-fila-{i + 1}', f'{AULA}-dois-pular', bx + 304, y, e, de=em, seca=True)
        if em:
            k.som(em, 'madeira', .4)
    c.plano('conjunto', 'helena')
    k.gesto('helena', T('eu podia pôr', .1), 'pensar', 2.6)
    k.gesto('helena', T('que fila comprida', .1), 'surpresa', 1.2)

    d = T('agora é a sua vez', .02)
    c = k.cena(b, d).montar(AULA, CHEIA, 'lagoa')
    lisa(c)
    sapo(c)
    for nome in ('comecar', 'dois', 'pular'):
        bloco(c, nome)
    abre = T('no número do repetir', .52)
    contorno(c, 'numero', 'campo', *NUMERO, T('eu toco no número', .02), abre)
    c.peca('gaveta-vezes', f'{AULA}-escolha-vezes', *c.p(*MENU), c.e, de=abre, seca=True)
    deitado = T('e este desenho', .04)
    opcoes = [('tres', T('o três e o', .03), T('o quatro e este', .03)), ('quatro', T('o quatro e este', .03), deitado), ('sempre', deitado, T('quantas vezes você', -.1)),
              ('tres-2', T('três quatro ou', .02), T('quatro ou sem', .02)), ('quatro-2', T('quatro ou sem', .02), T('ou sem parar', .08)), ('sempre-2', T('ou sem parar', .08), T('parar agora', .44))]
    for id, de, ate in opcoes:
        contorno(c, id, 'opcao', OPCAO[id.split('-')[0]], MENU[1] + 14, de, ate)
    # O oito fica em pé e depois deita: é o desenho do botão, bem grande.
    sai = T('quantas vezes você', -.1)
    ox, oy = 462, 96
    c.peca('sai-cartao-oito', 'cartao-do-oito', *c.p(ox, oy), c.e, de=T('que parece um oito', -.05), ate=sai, seca=True)
    k8 = .74
    px, py = c.p(ox + 116 - 80 * k8, oy + 77 - 95 * k8)
    # A peça gira pelo canto: em três passos, o canto anda e o meio do oito fica parado.
    ex, ey = 80 * k8 * c.e, 95 * k8 * c.e
    deita = []
    for i in (1, 2, 3):
        g = math.radians(30 * i)
        deita.append(dict(em=mais(T('oito deitado', .28), round(.16 * (i - 1), 3)), x=round(px + ex - ex * math.cos(g) + ey * math.sin(g), 2), y=round(py + ey - ex * math.sin(g) - ey * math.cos(g), 2), duracao=.158, arco=0, graus=30 * i))
    c.peca('sai-oito', 'oito', px, py, round(k8 * c.e, 4), de=T('que parece um oito', -.05), ate=sai, seca=True, mover=deita)
    t0 = T('quer dizer sem', .1)
    centro, passos, voltas, dura = c.p(ox + 116, oy + 77), 20, 2, .78
    laco = lambda u: (centro[0] + 58 * k8 * c.e * 1.0 * math.sin(u), centro[1] + 38 * k8 * c.e * math.sin(2 * u))
    raio = 13 * .8 * c.e
    mover = []
    for i in range(1, passos * voltas + 1):
        q = laco(2 * math.pi * i / passos)
        mover.append(dict(em=mais(t0, .02 + (i - 1) * dura / passos), x=round(q[0] - raio, 2), y=round(q[1] - raio, 2), duracao=round(dura / passos - .0008, 4), arco=0))
    c.peca('sai-ponto', 'ponto', centro[0] - raio, centro[1] - raio, round(.8 * c.e, 4), de=t0, ate=mais(t0, dura * voltas + .06), seca=True, mover=mover)
    campo = c.p(NUMERO[0] + 52, NUMERO[1] + 40)
    c.mao(T('tem um jeito mais', .5), (abre, campo, True), sai=mais(abre, .3), fora=(1300, 1110))
    detalhe = quadro(k, *c.p(400, 260), 860)
    c.plano('proximo', 'bloco-comecar', *quadro(k, *c.p(400, 330), 1130), ate=T('eu toco no número', -.04))
    c.plano('detalhe', 'bloco-comecar', *detalhe, de=T('eu toco no número', -.04))

    c = k.cena(d, None, antes=T('quantas vezes você', 0), elenco=['helena']).montar(AULA, GUIA, 'lagoa', parte='dois')
    lisa(c)
    abre, muda = T('toque no número escolha', .5), T('escolha outro e', .5)
    verde, ver = T('na bandeira verde funcionou', .46), T('toque em verificar projeto', .3)
    bloco(c, 'comecar')
    bloco(c, 'dois', ate=muda)
    bloco(c, 'tres', de=muda)
    bloco(c, 'pular')
    contorno(c, 'numero', 'campo', *NUMERO, T('toque no número escolha', -.1), abre)
    c.peca('gaveta-vezes', f'{AULA}-escolha-vezes', *c.p(*MENU), c.e, de=abre, ate=mais(muda, .06), seca=True)
    contorno(c, 'tres', 'opcao', OPCAO['tres'], MENU[1] + 14, mais(abre, .1), mais(muda, .06))
    jogo, _ = rodar(c, verde, 3)
    clique, botao = verificar(c, ver)
    guiar(c, T('agora é a sua vez', .1), mais(verde, -.12), ver, clique,
          [(abre, c.p(NUMERO[0] + 52, NUMERO[1] + 40), True), (muda, c.p(OPCAO['tres'] + 56, MENU[1] + 76), True), *jogo, (clique, botao, True)])
    k.fechar(ID + '3')


# ── Parte 4 · A música da dança ────────────────────────────────────────────────────────────
def p04():
    k = quarto(de=T('e se o sino ficar', -.55), ate=T('eu seguro o sino', -.1))
    k.r['dialogos'] = [dict(ator='zappy', fala='E se o sino ficar lá dentro?', tomada='fala-zappy-de-novo-1')]
    k.r['situacoes'] = [dict(acao='o sino fora do Repetir toca uma vez só', ilustracao='bloco-sino-1'), dict(acao='o sino dentro do Repetir toca em cada volta', ilustracao='bloco-sinodentro-1')]

    a, b = T('toda dança fica', -.12), T('na gaveta rosa este', -.12)
    # Uma tela só: o sino do lado de fora, a ideia do Zappy, o sino do lado de dentro e o segredo do sem parar.
    f = T('e a sua dança vai', -.1)
    segredo = T('só um segredo', -.12)
    c = k.cena(None, f, elenco=['zappy']).montar(AULA, CHEIA, 'lagoa')
    lisa(c)
    # O sem parar da parte passada: só o botão vermelho faz o sapo descansar.
    para = T('do quadradinho e ele', .5)
    bloco(c, 'sempre', 'sempre-antes', ate=b)
    c.parte('selo-antes', f'{AULA}-selo-rodando', ate=para)
    antes = [*[T('se o seu sapo', round(.05 + .56 * i, 3)) for i in range(5)], *[T('toque no botão', round(-.1 + .56 * i, 3)) for i in range(3)]]
    roda(c, 'vermelho', VERMELHO, .64, T('no botão vermelho', .1), mais(para, .2))
    c.mao(T('toque no botão', -.2), (para, c.p(*VERMELHO), True), sai=mais(para, .45), fora=(1500, 1110), id='mao-para')
    toque_do_sino = T('um sino na', .1)
    c.peca('sai-sino-grande', 'sino', *c.p(800, 262), round(.62 * c.e, 4), de=T('vamos pôr um sino', .02), ate=b, seca=True, oscilar=dict(em=toque_do_sino, ciclos=1, periodo=.42, graus=11))
    k.som(toque_do_sino, 'sino-do-jogo', .9)
    abre, pega = T('gaveta rosa este', .5), T('toco nele e ele', .14)
    pega2, solta = T('levo com o dedo', -.25), T('levo com o dedo', 1.72)
    bloco(c, 'comecar')
    bloco(c, 'tres', de=b, ate=solta)
    bloco(c, 'pular')
    p = abrir(c, 'som', T('na gaveta rosa', -.02), abre, mais(pega, .05))
    contorno(c, 'na-gaveta-sino', 'nota', *NA_GAVETA, T('este bloco tem um', .06), pega)
    t = sair(c, 'sino', pega, ate=pega2)
    no_bloco(c, 'encaixou', 'sino', T('depois do repetir olha', .02), T('o sapo dá três', -.2))
    # Do lado de fora: três pulos e um sino.
    verde = T('o sapo dá três', -.08)
    fora = [T('o sapo dá três', round(.12 + .56 * i, 3)) for i in range(3)]
    toca = T('o sino toca uma', .16)
    no_bloco(c, 'tres-vezes', 'tres', mais(fora[0], -.02), mais(toca, -.18))
    no_bloco(c, 'uma-vez', 'sino', mais(toca, -.16), T('que ideia zappy', -.1))
    k.som(toca, 'sino-do-jogo', 1)
    c.parte('selo-rodando', f'{AULA}-selo-rodando', de=verde, ate=mais(toca, .5))
    c.mao(T('na gaveta rosa', .02), (abre, p, True), (T('este bloco tem um', .5), (t[0] + 150, t[1] + 100), False), (pega, t, True),
          sai=mais(pega, .4), fora=(1300, 1110))
    c.mao(T('o sapo dá três', -.95), (verde, c.p(*VERDE), True), sai=mais(verde, .3), fora=(1500, 1110), id='mao-comeca')
    # Do lado de dentro: cada pulo vem com um sino.
    no_bloco(c, 'segura', 'sino', T('eu seguro o sino', .1), pega2)
    leva = levar(c, 'sinodentro', BLOCOS['sino'][0], pega2, solta, dedo=(60, 46))
    bloco(c, 'cheio', de=solta, ate=segredo)
    bloco(c, 'sinodentro', de=solta, ate=segredo)
    verde2 = T('agora são três', .1)
    voltas = [T('agora são três', round(.3 + .82 * i, 3)) for i in range(3)]
    for i, em in enumerate(voltas):
        k.som(mais(em, .5), 'sino-do-jogo', 1)
        no_bloco(c, f'pulo-{i}', 'pular', em, mais(em, .48))
        no_bloco(c, f'toca-{i}', 'sinodentro', mais(em, .5), mais(em, .8))
    c.parte('selo-dentro', f'{AULA}-selo-rodando', de=verde2, ate=mais(voltas[2], .84))
    # Sem parar: o pontinho dá voltas no Repetir e o bloco de baixo fica esperando.
    bloco(c, 'sempre', de=segredo)
    bloco(c, 'sino', 'sino-embaixo', de=segredo)
    giros = [T('se o sapo pula sem', round(.1 + .58 * i, 3)) for i in range(6)]
    c.parte('selo-de-novo', f'{AULA}-selo-rodando', de=giros[0], ate=T('para ouvir o sino', -.1))
    sapo(c, *antes, *fora, *voltas, *giros, conta=fora)
    volta_no_repetir(c, T('se o sapo pula sem', .1), 4, .84)
    no_bloco(c, 'no-fim', 'sino', T('ouvir o sino no', .05), T('escolha um número', -.05))
    contorno(c, 'numero', 'campo', *NUMERO, T('escolha um número', 0))
    c.mao(T('eu seguro o sino', -.15), *leva, (verde2, c.p(*VERDE), True, .62), sai=mais(verde2, .3), fora=(1500, 1110), id='mao-leva')
    perto = quadro(k, *c.p(400, 330), 1130)
    palco = quadro(k, *c.p(1000, 340), 960)
    c.plano('conjunto', 'moldura', ate=T('sem parar toque', -.3))
    c.plano('proximo', 'palco', *palco, de=T('sem parar toque', .2), ate=b, entra=.5)
    c.plano('conjunto', 'moldura', de=b, ate=T('na gaveta rosa', .1))
    c.plano('proximo', 'bloco-comecar', *perto, de=T('na gaveta rosa', .54), ate=T('o sapo dá três', -.75), entra=.44)
    c.plano('conjunto', 'moldura', de=T('o sapo dá três', -.25), ate=T('eu seguro o sino', -.12), entra=.5)
    c.plano('proximo', 'bloco-comecar', *perto, de=T('eu seguro o sino', .36), ate=mais(solta, .12), entra=.48)
    c.plano('conjunto', 'moldura', de=mais(solta, .6), ate=T('para ouvir o sino', -.2), entra=.48)
    c.plano('proximo', 'bloco-comecar', *perto, de=T('para ouvir o sino', .26), entra=.46)

    g = T('agora é a sua vez', .02)
    c = k.cena(f, g)
    lisa(c)
    for nome, x, de, ate in (('dentro', 380, T('sino dentro ou', .3), T('ou no fim', 0)), ('fim', 1056, T('ou no fim', 0), T('fim agora', .2))):
        c.peca('cartao-' + nome, 'cartao-montagem', x, 232, 1)
        c.peca('bloco-' + nome, f'{AULA}-montagem-{nome}', x + 34, 290, 1.5)
        c.peca('contorno-' + nome, 'contorno-montagem', x - 7, 225, 1, de=de, ate=ate, seca=True)
    c.plano('comparacao', 'cartao-dentro')

    c = k.cena(g, None, antes=T('e a sua dança', 0), elenco=['helena']).montar(AULA, GUIA, 'lagoa', parte='um-envio')
    lisa(c)
    for nome in ('comecar', 'tres', 'pular'):
        bloco(c, nome)
    k.gesto('helena', T('agora é a sua vez', .3), 'apresentar', 1.2)
    abre, pega = T('experimente o sino', -.12), T('o sino toque na', .3)
    verde = T('na bandeira verde e', .5)
    p = abrir(c, 'som', T('se quiser experimente', .02), abre, mais(pega, .05))
    contorno(c, 'na-gaveta-sino', 'nota', *NA_GAVETA, mais(abre, .06), pega)
    t = sair(c, 'sino', pega)
    jogo, acaba = rodar(c, verde, 3, depois=.2)
    k.som(mais(acaba, .1), 'sino-do-jogo', 1)
    envia, confirma = T('toque em enviar meu', -.05), T('se quiser conte', -.12)
    fim = T('toque em enviar', .62, 2)
    enviar = c.foco('enviar', ENVIAR, envia, confirma)
    c.peca('verificar-sombra', 'escurecer-estudio', *c.p(-17, -57), c.e, de=confirma, seca=True)
    c.peca('verificar-janela', 'janela-convite', *c.p(384, 194), c.e, de=confirma, seca=True)
    c.peca('verificar-pergunta', 'contorno-pergunta', *c.p(384 + 12 - 7, 194 + 137 - 7), c.e, de=T('conte como foi', .02), ate=T('depois toque em enviar', -.05), seca=True)
    x, y, w, z = CONFIRMAR
    c.peca('verificar-foco', 'foco-confirmar', *c.p(x - 14, y - 14), c.e, de=T('depois toque em enviar', .05), seca=True)
    c.mao(T('agora é a sua vez', .3), (abre, p, True), (pega, t, True), *jogo,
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
