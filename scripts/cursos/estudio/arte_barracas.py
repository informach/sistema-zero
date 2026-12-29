"""Artes da Educação Financeira 3 da Faísca: as barracas do Sol e da Lua e a trilha da bola.

    python scripts/cursos/estudio/arte_barracas.py

As barracas e a trilha saem daqui para o vídeo (art/aulas/estudio/faisca-fin-*.svg) e para a atividade
(packages/member-shell/.../explorador/aula-financas-arte.ts). Assim a criança encontra no jogo o mesmo desenho.

A barraca tem 760 × 860. As fichas do preço ficam em pé na placa, sempre nas mesmas alturas (FICHAS_Y): a primeira do
Sol fica na linha da primeira da Lua, e os pares saem retos. A placa do Sol fica do lado direito e a da Lua, do
esquerdo. A trilha tem 800 × 480, com os seis lugares em LUGARES e a bola em BOLA.
"""
from math import cos, pi, sin
from pathlib import Path
import json

from arte_pares import madeira, svg
from arte_sacola import SAIDA, acervo, bandeirinhas, bola_, caixa, elipse, forma, linha, lua_d, n

RAIZ = Path(__file__).resolve().parents[3]
MODULO = RAIZ / 'packages/member-shell/src/components/activity-library/games/explorador/aula-financas-arte.ts'

BARRACA = (760, 860)
PLACA = (182, 486)
PLACA_Y = 200
PLACA_X = {'sol': 498, 'lua': 80}
FICHAS_Y = [269, 383, 497, 611]        # centros, iguais nas duas barracas
FICHA = 108
LAPIS = {'sol': (92, 306), 'lua': (290, 306)}
LAPIS_K = 1.9
EMBLEMA = (380, 98)

TRILHA = (800, 480)
LUGARES = [(116, 122), (290, 122), (464, 122), (640, 246), (512, 370), (338, 370)]
BOLA = (140, 366)
RAIO = 54

CORES = {'sol': dict(faixa='#ff8a5c', sombra='#e2683c', parede='#fff0c9', fundo='#ffe0a0', disco='#fff6dd'),
         'lua': dict(faixa='#5b86f0', sombra='#3b63c9', parede='#e6ecff', fundo='#cdd9ff', disco='#eaf0ff')}


def peca(nome, s, w, h):
    (SAIDA / f'faisca-fin-{nome}.svg').write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n(w)} {n(h)}">{s}</svg>\n', encoding='utf8', newline='\n')


# ── Barracas ────────────────────────────────────────────────────────────────────────────────
def emblema(qual, x, y, r):
    """O sol ou a lua num disco. Serve no toldo e ao lado do lápis."""
    s = bola_(x, y + 5, r, CORES[qual]['sombra']) + bola_(x, y, r, '#ffffff') + bola_(x, y, r * .88, CORES[qual]['disco'])
    if qual == 'sol':
        raios = ''.join(f'M{n(x + r * .53 * cos(a))} {n(y + r * .53 * sin(a))}L{n(x + r * .7 * cos(a))} {n(y + r * .7 * sin(a))}' for a in [i * pi / 4 for i in range(8)])
        return s + linha(raios, '#f49b1f', r * .13) + bola_(x, y, r * .4, '#ffc53d')
    return s + forma(lua_d(x - r * .1, y, r * .56), '#ffc53d') + bola_(x + r * .42, y - r * .36, r * .08, '#ffc53d') + bola_(x + r * .5, y + r * .1, r * .055, '#ffc53d')


def toldo(qual):
    c = CORES[qual]
    s, faixas = caixa(16, 14, 728, 40, 20, c['sombra']), 7
    for i in range(faixas):
        a, b = 20 + i * 720 / faixas, 20 + (i + 1) * 720 / faixas
        cima = lambda x: 60 + (x - 20) * 640 / 720
        x0, x1, m = i * 760 / faixas, (i + 1) * 760 / faixas, 760 / faixas / 2
        d = f'M{n(cima(a))} 14H{n(cima(b))}L{n(x1)} 140A{n(m)} 46 0 0 1 {n(x0)} 140Z'
        s += forma(d, c['faixa'] if i % 2 == 0 else '#ffffff')
        s += forma(f'M{n(x0)} 128H{n(x1)}V140A{n(m)} 46 0 0 1 {n(x0)} 140Z', c['sombra'] if i % 2 == 0 else '#e3e8f2')
    return s


