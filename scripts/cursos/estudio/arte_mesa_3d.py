"""A mesa 3D do jogo e a mesa de brinquedos do Meu jogo na mesa 3D.

A mesa do jogo usa as medidas do palco de verdade, na tela de 1280 × 800: TOPO é o canto de cima do chão em casas,
COLUNA e LINHA são o passo de uma casa. O `arte_cena_viva.py` chama este arquivo no fim.
"""
from pathlib import Path
import re

from arte_cena_viva import SAIDA, grava, n
from arte_oi_gato import dentro

A = 'faisca-cv-meu-jogo-na-mesa-3d-'
TOPO, COLUNA, LINHA = (957.9, 308.4), (41.17, 20), (-41.5, 20.1)
# O gato e a estrela saem dos modelos 3D da mesa, desenhados por `packages/studio/arte/cena-viva-mesa/desenhar.sh`.
MODELOS = Path(__file__).resolve().parents[3] / 'packages/studio/arte/cena-viva-mesa/desenhos'
POSES = ('gato', 'gato-anda-1', 'gato-anda-2', 'gato-anda-3', 'gato-pula-1', 'gato-pula-2', 'gato-pula-3', 'gato-feliz', 'estrela')
FIGURA = .388                 # tamanho do desenho em pé na casa: 58,2 pontos da tela por casa, 150 no desenho
PE = (120, 188)               # o ponto do desenho que fica no meio da casa
AO_LADO = 23                  # quem divide a casa fica um de cada lado do meio
JANELA = (719, 235, 561, 299)  # a parte do palco que a mesa ocupa
CARTAO, ZOOM = (403, 146), 1.9  # onde fica o canto TOPO no jogo pronto e o aumento
CLARO, ESCURO = '#88c874', '#82c46e'


def casa(col, lin):
    """O meio da casa (coluna, linha), a partir de 0."""
    return tuple(TOPO[i] + COLUNA[i] * (col + .5) + LINHA[i] * (lin + .5) for i in (0, 1))


def canto(u, v, desce=0):
    return f'{n(COLUNA[0] * u + LINHA[0] * v)} {n(COLUNA[1] * u + LINHA[1] * v + desce)}'


def losango(u, v, lado=1, folga=0):
    a, b = folga, lado - folga
    return f'M{canto(u + a, v + a)}L{canto(u + b, v + a)}L{canto(u + b, v + b)}L{canto(u + a, v + b)}Z'


def tabuleiro():
    """O chão em casas com a borda. O canto de cima fica em (0, 0)."""
    g = .1
    s = f'<path d="M{canto(-g, 4 + g, 1)}L{canto(6 + g, 4 + g, 1)}L{canto(6 + g, 4 + g, 15)}L{canto(-g, 4 + g, 15)}Z" fill="#48883b"/>'
    s += f'<path d="M{canto(6 + g, -g, 1)}L{canto(6 + g, 4 + g, 1)}L{canto(6 + g, 4 + g, 15)}L{canto(6 + g, -g, 15)}Z" fill="#3b7230"/>'
    s += f'<path d="M{canto(-g, 4 + g, 5)}L{canto(6 + g, 4 + g, 5)}L{canto(6 + g, -g, 5)}L{canto(6, 0, 0)}L{canto(0, 4, 0)}Z" fill="#4f9541"/>'
    s += f'<path d="M{canto(0, 4)}L{canto(6, 4)}L{canto(6, 4, 5)}L{canto(0, 4, 5)}Z" fill="#79b666"/><path d="M{canto(6, 0)}L{canto(6, 4)}L{canto(6, 4, 5)}L{canto(6, 0, 5)}Z" fill="#649854"/>'
    s += f'<path d="M{canto(0, 0)}L{canto(6, 0)}L{canto(6, 4)}L{canto(0, 4)}Z" fill="{CLARO}"/>'
    s += f'<path d="{"".join(losango(c, l) for c in range(6) for l in range(4) if (c + l) % 2)}" fill="{ESCURO}"/>'
    grade = ''.join(f'M{canto(c, 0)}L{canto(c, 4)}' for c in range(7)) + ''.join(f'M{canto(0, l)}L{canto(6, l)}' for l in range(5))
    return s + f'<path d="{grade}" fill="none" stroke="#ffffff" stroke-width="1" stroke-dasharray="4 3" opacity=".62"/>'


