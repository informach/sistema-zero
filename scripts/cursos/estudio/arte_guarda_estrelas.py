"""Peças da quadra e do placar de Guarda-estrelas. Mantém a geometria do Estúdio."""

import arte_cena_viva as A
from arte_barra_estudio import caixa
from arte_robo_explorador import LARANJA

PONTA = 'M24 5l5.8 12 13.2 1.9-9.5 9.3 2.2 13.1L24 35l-11.7 6.3 2.2-13.1L5 18.9 18.2 17z'


def gerar():
    A.PREFIXO = 'explorador-cv-guarda-'
    for n, w, h in [
        ('gaveta', 72, 93),
        ('tocar', 312, 84),
        ('mais', 379, 86),
        ('menos', 407, 86),
        ('valor', 74, 67),
        ('placar', 110, 37),
        ('mais-grupo', 378, 170),
        ('menos-grupo', 407, 170),
        ('comecar', 317, 84),
        ('inicio', 362, 86),
        ('juntar', 386, 86),
        ('meta', 93, 67),
        ('som', 248, 86),
        ('fim', 136, 74),
        ('volta', 366, 84),
        ('item', 88, 88),
        ('dois-vazios', 55, 28),
        ('tres', 424, 86),
        ('presente', 381, 86),
        ('novo', 312, 85),
    ]:
        A.grava(
            'foco-' + n,
            caixa(6, 6, w + 16, h + 16, 16, 'none', '#fff', 10)
            + caixa(6, 6, w + 16, h + 16, 16, 'none', LARANJA, 6),
            w + 28,
            h + 28,
        )
    estrela = f'<path d="{PONTA}" fill="#ffc02e" stroke="#ffc02e" stroke-width="3.4" stroke-linejoin="round"/>'
    A.grava('acesa', estrela, 48, 48)
    for nome, trans in [('sobe', ''), ('desce', 'rotate(180 24 195)')]:
        A.grava(
            nome,
            f'<g transform="{trans}" stroke-linejoin="round" stroke-linecap="round"><path d="M24 382V17" stroke="#fff" stroke-width="12"/><path d="M24 382V17" stroke="#2454ef" stroke-width="7" stroke-dasharray="2 15"/><path d="M6 32L24 9L42 32" fill="none" stroke="#2454ef" stroke-width="9"/></g>',
            48,
            390,
        )
    for i, num in enumerate(
        (
            'M12 5C4 5 4 19 12 19S20 5 12 5Z',
            'M8 9L12 5V19M7 19H17',
            'M5 9C5 3 17 3 17 9Q17 12 6 19H18',
            'M6 7C9 3 17 4 17 8Q17 12 11 12C20 11 19 23 6 18',
        )
    ):
        s = '<rect width="112" height="34" fill="white"/>'
        for j in range(3):
            s += f'<path d="{PONTA}" transform="translate({1 + j * 29} 3) scale(.5833)" fill="{"#ffc02e" if j < i else "white"}" stroke="#c98500" stroke-width="3.4" stroke-linejoin="round"/>'
        s += f'<path transform="translate(89 5)" d="{num}" stroke="#0f1a33" fill="none" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round"/>'
        A.grava('pontos-' + str(i), s, 112, 34)
    A.grava(
        'fim',
        ''.join(
            f'<path d="{PONTA}" transform="translate(0 {dy}) scale(3.07)" stroke-linejoin="round" stroke="{cor}" stroke-width="1.8" fill="{cor}"/>'
            for dy, cor in [(6, '#ca9b44'), (0, '#ffc02e')]
        ),
        148,
        154,
    )
    A.grava(
        'bola',
        """<circle cx="47" cy="47" r="43" fill="#e75c20" stroke="#742d32" stroke-width="5"/>
    <circle cx="42" cy="41" r="37" fill="#ff9134"/><path d="M16 19Q49 64 79 75M21 81Q37 43 74 14M5 48Q33 52 47 89M47 5Q58 43 89 43" fill="none" stroke="#833037" stroke-width="4.5"/>
    <path d="M31 16Q20 22 17 31" fill="none" stroke="#ffca71" stroke-width="6" stroke-linecap="round"/>""",
        94,
        94,
    )
    A.grava(
        'tabela',
        """<rect x="173" y="96" width="34" height="545" rx="14" fill="#27457a"/><rect x="122" y="610" width="132" height="34" rx="12" fill="#223f6e"/>
    <rect x="156" y="6" width="69" height="222" rx="18" fill="#9cdbfb" stroke="#254676" stroke-width="11"/><path d="M171 203V98H198V203" stroke="white" stroke-width="7" fill="none"/>
    <path d="M10 192H170L143 310H36Z" fill="#284684" opacity=".3"/><rect x="5" y="182" width="190" height="18" rx="9" fill="#c03c38"/>""",
        260,
        648,
    )
    A.grava(
        'rede',
        """<path d="M12 21L39 129H143L169 21M40 21L119 129M76 21L150 110M113 21L159 76M13 21L83 129M60 129L141 21M32 110L109 21M24 76L76 21M98 129L168 21" stroke="white" stroke-width="5" fill="none" stroke-linejoin="round"/><rect x="3" y="5" width="181" height="17" rx="8" fill="#ff6138" stroke="#972d32" stroke-width="4"/>""",
        190,
        136,
    )
    s = caixa(3, 10, 490, 166, 27, '#142a50') + caixa(3, 3, 490, 166, 27, '#213c74', '#fff', 6)
    for x in (27, 181, 335):
        s += f'<path transform="translate({x} 19) scale(2.8)" d="{PONTA}" fill="#112c5a" stroke="#779bd2" stroke-width="1.6" stroke-dasharray="4 2" stroke-linejoin="round"/>'
    A.grava('mural', s, 496, 181)
    A.grava(
        'papel',
        f'<g transform="scale(2.8)"><path d="{PONTA}" fill="#ffda48" stroke="#ffab23" stroke-width="2" stroke-linejoin="round"/><path d="M24 5V24L5 19 18 17Z" fill="#fff3ac"/><path d="M24 24L43 19 33 28 35.7 41Z" fill="#ffb432"/></g>',
        135,
        135,
    )
    patio = '<rect width="1920" height="1080" fill="#b3e6ff"/><circle cx="166" cy="132" r="80" fill="#fff3ad"/>'
    for x, y in [(330, 185), (1270, 118), (1735, 228)]:
        patio += f'<path transform="translate({x} {y})" d="M0 0a35 35 0 1 1 2-70a55 55 0 0 1 104 6a34 34 0 1 1 31 64" fill="white"/>'
    for x in range(0, 2100, 210):
        patio += f'<circle cx="{x}" cy="{674 - x % 92}" r="136" fill="#6dcba2"/><circle cx="{x + 75}" cy="690" r="95" fill="#4bae90"/>'
    patio += '<path d="M0 735H1920V1080H0" fill="#57a5bf"/><path d="M0 746H1920M100 1080L304 746M1730 1080L1570 746" fill="none" stroke="#e6fbff" stroke-width="11"/><ellipse cx="1465" cy="903" rx="341" ry="126" fill="#faab73" stroke="white" stroke-width="10"/><ellipse cx="488" cy="963" rx="190" ry="34" fill="#367595" opacity=".46"/>'
    A.grava('quadra', patio, 1920, 1080)


if __name__ == '__main__':
    gerar()
