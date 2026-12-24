"""Cenários e peças do curso O robô explorador, além da tela da aula (arte_explorador.py).

    python -B scripts/cursos/estudio/arte_robo_explorador.py

A sala do Explorador (azul, com mapa, bússola e luneta), o corredor da escola com o piso de quadrados, a poça e a
porta, o Dedé dando passos e os contornos dos botões. Escreve art/aulas/estudio/explorador-cv-robo-*.svg.
"""
import json
import re
import xml.etree.ElementTree as ET

import arte_cena_viva as A
from arte_barra_estudio import caixa
from arte_explorador import MEDIDAS
from arte_oi_gato import dentro

DEDE = 'dede-inventor'
# O piso: a linha de trás passa pela porta, e a da frente é a do desvio.
COLUNAS = [685, 1015, 1345, 1675]
LADO = 330
LINHAS = [(622, 148), (770, 172)]        # topo e altura
PES = [712, 868]                         # onde o Dedé pisa em cada linha
LARANJA, TINTA = '#ffac0a', '#14305c'


def traco(d, cor, esp=6, mais=''):
    return f'<path d="{d}" fill="none" stroke="{cor}" stroke-width="{esp}" stroke-linecap="round" stroke-linejoin="round" {mais}/>'


def bola(x, y, r, cor, mais=''):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{cor}" {mais}/>'


def parede_azul(ate=1080):
    s = f'<rect width="1920" height="{ate}" fill="#dcebff"/>'
    pontos = ''.join(f'M{x + (68 if j % 2 else 0)} {y}h.01' for j, y in enumerate(range(48, ate - 20, 96)) for x in range(52, 1920, 136))
    return s + traco(pontos, '#c7defb', 13)


def parede():
    A.grava('robo-parede', parede_azul(), 1920, 1080)


def mapa(x, y):
    """O mapa de descobertas na parede: um caminho pontilhado, uma montanha, um lago e a bandeira."""
    s = caixa(0, 12, 330, 236, 18, '#a9c6ee') + caixa(0, 0, 330, 236, 18, '#c98a4d') + caixa(12, 12, 306, 212, 10, '#fff4d8')
    s += '<path d="M12 150Q80 118 150 150T318 138V214a10 10 0 0 1-10 10H22a10 10 0 0 1-10-10Z" fill="#a8dd9c"/>'
    s += '<path d="M52 140L92 66L132 140Z" fill="#8f7bd8"/><path d="M78 92L92 66L106 92L97 100L90 90L84 100Z" fill="#fff"/>'
    s += '<ellipse cx="206" cy="180" rx="44" ry="20" fill="#5dbdf0"/><path d="M182 176q12-9 24 0t24 0" fill="none" stroke="#dff4ff" stroke-width="5" stroke-linecap="round"/>'
    s += traco('M44 196Q92 162 132 184T176 146T240 118T274 78', '#e5643f', 7, 'stroke-dasharray="1 15"')
    s += traco('M276 92V40', '#8a5a2f', 6) + '<path d="M279 40H312L303 53L312 66H279Z" fill="#e5643f"/>'
    s += bola(20, 20, 6, '#e5643f') + bola(310, 20, 6, '#e5643f')
    return f'<g transform="translate({x} {y})">{s}</g>'


def estante(x, y):
    """Livros, bússola, luneta e o foguete de brinquedo."""
    s = caixa(0, 156, 420, 26, 9, '#a9c6ee') + caixa(0, 146, 420, 26, 9, '#d69a5c') + caixa(0, 146, 420, 9, 4, '#e7b478')
    for i, (l, h, c) in enumerate([(26, 102, '#2fa58b'), (30, 118, '#ffb52e'), (24, 94, '#e5643f'), (28, 110, '#4a7fe0')]):
        px = 20 + sum(v + 3 for v in (26, 30, 24, 28)[:i])
        s += caixa(px, 146 - h, l, h, 5, c) + caixa(px + 5, 146 - h + 16, l - 10, 7, 3, '#fff6e0')
    s += bola(190, 104, 42, '#d99a1c') + bola(190, 104, 33, '#fffdf5') + '<path d="M190 78L199 104H181Z" fill="#e5643f"/><path d="M190 130L199 104H181Z" fill="#4a7fe0"/>' + bola(190, 104, 5, TINTA)
    s += '<g transform="translate(300 146)"><path d="M-22 0L0-52M22 0L0-52" stroke="#8a5a2f" stroke-width="8" stroke-linecap="round"/><g transform="translate(0 -58) rotate(-24)"><rect x="-46" y="-15" width="58" height="30" rx="7" fill="#4a7fe0"/><rect x="8" y="-20" width="44" height="40" rx="8" fill="#2d5fc0"/><rect x="-60" y="-10" width="17" height="20" rx="5" fill="#ffb52e"/></g></g>'
    s += '<g transform="translate(382 146)"><path d="M-15-18L-26 0H-9ZM15-18L26 0H9Z" fill="#e5643f"/><path d="M0-84Q24-54 16-6H-16Q-24-54 0-84Z" fill="#fff"/><path d="M0-84Q11-70 15-54H-15Q-11-70 0-84Z" fill="#e5643f"/>' + bola(0, -38, 8, '#4a7fe0') + '</g>'
    return f'<g transform="translate({x} {y})">{s}</g>'


