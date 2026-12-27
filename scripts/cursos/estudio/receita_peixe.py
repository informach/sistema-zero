"""O peixe vai e volta · Explorador. Uso: python -B scripts/cursos/estudio/receita_peixe.py 123"""

import json
import sys
import receita_cade_passaro as P
import receita_robo_explorador as R
from receita_trilha import RAIZ
from receita_cena_viva import quadro
from arte_cena_viva import CASA
from arte_explorador import MEDIDAS
from relogio_da_fala import Relogio

CURSO, ID = 'o-peixe-vai-e-volta-', 'criacao-de-jogos-explorador-a03-p0'
M = json.loads(MEDIDAS.read_text(encoding='utf8'))[CURSO[:-1]]
R.M, R.CURSO = P.M, P.CURSO = M, CURSO
DEDE, DEBINHA = P.DEDE, P.DEBINHA
TEMPOS = json.loads((RAIZ / 'scripts/cursos/estudio/peixe-tempos.json').read_text(encoding='utf8'))
AJUSTE = {
    # A guia põe "dançar" sobre "você" e adianta "o que a" para o s de "só".
    1: dict(
        sha256='737caf0a36963f8f7581712418a70391adb43eb3615c9252639f5a29a1884307',
        tempos=[
            [5.31, 5.31],
            [5.62, 5.5],
            [6.59, 5.57],
            [6.77, 6.24],
            [6.77001, 6.62],
            [6.86, 6.84],
            [7.06, 7.06],
            [12.26, 12.26],
            [12.66, 12.8],
            [13.27, 13.27],
            [14.01, 14.01],
            [14.45, 14.74],
            [14.85, 14.85],
            [19.83, 19.83],
            [20.08, 20.21],
            [20.44, 20.27],
            [20.66, 20.82],
            [21.22, 21.22],
            [22.65, 22.65],
            [23.12, 23.27],
            [23.12001, 23.72],
            [23.15, 23.81],
            [23.26, 24.09],
            [24.12, 24.12],
            [26.84, 26.84],
            [27.28, 27.09],
            [27.32, 27.24],
            [28.03, 28.03],
        ],
    ),
}


def relogio(n, fala=None, quem='zappy'):
    return Relogio('peixe-tempos.json', n, R.CENAS[ID + str(n)], fala, AJUSTE.get(n), quem)


class Mesa(P.Mesa):
    def montar(self, parte):
        self.lisa()
        self.peca('moldura', 'robo-moldura', *self.p(-20, -20), self.e)
        self.parte('base', 'base-' + parte)
        self.parte('selo', 'selo-rodando')
        self.parte('palco', 'palco')
        cx, cy, s = M['cena']
        self.lagoa(*self.p(cx, cy), s * self.e)
        return self

    def lagoa(self, x, y, s):
        self.peca('cena-lagoa', 'cenario-lagoa', x, y, round(s, 5))
        self.agua = x, y, s

    def nada(self, passos=(), inicio=1, de=None, ate=None, esquerda=False):
        x, y, s = self.agua
        canto = lambda casa: (x + s * (CASA[0] * (casa + 0.5) - 55), y + s * (CASA[1] * 2.5 - 54))
        fila = []

        def mostrar(fim):
            self.peca(
                'ator-peixe' + str(len(self.ids)),
                'peixe-esquerda' if esquerda else 'ator-peixe',
                *canto(inicio),
                round(s, 5),
                de,
                fim,
                seca=True,
                mover=fila,
            )

        casa = inicio
        for em, destino, dur in passos:
            if destino == 'virar':
                mostrar(round(em, 3))
                de, inicio, esquerda, fila = round(em, 3), casa, not esquerda, []
            else:
                casa = destino
                fila.append(R.mov(em, canto(casa), dur, 3))
        mostrar(ate)

    def danca(self, em, batida, n=2):
        movimentos = []
        for i in range(n):
            a = em + i * 4 * batida
            for j, acao in enumerate((2, 'virar', 1, 'virar')):
                movimentos.append((a + j * batida, acao, round(0.88 * batida, 3)))
        self.nada(movimentos)
        sinos(self.k, em + 4 * n * batida)


