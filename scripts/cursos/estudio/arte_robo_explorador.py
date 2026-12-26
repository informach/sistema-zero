"""Cenários e peças do curso O robô explorador, além da tela da aula (arte_explorador.py).

    python -B scripts/cursos/estudio/arte_robo_explorador.py

A sala do Explorador (azul, com mapa, bússola e luneta), o corredor da escola com duas fileiras de quadrados, a poça, a
mochila, o Dedé dando um passo de cada vez, as setas do chão e os contornos dos botões. Escreve art/aulas/estudio/explorador-cv-robo-*.svg.
"""
import json
import re
import xml.etree.ElementTree as ET

import arte_cena_viva as A
from arte_barra_estudio import caixa
from arte_explorador import MEDIDAS
from arte_oi_gato import dentro

DEDE = 'dede-inventor'
# O piso: duas fileiras de quadrados, uma em cima da outra na tela. A do caminho direto é a de baixo, e a volta é a de cima.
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
    s += '<g transform="translate(1116 326)">' + caixa(-6, 8, 168, 168, 18, '#8fb0dc') + caixa(-6, 0, 168, 168, 18, '#f4f8ff') + caixa(8, 22, 140, 38, 14, '#b9cbe6') + caixa(20, 30, 116, 20, 10, '#7fa3d8')
    s += traco('M112 24V2Q112-14 94-14', '#7d93b5', 11) + caixa(52, 88, 52, 34, 10, '#4a7fe0') + '</g>'
    s += f'<rect y="{chao}" width="1920" height="{1080 - chao}" fill="#f7ead2"/>' + rodape(chao - 14)
    # Só as duas fileiras do caminho, com quatro quadrados cada, como as casas do jogo.
    for j, (y, h) in enumerate(LINHAS):
        for i, coluna in enumerate(COLUNAS):
            x = coluna - LADO // 2
            cor = ('#fff6e4', '#f5e0bb')[(i + j) % 2]
            s += f'<rect x="{x + 4}" y="{y + 4}" width="{LADO - 8}" height="{h - 8}" rx="16" fill="{cor}"/>'
    A.grava('robo-corredor', s, 1920, 1080)


def poca():
    """A garrafa caiu e a água se espalhou: a poça ocupa os dois quadrados do meio da fileira de baixo."""
    s = '<path d="M34 78C-6 46 74 26 138 34C190 6 330 6 376 26C456 12 556 32 540 64C564 94 486 122 410 110C356 132 238 128 190 112C128 126 38 112 34 78Z" fill="#54b9ee"/>'
    s += '<path d="M72 74C58 56 116 48 156 53C206 30 322 32 364 47C430 40 504 46 500 66C508 86 444 96 392 90C332 104 242 101 198 92C146 102 82 94 72 74Z" fill="#8bd5f8"/>'
    s += traco('M152 71Q188 60 230 66M324 78Q370 86 416 74', '#e4f7ff', 8)
    # A garrafa deitada, com a boca virada para a água.
    s += '<g transform="translate(470 6) rotate(9)">' + caixa(0, 9, 132, 50, 18, '#d9731c') + caixa(0, 0, 132, 50, 18, '#ff9a3c') + caixa(10, 8, 96, 11, 6, '#ffc489')
    s += caixa(52, 0, 30, 50, 4, '#fff4d8') + caixa(-22, 11, 24, 28, 7, '#e07f22') + caixa(-34, 8, 15, 34, 6, '#27a899') + '</g>'
    A.grava('robo-poca', s, 606, 134)


def desenho_da_mochila():
    """A mochila em pé, com 150 × 176. A alça fica no alto, e é por ela que o Dedé pega."""
    s = traco('M56 30V18Q56 5 75 5T94 18V30', '#14776c', 10)
    s += caixa(0, 86, 26, 66, 12, '#14776c') + caixa(124, 86, 26, 66, 12, '#14776c') + caixa(0, 80, 26, 64, 12, '#1c8f82') + caixa(124, 80, 26, 64, 12, '#1c8f82')
    s += '<path d="M14 172V68C14 38 40 24 75 24S136 38 136 68V160A16 16 0 0 1 120 176H30A16 16 0 0 1 14 160Z" fill="#1c8579"/>'
    s += '<path d="M14 160V68C14 38 40 24 75 24S136 38 136 68V152A16 16 0 0 1 120 168H30A16 16 0 0 1 14 152Z" fill="#2ab7a6"/>'
    s += traco('M30 82Q30 44 75 44T120 82', '#ffcf3f', 7) + bola(120, 88, 7, '#ffcf3f')
    s += caixa(32, 100, 86, 56, 14, '#1c8f82') + caixa(32, 94, 86, 56, 14, '#5fd3c5') + traco('M44 112H106', '#ffcf3f', 7) + caixa(98, 110, 9, 20, 4, '#ffcf3f')
    s += '<path d="M26 74Q30 42 58 34" fill="none" stroke="#7fe0d4" stroke-width="8" stroke-linecap="round"/>'
    return s