def janela(x, y):
    s = caixa(0, 10, 300, 250, 24, '#b9d3f5') + caixa(0, 0, 300, 250, 24, '#fff') + '<rect x="16" y="16" width="268" height="218" rx="12" fill="#a9e2fb"/>'
    s += bola(226, 74, 28, '#ffcf3f') + '<path d="M46 92a18 18 0 0 1 18-20q13-22 36-8q23-8 30 12q15 1 15 16Z" fill="#fff"/>'
    s += '<path d="M16 168Q92 120 168 162T284 146V222a12 12 0 0 1-12 12H28a12 12 0 0 1-12-12Z" fill="#7dcf8c"/><path d="M16 196Q110 158 194 194T284 184V222a12 12 0 0 1-12 12H28a12 12 0 0 1-12-12Z" fill="#4fb673"/>'
    s += '<path d="M144 16h12v218h-12ZM16 118h268v12H16Z" fill="#fff"/>' + caixa(-14, 246, 328, 20, 9, '#d69a5c')
    return f'<g transform="translate({x} {y})">{s}</g>'


def rodape(y):
    return f'<rect y="{y}" width="1920" height="26" fill="#ffffff"/><rect y="{y + 26}" width="1920" height="7" fill="#c9a277"/>'


def sala():
    s = parede_azul(850) + mapa(500, 86) + estante(1190, 150) + janela(96, 70)
    s += '<rect y="850" width="1920" height="230" fill="#f1cfa0"/>'
    s += traco('M0 922H1920M0 1000H1920', '#e3b984', 5) + traco('M250 852V922M760 852V922M1270 852V922M1760 852V922M480 922V1000M1010 922V1000M1520 922V1000M240 1000V1080M770 1000V1080M1290 1000V1080M1790 1000V1080', '#e3b984', 5)
    A.grava('robo-sala', s + rodape(818), 1920, 1080)


def porta(aberta):
    """A porta do corredor, com a moldura. Aberta, mostra o jardim."""
    s = caixa(0, 0, 268, 452, 20, '#fff') + '<path d="M20 452V32a12 12 0 0 1 12-12H236a12 12 0 0 1 12 12V452Z" fill="#a9e2fb"/>'
    if aberta:
        s += bola(186, 96, 27, '#ffcf3f') + '<path d="M20 300Q90 250 160 292T248 276V452H20Z" fill="#7dcf8c"/><path d="M96 452Q128 372 146 308H172Q172 380 206 452Z" fill="#f6dfae"/>'
        s += bola(66, 296, 34, '#3f9f64') + bola(42, 316, 28, '#4fb673') + bola(232, 300, 28, '#3f9f64')
        s += '<path d="M20 20H34L82 52V472L34 452H20Z" fill="#1f8f84"/><path d="M44 74L70 88V230L44 222Z" fill="#c9f1f4"/>' + bola(70, 292, 8, '#ffcf3f')
    else:
        s += '<path d="M20 452V32a12 12 0 0 1 12-12H236a12 12 0 0 1 12 12V452Z" fill="#27a899"/>'
        s += caixa(62, 62, 144, 142, 16, '#1c8579') + caixa(72, 72, 124, 122, 10, '#c9f1f4') + traco('M94 160L154 90M130 170L176 116', '#ffffff', 11, 'opacity=".8"')
        s += caixa(62, 252, 144, 160, 14, '#1f9286') + caixa(74, 264, 120, 136, 10, '#27a899') + bola(222, 262, 14, '#e2a417') + bola(222, 259, 14, '#ffcf3f')
    return s


