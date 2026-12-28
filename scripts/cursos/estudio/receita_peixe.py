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

    def nada(self, passos=(), inicio=1, de=None, ate=None, esquerda=False, alterna=False):
        x, y, s = self.agua
        canto = lambda casa: (x + s * (CASA[0] * (casa + 0.5) - 55), y + s * (CASA[1] * 2.5 - 54))
        fila = []

        def mostrar(fim):
            self.peca(
                'ator-peixe' + str(len(self.ids)),
                ('peixe-esquerda' if esquerda else 'ator-peixe') + ('-2' if esquerda and alterna else ''),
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
        # Depois de encaixada, a primeira pose fica sob a gaveta que abre de novo.
        if nome.endswith('6'):
            R.ORDEM.insert(R.ORDEM.index('gaveta'), 'sai-pose-dois')
        try:
            R.ClipeRobo.fechar(self, nome)
        finally:
            if nome.endswith('6'):
                R.ORDEM.remove('sai-pose-dois')
        if nome.endswith('6'):

            def conjunto(p, cena):
                if p['id'].startswith(('sai-pose-um', 'sai-pose-dois', 'mao-pose')):
                    return p['id']
                return 'mesa' if p['id'].startswith(('menu-', 'halo-', 'contorno-', 'casa-conta', 'mao-')) else cena

            self.emendar(
                ('gaveta', 'contorno', 'mao', 'ator-peixe', 'bloco', 'sai', 'halo', 'menu', 'casa-conta'), conjunto
            )
            # As peças partilhadas só aparecem nas suas janelas de tempo.
            partilhadas = {p['id'] for p in self.r['pecas'] if conjunto(p, '') == 'mesa' and p.get('bordaLivre')}
            for plano in self.r['camera']:
                for v in plano['compor']:
                    if v.get('ocultar'):
                        v['ids'] = [id for id in v['ids'] if id not in partilhadas]
        elif nome.endswith('4'):
            self.emendar(
                ('gaveta', 'mao', 'contorno', 'ator-peixe'),
                lambda p, cena: p['id'] if 'mao-virar' in p['id'] else cena,
            )
        if nome.endswith(('4', '6')):
            # Um corte não precisa esconder uma peça que nem existe naquele intervalo.
            por_id = {p['id']: p for p in self.r['pecas']}
            for plano in self.r['camera']:
                for v in plano['compor']:
                    if v.get('ocultar'):
                        v['ids'] = [
                            id
                            for id in v['ids']
                            if id not in por_id
                            or (
                                por_id[id].get('de', -10) < plano.get('ate', 999) + 0.35
                                and por_id[id].get('ate', 999) > plano.get('de', -10) - 0.35
                            )
                        ]
                plano['compor'] = [v for v in plano['compor'] if v['ids']]

            P.salvar_json(RAIZ / f'art/aulas/receitas/{self.pasta}/{nome}.json', self.r)


def parte1():
    frase = 'Hoje tem música, e eu vou dançar!'
    # O fim de "música" e o início de "dançar" ficaram na região sem fonema.
    marcas = [
        [0, 0],
        [0.33, 0.33],
        [0.54, 0.39],
        [0.59, 0.55],
        [1.14, 1.34],
        [1.44, 1.47],
        [1.89, 1.84],
        [2.09, 2.12],
        [2.45, 2.14],
        [2.71, 2.84],
        [3.12, 3.12],
    ]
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


AJUSTE[4] = dict(
    sha256='8ead2c02cd6d9917772ff9c3f8d2fc23aae5bacd377ae0552a8672978950c084',
    # A guia perdeu o "voltando" e atribuiu o começo de "Isso!" ao fim de "ré!".
    tempos=[
        [0, 0],
        [0.28, 0.025],
        [0.51, 0.47],
        [0.89, 0.89],
        [4.23, 4.23],
        [4.78, 4.99],
        [5.01, 5.45],
        [5.89, 5.89],
        [6.06, 6.25],
        [7.41, 6.28],
        [7.46, 6.36],
        [7.55, 7.05],
        [7.6, 7.6],
        [8.16, 8.16],
        [10.15, 10.15],
        [10.58, 10.51],
        # "ré" e "Isso" compartilham uma marca. Corte no centro do silêncio real.
        [12.04, 12.24],
        [12.12, 12.98],
        [13.37, 13.37],
        [86.44, 86.44],
        [86.83, 86.97],
        [87.49, 87.26],
        [87.58, 87.55],
        [87.72, 87.72],
    ],
)

VIRA, OUTRO = 'bloco-tres-4-sz-cv-virar', 'bloco-tres-5-sz-cv-virar'
VEZ = 'agora é a sua vez'
VIRADA = (405, 436, 764)
ROXA = (304, 310, 603)
NADO = (405, 424, 869)


def dupla(c, ate=None):
    c.parte('bloco-inicio', COMECA)
    c.parte('bloco-ida', IDA)
    c.parte('bloco-laco', 'repetir-dupla', ate=ate)
    c.parte('bloco-volta', VOLTA, ate=ate)
    return c


def ciclos(inicio, batida=0.4, n=2):
    return [
        (inicio + (4 * i + j) * batida, a, round(0.86 * batida, 3))
        for i in range(n)
        for j, a in enumerate((2, 'virar', 1, 'virar'))
    ]


def virar(c, t, sua):
    if sua:
        a, b, u, v = (
            t.i('abra a gaveta roxa a'),
            t.f('roxa a da carinha', -0.22, 2),
            t.f('o das duas setas', -0.26),
            t.f('para baixo do primeiro andar', -0.12),
        )
        d, e, f, g = (
            t.i('abra a gaveta roxa outra'),
            t.f('roxa outra vez', -0.25),
            t.f('em mais um virar', -0.24),
            t.f('para baixo do segundo andar', -0.12),
        )
        rodar = t.f('o botão verde', -0.26)
    else:
        a, b, u, v = (
            t.i('eu abro a gaveta'),
            t.f('roxa a da carinha', -0.14, 1),
            t.f('eu toco no bloco', -0.09),
            t.f('embaixo do primeiro andar', -0.08),
        )
        d, e, f, g = (
            t.i('eu volto à gaveta'),
            t.f('eu volto à gaveta roxa', -0.18),
            t.f('toco em outro virar', -0.21),
            t.f('embaixo do segundo andar', -0.12),
        )
        rodar = t.f('vou apertar rodar de novo', -0.23)
    expande, fim = round(v - 1.04, 3), round(g - 0.92, 3)
    dupla(c, expande)
    c.parte('bloco-aberto', 'repetir-vira', de=expande, ate=fim)
    c.parte('bloco-volta-baixo', VOLTA, dy=74.75, de=expande)
    c.parte('bloco-maior', 'repetir-nado', de=fim)
    for nome, arte, desde, abre, toque, solta in [('tres-4', VIRA, a, b, u, v), ('tres-5', OUTRO, d, e, f, g)]:
        orig = xy('origem-' + nome)
        c.abre('jeito', abre, desde, toque)
        entrada = round(toque + 0.84, 3)
        pega(c, nome, 'vira', arte, toque, abre + 0.08, entrada, orig)
        sai = round(solta - 1.48, 3)
        foco(c, 'vira', orig, entrada, sai)
        arrastar(c, 'virar-' + nome, arte, orig, xy(arte), round(sai - 0.26, 3), sai, solta, entrada)
    if sua:
        c.roda(rodar, t.i('aperte rodar'))
        inicio = t.f('o botão verde', 0.06)
        repete = t.i('o peixe se vira', -0.07)
        c.marca((2, 2), repete, t.i('toque em verificar'))
        c.nada(
            ciclos(inicio)
            + [(repete, 2, 0.43), (repete + 0.67, 'virar', 0), (repete + 1.1, 1, 0.57), (repete + 1.84, 'virar', 0)]
        )
        c.corta(
            (c.de, *ROXA),
            (u + 0.38, *VIRADA),
            (d, *ROXA),
            (f + 0.39, *VIRADA),
            (t.i('aperte rodar', -0.1), *PALCO),
            (repete, 954, 407, 480),
            c.verifica(t),
        )
    else:
        i, j, l = t.i('vai vira e volta'), t.i('vira e volta'), t.i('volta vou testar')
        foco(c, 'andar', IDA, i, j)
        foco(c, 'vira', VIRA, j, l)
        foco(c, 'andar', (221, 452), l, t.i('vou testar'))
        ensaio = t.f('quando ele voltar', 0.02)
        c.roda(t.f('vou testar', -0.04), t.i('vou testar', -0.23))
        c.roda(rodar, t.i('vou apertar rodar'))
        vai, vira, volta, outra = t.i('vai vira volta'), t.i('vira volta e'), t.i('volta e vira'), t.i('vira agora')
        c.nada(
            [
                (ensaio, 2, 0.51),
                (ensaio + 0.66, 'virar', 0),
                (ensaio + 0.96, 1, 0.65),
                (e, 'virar', 0),
                (vai, 2, 0.49),
                (vira, 'virar', 0),
                (volta, 1, 0.61),
                (outra, 'virar', 0),
            ]
            + ciclos(outra + 0.46, 0.39, 1)
        )
        c.marca((1, 2), t.i('ele voltou de frente', -0.05), d)
        c.corta(
            (c.de, *ROXA),
            (t.i('este bloco'), 290, 244, 487, 0.49),
            (u + 0.36, *VIRADA),
            (t.i('agora está assim'), 388, 410, 527, 0.61),
            (t.i('vou testar', -0.24), *PALCO),
            (t.i('ele voltou de frente'), 950, 400, 480, 0.53),
            (t.i('para ir de novo'), 'H'),
            (d, *ROXA),
            (f + 0.37, *VIRADA),
            (t.i('vou apertar rodar', -0.14), *PALCO),
        )


def parte4():
    fala = 'Ele está nadando de ré!'
    t = relogio(4, fala, 'dede')
    oi, ded, volta, aula, sua = (
        t.i('a gente pôs', -0.08),
        t.i(fala),
        t.i('isso', -0.08),
        t.i('eu abro', -0.12),
        t.i(VEZ, -0.08),
    )
    k = Clipe(dict(id=DEDE, x=503, y=165, escala=1.1, de=t.i('o que está engraçado'), ate=round(volta + 0.32, 3)))
    k.r['dialogos'] = [dict(ator=DEDE, fala=fala, tomada=TEMPOS['dede']['tomada'])]
    k.oi(oi)
    c = dupla(k.cena(oi, ded).montar('passo-3'))
    foco(c, 'dupla', IDA, t.i('dois blocos'), t.i('olhe o peixe'))
    c.nada([(5.31, 2, 0.69), (6.26, 1, 0.67), (7.14, 2, 0.55), (7.95, 1, 0.86)])
    c.marca((1, 2), 6.95, round(ded + 0.35, 3))
    c.corta((oi, *FILA), (t.i('olhe o peixe', -0.1), *PALCO), (t.i('olhe bem', -0.06), 952, 406, 480))
    c = k.cena(ded, volta, antes=t.i('o que está engraçado'), elenco=(DEDE,))
    c.lagoa(805, 213, 0.84)
    c.nada([(t.i('nadando'), 1, 0.72)], inicio=2)
    c.plano('conjunto', DEDE)
    k.gesto(DEDE, t.i(fala, 0.38), 'cara-surpresa', 1.65, junto=True)
    k.gesto(DEDE, t.i('nadando', -0.1), 'passo-e-volta', 1.62, junto=True)
    c = k.cena(volta, aula)
    c.lagoa(680, 207, 0.98)
    c.nada([(t.i('olhar para'), 'virar', 0), (t.i('outro lado', -0.14, 1), 1, 0.64)], inicio=2)
    c.plano('conjunto', 'helena')
    k.gesto('helena', t.i('antes de voltar', 0.18, 1), 'apresentar', 1.55)
    virar(k.cena(aula, sua).montar('passo-3'), t, False)
    k.gesto('helena', t.i('para ir de novo', 0.14), 'apresentar', 1.46)
    c = dupla(P.vez(k, t, 'passo-3'))
    c.nada()
    c.corta((None, 'H'))
    virar(k.cena(t.proxima(VEZ, -0.04), None, antes=sua).montar('passo-3'), t, True)
    k.r['situacoes'] = [dict(acao='virar o peixe depois de cada passo', ilustracao='sai-virar-tres-4-5')]
    k.fechar(ID + '4')


AJUSTE[5] = dict(
    sha256='6ec3d5717bb1c7474c79f7319d38b6c61a012fe623f5b2b22d4b7a0ea476795c',
    # "Uma vez só" começa já aos 50,10 s. A pausa para ouvir é antes de "Uma".
    tempos=[
        [36.28, 36.28],
        [36.63, 36.69],
        [36.71, 37.04],
        [37.03, 37.21],
        [37.69, 37.69],
        [49.77, 49.77],
        [50.81, 50.08],
        [50.98, 50.4],
        [51.06, 50.76],
        [51.1, 51.07],
        [51.35, 51.35],
    ],
)

DO, SEGUNDO, SOL = 'bloco-quatro-6-sz-cv-nota', 'bloco-quatro-7-sz-cv-nota', 'bloco-azul-7-sz-cv-nota'
ROSA = (315, 287, 722)
SINO = (404, 705, 535)
MUSICA = (400, 535, 951)


def sinal(c, em):
    sinos(c.k, em)
    x, y = c.alvo(1, 2)
    for j in range(2):
        a = round(em + 0.42 * j, 3)
        p = c.peca(
            'halo-nota' + str(len(c.ids)),
            'sinal-da-nota',
            *c.p(x - 35, y - 60),
            c.e,
            a,
            round(a + 0.39, 3),
            seca=True,
        )
        p['arte'] = 'faisca-cv-sinal-da-nota'


def nado(c):
    for id, arte in [
        ('inicio', COMECA),
        ('nado', 'repetir-nado'),
        ('ida', IDA),
        ('primeiro', VIRA),
        ('segundo', OUTRO),
    ]:
        c.parte('bloco-' + id, arte)
    c.parte('bloco-volta', VOLTA, dy=74.75)
    return c


def tocar(c, t, sua):
    nado(c)
    if sua:
        a, b, um = t.i('abra a gaveta rosa a'), t.f('rosa a da música', -0.15, 2), t.f('notinha com o sino', -0.24)
        d, e, dois = t.i('agora abra'), t.f('rosa de novo', -0.34), t.f('em mais um tocar', -0.28)
        dedo, azul = t.f('toque no segundo sino', -0.18), t.f('ou o amarelo', 0.16)
        botao, roda, teste = t.i('aperte rodar'), t.f('o botão verde', -0.05), t.f('e escute', 0.12)
        realces = [(2, t.i('pode ser o azul'), t.i('ou o amarelo')), (1, t.i('ou o amarelo'), azul - 0.18)]
    else:
        a, b, um = t.i('para tocar uma'), t.f('rosa a da música', -0.16, 1), t.f('eu toco no bloco', -0.18)
        d, e, dois = t.i('eu abro a gaveta rosa outra'), t.f('rosa outra vez', -0.27), t.f('toco em mais um', -0.21)
        dedo, azul = t.f('eu toco no segundo sino', -0.15), t.f('vou escolher o azul', -0.1)
        botao, roda, teste = t.i('vou apertar rodar'), t.f('vou apertar rodar', -0.17), t.f('escute até o fim', 0.1)
        realces = [
            (0, t.i('o vermelho'), t.i('o amarelo', 0, 1)),
            (1, t.i('o amarelo', 0, 1), t.i('e o azul')),
            (2, t.i('e o azul'), azul),
        ]
    for nome, arte, desde, abre, em, ate in [
        ('quatro-6', DO, a, b, um, None),
        ('quatro-7', SEGUNDO, d, e, dois, azul),
    ]:
        c.abre('som', abre, desde, em)
        pega(c, nome, 'nota', arte, em, abre + 0.1, ate)
    foco(c, 'sino', 'campo-sino', t.i('toque no segundo sino') if sua else t.i('eu toco no segundo sino'), dedo)
    c.toca(dedo, *c.centro('campo-sino'))
    c.parte('menu-notas', 'menu-sino', de=dedo, ate=azul)
    for i, x, y in realces:
        c.foco('item', 'item-sino-' + str(i), x, y)
    c.toca(azul, *c.centro('item-sino-2'))
    c.parte('bloco-azul', SOL, de=azul)
    c.roda(roda, botao)
    c.nada(([] if sua else ciclos(0.12, 0.365)) + ciclos(teste, 0.435))
    sinal(c, teste + 3.48)
    if sua:
        c.corta(
            (c.de, *ROSA),
            (um + 0.34, 321, 586, 702),
            (d, *ROSA),
            (dois + 0.32, *SINO),
            (botao, *PALCO),
            c.verifica(t),
        )
    else:
        c.anel(373, 134, 0.48, t.i('ele toca uma nota'), t.i('eu toco no bloco'))
        c.k.som(t.f('ele toca uma nota', 0.06), 'sino-do-jogo', 0.35)
        foco(c, 'nota', DO, t.i('ele encaixa embaixo', 0.7), d)
        for y in (658, 743):
            foco(c, 'sino', (367, y), t.i('os dois estão'), t.i('eu toco no segundo'))
        escuta = t.f('ficam diferentes', 0.07)
        sinos(c.k, escuta)
        for j, arte in enumerate((DO, SOL)):
            foco(c, 'nota', arte, escuta + j * 0.42, escuta + j * 0.42 + 0.4)
            foco(c, 'nota', arte, t.i('os sinos ficaram'), botao + 0.34)
            foco(c, 'nota', arte, t.i('os sinos vêm'), t.i(VEZ, -0.1))
        for arte, onde in [('andar', IDA), ('vira', VIRA), ('andar', (221, 452)), ('vira', OUTRO)]:
            foco(c, arte, onde, t.i('o que está dentro'), t.i('os sinos vêm'))
        c.corta(
            (None, *PALCO),
            (a, *ROSA),
            (t.i('este bloco'), 311, 180, 480, 0.65),
            (um + 0.36, *MUSICA),
            (d, *ROSA),
            (dois + 0.38, *SINO),
            (t.i('os sinos ficaram'), *MUSICA, 0.58),
            (botao, *PALCO),
            (t.i('uma vez só'), 'H'),
            (t.i('o que está dentro'), *NADO),
            (t.i('os sinos vêm'), 402, 660, 626, 0.52),
        )


def parte5():
    t, k = relogio(5), Clipe()
    sua = t.i(VEZ, -0.08)
    tocar(k.cena(None, sua).montar('passo-4'), t, False)
    k.gesto('helena', t.i('uma vez só', 0.1), 'cara-feliz', 1.24, junto=True)
    c = nado(P.vez(k, t, 'passo-4'))
    c.nada()
    c.corta((None, 'H'))
    tocar(k.cena(t.proxima(VEZ, -0.04), None, antes=sua).montar('passo-4'), t, True)
    k.r['situacoes'] = [dict(acao='ouvir duas notas no fim do programa', ilustracao='bloco-azul-1')]
    k.fechar(ID + '5')


AJUSTE[6] = dict(
    sha256='d684dad1db193c4aa9d40bc8725d5d756a1767a7fbec5688202a0010abaf655c',
    tempos=[
        [62.34, 62.34],
        [62.34001, 62.69],
        [63.01, 63.01],
        [83.14, 83.14],
        [83.68, 83.79],
        [83.74, 84.14],
        [84.42, 84.15],
        [84.55, 84.29],
        [84.88, 84.97],
        [85.42, 85.42],
    ],
)

TRES = 'bloco-mais-1-sz-cv-repetir'
POSE1, POSE2 = 'bloco-pose-8-sz-cv-desenho', 'bloco-cauda-8-sz-cv-desenho'
LIVRE = 'do-seu-jeito'


def programa(c, novo=None):
    # A criança abre a etapa com o número 2 e as duas notas já montadas.
    for id, arte in [
        ('inicio', COMECA),
        ('ida', IDA),
        ('primeiro', VIRA),
        ('segundo', OUTRO),
        ('do', DO),
        ('sol', SOL),
    ]:
        c.parte('bloco-' + id, arte)
    c.parte('bloco-volta', VOLTA, dy=74.75)
    c.parte('bloco-nado', 'repetir-nado', ate=novo)
    if novo:
        c.parte('bloco-tres', TRES, de=novo)
    return c


def escolha(c, t, sua):
    if sua:
        inicio = t.i('escolha o que')
        de, abre, troca = t.i('mude uma'), t.f('mude uma coisa só', 0.01), t.f('eu mudei ou outra', 0.07)
        botao, roda, teste = t.i('aperte rodar'), t.f('aperte rodar', -0.08), t.f('para ver a diferença', 0.05)
        fim = t.i('quando gostar')
        for tipo, onde in [('numero', 'campo-vezes'), ('numero', (501, 303)), ('sino', 'campo-sino')]:
            foco(c, tipo, onde, inicio, de)
    else:
        de, abre, troca = t.i('este é o número'), t.f('eu toco nele', -0.05), t.f('escolho o três', -0.16)
        botao, roda, teste = (
            t.i('vamos contar'),
            t.f('vamos contar as voltas', -0.32),
            t.f('vamos contar as voltas', 0.05),
        )
        fim = t.i('eu mudei uma')
    programa(c, troca)
    P.menu(c, 'vezes', 1, abre, troca, de, abre + 0.21)
    c.roda(roda, botao)
    c.nada(ciclos(teste, 0.391, 3))
    sinal(c, teste + 4.692)
    x, y = c.alvo(1, 2)
    for j in range(1, 4):
        a = round(teste + 1.564 * j - 0.25, 3)
        c.peca(
            'casa-conta' + str(j),
            'robo-numero-' + str(j),
            *c.p(x - 92 + 67 * (j - 1), y - 105),
            c.e,
            a,
            fim,
            seca=True,
        )
    if sua:
        c.corta((c.de, *MUSICA), (de, 397, 288, 498, 0.42), (botao, *PALCO), *P.enviar(c, t))
    else:
        foco(c, 'numero', 'campo-vezes', troca + 0.13, botao + 0.32)
        a, b, d = t.i('quantas voltas'), t.i('quantas casas'), t.i('ou a cor')
        foco(c, 'numero', 'campo-vezes', a, b)
        foco(c, 'numero', (501, 303), b, d)
        foco(c, 'sino', 'campo-sino', d, t.f('de um sino', 0.35))
        c.corta(
            (c.de, 397, 288, 498),
            (botao, *PALCO),
            (fim, 'H'),
            (t.i('no seu jogo'), *MUSICA),
            (a, 405, 290, 492, 0.4),
            (d, *SINO, 0.52),
        )


def poses(c, t):
    # Ao acrescentar um bloco no fim, o Estúdio rola a mesa para exibi-lo.
    # Reproduzir as duas rolagens medidas, sem mover a gaveta ou o palco.
    um, dois = t.f('eu toco no trocar pose', -0.21), t.f('na gaveta roxa', -0.17, 2)
    abre1, abre2 = t.f('a da carinha', -0.37), t.i('pego outro', 0.6)
    toca = t.f('peixinho do bloco', -0.04)
    muda = t.f('o segundo desenho', -0.26)
    solta1, solta2 = t.f('baixo do primeiro andar', -0.19), t.f('baixo do segundo andar', -0.22)
    rola1, rola2 = round(um + 0.56, 3), round(dois + 0.52, 3)
    entra1, entra2 = round(solta1 - 1.03, 3), round(solta2 - 1.01, 3)
    y0 = xy(TRES)[1] + 1
    y1 = xy('repetir-muda')[1] - y0
    y2 = xy('repetir-alterna')[1] - y0
    for j, (de, ate, dy) in enumerate([(None, rola1, 0), (rola1, rola2, y1), (rola2, None, y2)]):
        nomes = [
            ('ida', IDA, 0),
            ('primeiro', VIRA, 85.1 if j == 2 else 0),
            ('volta', VOLTA, 74.75 + (85.1 if j == 2 else 0)),
        ]
        if j != 2:
            nomes.append(('inicio', COMECA, 0))
        for nome, arte, delta in nomes:
            if j == 1 and nome in ('primeiro', 'volta'):
                c.parte('bloco-' + nome + 'antes', arte, dy=dy + delta, de=de, ate=entra1)
                c.parte('bloco-' + nome + 'depois', arte, dy=dy + delta + 85.1, de=entra1, ate=ate)
            else:
                c.parte('bloco-' + nome + str(j), arte, dy=dy + delta, de=de, ate=ate)
    c.parte('bloco-tres', TRES, ate=rola1)
    c.parte('bloco-tres-rolado', TRES, dy=y1, de=rola1, ate=entra1)
    c.parte('bloco-muda', 'repetir-muda', de=entra1, ate=rola2)
    c.parte('bloco-desloca', 'repetir-muda', dy=y2 - y1, de=rola2, ate=entra2)
    c.parte('bloco-alterna', 'repetir-alterna', de=entra2)
    c.parte('bloco-segundo', OUTRO, ate=rola1)
    c.parte('bloco-segundo-rolado', OUTRO, dy=y1, de=rola1, ate=entra1)
    c.parte('bloco-segundo-muda', OUTRO, dy=y1 + 85.1, de=entra1, ate=rola2)
    c.parte('bloco-segundo-desloca', OUTRO, dy=y2 + 85.1, de=rola2, ate=entra2)
    c.parte('bloco-segundo-alterna', OUTRO, dy=y2 + 170.2, de=entra2)
    for j, arte in enumerate((DO, SOL)):
        for i, (de, ate, dy) in enumerate(
            [
                (None, rola1, 0),
                (rola1, entra1, y1),
                (entra1, rola2, y1 + 85.1),
                (rola2, entra2, y1),
                (entra2, None, y1 + 85.1),
            ]
        ):
            c.parte('bloco-sino' + str(j) + str(i), arte, dy=dy, de=de, ate=ate)
    c.abre('jeito', abre1, t.i('na gaveta roxa', 0, 1), um)
    pega(c, 'pose-8', 'pose', POSE1, um, abre1 + 0.1, toca)
    P.menu(c, 'pose', 1, toca, muda, um + 0.78, toca + 0.2)
    orig = xy(POSE1)
    foco(c, 'numero', 'campo-pose', muda + 0.13, t.i('levo esse'))
    arrastar(c, 'pose-dois', POSE2, orig, xy(POSE2), t.i('levo esse'), solta1 - 1.53, solta1, muda, rola2)
    c.parte('bloco-pose-dois', POSE2, dy=y2 - y1, de=rola2)
    c.abre('jeito', abre2, t.i('pego outro', -0.14), dois)
    pega(c, 'pose-9', 'pose', POSE1, dois, abre2 + 0.1, round(dois + 0.88, 3))
    arrastar(
        c,
        'pose-um',
        POSE1,
        orig,
        xy('bloco-pose-9-sz-cv-desenho'),
        t.i('e levo o bloco'),
        solta2 - 1.54,
        solta2,
        round(dois + 0.88, 3),
    )
    rodar = t.f('o peixe vira', -0.19)
    c.roda(rodar, t.i('olhe a cauda'))
    c.nada(ciclos(rodar + 0.24, 0.35, 3), alterna=True)
    sinal(c, rodar + 4.44)
    c.corta(
        (c.de, *ROXA),
        (um + 0.35, 403, 743, 505),
        (t.i('levo esse', -0.12), 406, 557, 985),
        (t.i('pego outro', -0.25), *ROXA),
        (dois + 0.39, 403, 745, 514),
        (t.i('e levo o bloco', -0.15), 395, 622, 841),
        (t.i('olhe a cauda'), *PALCO),
        (rodar + 0.14, 1045, 404, 583),
    )


def parte6():
    t = relogio(6)
    festa = t.i('este nado', -0.03)
    k = Clipe()
    intro, extra, sua, livre = (
        t.i('este é o número', -0.05),
        t.i('e tem um desafio'),
        t.i(VEZ, -0.05),
        t.i('escolha o que', -0.05),
    )
    c = programa(k.cena(None, intro).montar(LIVRE))
    c.nada(ciclos(0.48, 0.455))
    sinal(c, 4.12)
    c.corta((None, *PALCO), (t.i('agora você vai'), 'H'))
    k.gesto('helena', t.i('agora você vai', 0.13), 'apresentar', 1.85)
    escolha(k.cena(intro, extra).montar(LIVRE), t, False)
    k.gesto('helena', t.i('eu mudei uma', 0.24), 'bracos-abertos', 1.5)
    c = k.cena(extra, t.i('na gaveta roxa', -0.12, 1))
    c.plano('conjunto', 'helena')
    for j in range(2):
        c.peca(
            'ator-cauda' + str(j),
            'ator-peixe' if not j else 'ator-peixe-2',
            889,
            206,
            4.6,
            de=extra if not j else t.i('mexer a cauda'),
            ate=t.i('mexer a cauda') if not j else None,
            seca=True,
        )
    k.gesto('helena', round(extra + 0.26, 3), 'cara-curiosa', 1.22)
    k.gesto('helena', round(extra + 1.76, 3), 'bracos-abertos', 1.72)
    poses(k.cena(t.i('na gaveta roxa', -0.12, 1), sua).montar(LIVRE), t)
    c = k.cena(sua, livre)
    c.plano('medio-da-professora', 'helena', 1.8, 960, 350, atores=[('helena', 960, 65, 1.16)])
    k.gesto('helena', t.i(VEZ, 0.28), 'apresentar', 1.14)
    escolha(k.cena(livre, festa).montar(LIVRE), t, True)
    c = k.cena(festa, None)
    c.plano('medio-da-professora', 'helena', 1.6, 960, 390, atores=[('helena', 960, 86, 1.16)])
    k.gesto('helena', round(festa + 0.32, 3), 'comemorar', 1.53)
    k.gesto('helena', round(festa + 0.32, 3), 'cara-feliz', 1.61)
    k.r['situacoes'] = [dict(acao='trocar o número de voltas', ilustracao='bloco-tres-2')]
    k.fechar(ID + '6')


if __name__ == '__main__':
    for n in sys.argv[1] if len(sys.argv) > 1 else '123456':
        globals()['parte' + n]()