def mochila():
    A.grava('robo-mochila', desenho_da_mochila(), 150, 178)


def setas():
    for nome, graus in (('direita', 0), ('cima', -90), ('baixo', 90)):
        d = 'M10 34H58V12L100 50L58 88V66H10Z'
        s = f'<g transform="rotate({graus} 55 50)"><path d="{d}" fill="#1b56f5" stroke="#fff" stroke-width="9" stroke-linejoin="round"/></g>'
        A.grava(f'robo-seta-{nome}', s, 110, 100)
        A.grava(f'robo-seta-{nome}-apagada', f'<g opacity=".3">{s}</g>', 110, 100)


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
    for nome, d in (('parado', None), ('passo-1', 1), ('passo-2', -1), ('mochila', 0)):
        s = dentro(f'../flat-2d/prototipos/{DEDE}')
        s = re.sub(r'<title.*?</desc>', '', s, flags=re.S).replace(f'{DEDE}-', f'dede-{nome}-')
        if d is not None:
            braco = lambda lado, graus: re.compile(rf'(data-part="braco-{lado}".*?rotate\()(-?[\d.]+)(\))')
            # Na chegada, um braço comemora no alto e o outro segura a mochila.
            for lado, graus in (('e', 10 + 20 * d + 8), ('d', -10 + 20 * d - 8)) if d else (('e', 152), ('d', -16)):
                s = braco(lado, graus).sub(lambda m, g=graus: f'{m.group(1)}{g}{m.group(3)}', s, 1)
        if d:
            s = s.replace('translate(210.0 430)', f'translate(210 {430 - 13 * (d > 0)}) rotate({7 if d > 0 else 3})')
            s = s.replace('translate(270.0 430)', f'translate(270 {430 - 13 * (d < 0)}) rotate({-7 if d < 0 else -3})')
        boca = 'E' if nome == 'mochila' else 'rest'
        if boca == 'E':
            s = f'<g transform="translate(266 420) scale(1.06)">{desenho_da_mochila()}</g>' + s
        raiz = ET.fromstring('<svg>' + s + '</svg>')
        for forma in raiz.iter():
            if forma.get('data-viseme') == boca:
                forma.attrib.pop('style', None)
        for grupo in raiz.iter():
            for filho in list(grupo):
                if filho.get('data-viseme', boca) != boca or 'display:none' in filho.get('style', '').replace(' ', ''):
                    grupo.remove(filho)
            for chave in [c for c in grupo.attrib if c.startswith('data-')]:
                del grupo.attrib[chave]
        A.grava(f'robo-dede-{nome}', ''.join(ET.tostring(g, encoding='unicode') for g in juntar(raiz)), 480, 760)


def contorno(nome, w, h, raio, folga=8, alto=None):
    """Contorno de um alvo da tela. O desenho começa 14 px antes do alvo. `folga`: do alvo até o meio do traço; `alto`: a de cima.
    Com palavra ao lado, a folga é menor: o traço não pode cortar letra de quem está aprendendo a ler."""
    alto = folga if alto is None else alto
    forma = lambda cor, traco: caixa(14 - folga, 14 - alto, w + 2 * folga, h + folga + alto, raio, 'none', cor, traco)
    A.grava(f'robo-foco-{nome}', forma('#fff', 10) + forma(LARANJA, 6), w + 28, h + 28)


