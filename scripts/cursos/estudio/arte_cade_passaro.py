"""Peças do curso Cadê o pássaro?, além da tela da aula (arte_explorador.py) e da sala (arte_robo_explorador.py).

    python -B scripts/cursos/estudio/arte_cade_passaro.py

As duas plaquinhas do combinado, os contornos dos controles, as ondas do som e o lugar vazio do programa do pássaro.
Escreve art/aulas/estudio/explorador-cv-cade-*.svg.
"""
import json

import arte_cena_viva as A
from arte_barra_estudio import caixa
from arte_explorador import MEDIDAS
from arte_robo_explorador import LARANJA, TINTA, bola, traco

M = json.loads(MEDIDAS.read_text(encoding='utf8'))['cade-o-passaro']
PLACA = (250, 480)              # a plaquinha em pé, com a base no chão
QUADRO = (0, 0, 250, 230)       # a parte em que a mão toca


def placa(figura, cor, sombra):
    s = '<ellipse cx="125" cy="466" rx="92" ry="12" fill="#c99f6b" opacity=".6"/>'
    s += caixa(113, 214, 24, 236, 8, '#c98a4d') + caixa(113, 214, 9, 236, 4, '#e0a566')
    s += caixa(57, 440, 136, 26, 12, '#a96f38') + caixa(57, 436, 136, 22, 11, '#c98a4d')
    s += caixa(0, 8, 250, 222, 34, sombra) + caixa(0, 0, 250, 222, 34, cor) + caixa(14, 14, 222, 194, 24, '#fffaf0')
    return s + figura


def sapato():
    """O tênis vermelho do Dedé, de lado."""
    corpo = 'M58 78Q74 90 92 82Q102 78 106 70Q128 104 166 112Q200 118 202 146V152H52Q46 112 58 78Z'
    s = f'<path d="{corpo}" fill="#e5453a"/><path d="M52 128Q90 142 126 132Q166 122 200 136Q202 142 202 152H52Z" fill="#c23329"/>'
    s += '<path d="M160 152Q160 120 176 114Q202 120 203 152Z" fill="#fff6e6"/>'
    s += '<path d="M46 148H206Q212 148 211 158Q208 174 190 174H62Q46 174 45 158Z" fill="#fff"/><path d="M45 160Q46 174 62 174H190Q206 174 210 162Z" fill="#dccfbd"/>'
    s += traco('M104 96L124 84M118 108L138 96M134 118L152 106', '#fff', 8)
    return s + '<path d="M58 78Q74 90 92 82Q102 78 106 70" fill="none" stroke="#c23329" stroke-width="7" stroke-linecap="round"/>'


def mao_aberta():
    """A mão direita de frente, com os cinco dedos abertos."""
    pele, risco = '#ffbc90', '#c9693f'
    dedos = [('M108 118L88 60', 25), ('M122 112L116 42', 26), ('M137 112L145 46', 25), ('M151 120L171 66', 22), ('M106 146L66 120', 25)]
    palma = '<path d="M96 112Q124 98 158 114Q166 136 156 162Q146 186 124 186Q102 184 96 160Z" '
    s = ''.join(traco(d, risco, e + 9) for d, e in dedos) + palma + f'fill="{risco}" stroke="{risco}" stroke-width="9" stroke-linejoin="round"/>'
    s += ''.join(traco(d, pele, e) for d, e in dedos) + palma + f'fill="{pele}"/>'
    return s + traco('M108 150Q126 136 148 142M112 166Q124 158 134 158', risco, 5)


def contorno(nome, w, h, raio):
    """Contorno de um alvo. O desenho começa 14 px antes dele."""
    A.grava(f'cade-foco-{nome}', caixa(6, 6, w + 16, h + 16, raio, 'none', '#fff', 10) + caixa(6, 6, w + 16, h + 16, raio, 'none', LARANJA, 6), w + 28, h + 28)


