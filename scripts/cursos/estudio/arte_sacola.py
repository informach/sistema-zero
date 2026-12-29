"""Artes da Matemática 11 da Faísca: a caixa, o saco e a sacola, com os cestos do jogo.

    python scripts/cursos/estudio/arte_sacola.py

Cada desenho é uma lista de traços (caminho, cor, contorno, largura). A mesma lista vira o SVG do vídeo em
art/aulas/estudio e o módulo da atividade (packages/member-shell/.../explorador/a3-sacola-arte.ts). Assim a sacola,
os cestos, os sinais e a caixa são iguais nos dois lugares.
"""
from math import cos, pi, sin
from pathlib import Path
import json
import re

RAIZ = Path(__file__).resolve().parents[3]
SAIDA = RAIZ / 'art/aulas/estudio'
MODULO = RAIZ / 'packages/member-shell/src/components/activity-library/games/explorador/a3-sacola-arte.ts'
PELE, SOMBRA_PELE, RISCO_PELE = '#edb38b', '#dca27a', '#c48662'
VERDE, VERDE_B, CINZA, CINZA_B, AMBAR, AMBAR_B = '#0f9a55', '#0a6e3c', '#8a94a8', '#5d6678', '#e8a317', '#b98100'


def n(v):
    return f'{v:.1f}'.rstrip('0').rstrip('.')


# ── Traços ──────────────────────────────────────────────────────────────────────────────────
def forma(d, cor):
    return [(d, cor)]


def linha(d, cor, w):
    return [(d, 'none', cor, w)]


def oval(x, y, rx, ry):
    return f'M{n(x - rx)} {n(y)}a{n(rx)} {n(ry)} 0 1 0 {n(2 * rx)} 0a{n(rx)} {n(ry)} 0 1 0 {n(-2 * rx)} 0Z'


def elipse(x, y, rx, ry, cor):
    return [(oval(x, y, rx, ry), cor)]


def bola_(x, y, r, cor):
    return elipse(x, y, r, r, cor)


def ret(x, y, w, h, r):
    r = min(r, w / 2, h / 2)
    return (f'M{n(x + r)} {n(y)}h{n(w - 2 * r)}a{n(r)} {n(r)} 0 0 1 {n(r)} {n(r)}v{n(h - 2 * r)}a{n(r)} {n(r)} 0 0 1 {n(-r)} {n(r)}'
            f'h{n(2 * r - w)}a{n(r)} {n(r)} 0 0 1 {n(-r)} {n(-r)}v{n(2 * r - h)}a{n(r)} {n(r)} 0 0 1 {n(r)} {n(-r)}Z')


def vao(x, y, w, h, r):
    """O mesmo retângulo no sentido contrário: vira buraco dentro de outra forma."""
    r = min(r, w / 2, h / 2)
    return (f'M{n(x + r)} {n(y)}a{n(r)} {n(r)} 0 0 0 {n(-r)} {n(r)}v{n(h - 2 * r)}a{n(r)} {n(r)} 0 0 0 {n(r)} {n(r)}h{n(w - 2 * r)}'
            f'a{n(r)} {n(r)} 0 0 0 {n(r)} {n(-r)}v{n(2 * r - h)}a{n(r)} {n(r)} 0 0 0 {n(-r)} {n(-r)}Z')


def caixa(x, y, w, h, r, cor):
    return [(ret(x, y, w, h, r), cor)]


def estrela_d(x, y, r, dentro=.5):
    pts = [(x + (r if i % 2 == 0 else r * dentro) * sin(i * pi / 5), y - (r if i % 2 == 0 else r * dentro) * cos(i * pi / 5)) for i in range(10)]
    return 'M' + 'L'.join(f'{n(a)} {n(b)}' for a, b in pts) + 'Z'


def lua_d(x, y, r):
    return f'M{n(x + r * .2)} {n(y - r)}A{n(r)} {n(r)} 0 1 0 {n(x + r * .95)} {n(y + r * .45)}A{n(r * .8)} {n(r * .8)} 0 1 1 {n(x + r * .2)} {n(y - r)}Z'


def pinta(qual, cor):
    """O leitor do EdiSVG não aceita a transparência dentro da cor."""
    return f'{qual}="{cor[:7]}" {qual}-opacity="{int(cor[7:], 16) / 255:.2f}"' if len(cor) == 9 else f'{qual}="{cor}"'


