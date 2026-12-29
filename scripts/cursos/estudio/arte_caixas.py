"""Artes da Educação Financeira 4 da Faísca: a caixa de guardar, o cadeado, os três sóis e o carrinho de pipoca.

    python scripts/cursos/estudio/arte_caixas.py

A caixa sai daqui para o vídeo (art/aulas/estudio/faisca-fin-caixa-*.svg) e para a atividade
(packages/member-shell/.../explorador/aula-financas-caixas-arte.ts). Assim a criança encontra no jogo o mesmo desenho.

A caixa tem 560 × 560 e três camadas: o fundo com a tampa levantada, as fichas (centros em VAGAS) e a frente. Fechada, ela é
a frente com a tampa por cima. O calendário dos três sóis fica atrás da tampa da caixa com cadeado, no lugar em que a outra
caixa mostra a tampa levantada.
"""
from math import cos, pi, sin
import json

from arte_barracas import RAIZ, peca
from arte_pares import svg
from arte_sacola import acervo, bandeirinhas, caixa, estante, estrela_d, forma, linha, lua_d, n, oval

MODULO = RAIZ / 'packages/member-shell/src/components/activity-library/games/explorador/aula-financas-caixas-arte.ts'

CAIXA = (560, 560)
FICHA = 128
VAGAS = {1: [(280, 236)], 2: [(204, 236), (356, 236)], 3: [(134, 236), (280, 236), (426, 236)]}
CADEADO = (150, 190)
CADEADO_EM = (205, 262)
CALENDARIO = (440, 220)
CALENDARIO_EM = (60, 4)
SOIS = [(76, 101), (220, 101), (364, 101)]     # centros no calendário
CARRINHO = (600, 780)
MESA_Y = 742


def bola_(x, y, r, cor):
    """No sentido do retângulo: na mesma cor, os dois se somam em vez de abrir um furo onde se cruzam."""
    return [(oval(x, y, r, r).replace(' 0 1 0 ', ' 0 1 1 '), cor)]


# ── Caixa ───────────────────────────────────────────────────────────────────────────────────
def caixa_fundo():
    """A tampa levantada e o lado de dentro, bem escuro para as fichas aparecerem."""
    s = caixa(24, 8, 512, 190, 34, '#6b3fc4') + caixa(24, 2, 512, 186, 34, '#a684f2') + caixa(52, 28, 456, 150, 20, '#c9b3ff')
    s += forma(estrela_d(280, 92, 44, .52), '#e4d8ff')
    s += caixa(110, 176, 60, 26, 8, '#e8a317') + caixa(390, 176, 60, 26, 8, '#e8a317')
    return s + caixa(24, 190, 512, 190, 18, '#3b2178') + caixa(24, 190, 512, 30, 14, '#2d1860')


def caixa_frente(lisa=False):
    """`lisa`: sem a estrela, para a caixa que tem cadeado."""
    s = caixa(14, 294, 532, 262, 40, '#5b34ad') + caixa(14, 286, 532, 258, 40, '#8b63e6')
    s += caixa(14, 286, 532, 40, 18, '#a684f2')
    s += caixa(66, 326, 44, 218, 0, '#7a51d6') + caixa(450, 326, 44, 218, 0, '#7a51d6')
    if lisa:
        return s
    s += bola_(280, 432, 68, '#5b34ad') + bola_(280, 426, 68, '#ffffff')
    return s + forma(estrela_d(280, 430, 50, .52), '#e8a317') + forma(estrela_d(280, 425, 50, .52), '#ffc53d')


def caixa_tampa():
    """A tampa abaixada. Cobre as fichas e a borda da frente."""
    s = caixa(4, 178, 552, 150, 40, '#5b34ad') + caixa(4, 170, 552, 148, 40, '#a684f2') + caixa(34, 188, 492, 24, 12, '#c9b3ff')
    return s + caixa(66, 212, 44, 106, 0, '#8f6aea') + caixa(450, 212, 44, 106, 0, '#8f6aea') + caixa(4, 298, 552, 20, 10, '#7a51d6')


def cadeado(aberto=False):
    arco = 'M42 92V-6A33 33 0 0 1 108 -6V22' if aberto else 'M42 96V58A33 33 0 0 1 108 58V96'
    s = linha(arco, '#7f8aa3', 26) + linha(arco, '#b7c0d3', 14)
    s += caixa(6, 86, 138, 102, 26, '#c67f0a') + caixa(6, 80, 138, 100, 26, '#ffc53d') + caixa(22, 92, 106, 14, 7, '#ffe08a')
    return s + bola_(75, 126, 15, '#7a4a05') + forma('M68 130H82L88 160H62Z', '#7a4a05')