def corredor():
    chao = 604
    s = parede_azul(chao) + f'<rect y="404" width="1920" height="{chao - 404}" fill="#bfd9fa"/><rect y="394" width="1920" height="14" fill="#ffffff"/>'
    # O mural dos desenhos e os ganchos com as mochilas ficam atrás da professora e no começo do caminho.
    s += '<g transform="translate(0 -36)">' + caixa(462, 82, 440, 208, 18, '#a9c6ee') + caixa(462, 70, 440, 208, 18, '#c98a4d') + caixa(478, 86, 408, 176, 8, '#f8dca4')
    for x, y, g, fundo, figura in [
        (502, 114, -3, '#fff', '<path d="M18 92L54 34L90 92Z" fill="#6cc484"/>' + bola(86, 30, 12, '#ffcf3f')),
        (630, 108, 2, '#e9f6ff', '<path d="M54 22Q76 50 68 86H40Q32 50 54 22Z" fill="#fff" stroke="#4a7fe0" stroke-width="5"/>' + bola(54, 56, 9, '#e5643f')),
        (754, 116, -2, '#fff', bola(54, 60, 28, '#ffb52e') + bola(44, 56, 4, TINTA) + bola(64, 56, 4, TINTA) + traco('M43 70Q54 80 65 70', TINTA, 5)),
    ]:
        s += f'<g transform="translate({x} {y}) rotate({g})">{caixa(0, 0, 108, 124, 8, fundo)}{figura}{bola(54, 6, 7, "#e5643f")}</g>'
    s += '</g>'
    # O bebedouro pinga: é dele que vem a poça.
    s += '<g transform="translate(1116 326)">' + caixa(-6, 8, 168, 168, 18, '#8fb0dc') + caixa(-6, 0, 168, 168, 18, '#f4f8ff') + caixa(8, 22, 140, 38, 14, '#b9cbe6') + caixa(20, 30, 116, 20, 10, '#7fa3d8')
    s += traco('M112 24V2Q112-14 94-14', '#7d93b5', 11) + caixa(52, 88, 52, 34, 10, '#4a7fe0') + '</g>'
    # A gota que escapa.
    s += '<path d="M1160 504q15 21 0 32q-16-11 0-32Z" fill="#54b9ee"/><path d="M1160 552q11 16 0 24q-12-8 0-24Z" fill="#54b9ee"/>'
    s += f'<rect y="{chao}" width="1920" height="{1080 - chao}" fill="#f7ead2"/>' + rodape(chao - 14)
    for j, (y, h) in enumerate([*LINHAS, (942, 190)]):
        for i in range(-2, 5):
            x = 520 + LADO * i
            cor = ('#fff6e4', '#f5e0bb')[(i + j) % 2]
            s += f'<rect x="{x + 4}" y="{y + 4}" width="{LADO - 8}" height="{h - 8}" rx="16" fill="{cor}"/>'
    A.grava('robo-porta-fechada', porta(False), 268, 452)
    A.grava('robo-corredor', s, 1920, 1080)
    A.grava('robo-porta-aberta', porta(True), 268, 474)
    poca = '<path d="M30 74C-6 42 62 24 116 32C160 4 268 4 306 26C372 10 452 30 436 62C460 92 392 118 330 106C286 128 190 124 152 108C102 122 32 108 30 74Z" fill="#54b9ee"/>'
    poca += '<path d="M62 70C50 52 96 44 130 50C172 26 262 28 296 44C348 36 404 44 402 62C408 82 360 92 318 86C270 102 196 98 160 88C118 98 70 90 62 70Z" fill="#8bd5f8"/>'
    poca += traco('M120 66Q150 56 184 62M262 74Q300 82 336 70', '#e4f7ff', 8)
    A.grava('robo-poca', poca, 460, 126)


def setas():
    for nome, graus in (('direita', 0), ('cima', -90), ('baixo', 90)):
        d = 'M10 34H58V12L100 50L58 88V66H10Z'
        s = f'<g transform="rotate({graus} 55 50)"><path d="{d}" fill="#1b56f5" stroke="#fff" stroke-width="9" stroke-linejoin="round"/></g>'
        A.grava(f'robo-seta-{nome}', s, 110, 100)