def svg(tracos, t=''):
    s = ''.join(f'<path d="{d}" {pinta("fill", cor)}' + (f' {pinta("stroke", resto[0])} stroke-width="{n(resto[1])}" stroke-linecap="round" stroke-linejoin="round"' if resto else '') + '/>'
                for d, cor, *resto in tracos)
    return f'<g transform="{t}">{s}</g>' if t else s

def peca(nome, s, w=1920, h=1080, x=0, y=0):
    """O montador posiciona a peça pelo ponto 0,0. Desenho com outra origem é trazido para lá."""
    if x or y:
        s = f'<g transform="translate({n(-x)} {n(-y)})">{s}</g>'
    (SAIDA / f'faisca-mat-sacola-{nome}.svg').write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n(w)} {n(h)}">{s}</svg>\n', encoding='utf8', newline='\n')


def acervo(arquivo, x, y, k):
    s = (SAIDA / f'{arquivo}.svg').read_text(encoding='utf8')
    return f'<g transform="translate({n(x)} {n(y)}) scale({n(k) if k > .1 else k})">{s[s.index(">", s.index("<svg")) + 1:s.rindex("</svg>")].strip()}</g>'


# ── Brinquedos ──────────────────────────────────────────────────────────────────────────────
def bola():
    """Bola de 200 × 200, sempre a mesma. O tipo do brinquedo não muda com a cor."""
    s = bola_(100, 104, 88, '#1d63c4') + bola_(100, 98, 88, '#2f8cf0')
    s += forma('M100 10A88 88 0 0 1 176 54Q132 64 100 98Q74 60 24 54A88 88 0 0 1 100 10Z', '#ff8a5c')
    s += forma('M24 142A88 88 0 0 0 176 142Q138 128 100 98Q70 134 24 142Z', '#ffc53d')
    s += bola_(100, 98, 25, '#ffffff') + forma(estrela_d(100, 98, 20, .52), '#ff7a3d')
    s += forma('M176 54A88 88 0 0 1 122 183Q172 142 176 54Z', '#1d63c42e')
    return s + linha('M50 52Q62 36 80 29', '#ffffffc0', 10)


def boneca():
    """Boneca de pano de 220 × 280: tranças de lã, botão e costura."""
    la, la_b = '#e2683c', '#b94a26'
    s = linha('M48 112Q14 138 24 184', la, 30) + linha('M172 112Q206 138 196 184', la, 30)
    s += linha('M40 118Q18 142 26 178M54 122Q30 148 34 184M180 118Q202 142 194 178M166 122Q190 148 186 184', la_b, 4)
    s += forma('M8 176L24 184L40 176L38 200L24 192L10 200Z', '#28b3a6') + forma('M180 176L196 184L212 176L210 200L196 192L182 200Z', '#28b3a6')
    s += linha('M88 232V262M132 232V262', '#ffd9b8', 22) + linha('M84 268H94M126 268H136', '#7a4bd6', 20)
    s += linha('M74 168L44 208M146 168L176 208', '#ffd9b8', 20)
    s += forma('M80 150H140L172 236Q110 256 48 236Z', '#ffc53d') + forma('M55 219L48 236Q110 256 172 236L165 219Q110 238 55 219Z', '#f49b1f')
    s += bola_(82, 200, 6, '#ffffff') + bola_(112, 210, 6, '#ffffff') + bola_(140, 198, 6, '#ffffff') + bola_(108, 178, 6, '#ffffff')
    s += bola_(110, 88, 72, la) + bola_(110, 98, 62, '#ffe0c2')
    s += forma('M44 96Q42 34 110 26Q178 34 176 96Q160 58 126 52Q116 66 100 68Q108 60 108 52Q66 54 44 96Z', la)
    s += linha('M64 58Q78 42 98 38M124 36Q148 42 160 62', la_b, 4)
    s += bola_(86, 102, 9, '#2b3557') + bola_(134, 102, 9, '#2b3557') + bola_(83, 99, 3, '#ffffff') + bola_(131, 99, 3, '#ffffff')
    s += elipse(72, 122, 12, 8, '#ff9d8f') + elipse(148, 122, 12, 8, '#ff9d8f') + linha('M94 126Q110 142 126 126', '#c2503c', 5)
    return s + forma('M80 26L104 38L80 50Z M136 26L112 38L136 50Z', '#28b3a6') + bola_(108, 38, 8, '#1b877d')