def barraca(qual):
    """Sem o lápis e sem a placa: os dois são peças à parte."""
    c = CORES[qual]
    s = caixa(48, 120, 664, 600, 8, c['parede']) + caixa(48, 120, 664, 76, 0, c['fundo'])
    s += caixa(34, 110, 28, 640, 8, '#b97a4a') + caixa(698, 110, 28, 640, 8, '#b97a4a')
    x, y = LAPIS[qual]
    s += bola_(x + 190, y + 172, 176, c['disco'])
    s += caixa(6, 700, 748, 156, 22, '#b9702f') + caixa(6, 694, 748, 150, 22, '#e79a4c') + caixa(0, 684, 760, 44, 20, '#ffc27a')
    s += linha('M50 790H710', '#d0823a', 6) + linha('M190 734V840M380 734V840M570 734V840', '#d0823a', 5)
    return s + toldo(qual) + emblema(qual, *EMBLEMA, 84)


def mesinha():
    """A mesa da Debinha na pracinha, 620 × 256. Tem a mesma madeira do balcão das barracas."""
    s = caixa(16, 20, 588, 236, 22, '#b9702f') + caixa(16, 14, 588, 232, 22, '#e79a4c') + caixa(0, 0, 620, 44, 20, '#ffc27a')
    return s + linha('M50 144H570', '#d0823a', 6) + linha('M206 50V242M414 50V242', '#d0823a', 5)


def placa(w=PLACA[0]):
    h = PLACA[1]
    return caixa(0, 6, w, h - 6, min(26, w / 2), '#b8c3d9') + caixa(0, 0, w, h - 8, min(26, w / 2), '#ffffff')


def verso(w=PLACA[0]):
    h, k = PLACA[1], w / PLACA[0]
    s = caixa(0, 6, w, h - 6, min(26, w / 2), '#4b2fa3') + caixa(0, 0, w, h - 8, min(26, w / 2), '#7a4bd6')
    q = lambda x: n(x * k)
    s += linha(f'M{q(52)} 196Q{q(54)} 144 {q(92)} 144Q{q(132)} 144 {q(132)} 186Q{q(132)} 214 {q(104)} 232Q{q(91)} 242 {q(91)} 272', '#ffffff', 24 * max(.4, k))
    return s + elipse(91 * k, 322, 16 * k, 16, '#ffffff')


def ficha_em(x, y, d, k=1):
    """A ficha do acervo com o centro em (x, y). `k`: largura enquanto a placa gira."""
    e = d / 166
    s = acervo('faisca-ficha', 0, 0, 1)
    return f'<g transform="translate({n(x - 100 * e * k)} {n(y - 101 * e)}) scale({e * k:.4f} {e:.4f})">{s}</g>'


def girando(qual, passo):
    """A placa em quatro quadros: estreita, de lado, de lado no verso, estreita no verso."""
    k = [.64, .2, .2, .64][passo]
    w = PLACA[0] * k
    if passo > 1:
        s = svg(verso(w))
    else:
        s = svg(placa(w)) + ''.join(ficha_em(w / 2, y - PLACA_Y, FICHA, k) for y in FICHAS_Y[:2 if qual == 'sol' else 3])
    return f'<g transform="translate({n((PLACA[0] - w) / 2)} 0)">{s}</g>'


def placa_com_preco(q):
    return svg(placa()) + ''.join(ficha_em(PLACA[0] / 2, y - PLACA_Y, FICHA) for y in FICHAS_Y[:q])


def par(cor, w):
    s = linha(f'M22 30H{w - 22}', '#ffffff', 26) + linha(f'M22 30H{w - 22}', cor, 15)
    for x in (22, w - 22):
        s += bola_(x, 30, 19, '#ffffff') + bola_(x, 30, 13, cor)
    return s


def anel(r, cor='#7a4bd6'):
    m = r + 14
    return linha(f'M{n(m - r)} {n(m)}a{n(r)} {n(r)} 0 1 0 {n(2 * r)} 0a{n(r)} {n(r)} 0 1 0 {n(-2 * r)} 0Z', '#ffffff', 26) + \
        linha(f'M{n(m - r)} {n(m)}a{n(r)} {n(r)} 0 1 0 {n(2 * r)} 0a{n(r)} {n(r)} 0 1 0 {n(-2 * r)} 0Z', cor, 14)