def palco():
    x, y, w, h = JANELA
    grava('cenario-mesa-do-jogo', f'<rect width="{w}" height="{h}" fill="#1b2547"/><g transform="translate({n(TOPO[0] - x)} {n(TOPO[1] - y)})">{tabuleiro()}</g>', w, h)
    for nome in POSES:
        svg = (MODELOS / f'{nome}.svg').read_text(encoding='utf8')
        grava(f'mesa-{nome}', re.sub(r'^<svg[^>]*>|</svg>\s*$', '', svg.strip()), 240, 240)
    for nome, forca in (('', 1), ('-antigo', .55)):
        grava(f'mesa-passo{nome}', f'<g opacity="{forca}"><ellipse cx="11" cy="6" rx="9.4" ry="4.6" fill="#f3f8ef" stroke="#3b5a38" stroke-width="1.3"/></g>', 22, 12)
    grava('mesa-sombra-pulo', '<ellipse cx="17" cy="8" rx="16" ry="7" fill="#0f1a33" opacity=".45"/>', 34, 16)
    # Quem está agindo ganha a roda amarela e o balão com o desenho do bloco.
    icones = dict(
        andar='<path d="M8 24h28"/><path d="M28 14l10 10-10 10"/>',
        pular='<path d="M24 34V8"/><path d="M14 18l10-10 10 10"/><path d="M8 42h32"/>',
        palma='<path d="M14 30l10-16a3 3 0 0 1 5 3l-4 8 8-12a3 3 0 0 1 5 3l-8 13c-3 5-9 7-14 5z"/><path d="M8 14l4 3M12 8l2 5M20 6v5" stroke-width="3"/>',
        sino='<path d="M14 34V22a10 10 0 0 1 20 0v12l4 4H10z"/><path d="M21 42a3 3 0 0 0 6 0"/>')
    roda = ''.join(f'<circle cx="50" cy="86" r="34" fill="none" stroke="#ffd34d" stroke-width="{w}" opacity="{o}"/>' for w, o in ((14, .1), (8, .2), (2.9, 1)))
    for nome, desenho in icones.items():
        s = roda + '<circle cx="50" cy="35" r="14.3" fill="#1b2540"/><path d="M45 47L50 55L55 47Z" fill="#1b2540"/>'
        s += f'<g transform="translate(40.5 25.5) scale(.396)" fill="none" stroke="#ffffff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round">{desenho}</g>'
        grava(f'mesa-agindo-{nome}', s, 100, 130)
    # A Carinha muda o próprio rosto do gato: a roda aparece sem balão.
    grava('mesa-agindo-cara', roda, 100, 130)
    # A casa contada: o losango do chão e o número na ponta de baixo.
    for q, numero in ((1, 'M-1.6-3.2L.7-4.8V4.8'), (2, 'M-2.7-2.4C-2.2-5.6 2.9-5.6 2.7-2.1C2.6 .1-.6 2-2.8 4.6H3')):
        s = f'<g transform="translate(44 4)"><path d="{losango(0, 0, 1, .05)}" fill="#ffd34d" fill-opacity=".45" stroke="#ffc02e" stroke-width="2.6" stroke-linejoin="round"/></g>'
        s += f'<circle cx="44" cy="44" r="9" fill="#ffffff" stroke="#ffac0a" stroke-width="2"/><path d="{numero}" transform="translate(44 44)" fill="none" stroke="#1b2547" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
        grava(f'mesa-casa-{q}', s, 88, 56)
    # A seta do bloco, deitada no chão: do gato para o lado da estrela.
    grava('mesa-seta', '<g transform="translate(8 8)"><path d="M0 0L58 28.2" stroke="#ffffff" stroke-width="10" stroke-linecap="round"/><path d="M46 38L66 32L56 14" fill="none" stroke="#ffffff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/><path d="M0 0L64 31" stroke="#1d5fe0" stroke-width="5.4" stroke-linecap="round"/><path d="M46 38L66 32L56 14" fill="none" stroke="#1d5fe0" stroke-width="5.4" stroke-linecap="round" stroke-linejoin="round"/></g>', 84, 56)