def sol(x, y, r, apagado=False):
    raios = ''.join(f'M{n(x + r * .72 * cos(a))} {n(y + r * .72 * sin(a))}L{n(x + r * .94 * cos(a))} {n(y + r * .94 * sin(a))}' for a in [i * pi / 4 for i in range(8)])
    return linha(raios, '#f49b1f', r * .17) + bola_(x, y, r * .54, '#ffc53d') + bola_(x - r * .17, y - r * .17, r * .15, '#ffe9a8')


def calendario():
    """Três dias, um sol em cada um. As hastes descem até a tampa da caixa. Os sóis são peças à parte."""
    s = caixa(96, 170, 20, 50, 4, '#b97a4a') + caixa(324, 170, 20, 50, 4, '#b97a4a')
    s += caixa(0, 8, 440, 176, 30, '#b8c3d9') + caixa(0, 0, 440, 174, 30, '#ffffff')
    s += forma('M30 0H410Q440 0 440 30V34H0V30Q0 0 30 0Z', '#ef5a87')
    for x in (76, 220, 364):
        s += bola_(x, 17, 8, '#ffffff')
    for x in (12, 156, 300):
        s += caixa(x, 44, 128, 114, 20, '#d9f1fd')
    return s


# ── Carrinho de pipoca ──────────────────────────────────────────────────────────────────────
def carrinho():
    """600 × 780. O balcão fica em y = 440 e a pipoca vendida aparece em cima dele, à direita."""
    s = caixa(60, 120, 20, 330, 6, '#e8a317') + caixa(520, 120, 20, 330, 6, '#e8a317')
    s += caixa(80, 130, 440, 310, 0, '#d9f3ff') + caixa(80, 130, 440, 60, 0, '#bfe6f9')
    for x, y, r in [(120, 404, 44), (190, 392, 52), (268, 380, 56), (346, 384, 54), (420, 394, 50), (482, 406, 42), (156, 350, 40), (232, 330, 46), (312, 322, 46), (390, 338, 42), (272, 288, 36)]:
        s += bola_(x, y, r, '#fff3cf')
    for x, y in [(134, 392), (206, 372), (282, 356), (352, 366), (430, 384), (170, 344), (246, 322), (326, 312), (396, 332), (270, 284), (480, 400)]:
        s += bola_(x, y, 13, '#ffc53d')
    s += forma('M112 150H150L104 330H88V244Z', '#ffffff')
    # Toldo
    s += caixa(20, 10, 560, 34, 17, '#c23a3a')
    faixas = 7
    for i in range(faixas):
        a, b, m = 24 + i * 552 / faixas, 24 + (i + 1) * 552 / faixas, 600 / faixas / 2
        x0, x1 = i * 600 / faixas, (i + 1) * 600 / faixas
        s += forma(f'M{n(a)} 14H{n(b)}L{n(x1)} 108A{n(m)} 36 0 0 1 {n(x0)} 108Z', '#f25c5c' if i % 2 == 0 else '#fffaf0')
    # Corpo e rodas
    s += caixa(50, 470, 500, 210, 24, '#b93232') + caixa(50, 462, 500, 206, 24, '#f25c5c')
    for x in (108, 216, 324, 432):
        s += caixa(x, 476, 54, 178, 0, '#fffaf0')
    s += bola_(300, 566, 82, '#c23a3a') + bola_(300, 560, 80, '#fff6dc')
    s += caixa(0, 446, 600, 44, 18, '#b9702f') + caixa(0, 438, 600, 40, 18, '#ffc27a')
    for x in (140, 460):
        s += bola_(x, 700, 76, '#3b4663') + bola_(x, 700, 54, '#e8edf7')
        s += linha(f'M{x - 50} 700H{x + 50}M{x} 650V750M{x - 36} 664L{x + 36} 736M{x - 36} 736L{x + 36} 664', '#9aa6c0', 8) + bola_(x, 700, 16, '#ffc53d')
    return s


# ── Quarto e mesa ───────────────────────────────────────────────────────────────────────────
def janela(noite, x, y, k):
    s = caixa(0, 8, 460, 390, 34, '#c88b57') + caixa(0, 0, 460, 386, 34, '#ffffff')
    if noite:
        s += caixa(24, 24, 412, 338, 20, '#26306b') + forma(lua_d(330, 112, 48), '#ffe07a')
        for a, b, r in [(88, 88, 8), (152, 150, 6), (226, 76, 7), (110, 210, 5), (394, 208, 6), (264, 196, 5)]:
            s += bola_(a, b, r, '#fff6c9')
        s += forma('M24 286Q120 216 230 268T436 250V340Q436 362 416 362H44Q24 362 24 342Z', '#31508a') + forma('M24 320Q170 270 436 312V342Q436 362 416 362H44Q24 362 24 342Z', '#274173')
    else:
        s += caixa(24, 24, 412, 338, 20, '#bfeafc') + sol(338, 112, 74)
        s += caixa(76, 110, 130, 34, 17, '#ffffff') + bola_(118, 108, 28, '#ffffff') + bola_(158, 112, 22, '#ffffff')
        s += forma('M24 286Q120 216 230 268T436 250V340Q436 362 416 362H44Q24 362 24 342Z', '#8fd6a0') + forma('M24 320Q170 270 436 312V342Q436 362 416 362H44Q24 362 24 342Z', '#6cc585')
    s += caixa(219, 14, 22, 356, 6, '#ffffff') + caixa(14, 182, 432, 20, 6, '#ffffff') + caixa(-8, 376, 476, 30, 15, '#f2c48f')
    return svg(s, f'translate({x} {y}) scale({k})')


