"""Artes da Matemática 12 da Faísca: o tapetinho com carrinhos e bonecas, os cartões e o jardim do jogo.

    python scripts/cursos/estudio/arte_pares.py

Usa os traços de arte_sacola.py. A flor, a borboleta, a bolacha, o jardim e a mesa do lanche saem daqui para o vídeo
(art/aulas/estudio) e para a atividade (packages/member-shell/.../explorador/a3-pares-arte.ts).

O tapetinho tem 1740 × 900. As posições dos carrinhos e das bonecas (CARROS e ARRANJO) são medidas a partir do canto
dele. Ele já vem desenhado na mesa (MESA) e no close visto de cima (CLOSE), que cobrem o quadro inteiro.
"""
from math import cos, pi, sin
from pathlib import Path
import json

from arte_sacola import (acervo, bandeirinhas, bola_, boneca, caixa, elipse, forma, janela, linha, n, ret, svg as svg_inteiro, SAIDA)

RAIZ = Path(__file__).resolve().parents[3]
MODULO = RAIZ / 'packages/member-shell/src/components/activity-library/games/explorador/a3-pares-arte.ts'
PAR = ['#ff8a3d', '#0f9a55', '#1b5cf3', '#f368a6', '#7a4bd6']

TAPETE = (1740, 900)
CLOSE, MESA = (90, 78, 1), (438, 496, .6)      # canto e escala do tapetinho em cada fundo
CORES = ['verde', 'roxo', 'laranja', 'vermelho']
CARRO, BONECA = 1.1, .95
CARROS = [(240, 200), (660, 200), (1080, 200), (1500, 200)]          # centros
ARRANJO = {
    'fila': [(548, 616), (763, 616), (978, 616), (1193, 616)],
    'roda': [(870, 432), (1120, 563), (870, 694), (620, 563)],
    'espalhadas': [(310, 540), (700, 700), (1085, 520), (1450, 690)],
    'montinho': [(800, 440), (965, 440), (728, 600), (893, 600)],
}


def peca(nome, s, w=1920, h=1080):
    (SAIDA / f'faisca-mat-pares-{nome}.svg').write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {n(w)} {n(h)}">{s}</svg>\n', encoding='utf8', newline='\n')


def svg(tracos, t=''):
    """Junta traços seguidos da mesma cor num só: a cena do EdiSVG aceita até 2.000 objetos."""
    juntos = []
    for d, *tinta in tracos:
        if juntos and juntos[-1][1:] == tuple(tinta):
            juntos[-1] = (juntos[-1][0] + d, *tinta)
        else:
            juntos.append((d, *tinta))
    return svg_inteiro(juntos, t)


def em(tracos, x, y, k):
    return svg(tracos, f'translate({n(x)} {n(y)}) scale({k})')


def carro(cor, cx, cy, k):
    return acervo(f'faisca-mat-carro-{cor}', cx - 120 * k, cy - 62 * k, k)


# ── Sala e tapetinho ────────────────────────────────────────────────────────────────────────
MESA_Y = 470


def sala(completa=True):
    s = caixa(0, 0, 1920, 1080, 0, '#fff1d6')
    s += forma(''.join(ret(48 + 100 * i, 0, 50, 392, 0) for i in range(19)), '#ffe8c0')
    s += caixa(0, 388, 1920, 28, 0, '#fffdf5') + caixa(0, 414, 1920, 700, 0, '#a5e6d7') + caixa(0, 414, 1920, 18, 0, '#69d0bc')
    s = svg(s)
    if completa:
        s += janela(70, 44, .92) + svg(bandeirinhas(520, 1400, 6, .8)) + estante()
    return s