def jogo_pronto():
    """O jogo que a criança vê embaixo do vídeo, com a mesa 3D."""
    pronto = dentro('faisca-cv-jogo-pronto')
    fim = pronto.rindex('<g transform="translate(')
    x, y = CARTAO
    s = pronto[:fim].replace('fill="#22305d"', 'fill="#1b2547"')
    grava('mesa-pronto', s + f'<g transform="translate({x} {y}) scale({ZOOM})">{tabuleiro()}</g></g>', 960, 600)


def no_cartao(col, lin):
    """O meio da casa dentro do cartão do jogo pronto."""
    return tuple(CARTAO[i] + ZOOM * (casa(col, lin)[i] - TOPO[i]) for i in (0, 1))


def editor():
    contorno = lambda nome, w, h: grava(f'mesa-{nome}', f'<rect x="7" y="7" width="{w}" height="{h}" rx="16" fill="none" stroke="#ffffff" stroke-width="12"/><rect x="7" y="7" width="{w}" height="{h}" rx="16" fill="none" stroke="#ffac0a" stroke-width="7"/>', w + 14, h + 14)
    contorno('grupo-comecar', 362, 164)
    contorno('grupo-encostar', 418, 226)
    contorno('grupo-tocar', 286, 150)
    # O bloco escolhido ganha a linha amarela do editor.
    svg = dentro(A + 'bloco-06-pular')
    forma = re.search(r'<clipPath id="[^"]+"><path d="([^"]+)"', svg)[1]
    grava('mesa-pular-escolhido', svg + f'<g transform="translate(1 1)"><path d="{forma}" fill="none" stroke="#ffd21f" stroke-width="4"/></g>', 140.19, 75)
    # Depois da Carinha, a mesa sobe e o Começar passa um pouco por baixo da barra de cima.
    grava('mesa-comecar-cortado', f'<defs><clipPath id="barra"><rect y="15" width="277" height="65"/></clipPath></defs><g clip-path="url(#barra)">{dentro(A + "bloco-00-comecar")}</g>', 276.4, 80)
    # O bloco Som depois de trocar a palma pelo sino.
    som = dentro(A + 'bloco-04-som')
    palma = re.findall(r'<path d="M(?:14 30l|8 14l)[^>]*/>', som)
    assert len(palma) == 2
    sino = ''.join(re.sub(r' d="[^"]+"', f' d="{d}"', palma[0]) for d in ('M14 34V22a10 10 0 0 1 20 0v12l4 4H10z', 'M21 42a3 3 0 0 0 6 0'))
    grava('mesa-som-sino', som.replace(palma[0], sino).replace(palma[1], ''), 216.99, 84)
    # O menu das casas quando o bloco ainda está no 1.
    menu = dentro(A + 'menu-casas')
    um, dois = '<rect x="159" y="278" width="100" height="88" rx="18" fill="#ffffff"/>', '<rect x="269" y="278" width="100" height="88" rx="18" fill="#f2f6ff"/>'
    assert um in menu and dois in menu
    grava('mesa-menu-casas', menu.replace(um, um.replace('#ffffff', '#f2f6ff')).replace(dois, dois.replace('#f2f6ff', '#ffffff')), 568, 116)