# ── Caixa, saco e sacola (frente transparente) ──────────────────────────────────────────────
CAIXA = (680, 360)
JANELA = (34, 92, 612, 226)


def caixa_fundo():
    w, h = CAIXA
    s = forma(f'M36 6H{w - 36}L{w} 58H0Z', '#7c4a2a') + forma(f'M54 14H{w - 54}L{w - 30} 58H30Z', '#5f361e')
    return s + caixa(12, 56, w - 24, h - 64, 20, '#fbe6c3') + caixa(12, 56, w - 24, 76, 20, '#e9c794') + caixa(12, h - 74, w - 24, 60, 20, '#e2b878')


def caixa_frente():
    w, h = CAIXA
    x, y, a, b = JANELA
    s = forma(ret(0, 52, w, h - 52, 26) + vao(x, y, a, b, 22), '#c9732f') + forma(ret(0, 46, w, h - 58, 26) + vao(x, y, a, b, 22), '#f39a4a')
    s += caixa(8, 51, w - 16, 12, 6, '#ffbd78')
    s += forma(vao(x, y, a, b, 22) + ret(x - 9, y - 9, a + 18, b + 18, 28), '#d87f35')
    s += forma('M70 104H128L86 306H44V250Z', '#ffffff3d') + forma('M150 104H172L130 306H108Z', '#ffffff3d')
    for i, (cx, cor) in enumerate([(100, '#ffd35c'), (340, '#2f8cf0'), (580, '#ffd35c')]):
        s += forma(estrela_d(cx, h - 20 + 2, 15, .52), cor)
    return s


SACO = (400, 440)


def saco_fundo():
    s = elipse(200, 55, 112, 30, '#3e2a8c')
    return s + forma('M96 92Q34 190 40 330Q44 412 200 414Q356 412 360 330Q366 190 304 92Z', '#d9ccff')


def saco_frente():
    fora = 'M88 88Q18 190 22 334Q26 430 200 432Q374 430 378 334Q382 190 312 88Z'
    buraco = 'M200 148Q322 146 326 270Q328 384 200 386Q72 384 74 270Q78 146 200 148Z'
    s = forma('M88 96Q18 198 22 340Q26 438 200 440Q374 438 378 340Q382 198 312 96Z' + buraco, '#5733b8') + forma(fora + buraco, '#7f57e8')
    s += forma('M56 176Q36 240 38 316Q22 240 88 104H118Q76 140 56 176Z', '#9f80f2')
    s += linha('M200 142Q72 140 68 270Q66 390 200 392Q334 390 332 270Q328 140 200 142Z', '#5733b8', 9)
    s += forma('M106 196Q92 224 90 262L112 250Q114 212 136 172Q118 178 106 196Z', '#ffffff52')
    s += forma('M80 60Q66 22 92 14Q200 40 308 14Q334 22 320 60Q310 92 312 100Q200 124 88 100Q90 92 80 60Z' + 'M96 44Q104 60 200 72Q296 60 304 44Q200 62 96 44Z', '#7f57e8')
    s += linha('M126 44Q132 66 130 84M168 50Q172 72 170 92M232 50Q228 72 230 92M274 44Q268 66 270 84', '#5733b8', 5)
    s += linha('M84 98Q200 124 316 98', '#ffc53d', 16) + linha('M206 112Q178 128 186 160M210 112Q240 126 236 158', '#ffc53d', 9)
    return s + bola_(186, 164, 11, '#f49b1f') + bola_(236, 162, 11, '#f49b1f') + bola_(208, 112, 15, '#f49b1f')


SACOLA = (360, 460)
FICHAS = [(66, 252), (186, 238), (124, 334)]


def sacola_fundo():
    s = linha('M112 122V84a68 68 0 0 1 136 0V122', '#5f86d8', 20) + linha('M112 122V84a68 68 0 0 1 136 0V122', '#8db0f2', 9)
    return s + forma('M38 116H322L342 432Q342 448 326 448H34Q18 448 18 432Z', '#dcebff') + forma('M38 116H322L324 146H36Z', '#b4cdf5')


def sacola_frente():
    s = linha('M38 116H322L342 432Q342 448 326 448H34Q18 448 18 432Z', '#5f86d8', 10)
    s += forma('M24 406H338L340 434Q340 446 326 446H34Q20 446 20 434Z', '#8db0f2a8')
    s += caixa(28, 104, 304, 26, 13, '#5f86d8') + caixa(28, 100, 304, 24, 12, '#8db0f2')
    s += bola_(112, 112, 8, '#ffffff') + bola_(248, 112, 8, '#ffffff')
    return s + forma('M64 152H84L74 392H50Z', '#ffffffb0') + forma('M98 152H108L99 392H86Z', '#ffffff80')