def estante():
    s = caixa(0, 156, 470, 26, 13, '#b97a4a') + caixa(0, 146, 470, 26, 13, '#eda768')
    for i, (h, cor) in enumerate([(98, '#ff8672'), (118, '#28b3a6'), (102, '#5fa6fa'), (116, '#ffc53d')]):
        s += caixa(28 + 38 * i, 146 - h, 34, h, 6, cor) + caixa(34 + 38 * i, 146 - h + 18, 22, 9, 4, '#ffffffa0')
    s += forma('M352 74H436L424 146H364Z', '#ff9566') + caixa(344, 64, 100, 20, 8, '#e8703f')
    s += forma('M394 68Q360 22 388 -22Q418 20 394 68Z', '#63c46b') + forma('M390 68Q344 54 342 12Q388 22 390 68Z', '#3fb287') + forma('M398 68Q402 20 450 8Q446 54 398 68Z', '#1a8f72')
    return em(s, 1410, 128, 1)


def mesa():
    """Tampo fundo: o tapetinho inteiro cabe nele. Quem está atrás aparece da cintura para cima."""
    y = MESA_Y
    s = caixa(0, y, 1920, 1080 - y, 0, '#ffd694') + caixa(0, y, 1920, 12, 0, '#fff0bd')
    s += linha(f'M0 {y + 200}H1920M0 {y + 400}H1920', '#f3bd78', 3)
    return svg(s + linha(f'M60 {y + 70}H250M1560 {y + 110}H1740M90 {y + 330}H210M1690 {y + 300}H1850M1500 {y + 500}H1640M150 {y + 480}H320', '#ffc77f', 6))


def madeira():
    s = caixa(0, 0, 1920, 1080, 0, '#ffdba4')
    for j in range(8):
        y, x0 = 138 * j, 328 if j % 2 else 0
        s += caixa(0, y, 1920, 138, 0, '#ffd999' if j % 2 else '#ffdfac')
        s += linha(''.join(f'M{x0 + 655 * i} {y}V{y + 138}' for i in range(4)), '#f3b87a', 3) + linha(f'M0 {y}H1920', '#f3b87a', 3)
        s += linha(f'M{x0 + 30} {y + 28}H{x0 + 110}M{x0 + 700} {y + 106}H{x0 + 850}', '#ffcc88', 6)
    return svg(s)


def tapete():
    w, h = TAPETE
    return svg(caixa(0, 22, w, h - 22, 150, '#3c968e') + caixa(0, 0, w, h - 22, 150, '#69d0bc') + caixa(32, 30, w - 64, h - 82, 122, '#d6fff2'))


def linha_de_par(i, de, para):
    (x1, y1), (x2, y2) = de, para
    d = f'M{n(x1)} {n(y1)}L{n(x2)} {n(y2)}'
    s = linha(d, '#ffffff', 24) + linha(d, PAR[i], 14)
    for x, y in (de, para):
        s += bola_(x, y, 17, '#ffffff') + bola_(x, y, 12, PAR[i])
    return s


def pontas(i):
    (x, y), (bx, by) = CARROS[i], ARRANJO['fila'][i]
    return (x, y + 62 * CARRO + 20), (bx, by - 141 * BONECA + 2)


def seta():
    return linha('M22 30H108', '#ffffff', 26) + linha('M40 10L18 30L40 50M90 10L112 30L90 50', '#ffffff', 24) + \
        linha('M22 30H108', '#ff7a2f', 13) + linha('M40 12L20 30L40 48M90 12L110 30L90 48', '#ff7a2f', 13)


# ── Cartões da parte 2 ──────────────────────────────────────────────────────────────────────
def cartao(w=540, h=660):
    return svg(caixa(0, 18, w, h, 54, '#c9834a') + caixa(0, 0, w, h, 54, '#ffcb82') + caixa(18, 18, w - 36, h - 36, 40, '#fffdf6'))


def cartao_arranjo(nome):
    """As quatro bonecas no arranjo, cada cartão com o seu enquadramento."""
    pts = ARRANJO[nome]
    if nome == 'espalhadas':
        pts = [(150, 160), (400, 220), (140, 470), (396, 500)]
        k = .72
    else:
        k = .86 if nome == 'montinho' else .72
        xs, ys = [x for x, _ in pts], [y for _, y in pts]
        mx, my, f = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, k / BONECA
        pts = [(270 + (x - mx) * f * (.82 if nome == 'roda' else 1), 330 + (y - my) * f * (1.24 if nome == 'roda' else 1)) for x, y in pts]
    return cartao() + ''.join(em(boneca(), x - 110 * k, y - 141 * k, k) for x, y in pts)