def juntar(no, m=''):
    """Os grupos que só mudam de lugar passam a posição para os desenhos de dentro: o projeto tem teto de objetos."""
    saida = []
    for f in list(no):
        t = ' '.join(x for x in (m, f.get('transform', '')) if x)
        if f.tag == 'g' and not set(f.attrib) - {'transform', 'id'}:
            saida += juntar(f, t)
        else:
            if t and not f.tag.endswith('defs'):
                f.set('transform', t)
            saida.append(f)
    return saida


def dede():
    """A figura que anda no corredor. É separada do avatar que reage: os nomes internos mudam para um não mexer no outro."""
    for nome, d in (('parado', None), ('passo-1', 1), ('passo-2', -1)):
        s = dentro(f'../flat-2d/prototipos/{DEDE}')
        s = re.sub(r'<title.*?</desc>', '', s, flags=re.S).replace(f'{DEDE}-', f'dede-{nome}-')
        if d:
            braco = lambda lado, graus: re.compile(rf'(data-part="braco-{lado}".*?rotate\()(-?[\d.]+)(\))')
            for lado, graus in (('e', 10 + 20 * d + 8), ('d', -10 + 20 * d - 8)):
                s = braco(lado, graus).sub(lambda m, g=graus: f'{m.group(1)}{g}{m.group(3)}', s, 1)
            s = s.replace('translate(210.0 430)', f'translate(210 {430 - 13 * (d > 0)}) rotate({7 if d > 0 else 3})')
            s = s.replace('translate(270.0 430)', f'translate(270 {430 - 13 * (d < 0)}) rotate({-7 if d < 0 else -3})')
        raiz = ET.fromstring('<svg>' + s + '</svg>')
        for grupo in raiz.iter():
            for filho in list(grupo):
                if filho.get('data-viseme', 'rest') != 'rest' or 'display:none' in filho.get('style', '').replace(' ', ''):
                    grupo.remove(filho)
            for chave in [c for c in grupo.attrib if c.startswith('data-')]:
                del grupo.attrib[chave]
        A.grava(f'robo-dede-{nome}', ''.join(ET.tostring(g, encoding='unicode') for g in juntar(raiz)), 480, 760)


def contorno(nome, w, h, raio):
    """Contorno de um alvo da tela. O desenho começa 14 px antes do alvo."""
    A.grava(f'robo-foco-{nome}', caixa(6, 6, w + 16, h + 16, raio, 'none', '#fff', 10) + caixa(6, 6, w + 16, h + 16, raio, 'none', LARANJA, 6), w + 28, h + 28)


def contornos():
    m = json.loads(MEDIDAS.read_text(encoding='utf8'))['o-robo-explorador']
    for nome, medida, raio in [('verificar', 'botao-verificar', 24), ('enviar', 'botao-enviar', 22),
                               ('confirmar', 'botao-confirmar', 22), ('gaveta', 'escolhida-quando', 22), ('seta', 'campo-seta-setas-1', 24),
                               ('numero', 'campo-casas-setas-1', 24), ('numero-largo', 'campo-casas-casas-quatro-2', 24), ('casas', 'item-casas-2-3', 24), ('item', 'item-setas-1-2-cima', 24)]:
        _, _, w, h = m['o-robo-explorador-' + medida]
        contorno(nome, round(w, 2), round(h, 2), raio)
    k = m['cena'][2]
    contorno('casa', round(A.CASA[0] * k, 2), round(A.CASA[1] * k, 2), 14)
    # Uma casa contada: cabe inteira no quadrado, para a vizinha não encostar.
    w, h = (round(v * k, 2) for v in A.CASA)
    A.grava('robo-casa-contada', f'<rect x="6" y="6" width="{w - 12}" height="{h - 12}" rx="10" fill="{LARANJA}" fill-opacity=".38" stroke="#fff" stroke-width="5"/>'
            f'<rect x="6" y="6" width="{w - 12}" height="{h - 12}" rx="10" fill="none" stroke="{LARANJA}" stroke-width="3"/>', w, h)
    # As casas livres de cada fileira, para a criança escolher: robô, cachorro e foguete já ocupam as deles.
    for lin in range(4):
        d = ''.join(f'M{A.n(col * w + 16)} 6h{A.n(w - 32)}a10 10 0 0 1 10 10v{A.n(h - 32)}a10 10 0 0 1 -10 10h{A.n(32 - w)}a10 10 0 0 1 -10 -10v{A.n(32 - h)}a10 10 0 0 1 10 -10z'
                    for col in range(6) if (col, lin) not in ((0, 2), (2, 2), (3, 2)))
        A.grava(f'robo-casas-livres-{lin}', f'<path d="{d}" fill="{LARANJA}" fill-opacity=".38" stroke="#fff" stroke-width="5"/><path d="{d}" fill="none" stroke="{LARANJA}" stroke-width="3"/>',
                round(w * 6, 2), h)
    numeros(w)
    contorno('pular', 162, 76, 24)
    # A pergunta do envio e a caixinha dela, num contorno só.
    px, py, *_ = m['o-robo-explorador-pergunta-do-envio']
    cx, cy, cw, ch = m['o-robo-explorador-caixa-do-envio']
    contorno('pergunta', round(cx + cw - px, 2), round(cy + ch - py, 2), 22)
    # A lista de ordens inteira, com um bloco aceso por vez.
    for i, bloco in enumerate(['bloco-chega-1-sz-cv-andar', 'bloco-chega-2-sz-cv-andar', 'bloco-chega-4-sz-cv-som', 'bloco-um-0-sz-frame-cv-comecar', 'bloco-perto-2-sz-cv-andar']):
        _, _, w, h = m['o-robo-explorador-' + bloco]
        contorno(['ordem', 'ordem-larga', 'ordem-som', 'ordem-comecar', 'ordem-tres'][i], round(w, 2), round(h - 14, 2), 26)


