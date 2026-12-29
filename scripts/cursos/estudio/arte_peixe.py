"""Complementos de O peixe vai e volta. Rode depois da captura do Estúdio."""

import re
import arte_cena_viva as A
from arte_barra_estudio import caixa
from arte_robo_explorador import LARANJA


def gerar():
    A.PREFIXO = 'explorador-cv-'
    for nome, w, h in [
        ('comecar', 317, 82),
        ('repetir', 297, 149),
        ('andar', 378, 85),
        ('numero', 97, 67),
        ('dentro', 196, 33),
        ('dupla', 378, 168),
        ('vira', 155, 75),
        ('nota', 303, 85),
        ('sino', 130, 66),
        ('pose', 284, 86),
    ]:
        A.grava(
            'peixe-foco-' + nome,
            caixa(6, 6, w + 16, h + 16, 18, 'none', '#fff', 10)
            + caixa(6, 6, w + 16, h + 16, 18, 'none', LARANJA, 6),
            w + 28,
            h + 28,
        )
    for pose in ('', '-2'):
        peixe = (A.SAIDA / f'faisca-cv-ator-peixe{pose}.svg').read_text(encoding='utf8')
        corpo = re.sub(r'^<svg[^>]*>|</svg>$', '', peixe.strip())
        A.grava('peixe-esquerda' + pose, f'<g transform="translate(110 0) scale(-1 1)">{corpo}</g>', 110, 114)
    s = '<circle cx="56" cy="58" r="53" fill="#26778f"/><circle cx="56" cy="54" r="51" fill="#fff2bd" stroke="#fff" stroke-width="4"/>'
    for x, y, a in [(38, 60, -15), (74, 45, 15)]:
        s += f'<g fill="#2864b8" transform="translate({x} {y}) rotate({a})"><ellipse rx="12" ry="19"/><circle cx="-10" cy="-21" r="3"/><circle cx="-3" cy="-26" r="4"/><circle cx="7" cy="-25" r="5"/></g>'
    A.grava('peixe-passos', s, 112, 112)


if __name__ == '__main__':
    gerar()