PELE, CONTORNO = '#edb38b', '#c98a63'


def braco_vindo(x, y, giro, k, manga):
    """Mão que aponta com o indicador. A ponta do dedo fica em (0, 0) e o braço vem de baixo."""
    # Dorso da mão direita. O polegar fica recolhido atrás da palma.
    # O indicador forma a borda externa, com os três dedos dobrados do mesmo lado.
    s = forma('M-17 17C-17 -5 16 -6 17 16L19 99'
              'C22 79 48 79 50 103C55 86 79 91 80 116C86 102 106 110 106 129'
              'L104 156C103 184 78 198 69 218Q64 229 64 250H-22'
              'Q-21 221 -27 205C-36 175 -34 154 -26 128Q-20 106 -19 86Z', PELE)
    s += linha('M19 99L19 129M50 103L50 133M80 116L79 142', CONTORNO, 4)
    s += caixa(-34, 240, 110, 96, 16, manga) + caixa(-40, 236, 122, 28, 13, '#a4ebe5')
    return f'<g transform="translate({n(x)} {n(y)}) rotate({giro}) scale({k})">{svg(s)}</g>'


def mao_quatro():
    """Quatro dedos levantados e o polegar dobrado na palma."""
    s = caixa(146, 470, 190, 138, 20, '#e58bb0') + forma('M158 360H322L314 500H168Z', PELE)
    s += forma('M118 300Q118 254 160 250H322Q362 254 362 300V346Q362 424 296 440H184Q118 424 118 346Z', PELE)
    for x, y in [(146, 142), (204, 104), (264, 104), (322, 136)]:
        s += linha(f'M{x} {y}V300', PELE, 52)
    s += linha('M175 236V284M234 232V284M293 236V284', CONTORNO, 4)
    s += linha('M146 372Q206 398 268 346', CONTORNO, 58) + linha('M146 372Q206 398 268 346', PELE, 50) + bola_(136, 366, 26, PELE)
    return svg(s + caixa(136, 466, 210, 34, 17, '#f8c3d6'), 'translate(30 24)')


def cartao_jeito(nome):
    if nome == 'apontar':
        s = svg(linha('M210 236V318', '#ffffff', 22) + linha('M210 236V318', PAR[1], 13)) + carro('verde', 210, 158, 1.16) + em(boneca(), 210 - 110 * .94, 316, .94)
        return cartao() + s + braco_vindo(235, 283, -48, .88, '#0fb8b0')
    if nome == 'dedos':
        return cartao() + mao_quatro()
    # Falar: a Debinha de boca aberta, com o balão dos quatro pares.
    cabelo, cabelo_b, aro = '#4a2f22', '#3a241a', '#a8326e'
    s = []
    for x, y, r in [(92, 372, 44), (74, 436, 46), (84, 502, 46), (108, 556, 40), (300, 372, 44), (318, 436, 46), (308, 502, 46), (284, 556, 40), (196, 330, 92)]:
        s += bola_(x, y, r, cabelo_b)
    s += forma('M76 622Q84 552 196 546Q308 552 316 622Z', '#f2a0bd') + caixa(172, 500, 48, 62, 20, '#d99c74') + forma('M150 552Q196 590 242 552L228 540H164Z', '#ffffff')
    s += elipse(196, 420, 98, 104, PELE)
    s += forma('M92 424Q84 304 196 300Q308 304 300 424Q290 372 262 352Q248 372 222 360Q206 376 186 360Q160 376 142 356Q104 376 92 424Z', cabelo)
    for x in (152, 240):
        s += elipse(x, 414, 33, 29, '#ffffff') + bola_(x + 4, 416, 14, '#3b2a22') + bola_(x + 8, 411, 5, '#ffffff') + linha(f'M{x - 33} 414a33 29 0 1 0 66 0a33 29 0 1 0 -66 0Z', aro, 8)
    s += linha('M186 408H206', aro, 8) + forma('M152 462H240Q236 508 196 510Q156 508 152 462Z', '#7a2435') + forma('M158 462H234V472H158Z', '#ffffff') + forma('M170 500Q196 480 222 500Q210 510 196 510Q182 510 170 500Z', '#f07f84')
    b = caixa(236, 54, 262, 196, 60, '#1b5cf3') + forma('M306 236L292 306L372 240Z', '#1b5cf3') + caixa(246, 64, 242, 176, 50, '#e9f1ff') + forma('M314 216L304 284L362 216Z', '#e9f1ff')
    b += []
    for i, x in enumerate((282, 338, 394, 450)):
        b += linha(f'M{x} 116V190', PAR[i], 9) + bola_(x, 112, 19, PAR[i]) + bola_(x, 194, 19, PAR[i])
    return cartao() + svg(s) + svg(b)