def ficha(figura):
    """Ficha de 100 × 100."""
    if figura == 'estrela':
        s = bola_(50, 53, 45, '#c98a08') + bola_(50, 48, 45, '#ffd257') + bola_(50, 48, 36, '#fff3c4')
        return s + [(estrela_d(50, 50, 28, .52), '#ffb020', '#c98a08', 4)]
    s = bola_(50, 53, 45, '#2747a8') + bola_(50, 48, 45, '#7f9bff') + bola_(50, 48, 36, '#e6ecff')
    return s + [(lua_d(48, 48, 25), '#5b7cfa', '#2747a8', 4)]


# ── Sinais e cestos ─────────────────────────────────────────────────────────────────────────
SINAL = {
    'pode': (VERDE, VERDE_B, [('M-20 2L-6 17L22 -15', 11)]),
    'nao': (CINZA, CINZA_B, [('M-16 -16L16 16M16 -16L-16 16', 11)]),
    'vai': (VERDE, VERDE_B, [('M-29 3L-17 15L5 -12M-4 12L1 17L27 -12', 9)]),
    'talvez': (AMBAR, AMBAR_B, [('M-13 -11Q-12 -23 0 -23Q14 -23 14 -11Q14 -3 5 2Q0 5 0 11', 10), ('M0 23V23.2', 12)]),
}


def sinal(tipo, x=50, y=50, k=1):
    """Selo redondo de 100 × 108. As linhas já saem na posição e no tamanho certos."""
    cor, corB, riscos = SINAL[tipo]
    s = bola_(x, y + 6 * k, 46 * k, corB) + bola_(x, y, 46 * k, '#ffffff') + bola_(x, y, 39 * k, cor)
    for d, w in riscos:
        partes = re.findall(r'[MLQV]|-?[\d.]+', d)
        saida, eixo, comando = '', 0, ''
        for p in partes:
            if p.isalpha():
                saida, eixo, comando = saida + p, 0, p
                continue
            vertical = comando == 'V' or eixo % 2
            saida += ' ' + n((y if vertical else x) + float(p) * k)
            eixo += 1
        s += linha(saida, '#ffffff', w * k)
    return s


CESTO = (320, 310)


def cesto(tipo):
    cor, corB, _ = SINAL[tipo]
    fundo = elipse(160, 136, 150, 34, '#a9713a') + elipse(160, 140, 134, 26, '#7a4b22')
    s = elipse(160, 300, 132, 9, '#7c5a3a40') + forma('M12 140Q160 208 308 140L284 276Q280 302 254 302H66Q40 302 36 276Z', '#c98f4c')
    s += forma('M12 140Q160 208 308 140L285 268Q282 292 254 292H66Q38 292 35 268Z', '#eab872')
    s += linha('M23 198Q160 248 297 198M30 238Q160 276 290 238', '#c98f4c', 6)
    for i in range(9):
        a = 40 + 30 * i
        s += linha(f'M{a} {n(168 + 12 * sin((a - 10) / 300 * pi))}L{n(160 + (a - 160) * .88)} 288', '#d6a05c', 5)
    s += linha('M12 140Q160 208 308 140', corB, 26) + linha('M12 135Q160 203 308 135', cor, 22)
    return fundo, s + sinal(tipo, 160, 226, 1.06)


# ── Cartão, braço e mão ────────────────────────────────────────────────────────────
def cartao():
    return caixa(0, 10, 300, 300, 40, '#7fa6c9') + caixa(0, 0, 300, 300, 40, '#ffffff') + caixa(14, 14, 272, 272, 30, '#eaf6ff')