def contornos():
    lado = lambda nome: [round(v, 2) for v in M['cade-o-passaro-' + nome][2:]]
    for nome, medida, raio in [('verificar', 'botao-verificar', 24), ('gaveta', 'escolhida-quando', 26), ('personagem', 'personagem-cachorro', 20),
                               ('campo', 'campo-som', 26), ('item', 'item-som-0', 26)]:
        contorno(nome, *lado(medida), raio)
    for nome, medida in [('tocar', 'bloco-um-0-sz-frame-cv-tocar'), ('som', 'bloco-um-1-sz-cv-som'), ('pular', 'bloco-dois-3-sz-cv-pular')]:
        w, h = lado(medida)
        contorno(nome, w, round(h - 12, 2), 22)
    # As figuras do menu do som ganham um contorno só: três juntos se cruzariam.
    (x, y, *_), (xf, _, w, h) = (M[f'cade-o-passaro-item-som-{i}'] for i in (0, 2))
    contorno('sons', round(xf + w - x, 2), h, 26)
    contorno('programa', 316, 168, 26)
    contorno('quem', 92, 66, 26)
    k = M['cena'][2]
    contorno('casa', round(A.CASA[0] * k, 2), round(A.CASA[1] * k, 2), 14)
    contorno('plaquinha', QUADRO[2], QUADRO[3], 44)
    for nome, medida in [('comecar', 'pega-tres-4'), ('aparecer', 'pega-tres-5'), ('sumir', 'bloco-some-5-sz-cv-mostrar'),
                         ('esperar', 'pega-volta-6'), ('cara', 'pega-cara-8'), ('andar', 'pega-extra-9')]:
        w, h = lado(medida)
        contorno(nome, w, round(h - 10, 2), 22)
    for nome in ('campo-espera', 'item-espera-2', 'botao-enviar', 'botao-confirmar', 'pergunta-do-envio'):
        contorno(nome, *lado(nome), 23)
    contorno('bastante', 200, 67, 24)
    contorno('longo', lado('bloco-longo-6-sz-cv-esperar')[0], 84, 22)


def ondas():
    # O som sai para os dois lados do cachorro.
    arcos = lambda x, s: ''.join(traco(f'M{x + s * d} {90 - r}Q{x + s * (d + r * .62)} 90 {x + s * d} {90 + r}', '#c93c76', 11) for d, r in ((0, 22), (22, 42), (44, 62)))
    A.grava('cade-ondas', arcos(206, 1) + arcos(94, -1), 300, 180)


def vaga():
    """O lugar em que o programa do pássaro vai nascer."""
    w, h = 314, 168
    s = f'<rect x="4" y="4" width="{w - 8}" height="{h - 8}" rx="18" fill="#fff" fill-opacity=".55" stroke="#8ba0c4" stroke-width="5" stroke-dasharray="15 12"/>'
    s += '<g transform="translate(157 84)">' + bola(0, 0, 36, '#6aa5ff', 'opacity=".55"') + '<path d="M33-4L54 4L33 13Z" fill="#ffac0a" opacity=".7"/>' + bola(12, -10, 6, TINTA, 'opacity=".7"') + '</g>'
    A.grava('cade-vaga', s, w, h)


def gerar():
    A.PREFIXO = 'explorador-cv-'
    A.grava('cade-plaquinha-sapato', placa(sapato(), '#4a7fe0', '#2d5fc0'), *PLACA)
    A.grava('cade-plaquinha-mao', placa(mao_aberta(), '#ef7fa8', '#cf5a86'), *PLACA)
    contornos()
    ondas()
    vaga()
    # A sombra fica no chão durante o pulo. A ave conserva o desenho do jogo.
    svg = (A.SAIDA / 'faisca-cv-ator-passaro.svg').read_text(encoding='utf8')
    sombra, ave = svg.split('>', 1)[1].split('<g ', 1)
    assert sombra.startswith('<ellipse ')
    A.grava('cade-sombra', sombra, 110, 114)
    corpo = '<g ' + ave.split('</svg>')[0]
    A.grava('cade-ave', corpo, 110, 114)
    # Mesmos traços e coordenadas de faceParts('passaro', 1, 'surpreso') no runtimeFaces2D.
    olhos = ('<g transform="translate(10 -4) scale(1.12)" fill="#101d38">'
             '<path d="M-4 -8Q0 -11 4 -8" stroke="#101d38" stroke-width="2.9" stroke-linecap="round" fill="none"/>'
             '<circle r="5.7" fill="white"/><circle cx=".7" r="3.2"/><circle cx="-.6" cy="-1.4" r="1.2" fill="white"/></g>')
    bico = ('<path d="M23 0L38 5L23 16Z" fill="#ffae16"/>'
            '<path d="M24 5L33 6L24 10" stroke="#101d38" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/>')
    inicio, fim = corpo.index('<path d="M24 0'), corpo.index('<path d="M-22')
    A.grava('cade-susto', corpo[:inicio] + olhos + bico + corpo[fim:], 110, 114)


if __name__ == '__main__':
    gerar()
