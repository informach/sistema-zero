"""Cenários e sinais do resgate. As árvores repetem a arte vetorial do palco."""

import json, subprocess, re
import arte_cena_viva as A
from arte_barra_estudio import caixa
from arte_robo_explorador import LARANJA


def gerar():
    A.PREFIXO = "explorador-cv-resgate-"
    for nome, w, h in [
        ("envia", 277, 94),
        ("recebe", 405, 94),
        ("ate", 261, 90),
        ("alvo", 116, 98),
        ("item", 88, 88),
        ("campo", 92, 67),
        ("som", 248, 94),
        ("tocar", 312, 90),
        ("sinal", 154, 44),
    ]:
        A.grava(
            "foco-" + nome,
            caixa(6, 6, w + 16, h + 16, 16, "none", "#fff", 10) + caixa(6, 6, w + 16, h + 16, 16, "none", LARANJA, 6),
            w + 28,
            h + 28,
        )
    codigo = "import{cenaReadyArt as a}from'./packages/core/src/cena-art/index.ts';console.log(JSON.stringify(a('pronta:floresta').svg))"
    arvore = json.loads(subprocess.check_output(["bun", "-e", codigo], cwd=A.RAIZ, encoding="utf8"))
    grade = "".join(f"M{A.n(i * 1180 / 6)} 0V600" for i in range(1, 6)) + "".join(
        f"M0 {i * 150}H1180" for i in range(1, 4)
    )
    A.grava(
        "floresta",
        A.recorte('<rect width="1180" height="600" rx="14"/>')
        + re.sub(r"^<svg[^>]*>|</svg>$", "", arvore)
        + f'<path d="{grade}" stroke="white" fill="none" stroke-width="3" stroke-dasharray="11 11" opacity=".45"/></g>',
        1180,
        600,
    )
    raios = "".join(
        f'<path d="M110 32V48" transform="rotate({a} 110 110)" stroke="#f69022" stroke-linecap="round" stroke-width="11"/>'
        for a in range(0, 360, 45)
    )
    sol = raios + '<circle cx="110" cy="110" r="46" fill="#ffce38" stroke="#f69022" stroke-width="7"/>'
    coracao = '<path d="M110 180L46 115C-6 56 74 10 110 66C146 10 226 56 174 115Z" fill="#ff7bac" stroke="#b93765" stroke-width="7" stroke-linejoin="round"/><path d="M54 86Q54 65 76 64" fill="none" stroke="#ffd6e3" stroke-width="10" stroke-linecap="round"/>'
    for nome, forma in [("sol", sol), ("coracao", coracao)]:
        A.grava(
            nome,
            caixa(9, 13, 202, 201, 24, "#c6e4ef", "#174373", 9)
            + caixa(9, 6, 202, 199, 24, "#fffffa", "#174373", 7)
            + forma,
            220,
            220,
        )
        cabo = caixa(98, 180, 24, 282, 11, "#eda44d", "#88491f", 5)
        A.grava(
            "placa-" + nome,
            cabo
            + caixa(9, 13, 202, 201, 24, "#c6e4ef", "#174373", 9)
            + caixa(9, 6, 202, 199, 24, "#fffffa", "#174373", 7)
            + forma,
            220,
            472,
        )
    A.grava(
        "aro",
        '<ellipse cx="206" cy="48" rx="196" ry="36" fill="#fff4ca" stroke="#c46318" stroke-width="16"/><ellipse cx="206" cy="45" rx="196" ry="36" fill="none" stroke="#ffbc38" stroke-width="10"/>',
        412,
        99,
    )
    bandeiras = "".join(
        f'<path d="M{x} 24h110l-55 82z" fill="{cor}"/>'
        for x, cor in zip(range(0, 1920, 120), ["#ffbb28", "#fc627e", "#25beaa", "#6270ea"] * 4)
    )
    A.grava(
        "patio",
        f"""<rect width="1920" height="1080" fill="#bfe8fc"/>
    <path d="M0 470Q300 170 650 460Q1060 135 1490 453Q1700 240 1920 380V780H0Z" fill="#93dab2"/>
    <path d="M0 581Q350 434 724 611T1400 569T1920 530V846H0Z" fill="#4bb481"/>
    <path d="M0 778H1920V1080H0Z" fill="#ffda96"/>
    <path d="M0 841H1920M0 1012H1920M550 780L418 1080M1370 780L1502 1080" stroke="#f4be70" stroke-width="6"/>
    <path d="M0 22H1920" stroke="#327789" stroke-width="8"/>{bandeiras}
    <path d="M42 248Q35 203 95 204Q128 115 203 190Q270 161 281 248ZM1430 334Q1436 265 1513 280Q1554 179 1641 265Q1712 246 1725 334Z" fill="#fff"/>""",
        1920,
        1080,
    )


if __name__ == "__main__":
    gerar()