NUMERO = {1: 'M-9 -14L4 -24V24', 2: 'M-14 -12Q-12 -25 1 -25Q15 -25 15 -11Q15 0 -15 24H16', 3: 'M-13 -21Q-6 -26 2 -25Q14 -24 14 -12Q14 -1 -2 -1Q16 -1 16 12Q16 25 0 25Q-10 25 -15 18',
          4: 'M8 24V-24L-16 10H18'}


def contagem(i):
    """O anel do lugar vazio com o número falado dentro."""
    r, m = 58, 72
    d = NUMERO[i]
    s = bola_(m, m, r - 6, '#f0eaff') + anel(r)
    return svg(s) + f'<g transform="translate({m} {m}) scale(1.2)">{svg(linha(d, "#5b2fc0", 11))}</g>'


# ── Trilha ──────────────────────────────────────────────────────────────────────────────────
CAMINHO = 'M64 122H500C686 122 686 370 500 370H214'


def papel():
    w, h = TRILHA
    s = caixa(0, 8, w, h - 8, 40, '#c9b48a') + caixa(0, 0, w, h - 10, 40, '#fffdf3')
    for x, y in [(66, 236), (226, 246), (380, 238), (726, 74), (734, 420)]:
        s += linha(f'M{x} {y}q10 -14 20 0q10 14 20 0', '#e4f1dc', 7)
    return s


def caminho():
    return linha(CAMINHO, '#ffd98f', 62) + linha(CAMINHO, '#ffedc4', 46)


def lugar(x, y, r=RAIO):
    """O lugar vazio: disco claro com contorno tracejado."""
    s = bola_(x, y, r, '#ffffff')
    k = 11
    d = ''.join(f'M{n(x + (r - 4) * cos(a))} {n(y + (r - 4) * sin(a))}A{n(r - 4)} {n(r - 4)} 0 0 1 {n(x + (r - 4) * cos(a + pi / k))} {n(y + (r - 4) * sin(a + pi / k))}'
                for a in [2 * pi * i / k for i in range(k)])
    return s + linha(d, '#ab7830', 7)


def chegada():
    return bola_(*BOLA, 86, '#ffe3a3') + bola_(*BOLA, 74, '#fff6dc')


def cavalete():
    """As pernas de madeira que seguram o papel em pé, 800 × 660."""
    return linha('M150 380L104 642M650 380L696 642', '#a5673b', 30) + linha('M124 570H676', '#a5673b', 20) + caixa(20, 470, 760, 34, 14, '#c98a58') + caixa(20, 466, 760, 24, 12, '#e0a670')