# ── Peças do jogo ───────────────────────────────────────────────────────────────────────────
def flor():
    """100 × 100, dentro da ficha branca."""
    s = linha('M50 56V80', '#2f9e5b', 5) + forma('M50 76Q34 76 30 62Q46 60 50 76Z', '#43b970') + forma('M50 78Q66 78 70 64Q54 62 50 78Z', '#43b970')
    for i in range(6):
        a = i * pi / 3
        s += bola_(50 + 13.5 * sin(a), 40 - 13.5 * cos(a), 9.5, '#ff6f91')
    return s + bola_(50, 40, 9.5, '#ffc53d')


def borboleta():
    s = forma('M49 46Q40 22 24 24Q12 28 18 44Q24 54 49 50Z', '#8b6cf0') + forma('M51 46Q60 22 76 24Q88 28 82 44Q76 54 51 50Z', '#8b6cf0')
    s += forma('M49 49Q30 50 27 62Q28 74 40 72Q48 66 50 52Z', '#5fc3f5') + forma('M51 49Q70 50 73 62Q72 74 60 72Q52 66 50 52Z', '#5fc3f5')
    s += bola_(29, 37, 5, '#ffe28a') + bola_(71, 37, 5, '#ffe28a')
    return s + linha('M50 36V66', '#3b2f63', 7) + linha('M48 34Q44 24 38 22M52 34Q56 24 62 22', '#3b2f63', 3)


def bolacha():
    s = bola_(50, 54, 42, '#a8642a') + bola_(50, 48, 42, '#e3a457') + bola_(50, 47, 36, '#efb86f')
    for x, y, r in [(36, 34, 6), (60, 30, 5), (68, 50, 6), (46, 54, 6), (30, 56, 4.5), (56, 70, 6)]:
        s += bola_(x, y, r, '#6b3d1f')
    return s


def ficha(figura):
    """A ficha inteira, como aparece no começo do jogo (sem par)."""
    return bola_(50, 54, 42, '#2b5d4a33') + bola_(50, 48, 44, '#5c9c7a') + bola_(50, 48, 40, '#ffffff') + figura


AREA = (1152, 552)
CIMA = [(126 + 225 * k, 92) for k in range(5)]
BAIXO = [(x - 24, y - 112) for x, y in ((520, 440), (620, 418), (706, 476), (566, 548), (664, 562))]


def jardim():
    """O fundo do primeiro desafio: o canteiro comprido em cima e a moita embaixo."""
    w, h = AREA
    s = caixa(0, 0, w, h, 0, '#dff5df')
    for x, y in [(70, 210), (240, 300), (150, 440), (300, 500), (860, 250), (1010, 330), (880, 470), (1070, 480), (330, 220), (1060, 200)]:
        s += linha(f'M{x} {y}Q{x + 2} {y - 16} {x - 8} {y - 24}M{x + 4} {y}Q{x + 8} {y - 16} {x + 16} {y - 22}', '#a9dcae', 6)
    s += caixa(50, 32, 1052, 124, 60, '#8a5530') + caixa(50, 26, 1052, 122, 60, '#b97948') + caixa(62, 38, 1028, 98, 48, '#c98a58')
    s += linha('M196 60H262M418 116H486M640 58H704M866 114H930', '#b97948', 6)
    s += forma(''.join(f'M{n(586 + 176 * cos(a) - r)} {n(390 + 122 * sin(a))}a{r} {r} 0 1 0 {2 * r} 0a{r} {r} 0 1 0 {-2 * r} 0Z'
                       for a, r in [(i * pi / 7, 34 + (i % 3) * 6) for i in range(14)]), '#8fd39a')
    return s + elipse(586, 388, 188, 138, '#b5e6b8')