def contornos():
    m = json.loads(MEDIDAS.read_text(encoding='utf8'))['o-robo-explorador']
    for nome, medida, raio in [('verificar', 'botao-verificar', 24), ('enviar', 'botao-enviar', 22),
                               ('rodar', 'botao-rodar', 24), ('comeco', 'botao-comeco', 24),
                               ('confirmar', 'botao-confirmar', 22), ('gaveta', 'escolhida-quando', 22), ('seta', 'campo-seta-setas-1', 24),
                               ('palco', 'palco', 30), ('numero', 'campo-casas-setas-1', 24), ('numero-largo', 'campo-casas-casas-quatro-2', 24), ('casas', 'item-casas-2-3', 24), ('item', 'item-setas-1-2-cima', 24)]:
        _, _, w, h = m['o-robo-explorador-' + medida]
        contorno(nome, round(w, 2), round(h, 2), raio, 4 if nome in ('seta', 'numero', 'numero-largo') else 8, 3 if nome == 'gaveta' else None)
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
    # Dentro dos blocos: o robô do Começar e as palmas do Som. No meio da tela, a mesa vazia. No chão do corredor, a seta, a mochila e a poça.
    contorno('figura', 56, 60, 20)
    contorno('quem', 92, 61, 24, 4)
    contorno('mesa', 636, 772, 30)
    contorno('seta-do-chao', 100, 90, 26)
    contorno('mochila', 128, 150, 28)
    contorno('poca', 616, 138, 60)
    # As bolinhas brancas que o palco deixa por onde o robô passou: as medidas são as do jogo de verdade.
    for i in range(1, 7):
        A.grava(f'robo-pegada-{i}', f'<circle cx="16" cy="16" r="13" fill="#fff" fill-opacity="{A.n(.3 + .5 * i / 6)}"/>', 32, 32)
    contorno('pegada', 28, 28, 20)
    # A pergunta do envio e a caixinha dela, num contorno só.
    px, py, *_ = m['o-robo-explorador-pergunta-do-envio']
    cx, cy, cw, ch = m['o-robo-explorador-caixa-do-envio']
    contorno('pergunta', round(cx + cw - px, 2), round(cy + ch - py, 2), 22)
    # A lista de ordens inteira, com um bloco aceso por vez.
    for i, bloco in enumerate(['bloco-chega-1-sz-cv-andar', 'bloco-chega-2-sz-cv-andar', 'bloco-chega-4-sz-cv-som', 'bloco-um-0-sz-frame-cv-comecar', 'bloco-perto-2-sz-cv-andar']):
        _, _, w, h = m['o-robo-explorador-' + bloco]
        contorno(['ordem', 'ordem-larga', 'ordem-som', 'ordem-comecar', 'ordem-tres'][i], round(w, 2), round(h - 14, 2), 26)


def agindo():
    """O halo amarelo e o balão com a seta que o palco põe em cima do robô enquanto ele anda. O meio do halo fica em (72, 134)."""
    for nome, graus in (('direita', 0), ('cima', -90), ('baixo', 90)):
        s = '<circle cx="72" cy="134" r="66" fill="none" stroke="#ffd34d" stroke-width="12" opacity=".3"/><circle cx="72" cy="134" r="62" fill="none" stroke="#ffd34d" stroke-width="6"/>'
        s += '<path d="M42 36A30 30 0 1 1 82 64.3L72 78L62 64.3A30 30 0 0 1 42 36Z" fill="#1b2540"/>'
        s += f'<g transform="rotate({graus} 72 36)">{traco("M58 36H86M75 25L86 36L75 47", "#fff", 5)}</g>'
        A.grava(f'robo-agindo-{nome}', s, 144, 206)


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
    # A `robo-mao` é a mesma, com o braço comprido: nos planos abertos ele chega até a beirada do quadro.
    for nome, manga, largura, altura in (('mao', 'L214 434H63Z', 330, 430), ('robo-mao', 'L240 1200H32Z', 535, 1180)):
        s = '<g transform="translate(8 6) rotate(-14 62 24)">'
        s += f'<path d="{forma}" transform="translate(0 9)" fill="{risco}" stroke="{risco}" stroke-width="7" stroke-linejoin="round"/>'
        s += f'<path d="M78 322H194{manga}" fill="#3f7bea"/>'
        s += f'<path d="{forma}" fill="{pele}" stroke="{risco}" stroke-width="7" stroke-linejoin="round"/>'
        s += caixa(58, 300, 154, 44, 14, '#5b95ff')
        # O vão entre os dedos: um risco curto que nasce entre as pontas e some na mão.
        s += traco('M87 113V168M131 134V178M175 153V188', risco, 7)
        s += '<path d="M47 38A15 17 0 0 1 77 38V50A15 9 0 0 1 47 50Z" fill="#ffe3cf"/></g>'
        A.grava(nome, s, largura, altura)


def gerar():
    A.PREFIXO = 'explorador-cv-'
    mao()
    mesa()
    parede()
    sala()
    corredor()
    poca()
    mochila()
    setas()
    dede()
    contornos()
    agindo()


if __name__ == '__main__':
    gerar()