def quarto(noite=False):
    """O quarto da Debinha. À noite só mudam a parede e a janela."""
    a, b = ('#8d86c9', '#827abf') if noite else ('#fde8ee', '#fbd9e3')
    pontos = ''.join(oval(i * 136 + (68 if j % 2 else 0), 60 + j * 118, 8, 8) for i in range(15) for j in range(6))
    s = svg(caixa(0, 0, 1920, 1080, 0, a) + forma(pontos, b)) + svg(bandeirinhas(660, 1260, 12, .8))
    # A janela fica no meio: a mudança do dia para a noite aparece em cima da caixa.
    return s + janela(noite, 730, 96, 1) + estante(1420, 210, .9)


def mesa():
    """A mesa comprida, no quadro inteiro. A borda de cima fica em y = MESA_Y."""
    s = caixa(0, 12, 1920, 338, 0, '#b96f3b') + caixa(-40, 0, 2000, 214, 26, '#ffc98c') + caixa(-40, 200, 2000, 30, 0, '#e39a5a')
    return svg(s + linha('M90 52H330M420 52H470M1500 150H1790M1400 150H1440', '#efb272', 6), f'translate(0 {MESA_Y})')


def pedido(coisa):
    """O que a Debinha quer: o desenho e um sol, que é o dia de amanhã."""
    s = caixa(0, 10, 420, 270, 44, '#b8c3d9') + caixa(0, 0, 420, 268, 44, '#ffffff') + caixa(226, 40, 158, 158, 30, '#d9f1fd') + sol(305, 119, 66)
    return svg(s) + acervo(coisa, 28, 34, .98)


def gerar():
    peca('caixa-fundo', svg(caixa_fundo()), *CAIXA)
    peca('caixa-frente', svg(caixa_frente()), *CAIXA)
    peca('caixa-frente-lisa', svg(caixa_frente(True)), *CAIXA)
    peca('caixa-tampa', svg(caixa_tampa()), *CAIXA)
    peca('cadeado', svg(cadeado()), *CADEADO)
    peca('calendario', svg(calendario()), *CALENDARIO)
    peca('dia-aceso', svg(caixa(0, 0, 128, 114, 20, '#ffb320') + caixa(6, 6, 116, 102, 15, '#ffe9a8')), 128, 114)
    peca('sol-do-dia', svg(sol(60, 60, 58)), 120, 120)
    peca('carrinho', svg(carrinho()) + acervo('faisca-pipoca', 224, 484, .76), *CARRINHO)
    peca('quarto', quarto(), 1920, 1080)
    peca('quarto-noite', quarto(True), 1920, 1080)
    peca('mesa-larga', mesa(), 1920, 1080)
    peca('ponto', svg(bola_(14, 14, 14, '#ffffff') + bola_(14, 14, 9, '#7a4bd6')), 28, 28)
    peca('pedido-picole', pedido('faisca-picole'), 420, 280)

    modulo = {'CAIXA_FUNDO': caixa_fundo(), 'CAIXA_FRENTE': caixa_frente(), 'CAIXA_FRENTE_LISA': caixa_frente(True), 'CAIXA_TAMPA': caixa_tampa(), 'CADEADO': cadeado(),
              'CADEADO_ABERTO': cadeado(True), 'CALENDARIO': calendario(), 'SOL_DO_DIA': sol(60, 60, 58)}
    texto = "// Gerado por scripts/cursos/estudio/arte_caixas.py. O vídeo da aula 4 usa os mesmos desenhos.\nimport type { Traco } from './a3-comum'\n\n"
    texto += '/** Centros das fichas na caixa de 560 × 560, pela quantidade. */\n'
    texto += f'export const VAGAS_DA_CAIXA = {json.dumps(VAGAS)} as const\n\n'
    texto += f'/** Centros dos sóis no calendário de {CALENDARIO[0]} × {CALENDARIO[1]}. */\nexport const SOIS_DO_CALENDARIO = {json.dumps(SOIS)} as const\n\n'
    for nome, valor in modulo.items():
        texto += f'export const {nome}: readonly Traco[] = {json.dumps(valor, ensure_ascii=False)}\n\n'
    MODULO.write_text(texto, encoding='utf8', newline='\n')


if __name__ == '__main__':
    gerar()