def sinos(k, em):
    k.som(em, 'sino-do-jogo', 0.49)
    k.som(em + 0.42, 'sino-sol-do-jogo', 0.49)


class Clipe(P.ClipePassaro):
    def cena(self, de, ate, antes=None, elenco=('helena',)):
        c = Mesa(self, len(self.cenas) + 1, de, ate, True, antes, elenco)
        self.cenas.append(c)
        return c

    def fechar(self, nome):
        if int(nome[-1]) in AJUSTE:
            self.r['tratamentoVoz'] = AJUSTE[int(nome[-1])]
        R.ClipeRobo.fechar(self, nome)


def parte1():
    frase = 'Hoje tem música, e eu vou dançar!'
    # O fim de "música" e o início de "dançar" ficaram na região sem fonema.
    marcas = [[0,0],[.33,.33],[.54,.39],[.59,.55],[1.14,1.34],[1.44,1.47],
              [1.89,1.84],[2.09,2.12],[2.45,2.14],[2.71,2.84],[3.12,3.12]]
    t = Relogio('peixe-tempos.json', 1, R.CENAS[ID + '1'], frase, AJUSTE[1], 'zappy', marcas)
    entra, perto, promessa, chamada, sala = (
        t.i('o zappy', -0.09),
        t.i('hoje tem', -0.12),
        t.i('você vai', -0.13),
        t.i('vamos começar', -0.06),
        t.p('vamos começar'),
    )
    k = Clipe(
        dict(id='zappy', x=1190, y=120, escala=1.1, de=round(entra - 0.35, 3), ate=round(promessa + 0.32, 3)),
        dict(id=DEDE, x=400, y=222, escala=1, de=t.i('você vai', 0.8)),
        dict(id=DEBINHA, x=1430, y=222, escala=1, de=t.i('você vai', 0.8)),
    )
    k.r['dialogos'] = [dict(ator='zappy', fala=frase, tomada=TEMPOS['zappy']['tomada'], retiming=marcas)]
    k.oi(entra)
    c = k.cena(entra, promessa, elenco=('helena', 'zappy'))
    c.plano('conjunto', 'zappy', ate=perto, atores=[('helena', 640, 70, 1.3)])
    c.plano('proximo', 'zappy', *quadro(k, 1090, 400, 1240), de=perto, atores=[('helena', 640, 70, 1.3)])
    k.gesto('helena', round(entra + 0.27, 3), 'apontar-d', 1.05, 'zappy')
    k.gesto('helena', round(perto + 0.35, 3), 'olhar', 1.7, 'zappy')
    c = k.cena(promessa, chamada)
    c.lagoa(680, 207, 0.98)
    c.danca(t.i('um peixe', 0.08), 0.34)
    c.plano('conjunto', 'helena')
    k.gesto('helena', t.i('você vai', 0.32), 'apresentar', 1.6)
    c = k.cena(chamada, sala)
    c.plano('medio-da-professora', 'helena', 1.97, 960, 324, atores=[('helena', 960, 53, 1.16)])
    k.gesto('helena', round(chamada + 0.25, 3), 'bracos-abertos', 0.68)
    jogo = t.i('o peixe do jogo', -0.1)
    todos = ('helena', DEDE, DEBINHA)
    c = k.cena(sala, jogo, antes=chamada, elenco=todos)
    c.peca('fundo', 'robo-sala', 0, 0, fundoIntegral=True, frente=False)
    palco = [('helena', 913, 64, 1.16)]
    c.plano('conjunto', 'helena', atores=palco)
    k.gesto('helena', t.i('antes uma', 0.3), 'apresentar', 1.25)
    # Durante cada convite, os três dão o mesmo passo para a direita e voltam ao lugar.
    for a in (t.f('passo para cá', 0.18), t.f('junto com a gente', 0.18)):
        for ator in todos:
            k.gesto(ator, a, 'passo-e-volta', 3.5, junto=True)
            k.gesto(ator, a, 'bracos-abertos', 3.35, junto=True)
        for s in (0.69, 1.39, 2.44, 3.14):
            k.som(a + s, 'passo', 0.4)
    k.r['som']['palma'] = 0.25
    palma = t.f('uma palma só', 0.1)
    for ator in todos:
        k.gesto(ator, palma, 'palma', junto=True)
        k.gesto(ator, round(palma + 0.55, 3), 'repouso', junto=True)
    for ator in (DEDE, DEBINHA):
        k.gesto(ator, t.f('ou a palma', 0.22), 'cara-curiosa', 2.25, junto=True)
    for j, (arte, x, em) in enumerate(
        [
            ('peixe-passos', 535, t.i('os passos', 0.06, 1)),
            ('gesto-palma', 1130, t.i('ou a palma', 0.05)),
            ('peixe-passos', 668, t.i('os passos', 0.16, 2)),
        ]
    ):
        p = c.peca('plaquinha' + str(j), arte, x, 418, 1.15, em, seca=True)
        if j == 1:
            p['arte'] = 'faisca-gesto-palma'
    k.gesto('helena', t.i('os passos', 0.3, 2), 'apresentar', 1.05)
    k.gesto('helena', t.i('a palma foi', 0.1), 'apresentar', 1.64)
    c = k.cena(jogo, None)
    c.lisa()
    x, y, e = 700, 154, 1.78
    c.peca('palco-pronto', CURSO + 'pronto', x, y, e)
    u, v, s = M['cena-pronta']
    bx, by = M[CURSO + 'pronto'][:2]
    c.lagoa(x + (u - bx) * e, y + (v - by) * e, s * e)
    zoom = t.i('quando ele nadar', -0.1)
    verde = t.f('vai e volta', 0.12)
    c.danca(verde + 0.2, 0.49)
    c.peca(
        'contorno-vez',
        'contorno-redondo',
        x + 56 * e - 84,
        y + 50 * e - 84,
        1.4,
        t.i('toque na bandeira', -0.06),
        seca=True,
    )
    bx, by = x + 56 * e, y + 50 * e
    c.peca('contorno-bandeira', 'contorno-redondo', bx - 84, by - 84, 1.4, round(verde - 1.55, 3), verde, seca=True)
    c.mao(
        round(verde - 0.9, 3), (verde, (bx + 7, by + 14), True, 0.72), sai=round(verde + 0.54, 3), id='mao-bandeira'
    )
    c.plano('conjunto', 'helena', ate=zoom)
    c.plano('proximo', 'palco-pronto', *quadro(k, 1241, 500, 1330), de=zoom)
    k.gesto('helena', t.i('do jogo', 0.15), 'apresentar', 1.5)
    k.r['situacoes'] = [
        dict(acao='dar um passo e voltar duas vezes', ilustracao='plaquinha0-5'),
        dict(acao='tocar na bandeira e contar as voltas', ilustracao='palco-pronto-6'),
    ]
    k.fechar(ID + '1')