def braco(fechada):
    """Antebraço e mão do Dedé vistos de frente, entrando por cima. 200 × 1000, com a ponta dos dedos em y = 992."""
    s = forma('M62 -300H142L136 470Q150 500 150 540L56 540Q52 500 64 470Z', PELE) + forma('M62 -300H78L82 470Q72 508 74 540H56Q52 500 64 470Z', SOMBRA_PELE)
    if fechada:
        s += linha('M52 552Q30 590 52 634', SOMBRA_PELE, 30) + linha('M54 548Q34 588 54 630', PELE, 27)
        s += forma('M52 526Q102 496 152 526Q172 566 160 604Q104 640 48 600Q36 560 52 526Z', PELE)
        for x, y in [(74, 640), (102, 652), (130, 644), (154, 622)]:
            s += linha(f'M{x} 586L{x - 2} {y}', PELE, 27)
        return s + linha('M88 606V642M116 610V648M143 602V634', RISCO_PELE, 4)
    s += linha('M54 548Q26 576 26 616', PELE, 27)
    s += forma('M52 526Q102 496 152 526Q170 562 158 600Q104 628 50 600Q38 560 52 526Z', PELE)
    for x, y in [(66, 660), (96, 678), (126, 674), (152, 646)]:
        s += linha(f'M{n(x * .9 + 12)} 590L{x} {y}', PELE, 26)
    return s + linha('M82 602L80 646M111 606V660M139 600L140 646', RISCO_PELE, 4)


MAO = ('M80 54C77 47 72 43 66 45L53 49C47 51 48 57 54 58L49 60Q43 66 51 69Q46 77 55 78Q54 86 63 85Q83 84 87 69L87 60Z', 'M55 58L68 56M51 69L66 66M55 78L66 75')


# ── Quarto de brinquedos e palco do jogo ────────────────────────────────────────────────────
def bandeirinhas(x0, x1, y, k):
    cores = ['#ff7f7f', '#ffc53d', '#4cc38a', '#5aa9f5', '#a98bf5']
    s = linha(f'M{x0} {y}Q{(x0 + x1) / 2} {y + 74 * k} {x1} {y}', '#7d93b5', 5)
    m = 9
    for i in range(m):
        t = (i + .5) / m
        x, yy = x0 + (x1 - x0) * t, y + 4 * 37 * k * t * (1 - t)
        s += forma(f'M{n(x - 27 * k)} {n(yy)}H{n(x + 27 * k)}L{n(x)} {n(yy + 56 * k)}Z', cores[i % 5])
    return s


def janela(x, y, k):
    s = caixa(0, 8, 380, 330, 34, '#c88b57') + caixa(0, 0, 380, 326, 34, '#ffffff') + caixa(22, 22, 336, 282, 20, '#bfeafc')
    s += bola_(286, 92, 40, '#ffe07a') + forma('M22 236Q100 176 190 222T358 206V284Q358 304 338 304H42Q22 304 22 284Z', '#8fd6a0')
    s += forma('M22 268Q140 226 358 262V284Q358 304 338 304H42Q22 304 22 284Z', '#6cc585')
    s += caixa(66, 92, 116, 30, 15, '#ffffff') + bola_(104, 90, 24, '#ffffff') + bola_(140, 94, 18, '#ffffff')
    s += caixa(181, 14, 18, 298, 6, '#ffffff') + caixa(14, 156, 352, 16, 6, '#ffffff') + caixa(-20, 318, 420, 26, 13, '#f2c48f')
    return svg(s, f'translate({x} {y}) scale({k})')


def estante(x, y, k):
    s = caixa(0, 0, 520, 470, 22, '#c9834a') + caixa(0, -6, 520, 470, 22, '#eaa865') + caixa(22, 18, 476, 200, 12, '#b97440') + caixa(22, 240, 476, 200, 12, '#b97440')
    for i, (w, h, cor) in enumerate([(30, 130, '#ff7f7f'), (26, 150, '#5aa9f5'), (34, 120, '#ffc53d'), (28, 144, '#4cc38a')]):
        s += caixa(48 + i * 38, 218 - h, w, h, 6, cor) + caixa(54 + i * 38, 218 - h + 18, w - 12, 10, 4, '#ffffffa0')
    s += caixa(264, 150, 68, 68, 10, '#a98bf5') + caixa(338, 150, 68, 68, 10, '#ff9f5a') + caixa(300, 84, 68, 66, 10, '#4cc38a')
    s += forma(estrela_d(334, 118, 20, .52), '#ffffff') + bola_(298, 184, 16, '#ffffff') + caixa(358, 170, 28, 28, 5, '#ffffff')
    s += forma('M438 218V150Q438 96 462 74Q486 96 486 150V218Z', '#ffffff') + forma('M440 128Q444 92 462 74Q480 92 484 128Z', '#ff7f7f') + bola_(462, 158, 13, '#5aa9f5')
    s += forma('M438 180L420 214H438Z M486 180L504 214H486Z', '#ff7f7f')
    s += caixa(50, 316, 196, 124, 16, '#5aa9f5') + caixa(50, 316, 196, 26, 13, '#8cc6ff') + forma(estrela_d(148, 392, 28, .52), '#ffd35c')
    s += caixa(276, 316, 196, 124, 16, '#ffb84d') + caixa(276, 316, 196, 26, 13, '#ffd589') + bola_(374, 390, 24, '#ffffff')
    return svg(s, f'translate({x} {y}) scale({k})')