def numeros(w):
    """A contagem em voz alta: o número fica logo acima da casa, e o robô não o cobre quando chega."""
    for i in range(1, 5):
        desenho, largura, _, tam = A.curvas(str(i), 'Baloo', 800, tam=36)
        raio = 21
        cy = 24
        A.grava(f'robo-numero-{i}', f'<circle cx="{A.n(w / 2)}" cy="{cy}" r="{raio}" fill="{TINTA}" stroke="#fff" stroke-width="3"/>'
                f'<path transform="translate({A.n(w / 2 - largura / 2)} {A.n(cy + tam * .33)})" d="{desenho}" fill="#fff"/>', w, 48)


def mesa():
    # A borda da tela da criança e a sombra atrás da janela do envio.
    A.grava('robo-moldura', caixa(0, 0, 1406, 1005, 44, '#0f1a33') + caixa(6, 6, 1394, 993, 38, '#2b3a66') + caixa(14, 14, 1378, 977, 30, '#0f1a33'), 1406, 1005)
    A.grava('robo-escurecer', '<rect width="1366" height="965" fill="#0f1a33" opacity=".55"/>', 1366, 965)


def mao():
    """A mão que toca na tela, vista pelas costas: o indicador esticado e só o alto dos outros três dedos, atrás dele.

    A ponta do indicador fica em A.DEDO, como na mão do Faísca. Não desenhe os dedos dobrados inteiros sobre a palma:
    eles parecem dobrados para fora.
    """
    pele, risco = '#ffbc90', '#c9693f'
    forma = ('M37 196V37A25 25 0 0 1 87 37V113A22 22 0 0 1 131 113V134A22 22 0 0 1 175 134V153A22 22 0 0 1 219 153V226'
             'C219 262 210 286 192 316H76C70 288 46 263 30 243L-14 187C-28 168 0 142 18 162Z')
    s = '<g transform="translate(8 6) rotate(-14 62 24)">'
    s += f'<path d="{forma}" transform="translate(0 9)" fill="{risco}" stroke="{risco}" stroke-width="7" stroke-linejoin="round"/>'
    s += '<path d="M78 322H194L214 434H63Z" fill="#3f7bea"/>'
    s += f'<path d="{forma}" fill="{pele}" stroke="{risco}" stroke-width="7" stroke-linejoin="round"/>'
    s += caixa(58, 300, 154, 44, 14, '#5b95ff')
    # O vão entre os dedos: um risco curto que nasce entre as pontas e some na mão.
    s += traco('M87 113V168M131 134V178M175 153V188', risco, 7)
    s += '<path d="M47 38A15 17 0 0 1 77 38V50A15 9 0 0 1 47 50Z" fill="#ffe3cf"/></g>'
    A.grava('mao', s, 330, 430)


def gerar():
    A.PREFIXO = 'explorador-cv-'
    mao()
    mesa()
    parede()
    sala()
    corredor()
    setas()
    dede()
    contornos()


if __name__ == '__main__':
    gerar()