# O alinhador deixou "uma" na lacuna entre "uma" e "duas". As três bordas
# coincidem com os silêncios da voz isolada, sem alterar a velocidade da fala.
AJUSTE[2] = dict(
    sha256='e28bfec5f9d0c96c1ebfc09748c6583fc473686766eacc453b97a60eabf351cf',
    tempos=[
        [48.54, 48.54],
        [48.95, 49.3],
        [49.69, 49.69],
        [56.69, 56.69],
        [57.08, 57.31],
        [57.12, 57.73],
        [57.15, 57.8],
        [57.82, 57.84],
        [58.28, 58.28],
        [63.35, 63.35],
        [64.04, 63.77],
        [64.55, 64.55],
        [66.14, 66.14],
        [66.22, 66.67],
        [67.03, 67.03],
        [71.04, 71.04],
        [72.02, 71.27],
        [72.51, 71.91],
        [72.74, 72.74],
    ],
)
COMECA, REPETE, IDA = 'bloco-um-0-sz-frame-cv-comecar', 'bloco-um-1-sz-cv-repetir', 'bloco-um-2-sz-cv-andar'
LARANJA = 'repetir-e-decidir'
BLOCOS, CONTROLE, PROGRAMA = (345, 238, 544), (323, 390, 813), (403, 295, 497)
PALCO = (1060, 392, 615)


