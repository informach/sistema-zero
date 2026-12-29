"""De novo, de novo! · as cinco partes, em duas aulas (1 a 3, 4 e 5). Rode com python -B scripts/cursos/estudio/receita_de_novo_de_novo.py.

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
    return [(verde, c.p(*VERDE), True), (mais(verde, .62), c.p(*DESCANSO), False)], mais(pulos[-1], .52)


# Fora do quadro do palco: nem a pontinha do dedo fica à vista enquanto o sapo dança.
DESCANSO = (700, 730)
FANTASMA = (154, 112)
DEDO_NA_BANDEIRA = (252, 172)


def comecar(c, toca, pulsos=()):
    """A mesa vazia: a bandeira tracejada pisca, o toque põe o Começar. Devolve o ponto do toque."""
    c.peca('fantasma', 'fantasma-sapo', *c.p(*FANTASMA), c.e, ate=toca, seca=True, **({'pulsar': list(pulsos)} if pulsos else {}))
    bloco(c, 'comecar', de=toca)
    c.k.som(toca, 'madeira', .5)
    return c.p(*DEDO_NA_BANDEIRA)


def sinos(c, *toques, prefixo='sai-nota-'):
    """O som e o sinal que o jogo mostra em cima do sapo."""
    for i, em in enumerate(toques, 1):
        c.k.som(em, 'sino-do-jogo', 1)
        c.peca(f'{prefixo}{i}', 'sinal-da-nota', *c.p(SAPO[0] - 35, SAPO[1] - 60), c.e, de=em, ate=mais(em, .42 if len(toques) > 1 else .9), seca=True)


def pula_e_toca(c, voltas, bloco_do_sino='sinodentro'):
    """Em cada volta, o sapo pula e o sino toca. Na mesa, acende o bloco que está acontecendo."""
    for i, em in enumerate(voltas):
        no_bloco(c, f'pulo-{i}', 'pular', em, mais(em, .48))
        no_bloco(c, f'toca-{i}', bloco_do_sino, mais(em, .5), mais(em, .8))
    sinos(c, *[mais(em, .5) for em in voltas])


def verificar(c, ver):
    x, y = c.foco('verificar', VERIFICAR, ver)
    return mais(ver, 1.42), (x, y)


def perto_do_palco(c, proximo=False):
    return quadro(c.k, *c.p(1000, 341), 713) if proximo else quadro(c.k, *c.p(1000, 340), 960)


def guiar(c, comeca, palco, ver, clique, paradas, proximo=False):
    """A câmera mostra a mesa inteira, chega no jogo e termina no botão, sem tirar nada do lugar."""
    c.mao(comeca, *paradas, sai=mais(clique, .32), fora=(874, 1100))
    c.plano('conjunto', 'helena', ate=mais(palco, -.5))
    c.plano('proximo', 'palco', *perto_do_palco(c, proximo), de=palco, ate=mais(ver, -.55), entra=.5)
    c.plano('proximo', 'contorno-verificar', *quadro(c.k, *c.p(1080, 789), 640), de=ver, entra=.55)
    c.k.gesto('helena', T('agora é a sua vez', .3), 'apresentar', 1.2)


def quarto(**zappy):
    return ClipeJogo('faisca-fin-quarto', [dict(id='helena', x=330, y=70, escala=1.16), *([dict(id='zappy', x=1775, y=470, escala=.56, **zappy)] if zappy else [])])


# ── Parte 1 · Faz de novo ──────────────────────────────────────────────────────────────────
def p01():
    k = ClipeJogo('faisca-licenca-sala', [dict(id='helena', x=420, y=86, escala=1.2), dict(id='dede-crianca', x=1190, y=130, escala=1.16)])
    k.r['dialogos'] = [dict(ator='dede-crianca', fala='Essa dança eu faço o dia inteiro!', tomada='fala-dede-de-novo-1')]
    k.r['situacoes'] = [dict(acao='o mesmo passo, três vezes', ilustracao='cartao-passo-1-4'), dict(acao='o sapo do jogo também repete', ilustracao='ator-sapo-6')]
    dupla = ['helena', 'dede-crianca']
    k.r['esperaViva'] = True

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
    # A pausa é da fala: os três dançam. Um tempo e meio por volta, com o número e o som em cada subida.
    voltas = [T('valendo', 1.2 + 1.5 * i) for i in range(3)]
    for i, em in enumerate(voltas, 1):
        c.peca(f'sai-junto-{i}', f'conta-{i}', 747, 130, 1.5, de=mais(em, -.05), ate=mais(em, 1.45) if i < 3 else mais(em, 1.2), seca=True, junto=True)
        for quem, atraso in (('dede-crianca', 0), ('helena', .07)):
            k.gesto(quem, mais(em, atraso), 'maos-ao-alto', .8, junto=True)
        k.som(em, 'tecido', .7, junto=True)
    for quem in dupla:
        k.gesto(quem, T('valendo', .95), 'cara-feliz', 4.5, junto=True)
    # O Dedé dá o “ufa” no rosto e volta a rir.
    k.gesto('dede-crianca', T('ufa você', -.02), 'cara-cansada', .85, junto=True)
    k.gesto('dede-crianca', T('ufa você', .8), 'cara-feliz', 1.6)
    k.gesto('helena', T('ufa você repetiu', .7), 'comemorar', 1.5)
    k.gesto('dede-crianca', T('ufa você repetiu', .8), 'maos-ao-alto', 1.3)

    # Mesmas três voltas do jogo pronto. O toque precede o primeiro pulo.
    c = k.cena(f, None, elenco=['helena'])
    jx, jy, jk = 676, 116, 1.2
    c.peca('jogo-pronto', 'jogo-pronto-lagoa', jx, jy, jk)
    s = jk * K
    gx, gy = jx + jk * CENA_EM[0] + s * CASA[0] * 3.5, jy + jk * CENA_EM[1] + s * CASA[1] * 2.5
    bx, by = jx + jk * BANDEIRA[0], jy + jk * BANDEIRA[1]
    toca = T('toque na bandeira', .54)
    c.peca('contorno-bandeira', 'contorno-redondo', bx - 67, by - 67, 1.12,
           de=mais(toca, -.68), ate=mais(toca, .15), seca=True)
    c.mao(mais(toca, -.68), (toca, (bx, by), True), sai=mais(toca, .1), fora=(572, 1120))
    x, y = gx - 55 * s, gy - 54 * s
    pulos = [mais(toca, .17 + i * .64) for i in range(3)]
    c.peca('ator-sapo', 'ator-sapo', x, y, s,
           mover=[m for em in pulos for m in salto(x, y, x, y, 123, em, .49)])
    for em in pulos:
        k.som(mais(em, .46), 'passo', .49)
    chega = T('toque na bandeira', .1)
    c.plano('conjunto', 'jogo-pronto', ate=mais(chega, -.5))
    c.plano('proximo', 'jogo-pronto', *quadro(k, jx + 576, jy + 345, 1360), de=chega, entra=.5, ate=mais(toca, .15))
    c.plano('proximo', 'ator-sapo', *quadro(k, gx, gy - 48, 761), de=mais(toca, .15))
    k.gesto('helena', T('o sapo do jogo', .3), 'apresentar', 1.3)
    k.fechar(ID + '1')


# ── Parte 2 · Dentro do Repetir ────────────────────────────────────────────────────────────
def p02():
    k = quarto()
    k.r['situacoes'] = [dict(acao='o que está dentro do Repetir acontece de novo', ilustracao='bloco-pular-3'), dict(acao='o número diz quantas vezes', ilustracao='bloco-dois-3')]

    a = T('a mesa está vazia', -.12)
    c = k.cena(None, a, elenco=['helena']).montar(AULA, AO_LADO, 'lagoa')
    lisa(c)
    c.peca('fantasma', 'fantasma-sapo', *c.p(*FANTASMA), c.e, seca=True)
    # A demonstração fica isolada da mesa vazia, que ainda não tem comandos.
    sapo(c, T('o sapo quer', .67), T('o sapo quer', 1.49))
    volta = T('tem um bloco', -.04)
    c.plano('proximo', 'ator-sapo', *quadro(k, *c.p(1037, 390), 481), ate=volta)
    c.plano('conjunto', 'helena', de=volta)
    k.gesto('helena', T('tem um bloco que', .15), 'apresentar', 1.2)

    b = T('se você só tocar', -.14)
    c = k.cena(a, b).montar(AULA, CHEIA, 'lagoa')
    lisa(c)
    sapo(c)
    toca = T('que pisca e', .72)
    p0 = comecar(c, toca, [T('primeiro eu toco', .05), T('na bandeira que pisca e', .02)])
    c.mao(T('primeiro eu toco', 0), (toca, p0, True), sai=mais(toca, .4), fora=(1300, 1110), id='mao-bandeira')
    abre1, pega1 = T('que dão a volta', .5), T('toco nele e', .14)
    abre2, pega2, solta = T('na gaveta azul levo', .36), T('levo com o dedo', .1), T('levo com o dedo', 1.85)
    p1 = abrir(c, 'repetir', T('gaveta laranja a das', 0), abre1, mais(pega1, .05))
    contorno(c, 'na-gaveta-repetir', 'repetir-vazio', *NA_GAVETA, T('este é o repetir', .02), pega1)
    t1 = sair(c, 'vazio', pega1, ate=mais(solta, .02))
    no_bloco(c, 'encaixou', 'vazio', T('embaixo do começar olha', .02), T('olha o repetir com', -.1))
    c.peca('vaga', 'espaco', *c.p(174, 248), c.e, de=T('tem um espaço', .16), ate=T('levo com o dedo', -.05), seca=True)
    p2 = abrir(c, 'mover', T('eu pego o pular', .05), abre2, mais(pega2, .12))
    contorno(c, 'na-gaveta-pular', 'pular', *NA_GAVETA, mais(abre2, .08), pega2)
    leva = levar(c, 'pular', NA_GAVETA, pega2, solta)
    c.peca('vaga-de-novo', 'espaco', *c.p(174, 248), c.e, de=mais(pega2, .12), ate=solta, seca=True)
    bloco(c, 'dois', 'dentro', de=mais(solta, .02))
    bloco(c, 'pular', de=mais(solta, .02))
    c.mao(T('gaveta laranja a das', .1), (abre1, p1, True), (T('este é o repetir', .5), (t1[0] + 150, t1[1] + 100), False), (pega1, t1, True),
          sai=mais(pega1, .4), fora=(1300, 1110))
    c.mao(T('eu pego o pular', -.02), (abre2, p2, True), *leva, sai=mais(solta, .22), fora=(1300, 1110), id='mao-leva')
    perto = quadro(k, *c.p(400, 330), 1130)
    c.plano('conjunto', 'moldura', ate=T('primeiro eu toco', .1))
    c.plano('proximo', 'fantasma', *perto, de=T('primeiro eu toco', .62), ate=toca, entra=.52, sai=0)
    c.plano('proximo', 'bloco-comecar', *perto, de=toca, ate=T('olha o repetir com', -.08))
    c.plano('detalhe', 'bloco-comecar', *quadro(k, *c.p(380, 270), 780), de=T('olha o repetir com', .44), ate=T('eu pego o pular', -.36), entra=.52)
    c.plano('proximo', 'bloco-comecar', *perto, de=T('eu pego o pular', .1), entra=.46)

    # O outro gesto: só tocar. O Repetir está vazio de novo e a gaveta azul já está aberta.
    d = T('agora é a sua vez', -.1)
    c = k.cena(b, d).montar(AULA, CHEIA, 'lagoa')
    lisa(c)
    verde = T('dois o repetir faz', 1.16)
    pulos = [T('faz o pular duas', .02), T('faz o pular duas', .62)]
    sapo(c, *pulos, conta=pulos)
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
    contorno(c, 'numero', 'campo', *NUMERO, T('e este número', .2), T('dois o repetir faz', .3))
    # A resposta vem do palco: dois pulos, com o Pular aceso em cada um.
    roda(c, 'verde', VERDE, .64, T('dois o repetir faz', .34), mais(verde, .18))
    c.parte('selo-rodando', f'{AULA}-selo-rodando', de=verde)
    for i, em in enumerate(pulos, 1):
        no_bloco(c, f'vez-{i}', 'pular', em, mais(em, .48))
    c.mao(T('dois o repetir faz', .45), (verde, c.p(*VERDE), True), sai=mais(verde, .3), fora=(1500, 1110), id='mao-comeca')
    c.plano('proximo', 'bloco-comecar', *quadro(k, *c.p(400, 330), 1130), ate=T('e este número', -.1))
    detalhe = quadro(k, *c.p(380, 270), 780)
    c.plano('detalhe', 'bloco-comecar', *detalhe, de=T('e este número', .42), ate=T('então quantos pulos', -.084), entra=.52)
    c.plano('conjunto', 'moldura', de=T('então quantos pulos', .44), entra=.52, ate=mais(verde, -.58))
    c.plano('proximo', 'palco', *quadro(k, *c.p(1000, 341), 842), de=mais(verde, -.58), ate=mais(verde, .26))
    c.plano('proximo', 'ator-sapo', *quadro(k, *c.p(1044, 393), 510), de=mais(verde, .26))

    c = k.cena(d, None, elenco=['helena']).montar(AULA, GUIA, 'lagoa', parte='dois')
    lisa(c)
    abre1, pega1 = T('ponha o repetir', -.1), T('o repetir e dentro', .3)
    abre2, pega2 = T('dentro dele o', .22, 2), T('o pular toque', .26)
    verde, ver = T('na bandeira verde em', .5), T('toque em verificar projeto', -.02)
    cheio = mais(pega2, .48)
    toca = T('que pisca na mesa', .5)
    p0 = comecar(c, toca, [T('agora é a sua vez', .9)])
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
          [(toca, p0, True), (abre1, p1, True), (pega1, t1, True), (abre2, p2, True), (pega2, t2, True), *jogo, (clique, botao, True)])
    k.fechar(ID + '2')


# ── Parte 3 · Mais vezes ───────────────────────────────────────────────────────────────────
def p03():
    k = quarto()
    # Bip da própria tomada entre "Funcionou?" e "Toque". Preservar o T inteiro.
    k.r['tratamentoVoz'] = dict(sha256='585a533208fc1a1f1885eeee05caa8d62a768620004285dd4c6ce2a1a9dfdac7',
                                tempos=[[31.69, 31.69], [32.34, 32.22], [32.49, 32.49]], silenciar=[[32.03, 32.21]])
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
    volta = T('agora ele quer pular', .01)
    c.plano('proximo', 'palco', *quadro(k, *c.p(1000, 341), 721), ate=mais(verde, .24))
    c.plano('proximo', 'ator-sapo', *quadro(k, *c.p(1037, 390), 483), de=mais(verde, .24), ate=volta)
    c.plano('conjunto', 'helena', de=volta)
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


# ── Parte 4 · O sino no fim ────────────────────────────────────────────────────────────────
def p04():
    k = quarto()
    # "Olha" já começa aos 29,88 s. A pausa precisa vir antes da vogal.
    k.r['tratamentoVoz'] = dict(sha256='afd14664ffa4a98ccb493fcf40579cd2e042924ac4bfc9c9c7177bd300f1703e',
                                tempos=[[29.44, 29.44], [30.38, 29.88], [30.48, 30.26], [30.53, 30.53]])
    k.r['situacoes'] = [dict(acao='o botão vermelho para o jogo que não tem fim', ilustracao='bloco-sempre-3'), dict(acao='o sino fora do Repetir toca uma vez só, no fim', ilustracao='bloco-sino-3')]

    # No cumprimento, só a Helena. O Estúdio entra na fala seguinte.
    oi = T('do sapo que', -.06)
    c = k.cena(None, oi, elenco=['helena'])
    c.plano('medio-da-professora', 'helena', 1.9, 960, 325, atores=[('helena', 960, 51, 1.16)])
    k.gesto('helena', T('oi lembra do', -.2), 'aceno', .95)

    # O jogo da outra aula, do jeito que ficou: o sapo pula sem parar.
    a = T('se o seu sapo', -.12)
    c = k.cena(oi, a, elenco=['helena']).montar(AULA, AO_LADO, 'lagoa', rodando=True)
    lisa(c)
    for nome in ('comecar', 'sempre', 'pular'):
        bloco(c, nome)
    sapo(c, *[T('do sapo que', round(.1 + .56 * i, 3)) for i in range(2)], *[T('toda dança fica', round(-.24 + .56 * i, 3)) for i in range(4)], *[T('vamos pôr um', round(-.12 + .56 * i, 3)) for i in range(2)])
    bate = T('pôr um sino', .36)
    c.peca('sai-sino-grande', 'sino', *c.p(452, 330), round(.86 * c.e, 4), de=T('vamos pôr um', .02), seca=True, oscilar=dict(em=bate, ciclos=1, periodo=.42, graus=11))
    k.som(bate, 'sino-do-jogo', .9)
    c.plano('conjunto', 'helena')
    k.gesto('helena', T('do sapo que', .1), 'apresentar', 1.2)
    k.gesto('helena', T('vamos pôr um', .1), 'apontar-d', 1, 'sai-sino-grande-2')

    f = T('agora é a sua vez', -.1)
    c = k.cena(a, f).montar(AULA, CHEIA, 'lagoa')
    lisa(c)
    bloco(c, 'comecar')
    bloco(c, 'pular')
    # Só o botão vermelho faz o sapo descansar.
    para = T('do quadradinho ele', .72)
    c.parte('selo-antes', f'{AULA}-selo-rodando', ate=para)
    antes = [*[T('se o seu sapo', round(.05 + .56 * i, 3)) for i in range(5)], *[T('toque no botão', round(-.2 + .56 * i, 3)) for i in range(4)]]
    roda(c, 'vermelho', VERMELHO, .64, T('no botão vermelho', .1), mais(para, .2))
    c.mao(T('toque no botão', -.2), (para, c.p(*VERMELHO), True), sai=mais(para, .45), fora=(1500, 1110), id='mao-para')
    # O número dá um fim para a dança.
    abre, muda = T('número do repetir e', .5), T('escolha o três', .62)
    bloco(c, 'sempre', ate=muda)
    bloco(c, 'tres', de=muda)
    contorno(c, 'numero', 'campo', *NUMERO, T('depois toque no', .3), abre)
    c.peca('gaveta-vezes', f'{AULA}-escolha-vezes', *c.p(*MENU), c.e, de=abre, ate=mais(muda, .06), seca=True)
    contorno(c, 'tres', 'opcao', OPCAO['tres'], MENU[1] + 14, T('e escolha o', 0), mais(muda, .06))
    contorno(c, 'tem-fim', 'campo', *NUMERO, T('assim a dança', 0), T('tem um fim', .55))
    c.mao(T('depois toque no', .1), (abre, c.p(NUMERO[0] + 52, NUMERO[1] + 40), True), (muda, c.p(OPCAO['tres'] + 56, MENU[1] + 76), True), sai=mais(muda, .35), fora=(1300, 1110), id='mao-numero')
    # O sino, do lado de fora.
    abre, pega = T('gaveta rosa este', .66), T('toco nele e', .14)
    p = abrir(c, 'som', T('na gaveta rosa', .05), abre, mais(pega, .05))
    contorno(c, 'na-gaveta-sino', 'nota', *NA_GAVETA, T('este bloco tem', .06), pega)
    t = sair(c, 'sino', pega)
    no_bloco(c, 'encaixou', 'sino', T('embaixo do repetir olha', .02), T('olha onde ele', -.35))
    no_bloco(c, 'la-fora', 'sino', T('olha onde ele', .1), T('quando será que', -.12))
    c.mao(T('na gaveta rosa', .1), (abre, p, True), (T('este bloco tem', .5), (t[0] + 150, t[1] + 100), False), (pega, t, True), sai=mais(pega, .4), fora=(1300, 1110))
    # A resposta vem do palco: três pulos e, só depois, o sino.
    verde, toca = T('olha o palco', .65), T('e o sino ele', .16)
    roda(c, 'verde', VERDE, .64, T('olha o palco', .02), mais(verde, .18))
    c.parte('selo-rodando', f'{AULA}-selo-rodando', de=verde, ate=mais(toca, .5))
    pulos = [T('um pulo dois', .28), T('dois pulos três', .16), T('três pulos e', .08)]
    sapo(c, *antes, *pulos, conta=pulos)
    for i, em in enumerate(pulos):
        no_bloco(c, f'pulo-{i}', 'pular', em, mais(em, .48))
    sinos(c, toca)
    no_bloco(c, 'uma-vez', 'sino', toca, T('no fim agora', .5))
    c.mao(T('olha o palco', .02), (verde, c.p(*VERDE), True), sai=mais(verde, .3), fora=(1500, 1110), id='mao-comeca')
    perto, palco = quadro(k, *c.p(400, 330), 1130), quadro(k, *c.p(1000, 340), 960)
    c.plano('conjunto', 'moldura', ate=T('sem parar toque', .4))
    c.plano('proximo', 'palco', *palco, de=T('sem parar toque', .9), ate=T('depois toque no', -.3), entra=.5)
    c.plano('proximo', 'bloco-comecar', *perto, de=T('depois toque no', .2), ate=T('quando será que', -.3), entra=.5)
    c.plano('conjunto', 'moldura', de=T('quando será que', .2), ate=mais(verde, -.16), entra=.5)
    c.plano('proximo', 'palco', *quadro(k, *c.p(1000, 341), 842), de=mais(verde, -.16), ate=mais(verde, .34))
    c.plano('proximo', 'ator-sapo', *quadro(k, *c.p(1040, 390), 504), de=mais(verde, .34), ate=mais(toca, 1.01))
    c.plano('proximo', 'bloco-sino', *quadro(k, *c.p(309, 316), 658), de=mais(toca, 1.01))

    c = k.cena(f, None, elenco=['helena']).montar(AULA, GUIA, 'lagoa', parte='dois')
    lisa(c)
    for nome in ('comecar', 'tres', 'pular'):
        bloco(c, nome)
    abre, pega = T('ponha o sino', -.12), T('sino embaixo do', .5)
    verde, ver = T('na bandeira verde e', .5), T('toque em verificar projeto', -.02)
    p = abrir(c, 'som', mais(abre, -.62), abre, mais(pega, .05))
    contorno(c, 'na-gaveta-sino', 'nota', *NA_GAVETA, mais(abre, .06), pega)
    t = sair(c, 'sino', pega)
    jogo, acaba = rodar(c, verde, 3, depois=.2)
    sinos(c, mais(acaba, .1))
    clique, botao = verificar(c, ver)
    guiar(c, T('agora é a sua vez', .1), mais(verde, -.3), ver, clique, [(abre, p, True), (pega, t, True), *jogo, (clique, botao, True)], proximo=True)
    k.fechar(ID + '4')


# ── Parte 5 · A música da dança ────────────────────────────────────────────────────────────
def p05():
    k = quarto(de=T('e se o sino ficar', -.55), ate=T('eu seguro o sino', -.1))
    k.r['dialogos'] = [dict(ator='zappy', fala='E se o sino ficar lá dentro?', tomada='fala-zappy-de-novo-1')]
    k.r['situacoes'] = [dict(acao='o sino dentro do Repetir toca em cada volta', ilustracao='bloco-sinodentro-1'), dict(acao='dentro acontece de novo; fora, uma vez só', ilustracao='bloco-dentro-2')]

    a = T('o que está dentro', -.1)
    c = k.cena(None, a, elenco=['zappy']).montar(AULA, CHEIA, 'lagoa')
    lisa(c)
    pega, solta = T('levo com o dedo', -.25), T('levo com o dedo', 1.9)
    bloco(c, 'comecar')
    bloco(c, 'pular')
    bloco(c, 'tres', ate=solta)
    bloco(c, 'sino', ate=pega)
    no_bloco(c, 'la-fora', 'sino', T('o sino tocou', .1), T('no fim da', .9))
    no_bloco(c, 'segura', 'sino', T('eu seguro o sino', .1), pega)
    leva = levar(c, 'sinodentro', BLOCOS['sino'][0], pega, solta, dedo=(60, 46))
    bloco(c, 'cheio', de=solta)
    bloco(c, 'sinodentro', de=solta)
    no_bloco(c, 'la-dentro', 'sinodentro', T('embaixo do pular', 0), T('quantas vezes ele', -.12))
    verde = T('olha o palco', .65)
    voltas = [T('pula e toca', .03, i) for i in (1, 2, 3)]
    roda(c, 'verde', VERDE, .64, T('olha o palco', .02), mais(verde, .18))
    c.parte('selo-rodando', f'{AULA}-selo-rodando', de=verde, ate=mais(voltas[2], .95))
    # Retomada antes da pergunta do Zappy. Só o último pulo recebe o sino.
    antes = [T('o sino tocou', .03 + .58 * i) for i in range(3)]
    sapo(c, *antes, *voltas)
    sinos(c, mais(antes[-1], .51), prefixo='sai-retomada-')
    pula_e_toca(c, voltas)
    no_bloco(c, 'tres-pulos', 'pular', T('três pulos e', .25), T('três sinos o', -.03))
    no_bloco(c, 'tres-sinos', 'sinodentro', T('três sinos o', 0))
    c.mao(T('eu seguro o sino', -.15), *leva, sai=mais(solta, .3), fora=(1300, 1110), id='mao-leva')
    c.mao(T('olha o palco', .02), (verde, c.p(*VERDE), True), sai=mais(verde, .3), fora=(1500, 1110))
    c.plano('proximo', 'ator-sapo', *quadro(k, *c.p(1040, 389), 527), ate=T('o sino tocou', 2.5))
    c.plano('conjunto', 'moldura', de=T('o sino tocou', 2.5), ate=T('eu seguro o sino', -.12))
    c.plano('proximo', 'bloco-comecar', *quadro(k, *c.p(400, 330), 1130), de=T('eu seguro o sino', .36), ate=T('quantas vezes ele', -.35), entra=.48)
    c.plano('conjunto', 'moldura', de=T('quantas vezes ele', .15), ate=mais(verde, -.12), entra=.5)
    c.plano('proximo', 'palco', *quadro(k, *c.p(1000, 341), 842), de=mais(verde, -.12), ate=mais(verde, .45))
    c.plano('proximo', 'ator-sapo', *quadro(k, *c.p(1040, 389), 511), de=mais(verde, .45), ate=T('três pulos e', .16))
    c.plano('proximo', 'bloco-sinodentro', *quadro(k, *c.p(315, 287), 654), de=T('três pulos e', .16))

    b = T('agora é a sua vez', .02)
    c = k.cena(a, b)
    lisa(c)
    acende = dict(dentro=[(T('o que está dentro', .25), T('o que está fora', 0)), (T('sino dentro ou', .3), T('ou fora agora', 0))],
                  fim=[(T('o que está fora', 0), T('uma vez só', .6)), (T('ou fora agora', 0), T('fora agora', .5))])
    for nome, x in (('dentro', 380), ('fim', 1056)):
        c.peca('cartao-' + nome, 'cartao-montagem', x, 232, 1)
        c.peca('bloco-' + nome, f'{AULA}-montagem-{nome}', x + 34, 290, 1.5)
        for i, (de, ate) in enumerate(acende[nome]):
            c.peca(f'contorno-{nome}-{i}', 'contorno-montagem', x - 7, 225, 1, de=de, ate=ate, seca=True)
    c.plano('comparacao', 'cartao-dentro')

    c = k.cena(b, None, antes=T('e a sua dança', 0), elenco=['helena']).montar(AULA, GUIA, 'lagoa', parte='dois-envio')
    lisa(c)
    k.gesto('helena', T('agora é a sua vez', .3), 'apresentar', 1.2)
    pega, solta = T('leve o sino', .12), T('leve o sino', 2.55)
    bloco(c, 'comecar')
    bloco(c, 'pular')
    bloco(c, 'tres', ate=solta)
    bloco(c, 'sino', ate=pega)
    no_bloco(c, 'segura', 'sino', T('agora é a sua vez', .8), pega)
    leva = levar(c, 'sinodentro', BLOCOS['sino'][0], pega, solta, dedo=(60, 46))
    bloco(c, 'cheio', de=solta)
    bloco(c, 'sinodentro', de=solta)
    verde = T('na bandeira verde e', .5)
    voltas = [mais(verde, round(.22 + .84 * i, 3)) for i in range(3)]
    roda(c, 'verde', VERDE, .64, mais(verde, -.7), mais(verde, .18))
    c.parte('selo-rodando', f'{AULA}-selo-rodando', de=verde)
    sapo(c, *voltas)
    pula_e_toca(c, voltas)
    envia, confirma = T('toque em enviar meu', -.05), T('se quiser conte', -.12)
    fim = T('toque em enviar', .62, 2)
    enviar = c.foco('enviar', ENVIAR, envia, confirma)
    c.peca('verificar-sombra', 'escurecer-estudio', *c.p(-17, -57), c.e, de=confirma, seca=True)
    c.peca('verificar-janela', 'janela-convite', *c.p(384, 194), c.e, de=confirma, seca=True)
    c.peca('verificar-pergunta', 'contorno-pergunta', *c.p(384 + 12 - 7, 194 + 137 - 7), c.e, de=T('conte como foi', .02), ate=T('depois toque em enviar', -.05), seca=True)
    x, y, w, z = CONFIRMAR
    c.peca('verificar-foco', 'foco-confirmar', *c.p(x - 14, y - 14), c.e, de=T('depois toque em enviar', .05), seca=True)
    c.mao(T('agora é a sua vez', .3), *leva, (verde, c.p(*VERDE), True), (mais(verde, .62), c.p(*DESCANSO), False),
          (mais(confirma, -.1), enviar, True), (mais(confirma, .6), c.p(960, 690), False),
          (fim, c.p(x + w * .76, y + z * .72), True), sai=mais(fim, .3), fora=(1410, 1110))
    palco = mais(verde, -.3)
    c.plano('conjunto', 'helena', ate=mais(palco, -.5))
    c.plano('proximo', 'palco', *perto_do_palco(c, True), de=palco, ate=mais(envia, -.63), entra=.5)
    c.plano('proximo', 'contorno-enviar', *quadro(k, *c.p(1058, 74), 640), de=envia, ate=confirma, entra=.63)
    c.plano('proximo', 'verificar-janela', *quadro(k, *c.p(640, 414), 808), de=confirma)
    k.fechar(ID + '5')


if __name__ == '__main__':
    gerar()
    gerar_barras()
    for parte in sys.argv[1:] or '12345':
        (p01, p02, p03, p04, p05)[int(parte) - 1]()