def lanche():
    """O fundo do segundo desafio: a mesa do lanche com o pote, a bandeja comprida e o prato."""
    w, h = AREA
    s = caixa(0, 0, w, h, 0, '#ffe6bd') + linha(f'M0 184H{w}M0 368H{w}', '#f8d19b', 4) + linha('M40 60H150M330 250H400M1070 250H1130M400 470H430', '#fbd9a6', 6)
    # Pote de bolachas: tampa azul e vidro.
    s += elipse(169, 520, 146, 16, '#e0b578') + caixa(24, 232, 290, 290, 58, '#6fa9cf') + caixa(32, 240, 274, 274, 50, '#e8f6ff')
    s += caixa(44, 196, 250, 40, 18, '#3f7fc4') + caixa(44, 190, 250, 38, 18, '#5fa6fa') + linha('M58 280V430', '#ffffff', 10)
    # Bandeja comprida e prato.
    s += caixa(340, 32, 792, 166, 44, '#b9742f') + caixa(340, 24, 792, 164, 44, '#e79a4c') + caixa(354, 36, 764, 140, 34, '#fff6e6')
    s += caixa(440, 222, 622, 312, 126, '#8fb4d9') + caixa(440, 214, 622, 312, 126, '#ffffff') + caixa(462, 234, 578, 272, 108, '#eaf4ff')
    return s


def gerar():
    peca('sala', sala())
    peca('parede', sala(False))
    for nome, fundo, (x, y, e) in (('mesa', mesa(), MESA), ('close', madeira(), CLOSE)):
        peca(nome, fundo + f'<g transform="translate({x} {y}) scale({e})">{tapete()}</g>')
    for i in range(4):
        peca(f'linha-{i + 1}', svg(linha_de_par(i, *pontas(i))), TAPETE[0], 520)
    peca('seta', svg(seta()), 130, 60)
    peca('boneca', svg(boneca()), 220, 282)
    for nome in ('roda', 'espalhadas', 'montinho'):
        peca(f'cartao-{nome}', cartao_arranjo(nome), 540, 680)
    for nome in ('apontar', 'dedos', 'falar'):
        peca(f'cartao-{nome}', cartao_jeito(nome), 540, 680)
    peca('flor', svg(ficha(flor())), 100, 100)
    peca('borboleta', svg(ficha(borboleta())), 100, 100)
    # A área de 1152 × 552 cresce até cobrir o quadro. As peças ficam na mesma proporção.
    peca('jardim', svg(caixa(0, 0, 1920, 1080, 0, '#dff5df')) + em(jardim(), 0, 80, 1.66667))
    peca('jardim-painel', svg(caixa(0, 10, 1180, 580, 46, '#5c9c7a') + caixa(0, 0, 1180, 580, 46, '#ffffff')) + em(jardim(), 14, 14, 1), 1180, 590)

    modulo = {'FLOR': flor(), 'BORBOLETA': borboleta(), 'BOLACHA': bolacha(), 'JARDIM': jardim(), 'LANCHE': lanche()}
    texto = "// Gerado por scripts/cursos/estudio/arte_pares.py. O vídeo da aula 12 usa os mesmos desenhos.\nimport type { Traco } from './a3-comum'\n\n"
    texto += 'export const PAR_COR = ' + json.dumps(PAR) + ' as const\n\n'
    for nome, valor in modulo.items():
        texto += f'export const {nome}: readonly Traco[] = {json.dumps(valor, ensure_ascii=False)}\n\n'
    MODULO.write_text(texto, encoding='utf8', newline='\n')


if __name__ == '__main__':
    gerar()