def xy(nome):
    return M[CURSO + nome][:2]


def foco(c, tipo, lugar, de, ate=None):
    x, y = xy(lugar) if isinstance(lugar, str) else lugar
    c.peca(
        'contorno-' + tipo + str(len(c.ids)),
        'peixe-foco-' + tipo,
        *c.p(x - 14, y - 14),
        c.e,
        round(de, 3),
        None if ate is None else round(ate, 3),
        seca=True,
    )


def pega(c, nome, tipo, arte, toque, desde, ate=None, lugar=None):
    x, y = xy('pega-' + nome)
    destino = lugar or xy(arte)
    foco(c, tipo, (x, y), desde, toque)
    c.toca(toque, x + 67, y + 46)
    c.peca(
        'sai-' + nome,
        CURSO + arte,
        *c.p(x, y),
        c.e,
        toque,
        round(toque + 0.72, 3),
        seca=True,
        mover=[R.mov(toque + 0.04, c.p(*destino), 0.64)],
    )
    c.k.som(toque + 0.68, 'madeira', 0.4)
    c.peca('bloco-' + nome, CURSO + arte, *c.p(*destino), c.e, round(toque + 0.69, 3), ate, seca=True)


def inicio(c, t, sua):
    if sua:
        amarela, comecar, laranja, repetir, azul, andar = (
            t.f('amarela a da bandeira', -0.15, 2),
            t.f('começar o da bandeirinha verde', -0.18, 2),
            t.f('que dão a volta', -0.18, 2),
            t.f('repetir o das setas', -0.15),
            t.f('azul a da seta', -0.16, 2),
            t.f('das duas pegadas', -0.26, 2),
        )
        antes, meio, depois = t.i('abra a gaveta amarela'), t.i('abra a gaveta laranja'), t.i('abra a gaveta azul')
        roda = t.f('o botão verde e conte', 0.05)
        um, dois = t.f('conte as casas', 0.16), t.f('conte as casas', 1.22)
    else:
        amarela, comecar = t.f('amarela a da bandeira', -0.1, 1), t.f('começar o da bandeirinha verde', -0.18, 1)
        laranja, repetir = t.f('que dão a volta', -0.12, 1), t.f('eu toco nele', -0.03)
        azul, andar = t.f('azul a da seta', -0.12, 1), t.f('das duas pegadas', -0.05, 1)
        antes, meio, depois = (
            t.i('eu abro a gaveta amarela'),
            t.i('gaveta laranja', -0.22, 1),
            t.i('eu abro a gaveta azul'),
        )
        roda = t.f('em cima do jogo', -0.08)
        um, dois = t.i('uma duas', -0.27), t.i('duas eu usei', -0.32)
    c.parte('bloco-tracejado', 'fantasma', ate=round(comecar + 0.7, 3))
    c.abre('quando', amarela, antes, comecar)
    pega(c, 'um-0', 'comecar', COMECA, comecar, amarela + 0.09)
    c.abre(LARANJA, laranja, meio, repetir)
    pega(c, 'um-1', 'repetir', REPETE, repetir, laranja + 0.09, round(andar + 0.57, 3))
    c.abre('mover', azul, depois, andar)
    c.parte('bloco-laco', 'repetir-ida', de=round(andar + 0.57, 3))
    pega(c, 'um-2', 'andar', IDA, andar, azul + 0.09)
    c.roda(roda, t.i('aperte rodar') if sua else t.i('eu aperto rodar'))
    c.nada([(um, 2, 0.49), (dois, 3, 0.49)])
    for n, a in enumerate((um, dois), 1):
        x, y = c.alvo(n + 1, 2)
        fim = t.i('toque em verificar') if sua else t.i('eu usei um')
        c.peca(
            'casa-numero' + str(n),
            'robo-numero-' + str(n),
            *c.p(x - 25, y - 97),
            c.e,
            round(a + 0.37, 3),
            fim,
            seca=True,
        )
        c.marca((n + 1, 2), a + 0.37, fim)
    if not sua:
        c.marca((1, 2), t.i('ele está paradinho'), t.i('ele vai começar'))
        c.anel(463, 163, 0.49, t.i('o peixe já'), t.f('dentro dele'))
        foco(c, 'dentro', (222, 287), t.i('tem um espaço'), t.i('e este número'))
        foco(c, 'numero', 'numero-ida', t.i('este número'), t.i('o que o peixe'))
        foco(c, 'numero', (393, 302), t.i('olhe a seta'), t.i('uma casa para a direita'))
        foco(c, 'andar', IDA, t.i('uma casa para a direita'), t.i('o dois lá em cima'))
        foco(c, 'numero', 'numero-ida', t.i('o dois lá em cima'), t.i('quantas casas'))
        foco(c, 'andar', IDA, t.i('eu usei um'), t.i('quem fez isso'))
        foco(c, 'numero', 'numero-ida', t.i('quem fez isso'), t.i('agora é a sua'))