def brinquedos():
    """A mesa de brinquedos vista um pouco de cima, a bola sem sombra para poder rolar e a marca do lugar dela."""
    s = '<path d="M150 938V1080H214V938ZM1706 938V1080H1770V938Z" fill="#a9653c"/><path d="M150 938H214V990H150ZM1706 938H1770V990H1706Z" fill="#8f5230"/>'
    s += '<path d="M40 884H1880V934Q1880 962 1852 962H68Q40 962 40 934Z" fill="#c67f4e"/>'
    s += '<path d="M176 668H1744Q1762 668 1770 684L1876 868Q1888 898 1852 898H68Q32 898 44 868L150 684Q158 668 176 668Z" fill="#ffd19a"/>'
    s += '<path d="M176 668H1744Q1762 668 1770 684L1776 694H144L150 684Q158 668 176 668Z" fill="#ffe0b8"/>'
    s += '<path d="M300 742H560M1290 726H1500M640 868H980M1420 846H1690M190 830H330" stroke="#f3b878" stroke-width="7" stroke-linecap="round" fill="none"/>'
    grava('mesa-de-brinquedos', s, 1920, 1080)
    grava('mesa-contato', '<ellipse cx="100" cy="16" rx="98" ry="15" fill="#b9713f" opacity=".42"/>', 200, 32)
    bola = re.sub(r'<ellipse[^>]*/>', '', dentro('faisca-cv-estrela-bola'), count=1)
    # A origem fica no meio da bola: é em torno dela que a arte gira.
    grava('mesa-bola', f'<g transform="translate(-100 -100)">{bola}</g>', 200, 200)
    # O ursinho, o livro e o copo do acervo, com a sombra feita na mesa.
    grava('mesa-ursinho', dentro('faisca-ursinho'), 200, 200)
    grava('mesa-livro', dentro('livro-fechado'), 370, 151)
    grava('mesa-copo', re.sub(r'<ellipse[^>]*#c[^>]*/>', '', dentro('faisca-ordem-copo'), count=1), 270, 330)
    grava('mesa-lugar', '<ellipse cx="110" cy="26" rx="102" ry="20" fill="#ffffff" fill-opacity=".45" stroke="#d1803f" stroke-width="6" stroke-dasharray="17 13" stroke-linecap="round"/>', 220, 52)


def andar_tres():
    """O Andar com 3 casas, como no jogo pronto: a largura cresce do 1 para o 2 o mesmo tanto que do 2 para o 3."""
    base = SAIDA / 'faisca-cv-meu-jogo-na-mesa-3d-bloco-01-andar.svg'
    um, dois, menu = (base.with_name(base.name.replace('bloco-01-andar', n)).read_text('utf8') for n in ('um-andar', 'bloco-01-andar', 'menu-casas'))
    algarismo = r'<path transform="translate\(1\.8 36\.22\)" d="[^"]*"'
    casa = '<rect x="48" y="17"'
    a = re.sub(algarismo, '@', um)
    b = re.sub(algarismo, '@', re.sub(casa + '[^>]*/>', '', dois))
    num = r'-?\d*\.?\d+'
    na, nb = re.findall(num, a), re.findall(num, b)
    assert len(na) == len(nb) and re.sub(num, '', a) == re.sub(num, '', b)
    fila = iter(f'{2 * float(y) - float(x):.4f}'.rstrip('0').rstrip('.') if x != y else y for x, y in zip(na, nb))
    s = re.sub(num, lambda _: next(fila), b)
    s = s.replace('@', re.findall(algarismo, menu)[2])
    primeira = re.search('<rect x="30" y="17"[^>]*/>', s)[0]
    s = s.replace(primeira, primeira + ''.join(primeira.replace('x="30"', f'x="{x}"') for x in (48, 66)))
    (SAIDA / 'faisca-cv-mesa-andar-tres.svg').write_text(s, 'utf8', newline='\n')


def gerar():
    andar_tres()
    palco()
    jogo_pronto()
    editor()
    brinquedos()


if __name__ == '__main__':
    gerar()