def etiqueta(q, w=430):
    """A placa da bola com seis lugares de ficha, em duas filas."""
    s = caixa(0, 10, w, 290, 40, '#b8c3d9') + caixa(0, 0, w, 290, 40, '#fffdf3')
    for i in range(q):
        s += lugar(80 + 135 * (i % 3), 84 + 124 * (i // 3))
    return s


def cartao(q):
    """O cartão da resposta com `q` fichas em fila."""
    s = caixa(0, 10, 516, 278, 46, '#7fb2dd') + caixa(0, 0, 516, 276, 46, '#b3dcf6') + caixa(14, 14, 488, 246, 36, '#ffffff')
    return svg(s) + ''.join(ficha_em(258 + 116 * (i - (q - 1) / 2), 138, 104) for i in range(q))


def bandeja():
    """Onde as fichas que chegaram esperam. É clara para não parecer mais um lugar da trilha."""
    return caixa(0, 10, 420, 210, 44, '#7fb2dd') + caixa(0, 0, 420, 208, 44, '#b3dcf6') + caixa(16, 16, 388, 174, 34, '#eef8ff')


# ── Fundos ──────────────────────────────────────────────────────────────────────────────────
def arvore(x, y, k, cor='#43b970', clara='#7bd392'):
    s = linha(f'M{x} {y}V{n(y - 170 * k)}', '#a5673b', 34 * k)
    for dx, dy, r in [(-70, -210, 84), (74, -204, 80), (0, -286, 98), (2, -190, 86)]:
        s += bola_(x + dx * k, y + dy * k, r * k, cor)
    return s + bola_(x - 28 * k, y - 312 * k, 34 * k, clara) + bola_(x - 82 * k, y - 236 * k, 22 * k, clara)


def pracinha():
    s = caixa(0, 0, 1920, 1080, 0, '#cdeefb')
    for x, y, k in [(300, 130, 1), (1120, 84, .8), (1640, 176, 1.05)]:
        s += forma(f'M{n(x)} {n(y + 40 * k)}a{n(34 * k)} {n(34 * k)} 0 0 1 {n(24 * k)} {n(-58 * k)}a{n(52 * k)} {n(52 * k)} 0 0 1 {n(96 * k)} {n(-8 * k)}a{n(38 * k)} {n(38 * k)} 0 0 1 {n(50 * k)} {n(66 * k)}Z', '#ffffff')
    s += forma('M0 560Q240 420 520 520Q820 390 1160 516Q1500 400 1920 540V760H0Z', '#b9e6bf') + forma('M0 640Q420 540 900 616Q1400 540 1920 630V800H0Z', '#93d6a0')
    for x, y, k in [(116, 690, 1.05), (960, 660, .8), (1806, 700, 1.1)]:
        s += arvore(x, y, k)
    s += caixa(0, 706, 1920, 374, 0, '#f6dfb4') + caixa(0, 706, 1920, 14, 0, '#fff1d2')
    s += linha('M0 830H1920M0 960H1920', '#ebcd98', 5) + linha('M240 720L170 830M700 720L664 830M1220 720L1258 830M1690 720L1760 830M430 830L360 960M960 830V960M1500 830L1572 960M150 960L70 1080M720 960L686 1080M1210 960L1244 1080M1780 960L1862 1080', '#ebcd98', 5)
    return s + bandeirinhas(330, 1590, 14, 1)


def gerar():
    for qual in ('sol', 'lua'):
        peca(f'barraca-{qual}', svg(barraca(qual)), *BARRACA)
        peca(f'emblema-{qual}', svg(emblema(qual, 100, 100, 92)), 200, 200)
        for i in range(4):
            peca(f'placa-{qual}-{i + 1}', girando(qual, i), *PLACA)
    peca('placa', svg(placa()), *PLACA)
    for q in (2, 3):
        peca(f'placa-preco-{q}', placa_com_preco(q), *PLACA)
    peca('placa-verso', svg(verso()), *PLACA)
    peca('par-1', svg(par('#0f9a55', 400)), 400, 60)
    peca('par-2', svg(par('#1b7fd6', 400)), 400, 60)
    peca('anel-ficha', svg(anel(68)), 164, 164)
    peca('pracinha', svg(pracinha()), 1920, 1080)
    peca('mesa-cima', madeira(), 1920, 1080)
    peca('trilha-papel', svg(papel()), *TRILHA)
    peca('trilha-caminho', svg(caminho()), *TRILHA)
    peca('trilha-lugar', svg(lugar(60, 60)), 120, 120)
    peca('trilha-chegada', svg(bola_(90, 90, 86, '#ffe3a3') + bola_(90, 90, 74, '#fff6dc')) + acervo('faisca-fin-bola', 20, 20, .7), 180, 180)
    for q in (2, 3, 4):
        peca(f'cartao-{q}', cartao(q), 516, 288)
    peca('mesinha', svg(mesinha()), 620, 256)
    peca('trilha-cavalete', svg(cavalete()), 800, 660)
    peca('trilha-bandeja', svg(bandeja()), 420, 220)
    peca('trilha-etiqueta', svg(etiqueta(6)), 430, 300)
    for i in range(1, 5):
        peca(f'trilha-conta-{i}', contagem(i), 144, 144)

    modulo = {'BARRACA_SOL': barraca('sol'), 'BARRACA_LUA': barraca('lua'),
              'TRILHA_DA_BOLA': papel() + caminho() + [t for p in LUGARES for t in lugar(*p)] + chegada()}
    texto = "// Gerado por scripts/cursos/estudio/arte_barracas.py. O vídeo da aula 3 usa os mesmos desenhos.\nimport type { Traco } from './a3-comum'\n\n"
    texto += '/** Centros dos seis lugares na trilha de 800 × 480. */\n'
    texto += f'export const LUGARES_DA_TRILHA = {json.dumps(LUGARES)} as const\n\n'
    for nome, valor in modulo.items():
        texto += f'export const {nome}: readonly Traco[] = {json.dumps(valor, ensure_ascii=False)}\n\n'
    MODULO.write_text(texto, encoding='utf8', newline='\n')


if __name__ == '__main__':
    gerar()