def parte2():
    t, k = relogio(2), Clipe()
    vira = t.i('agora é a sua vez', -0.08)
    c = k.cena(None, vira).montar('passo-1')
    inicio(c, t, False)
    k.gesto('helena', 0.23, 'apresentar', 2.3)
    k.gesto('helena', t.i('agora vem um', 0.21), 'bracos-abertos', 1.65)
    k.gesto('helena', t.i('quantas casas', 0.2), 'cara-curiosa', 2.5, junto=True)
    c.corta(
        (None, 'H'),
        (t.i('a mesa está'), *R.TODA),
        (t.i('ele está paradinho', -0.1), *PALCO),
        (t.i('por isso'), *BLOCOS),
        (t.i('agora vem um'), 'H'),
        (t.i('ele mora'), *CONTROLE),
        (t.i('este bloco com'), *BLOCOS, 0.55),
        (t.i('olha o formato'), *PROGRAMA, 0.66),
        (t.i('eu abro a gaveta azul', -0.1), *BLOCOS),
        (t.i('olhe a seta'), *PROGRAMA, 0.45),
        (t.i('quantas casas', -0.1), 'H'),
        (t.i('vamos contar'), *PALCO),
        (t.i('eu usei um'), *PROGRAMA),
    )
    c = P.vez(k, t, 'passo-1')
    c.nada()
    c.parte('bloco-tracejado', 'fantasma')
    c.corta((None, 'H'))
    c = k.cena(t.proxima('agora é a sua vez', -0.04), None, antes=vira).montar('passo-1')
    inicio(c, t, True)
    c.corta(
        (c.de, *BLOCOS),
        (t.i('abra a gaveta laranja'), *CONTROLE),
        (t.i('toque no repetir'), *BLOCOS, 0.45),
        (t.i('aperte rodar', -0.1), *PALCO),
        c.verifica(t),
    )
    k.r['situacoes'] = [
        dict(acao='contar as duas casas do peixe', ilustracao=next(v for v in c.ids if v.startswith('ator-peixe')))
    ]
    k.fechar(ID + '2')


