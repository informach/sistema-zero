"""Artes da Matemática 6 da Faísca: o jogo de trilha e o rio de pedras.

    python scripts/cursos/estudio/arte_trilha.py

O rio, as pedras, a bandeira, a placa de pezinhos, o arco e as bolinhas repetem o desenho da atividade
(packages/member-shell/.../explorador/a2-passos.tsx). Quem muda a atividade confere estas peças.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
import re
import xml.etree.ElementTree as ET

RAIZ = Path(__file__).resolve().parents[3]
SAIDA = RAIZ / 'art/aulas/estudio'
LARANJA, MASTRO, VERDE, ESCURO = '#ff8a3d', '#5f4a2e', '#0f9a55', '#0a6e3c'
TINTA = '#193966'
# Centro de cada casa no tabuleiro visto de cima. A primeira é a casa do começo.
CASAS = [(292, 652), (500, 490), (748, 428), (998, 474), (1204, 624), (1452, 668), (1650, 512), (1604, 262)]
CORES = ['#fffdf6', '#ffc6d3', '#ffe08a', '#bfe6ff', '#d6c9ff', '#ffd0a8', '#bdeccb', '#ffe08a']
PEDRAS = [285 + 270 * i for i in range(6)]
TOPO_PEDRA = 735


def n(v):
    return f'{v:.1f}'.rstrip('0').rstrip('.')


def path(d, cor):
    return f'<path d="{d}" fill="{cor}"/>'


def linha(d, cor, w, extra=''):
    return f'<path d="{d}" fill="none" stroke="{cor}" stroke-width="{n(w)}" stroke-linecap="round" stroke-linejoin="round"{extra}/>'


def elipse(x, y, rx, ry, cor, extra=''):
    return f'<ellipse cx="{n(x)}" cy="{n(y)}" rx="{n(rx)}" ry="{n(ry)}" fill="{cor}"{extra}/>'


def bola(x, y, r, cor):
    return elipse(x, y, r, r, cor)


def caixa(x, y, w, h, r, cor):
    return f'<rect x="{n(x)}" y="{n(y)}" width="{n(w)}" height="{n(h)}" rx="{n(r)}" fill="{cor}"/>'


def grupo(s, t):
    return f'<g transform="{t}">{s}</g>'


def peca(nome, s, w=1920, h=1080):
    (SAIDA / f'faisca-mat-{nome}.svg').write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n(w)} {n(h)}">{s}</svg>\n', encoding='utf8', newline='\n')


# ── Desenhos pequenos ───────────────────────────────────────────────────────────────────────
def disco(x, y, r):
    return f'M{n(x - r)} {n(y)}a{n(r)} {n(r)} 0 1 0 {n(2 * r)} 0a{n(r)} {n(r)} 0 1 0 {n(-2 * r)} 0Z'


def flor(x, y, r, cor='#ff7f9f'):
    return path(''.join(disco(x + r * .62 * cos(a * pi / 2.5 - pi / 2), y + r * .62 * sin(a * pi / 2.5 - pi / 2), r * .46) for a in range(5)), cor) + bola(x, y, r * .34, '#ffd35c')


def folha(x, y, r):
    return grupo(path('M-30 22C-34-12-8-32 32-32C34 6 10 32-30 22Z', '#3fb871') + linha('M-36 30L14-14M-10 8l-2-18M4-4l18 2', '#23875a', 5),
                 f'translate({n(x)} {n(y)}) scale({n(r / 40)})')


def cogumelo(x, y, r):
    s = path('M-15 2H15Q12 20 20 34Q0 44-20 34Q-12 20-15 2Z', '#fff3dd') + path('M9 2H15Q12 20 20 34Q12 38 6 39Q10 20 9 2Z', '#ecd6b4')
    s += path('M-42 6C-42-26-22-42 0-42C22-42 42-26 42 6Q0 20-42 6Z', '#f0524f') + path('M-42 6Q0 20 42 6Q42 0 41-5Q0 9-41-5Q-42 0-42 6Z', '#cf3c43')
    s += bola(-18, -14, 8, '#fff') + bola(8, -25, 9, '#fff') + bola(24, -7, 6, '#fff')
    return grupo(s, f'translate({n(x)} {n(y)}) scale({n(r / 42)})')


def sol(x, y, r):
    raios = ''.join(linha(f'M{n(27 * cos(a * pi / 4))} {n(27 * sin(a * pi / 4))}L{n(38 * cos(a * pi / 4))} {n(38 * sin(a * pi / 4))}', '#f7a823', 7) for a in range(8))
    return grupo(raios + bola(0, 0, 20, '#ffc83d'), f'translate({n(x)} {n(y)}) scale({n(r / 40)})')


def peixe(x, y, r):
    s = path('M18 0L42-20Q36 0 42 20Z', '#f58b2e') + elipse(-4, 0, 30, 21, '#ff9f43') + path('M-6-20Q8-34 16-16Z', '#f58b2e')
    return grupo(s + bola(-18, -5, 4.5, TINTA) + linha('M-2-9Q6 0-2 9', '#f58b2e', 4), f'translate({n(x)} {n(y)}) scale({n(r / 42)})')


def borboleta(x, y, r):
    s = elipse(-17, -12, 17, 19, '#8f7bea') + elipse(17, -12, 17, 19, '#8f7bea') + elipse(-14, 14, 13, 14, '#b9a9ff') + elipse(14, 14, 13, 14, '#b9a9ff')
    s += linha('M0-16V22', TINTA, 8) + linha('M0-20Q-4-32-12-34M0-20Q4-32 12-34', TINTA, 4)
    return grupo(s, f'translate({n(x)} {n(y)}) scale({n(r / 38)})')


def estrela(x, y, r, cor='#ffc02e'):
    pts = [(x + (r if i % 2 == 0 else r * .48) * sin(i * pi / 5), y - (r if i % 2 == 0 else r * .48) * cos(i * pi / 5)) for i in range(10)]
    d = 'M' + 'L'.join(f'{n(a)} {n(b)}' for a, b in pts) + 'Z'
    return f'<path d="{d}" fill="{cor}" stroke="{cor}" stroke-width="{n(r * .18)}" stroke-linejoin="round"/>'


FIGURAS = [None, flor, folha, cogumelo, sol, peixe, borboleta, estrela]


def bandeira(x, y, k):
    """Mastro com o pé em (x, y). É a mesma bandeira laranja da atividade."""
    s = linha('M0 0V-72', MASTRO, 5) + path('M2-72L34-62L2-50Z', LARANJA) + path('M2-55L20-56L2-50Z', '#e56f22')
    return grupo(s, f'translate({n(x)} {n(y)}) scale({n(k)})')


def pino(x, y, k):
    s = elipse(0, 0, 47, 15, '#122a46" opacity=".16')
    s += path('M-22-104Q-22-50-42-22Q-50-6-40 2Q0 16 40 2Q50-6 42-22Q22-50 22-104Z', '#ee5f8c')
    s += path('M8-104H22Q22-50 42-22Q50-6 40 2Q28 7 14 8Q30-20 8-104Z', '#cf4374')
    s += linha('M-41-14Q0 4 41-14', '#cf4374', 5) + bola(0, -126, 35, '#ee5f8c')
    s += path('M12-159A35 35 0 0 1 6-91.5Q26-120 12-159Z', '#cf4374') + elipse(-12, -138, 9, 7, '#ffc2d5')
    return grupo(s, f'translate({n(x)} {n(y)}) scale({n(k)})')


PINTAS = {1: [(0, 0)], 2: [(-1, -1), (1, 1)], 3: [(-1, -1), (0, 0), (1, 1)], 5: [(-1, -1), (1, -1), (0, 0), (-1, 1), (1, 1)]}


def dado(cx, cy, lado, faces):
    s = caixa(-100, -92, 200, 200, 44, '#c9d5e6') + caixa(-100, -100, 200, 194, 44, '#ffffff') + caixa(-86, -86, 172, 166, 34, '#f5f9ff')
    s += ''.join(bola(a * 48, b * 47 - 3, 21, '#e4406f') for a, b in PINTAS[faces])
    return grupo(s, f'translate({n(cx)} {n(cy)}) scale({n(lado / 200)})')


# ── Tabuleiro visto de cima ─────────────────────────────────────────────────────────────────
def suave(pontos):
    d = f'M{n(pontos[0][0])} {n(pontos[0][1])}'
    p = [pontos[0], *pontos, pontos[-1]]
    for i in range(1, len(p) - 2):
        a, b, c, e = p[i - 1:i + 3]
        d += f'C{n(b[0] + (c[0] - a[0]) / 6)} {n(b[1] + (c[1] - a[1]) / 6)} {n(c[0] - (e[0] - b[0]) / 6)} {n(c[1] - (e[1] - b[1]) / 6)} {n(c[0])} {n(c[1])}'
    return d


def tufo(x, y, k=1):
    return grupo(linha('M-14 0Q-14-14-22-22M0 0V-28M14 0Q14-14 22-22', '#4fae66', 6), f'translate({n(x)} {n(y)}) scale({n(k)})')


def arbusto(x, y, k=1):
    s = bola(-34, 0, 32, '#5dbd78') + bola(30, 2, 34, '#5dbd78') + bola(0, -20, 40, '#74cf8a') + elipse(-10, -34, 12, 8, '#a0e4ab')
    return grupo(s, f'translate({n(x)} {n(y)}) scale({n(k)})')


def folha_do_tabuleiro():
    s = caixa(72, 58, 1776, 906, 74, '#c9824d') + caixa(72, 40, 1776, 906, 74, '#fff3d6') + caixa(98, 66, 1724, 854, 56, '#a8e3a3')
    s += path('M98 700Q420 806 830 736T1822 830V864Q1822 920 1766 920H154Q98 920 98 864Z', '#95d892')
    s += path('M560 66Q720 196 1010 164T1500 66Z', '#b7ebb0')
    s += elipse(1150, 268, 170, 62, '#7fc8ef') + elipse(1150, 262, 150, 50, '#9bdcf8') + linha('M1080 256h44M1172 276h52', '#e9f8ff', 6)
    s += arbusto(196, 236, 1.1) + arbusto(330, 180, .8) + arbusto(1010, 838, .95) + arbusto(1728, 806, .9)
    for x, y in [(180, 420), (620, 250), (820, 640), (620, 820), (1390, 440), (1420, 178), (400, 852), (1240, 850)]:
        s += tufo(x, y)
    for x, y, c in [(470, 262, '#ffffff'), (1330, 330, '#ffd35c'), (300, 838, '#ff9db5'), (1570, 838, '#ffffff'), (1440, 520, '#ff9db5'), (840, 270, '#ffd35c')]:
        s += flor(x, y, 22, c)
    trilho = suave(CASAS)
    s += linha(trilho, '#d8a868', 112) + linha(trilho, '#ffe9bd', 96) + linha(trilho, '#f1cd8d', 6, ' stroke-dasharray="4 26"')
    for i, (x, y) in enumerate(CASAS):
        s += elipse(x, y + 9, 100, 88, '#b98549') + elipse(x, y, 100, 88, '#ffffff') + elipse(x, y, 88, 76, CORES[i])
        if i == 0:
            s += elipse(x, y, 74, 63, '#ffb27c') + elipse(x, y, 64, 53, '#fffdf6')
        else:
            # O desenho fica na borda de baixo. O pino pisa no centro e não o cobre.
            s += elipse(x, y + 96, 51, 51, '#b98549') + bola(x, y + 90, 50, '#ffffff') + FIGURAS[i](x, y + 90, 33)
    return s


def mesa_de_cima():
    s = caixa(0, 0, 1920, 1080, 0, '#ffcf91')
    return s + ''.join(linha(f'M0 {y}h1920', '#f6b97b', 6) for y in range(48, 1080, 165))


peca('trilha-tabuleiro', mesa_de_cima() + folha_do_tabuleiro())
(SAIDA / 'faisca-mat-trilha-quadro.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="60 30 1800 946">{folha_do_tabuleiro()}</svg>\n', encoding='utf8', newline='\n')
peca('trilha-bandeira', bandeira(12, 196, 2.6), 110, 206)
# No rio, o mastro é mais alto para o braço da Debinha não cobrir o pano.
peca('rio-bandeira', elipse(30, 322, 26, 7, '#4f9fcf" opacity=".5') + linha('M30 320V12', MASTRO, 13) + path('M35 12L119 38L35 69Z', LARANJA) + path('M35 56L82 53L35 69Z', '#e56f22'), 124, 332)
peca('trilha-pino', pino(66, 178, 1), 132, 196)
for f in (3, 5):
    peca(f'trilha-dado-{f}', dado(110, 108, 200, f), 220, 220)
# Quadros do dado rolando, na mesma caixa e com o mesmo centro.
for nome, f, giro in (('a', 5, -14), ('b', 1, 42), ('c', 5, 104), ('d', 3, 0)):
    peca(f'trilha-rola-{nome}', grupo(dado(0, 0, 200, f), f'translate(160 160) rotate({giro})'), 320, 320)
# O tabuleiro deitado na mesa da sala, com a mesma sequência de casas.
deitado = grupo(folha_do_tabuleiro(), 'translate(-60 -10) scale(.56 .23)')
peca('trilha-mesa', grupo(caixa(-4, 22, 984, 206, 30, '#b06f3f" opacity=".32') + deitado, 'translate(26 0)'), 1016, 232)


# ── Arcos, bolinhas e realces ───────────────────────────────────────────────────────────────
def arco(nome, largura, queda, altura, cor=VERDE, traco=13):
    """Arco tracejado. Cada traço é um caminho, para o Estúdio revelar o pulo da saída à chegada."""
    m = 14
    y0 = altura + max(0, -queda) + m
    a, b, c = (m, y0), (m + largura / 2, y0 + queda / 2 - 2 * altura), (m + largura, y0 + queda)
    ponto = lambda t: ((1 - t) ** 2 * a[0] + 2 * t * (1 - t) * b[0] + t * t * c[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * b[1] + t * t * c[1])
    # Traços de mesmo comprimento: o parâmetro da curva corre mais devagar perto do topo.
    amostras = [ponto(i / 400) for i in range(401)]
    soma = [0]
    for (px, py), (qx, qy) in zip(amostras, amostras[1:]):
        soma.append(soma[-1] + hypot(qx - px, qy - py))
    no = lambda f: amostras[min(range(401), key=lambda i: abs(soma[i] - f * soma[-1]))]
    k = 11
    s = ''
    for i in range(k):
        p, q, r = (no((i + d) / (k - .48)) for d in (0, .26, .52))
        ctrl = (2 * q[0] - (p[0] + r[0]) / 2, 2 * q[1] - (p[1] + r[1]) / 2)
        s += linha(f'M{n(p[0])} {n(p[1])}Q{n(ctrl[0])} {n(ctrl[1])} {n(r[0])} {n(r[1])}', cor, traco)
    peca(nome, s, largura + 2 * m, y0 + max(0, queda) + m)


for i in range(3):
    (xa, ya), (xb, yb) = CASAS[i], CASAS[i + 1]
    arco(f'trilha-arco-{i + 1}', xb - xa, yb - ya, 150, cor='#d6336c')
arco('rio-arco', 230, 0, 168)
arco('rio-arco-ouro', 230, 0, 168, cor='#ffb400', traco=17)
# Selo do pulo: as bolinhas do dado e o número, como na atividade.
ALGARISMO = {1: 'M-7-9L1-16V13', 2: 'M-9-9Q-8-17 0-17Q9-17 9-9Q9-3-9 13H10', 3: 'M-8-14Q-4-17 0-17Q8-17 8-10Q8-3-1-3Q9-3 9 5Q9 13 0 13Q-6 13-9 9'}
MINI = {1: [(75, 75)], 2: [(48, 48), (102, 102)], 3: [(43, 43), (75, 75), (107, 107)]}
for k in (1, 2, 3):
    s = caixa(4, 8, 142, 142, 42, ESCURO) + caixa(4, 2, 142, 142, 42, VERDE) + caixa(11, 9, 128, 128, 36, '#ffffff')
    s += grupo(linha(ALGARISMO[k], TINTA, 7.2), 'translate(75 77) scale(2.65)')
    peca(f'trilha-selo-{k}', s, 150, 152)
anel = lambda rx, ry, w: f'<ellipse cx="{n(rx + 12)}" cy="{n(ry + 12)}" rx="{n(rx)}" ry="{n(ry)}" fill="none" stroke="#e4406f" stroke-width="{w}" stroke-dasharray="26 17" stroke-linecap="round"/>'
peca('trilha-anel', anel(116, 102, 13), 256, 228)
# Em volta da casa e do desenho dela, sem cobrir nenhum dos dois.
peca('trilha-anel-casa', anel(122, 134, 13), 268, 292)
peca('rio-anel', anel(124, 62, 12), 272, 148)

# ── Rio de pedras ───────────────────────────────────────────────────────────────────────────
def nuvem(x, y, k):
    return grupo(caixa(-110, 0, 220, 44, 22, '#fffdf3') + bola(-46, 0, 34, '#fffdf3') + bola(8, -16, 50, '#fffdf3') + bola(58, 0, 30, '#fffdf3'), f'translate({x} {y}) scale({k})')


def arvore(x, y, k):
    s = caixa(-14, -60, 28, 150, 12, '#946546') + bola(-46, -86, 58, '#359f73') + bola(44, -84, 60, '#359f73') + bola(0, -130, 74, '#63c775') + elipse(-22, -160, 22, 14, '#9dea89')
    return grupo(s, f'translate({x} {y}) scale({k})')


def taboa(x, y, k=1):
    s = linha('M0 0Q-6-70-16-120M10 0Q14-60 30-96M-12 0Q-30-40-44-56M18 0Q34-30 52-42', '#1f8a5c', 8)
    return grupo(s + grupo(caixa(-9, -40, 18, 58, 9, '#a9643a'), 'translate(-17 -124) rotate(-8)') + grupo(caixa(-8, -34, 16, 50, 8, '#a9643a'), 'translate(32 -100) rotate(16)'), f'translate({x} {y}) scale({k})')


def rio():
    s = caixa(0, 0, 1920, 1080, 0, '#bdeaff') + bola(1610, 128, 92, '#fff1a7') + bola(1610, 128, 74, '#ffce55')
    s += nuvem(820, 118, 1) + nuvem(1290, 190, .82) + nuvem(1840, 268, .7)
    s += path('M0 366Q330 236 700 356T1370 330T1920 356V640H0Z', '#93dcae') + path('M0 436Q420 346 900 430T1920 420V700H0Z', '#b7ea93')
    s += arvore(60, 440, 1.1) + arvore(1804, 432, 1.15) + arvore(1640, 420, .74) + arvore(960, 408, .62) + arbusto(780, 452, .9) + arbusto(1180, 440, 1.1) + arbusto(1478, 456, .8)
    for x, y in [(700, 520), (1040, 512), (1330, 522), (1560, 508), (1770, 526), (560, 500)]:
        s += tufo(x, y, .9)
    for x, y, c in [(640, 498, '#ff9db5'), (900, 520, '#ffffff'), (1240, 500, '#ffd35c'), (1690, 520, '#ff9db5')]:
        s += flor(x, y, 21, c)
    margem = 'M0 566C320 540 640 590 960 562C1300 534 1600 584 1920 556'
    s += path(margem + 'V900H0Z', '#f2dfae')
    agua = 'M0 584C320 558 640 608 960 580C1300 552 1600 602 1920 574V872C1600 898 1300 846 960 874C640 900 320 850 0 876Z'
    s += path(agua, '#7cc3ec') + path(agua.replace('584C', '598C').replace('558', '572').replace('608', '622').replace('580C', '594C').replace('552', '566').replace('602', '616').replace('574V', '588V'), '#9fd3f2')
    for x, y, w in [(90, 648, 110), (470, 632, 84), (720, 836, 130), (1010, 640, 120), (1260, 838, 96), (1500, 640, 110), (1740, 700, 100), (60, 812, 90), (430, 842, 70), (1790, 820, 80)]:
        s += linha(f'M{x} {y}q{w / 4} -10 {w / 2} 0t{w / 2} 0', '#e8f6ff', 8)
    s += path('M0 876C320 850 640 900 960 874C1300 846 1600 898 1920 872V1080H0Z', '#f2dfae') + path('M0 896C320 870 640 920 960 894C1300 866 1600 918 1920 892V1080H0Z', '#a7dd86')
    s += path('M0 990Q480 948 960 1000T1920 980V1080H0Z', '#95d077')
    s += taboa(1862, 640, 1.05) + taboa(40, 930, 1.15) + taboa(1846, 948, 1.25)
    for x, y in [(230, 968), (560, 954), (860, 972), (1180, 946), (1490, 972), (1690, 960)]:
        s += tufo(x, y)
    for x, y, c in [(150, 1008, '#ff9db5'), (420, 1000, '#ffffff'), (700, 1020, '#ffd35c'), (1010, 1006, '#ff9db5'), (1340, 1016, '#ffffff'), (1610, 1020, '#ffd35c')]:
        s += flor(x, y, 25, c)
    return s


def pedra(cor, borda):
    s = elipse(118, 104, 112, 25, '#4f9fcf" opacity=".45') + path('M12 80C8 36 62 12 118 12C178 12 230 36 224 80C216 108 20 108 12 80Z', borda)
    return s + path('M20 74C18 38 66 20 118 20C172 20 218 38 216 74C190 92 46 92 20 74Z', cor) + elipse(84, 42, 34, 10, '#ffffff" opacity=".38')


peca('rio', rio())
peca('rio-pedra', pedra('#b3bccc', '#7f8aa0'), 236, 132)
peca('rio-pedra-comeco', pedra('#c9d3e3', '#7f8aa0'), 236, 132)
peca('rio-pedra-chegada', pedra('#ffc02e', '#b98100'), 236, 132)


def pezinho(cor):
    return path('M9 21c-2.4 0-3.4-2-3.1-4.6.3-2.6 1.3-6.4 3.6-6.4s2.7 3.2 2.3 6.2C11.5 19.2 10.9 21 9 21z', cor) + bola(7.4, 6.6, 1.4, cor) + bola(10.4, 5.4, 1.5, cor) + bola(13.4, 6, 1.4, cor) + bola(15.6, 8, 1.2, cor)


# O passo da placa: seta, um pezinho por pulo e o número. Largura por pezinho = PE.
PE, SETA = 104, 112
for k in (2, 3):
    w = 52 + SETA + k * PE + 82
    s = caixa(42, 120, 20, 372, 8, '#a8754a') + caixa(w - 62, 120, 20, 372, 8, '#a8754a')
    s += caixa(0, 14, w, 166, 52, '#7fc29d') + caixa(0, 0, w, 166, 52, '#9fd8b8') + caixa(8, 8, w - 16, 150, 45, '#ffffff')
    s += grupo(linha('M4 12h13M12 6l6 6-6 6', VERDE, 3.2), 'translate(34 28) scale(4.6)')
    s += ''.join(grupo(pezinho(ESCURO), f'translate({28 + SETA + i * PE} 16) scale(5.6)') for i in range(k))
    s += grupo(linha(ALGARISMO[k], ESCURO, 7), f'translate({w - 58} 87) scale(1.75)')
    peca(f'rio-placa-{k}', s, w, 494)
peca('rio-pezinho', grupo(linha('M9 21c-2.4 0-3.4-2-3.1-4.6.3-2.6 1.3-6.4 3.6-6.4s2.7 3.2 2.3 6.2C11.5 19.2 10.9 21 9 21z', LARANJA, 1.6) + pezinho(LARANJA), 'scale(5.6)'), 104, 134)


# ── A Debinha que pula ──────────────────────────────────────────────────────────────────────
def debinha():
    """A Debinha oficial em peça única, com os braços abertos para o equilíbrio. Rosto e roupa não mudam."""
    ns = '{http://www.w3.org/2000/svg}'
    ET.register_namespace('', ns[1:-1])
    raiz = ET.fromstring((RAIZ / 'art/aulas/flat-2d/prototipos/debinha-crianca.svg').read_text(encoding='utf8'))
    giros = {'braco-e': (10, 56), 'antebraco-e': (-5, 20), 'braco-d': (-10, -56), 'antebraco-d': (5, -20)}
    for pai in list(raiz.iter()):
        for f in list(pai):
            if 'display:none' in f.get('style', '') or f.tag in (ns + 'title', ns + 'desc') or (f.tag == ns + 'ellipse' and f.get('opacity') == '.1' and f.get('cy') == '681'):
                pai.remove(f)
    for e in raiz.iter():
        parte = e.get('data-part')
        if parte in giros:
            de, para = giros[parte]
            assert f'rotate({de})' in e.get('transform'), parte
            e.set('transform', e.get('transform').replace(f'rotate({de})', f'rotate({para})'))
        for a in [a for a in e.attrib if a.startswith(('data-', 'aria-')) or a == 'role']:
            del e.attrib[a]
    miolo = ''.join(ET.tostring(f, encoding='unicode') for f in raiz)
    miolo = re.sub(r' xmlns="[^"]+"', '', miolo)
    # Um arquivo por cena: os recortes dos olhos têm identificador, e o projeto não aceita o mesmo duas vezes.
    for v in ('', '-b'):
        (SAIDA / f'faisca-mat-rio-debinha{v}.svg').write_text(
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="10 20 460 690">{miolo.replace("debinha-crianca-", f"rio-debinha{v}-")}</svg>\n', encoding='utf8', newline='\n')


debinha()

# Balão da imaginação: a trilha de pedras, ainda sem quem pula.
s = bola(66, 494, 20, '#ffffff') + bola(112, 446, 32, '#ffffff')
nuvens = [(190, 210, 150), (330, 130, 128), (520, 118, 130), (690, 190, 136), (650, 300, 130), (450, 322, 136), (270, 316, 128)]
s += ''.join(bola(x, y, r + 9, '#9fd8f0') for x, y, r in nuvens) + ''.join(bola(x, y, r, '#ffffff') for x, y, r in nuvens) + caixa(190, 130, 500, 230, 60, '#ffffff')
s += path('M118 268Q290 236 440 262T770 256Q776 330 716 356Q440 392 172 352Q118 330 118 268Z', '#9fd3f2') + linha('M196 344q22-8 44 0t44 0M560 350q20-8 40 0t40 0', '#e8f6ff', 6)
s += ''.join(grupo(pedra('#c9d3e3' if i == 0 else '#b3bccc', '#7f8aa0'), f'translate({150 + i * 148} 250) scale(.57)') for i in range(4)) + bandeira(166, 272, 1.15)
peca('rio-balao', s, 850, 520)
print('Artes da trilha e do rio prontas.')