def parede(w, h, chao):
    """As bolinhas são um traço só: a cena do EdiSVG aceita até 2.000 objetos e a parede se repete em vários planos."""
    passo = 128
    pontos = ''.join(oval(i * passo + (64 if j % 2 else 0), 50 + j * passo, 7, 7)
                     for i in range(int(w / passo) + 2) for j in range(int(chao / passo) + 1) if 50 + j * passo < chao - 20)
    return caixa(0, 0, w, h, 0, '#dff3fb') + forma(pontos, '#c6e8f5')


def quarto(completo=True):
    """A mesa entra na frente em y = 742 e cobre a borda de baixo da parede. Os closes usam a parede sem janela."""
    s = svg(parede(1920, 1080, 800)) + svg(bandeirinhas(560, 1330, 22, .9))
    return s + (janela(92, 96, 1.02) + estante(1368, 168, 1.02) if completo else '')


def mesa(w=1920, h=1080, y=742):
    s = caixa(0, y + 12, w, h - y, 0, '#b96f3b') + caixa(-40, y, w + 80, 190, 26, '#ffc98c') + caixa(-40, y + 176, w + 80, 30, 0, '#e39a5a')
    s += linha(f'M90 {y + 48}H330M420 {y + 48}H470M{w - 420} {y + 130}H{w - 130}M{w - 520} {y + 130}H{w - 480}', '#efb272', 6)
    return s


# Palco da atividade: a área de 1152 × 552. A prateleira segura os cartões e a mesa segura a sacola e os cestos.
AREA = (1152, 552)


def palco(prateleira):
    a, b = prateleira
    w, h = AREA
    s = parede(w, h, 420) + caixa(0, 424, w, h - 424, 0, '#ffc98c') + caixa(0, 424, w, 10, 0, '#ffdcae') + caixa(0, 532, w, 20, 0, '#e39a5a')
    s += linha('M60 470H180M230 470H262M900 505H1060', '#efb272', 5)
    s += caixa(a + 26, 204, 26, 30, 6, '#c9834a') + caixa(b - 52, 204, 26, 30, 6, '#c9834a')
    return s + caixa(a, 198, b - a, 18, 9, '#c9834a') + caixa(a, 193, b - a, 16, 8, '#eaa865')


PALCOS = {'sair': (440, 1130), 'acontecer': (10, 1142)}


def peca_da_caixa(figura):
    """Peça de 40 × 40 das caixas do segundo desafio."""
    if figura == 'redonda':
        return bola_(20, 22, 18, '#0a6e3c') + bola_(20, 19, 18, '#1fb56b') + elipse(14, 12, 6, 4, '#b5f0cf')
    return caixa(3, 5, 34, 34, 8, '#b91f66') + caixa(3, 2, 34, 34, 8, '#f368a6') + caixa(9, 7, 13, 5, 2.5, '#ffc6de')