AJUSTE[3] = dict(
    sha256='143d6b58f5be99e0ceaefa4392614b4b4829084d122acd1ddbd18debfee2135f',
    tempos=[
        [4.48, 4.48],
        [4.72, 5.06],
        [5.38, 5.38],
        [20.42, 20.42],
        [20.6, 20.83],
        [20.93, 20.93],
        [48.34, 48.34],
        [48.67, 48.8],
        [49.39, 49.14],
        [49.74, 49.74],
    ],
)
FORA, VOLTA = 'bloco-dois-3-sz-cv-andar', 'bloco-volta-3-sz-cv-andar'
CAMPO = (395, 560, 770)
FILA = (401, 320, 620)


def arrastar(c, nome, arte, de, para, segura, sai, solta, entrada, ate=None):
    """O dedo segura a figura do bloco, abre espaço e acompanha a peça até encaixar."""
    x, y = de
    u, v = para
    desvia = (x + 108, y - 55)
    meio = round(sai + 0.68, 3)
    dur = round(solta - meio, 3)
    c.peca(
        'sai-' + nome,
        CURSO + arte,
        *c.p(x, y),
        c.e,
        entrada,
        ate,
        seca=True,
        mover=[R.mov(sai, c.p(*desvia), 0.67), R.mov(meio, c.p(u, v), dur)],
    )
    c.dedo(
        [
            (segura, x + 32, y + 35, False, 0.65),
            (round(meio + 0.04, 3), desvia[0] + 32, desvia[1] + 35, False, 0.67),
            (round(solta + 0.05, 3), u + 32, v + 35, False, dur),
        ],
        round(solta + 0.21, 3),
        id='mao-' + nome,
        entra=round(segura - 0.75, 3),
    )
    c.k.som(solta, 'madeira', 0.39)


def ida(c, ate=None):
    c.parte('bloco-inicio', COMECA)
    c.parte('bloco-laco', 'repetir-ida', ate=ate)
    c.parte('bloco-ida', IDA)


def voltar(c, t, sua):
    if sua:
        abrir, colocar = t.f('azul a da seta', -0.16, 2), t.f('o das pegadas', -0.12)
        azul = t.i('abra a gaveta azul')
        dedos, trocar = t.f('na seta deste bloco', -0.18), t.f('escolha a seta para a esquerda', -0.2)
        rodar = t.f('aperte rodar o botão verde', 0.02)
        inicio = t.f('quantas vezes ele volta', 0.17)
        segura, sai, solta = (
            t.i('segure o segundo andar', 0.97),
            t.i('arraste para dentro'),
            t.f('embaixo do primeiro andar', -0.2, 2),
        )
        novo = t.f('rode outra vez', -0.2)
        primeiro, segundo = t.f('rode outra vez', 0.15), t.f('rode outra vez', 1.49)
    else:
        abrir, colocar = t.f('azul a da seta', -0.16, 1), t.f('das duas pegadas', -0.18)
        azul = t.i('eu abro a gaveta azul')
        dedos, trocar = t.f('eu toco na seta', -0.14), t.f('que aponta para a esquerda', -0.26)
        rodar = t.f('vamos ver o que acontece', -0.28)
        inicio = t.f('vamos ver o que acontece', 0.08)
        segura, sai, solta = t.i('pelas pegadas', -0.14, 1), t.i('arrasto para cima'), t.f('eu solto', 0.08)
        novo = t.f('vou apertar rodar de novo', -0.2)
        primeiro, segundo = t.i('vai e volta', -0.1, 1), t.i('vai e volta', -0.1, 2)
    expandir = round(sai + 0.48, 3)
    ida(c, expandir)
    c.abre('mover', abrir, azul, colocar)
    pega(c, 'dois-3', 'andar', FORA, colocar, abrir + 0.1, trocar)
    c.foco('campo', 'campo-seta', round(colocar + 0.79, 3), dedos)
    c.toca(dedos, *c.centro('campo-seta'))
    c.parte('menu-setas', 'menu-seta', de=dedos, ate=trocar)
    c.foco('item', 'item-seta-1', dedos + 0.32, trocar)
    c.toca(trocar, *c.centro('item-seta-1'))
    origem = xy(FORA)
    if not sua:
        foco(c, 'andar', origem, t.i('repare onde'), t.i('quantas vezes o peixe'))
        foco(c, 'andar', IDA, t.i('então ela vai'), segura)
    c.roda(rodar, t.i('aperte rodar') if sua else t.i('vamos ver o que acontece'))
    c.marca((1, 2), inicio - 0.15, segura)
    passos = [] if sua else [(0.68, 2, 0.62), (1.76, 3, 0.65), (abrir - 0.12, 1, 0.05)]
    passos.extend([(inicio, 2, 0.53), (inicio + 0.82, 3, 0.53), (inicio + 1.68, 2, 0.65)])
    c.marca((2, 2), inicio + 2.34, segura)
    # Rodar reinicia o programa na casa original. O peixe ainda olha para a
    # direita na volta. A outra aula vai resolver esse detalhe com o Virar.
    passos.append((novo, 1, 0.05))
    for a in (primeiro, segundo):
        passos.extend([(a, 2, 0.49), (a + 0.62, 1, 0.52)])
    c.nada(passos)
    foco(c, 'andar', origem, t.i('segure o segundo andar') if sua else t.i('eu seguro o segundo'), sai)
    c.parte('bloco-expandido', 'repetir-dupla', de=expandir)
    arrastar(c, 'volta', VOLTA, origem, xy(VOLTA), segura, sai, solta, trocar)
    foco(c, 'dupla', IDA, solta + 0.3, novo)
    c.roda(novo, t.i('rode outra vez') if sua else t.i('vou apertar rodar de novo'))
    c.marca((1, 2), primeiro - 0.15, t.i('toque em verificar') if sua else t.i('agora é a sua vez'))


def parte3():
    t, k = relogio(3), Clipe()
    vira = t.i('agora é a sua vez', -0.08)
    c = k.cena(None, vira).montar('passo-2')
    voltar(c, t, False)
    k.gesto('helena', t.i('agora ele também', 0.21), 'apresentar', 1.3)
    k.gesto('helena', t.i('a volta também', 0.25), 'apresentar', 1.6)
    c.corta(
        (None, *PALCO),
        (t.i('agora ele também'), 'H'),
        (t.i('eu abro a gaveta'), 352, 295, 675),
        (t.i('a seta deste'), *FILA, 0.65),
        (t.i('para voltar eu toco'), *CAMPO, 0.55),
        (t.i('repare onde'), *FILA, 0.65),
        (t.i('vamos ver o que'), *PALCO),
        (t.i('a volta também'), 'H'),
        (t.i('então ela vai'), *FILA),
        (t.i('eu seguro'), 399, 372, 531, 0.55),
        (t.i('vou apertar rodar de novo'), *PALCO),
    )
    c = P.vez(k, t, 'passo-2')
    ida(c)
    c.nada()
    c.corta((None, 'H'))
    c = k.cena(t.proxima('agora é a sua vez', -0.04), None, antes=vira).montar('passo-2')
    voltar(c, t, True)
    c.corta(
        (c.de, 352, 295, 675),
        (t.i('toque na seta deste', 0.4), *CAMPO, 0.5),
        (t.i('aperte rodar', -0.12), *PALCO),
        (t.i('segure o segundo andar', -0.1), *FILA),
        (t.i('rode outra vez', -0.22), *PALCO),
        c.verifica(t),
    )
    k.r['situacoes'] = [dict(acao='levar a volta para dentro do Repetir', ilustracao='sai-volta-1')]
    k.fechar(ID + '3')


if __name__ == '__main__':
    for n in sys.argv[1] if len(sys.argv) > 1 else '123':
        globals()['parte' + n]()