# ── Saída do vídeo e módulo da atividade ─────────────────────────────────────────────────────
def gerar():
    peca('quarto', quarto())
    peca('parede', quarto(False))
    peca('mesa', svg(mesa()))
    peca('bola', svg(bola()), 200, 200)
    peca('boneca', svg(boneca()), 220, 282)
    peca('caixa-fundo', svg(caixa_fundo()), *CAIXA)
    peca('caixa-frente', svg(caixa_frente()), *CAIXA)
    peca('saco-fundo', svg(saco_fundo()), *SACO)
    peca('saco-frente', svg(saco_frente()), *SACO)
    peca('sacola-fundo', svg(sacola_fundo()), *SACOLA)
    peca('sacola-frente', svg(sacola_frente()), *SACOLA)
    for figura in ('estrela', 'lua'):
        peca(f'ficha-{figura}', svg(ficha(figura)), 100, 100)
        peca(f'cartao-{figura}', svg(cartao()) + svg(ficha(figura), 'translate(25 25) scale(2.5)'), 300, 310)
    for tipo in SINAL:
        peca(f'sinal-{tipo}', svg(sinal(tipo)), 100, 108)
    for tipo in ('pode', 'nao'):
        fundo, frente = cesto(tipo)
        peca(f'cesto-{tipo}', svg(fundo) + svg(frente), *CESTO)
    for cor in ('vermelho', 'verde'):
        # O carrinho da aula 5 sem a sombra do chão: aqui ele também sobe na mão do Dedé.
        peca(f'carro-{cor}', re.sub(r'<ellipse[^>]*/>', '', acervo(f'faisca-mat-carro-{cor}', 0, 0, 1), count=1), 240, 124)
    peca('cartao-carrinho', svg(cartao()) + acervo('faisca-mat-sacola-carro-vermelho', 30, 94, 1), 300, 310)
    peca('cartao-bola', svg(cartao()) + svg(bola(), 'translate(48 48) scale(1.02)'), 300, 310)
    peca('cartao-boneca', svg(cartao()) + svg(boneca(), 'translate(50 20) scale(.92)'), 300, 310)
    peca('braco', svg(braco(False)), 200, 1000, 0, -300)
    peca('braco-pega', svg(braco(True)), 200, 1000, 0, -300)
    peca('mao', svg([(MAO[0], PELE)] + linha(MAO[1], RISCO_PELE, 1.7)), 46, 46, 44, 42)
    saco_cheio = svg(saco_fundo()) + ''.join(svg(bola(), f'translate({x} {y}) scale(.55)') for x, y in ((88, 262), (202, 262), (145, 165))) + svg(saco_frente())
    nuvem = [(150, 260, 130), (260, 130, 120), (420, 110, 105), (560, 170, 125), (600, 320, 125), (470, 420, 120), (270, 410, 125)]
    balao = ''.join(svg(bola_(x, y + 10, r + 6, '#9cc4e6')) for x, y, r in nuvem) + ''.join(svg(bola_(x, y, r, '#ffffff')) for x, y, r in nuvem) + svg(elipse(370, 270, 260, 190, '#ffffff'))
    peca('balao', balao + svg(bola_(112, 512, 38, '#ffffff') + bola_(40, 572, 24, '#ffffff')) + f'<g transform="translate(226 92) scale(.8)">{saco_cheio}</g>', 740, 600)
    peca('prateleira', svg(caixa(40, 18, 26, 34, 6, '#c9834a') + caixa(1084, 18, 26, 34, 6, '#c9834a') + caixa(0, 6, 1150, 26, 13, '#c9834a') + caixa(0, 0, 1150, 24, 12, '#eaa865')), 1150, 54)
    peca('palco', svg(palco(PALCOS['sair']), 'scale(1.66667 1.95652)'))

    # ── Módulo da atividade ─────────────────────────────────────────────────────────────────────
    modulo = {'BRINQUEDO': {k: peca_da_caixa(k) for k in ('redonda', 'quadrada')} | {k: ficha(k) for k in ('estrela', 'lua')},
              'CAIXA_FUNDO': caixa_fundo(), 'CAIXA_FRENTE': caixa_frente(), 'SACOLA_FUNDO': sacola_fundo(), 'SACOLA_FRENTE': sacola_frente(),
              'CESTO': {k: dict(zip(('fundo', 'frente'), cesto(k))) for k in SINAL}, 'PALCO': {k: palco(v) for k, v in PALCOS.items()}}
    TIPO = {'BRINQUEDO': "Readonly<Record<'redonda' | 'quadrada' | 'estrela' | 'lua', readonly Traco[]>>",
            'CESTO': "Readonly<Record<'pode' | 'nao' | 'vai' | 'talvez', Readonly<{ fundo: readonly Traco[]; frente: readonly Traco[] }>>>",
            'PALCO': "Readonly<Record<'sair' | 'acontecer', readonly Traco[]>>"}
    texto = "// Gerado por scripts/cursos/estudio/arte_sacola.py. O vídeo da aula 11 usa os mesmos desenhos.\nimport type { Traco } from './a3-comum'\n\n"
    for nome, valor in modulo.items():
        texto += f'export const {nome}: {TIPO.get(nome, "readonly Traco[]")} = {json.dumps(valor, ensure_ascii=False)}\n\n'
    MODULO.write_text(texto, encoding='utf8', newline='\n')


if __name__ == '__main__':
    gerar()
