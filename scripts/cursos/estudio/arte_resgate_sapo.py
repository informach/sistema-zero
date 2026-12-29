"""Cenários e sinais do resgate. As árvores repetem a arte vetorial do palco."""

import json, subprocess, re
import arte_cena_viva as A
from arte_barra_estudio import caixa
from arte_robo_explorador import LARANJA


def cartas():
    # As vinhetas usam as mesmas silhuetas do palco, com o gesto ampliado.
    def interno(nome):
        svg = (A.SAIDA / (nome + ".svg")).read_text(encoding="utf8")
        return re.sub(r"^<svg[^>]*>|</svg>$", "", svg).replace('id="r', 'id="card').replace("url(#r", "url(#card")

    sapo = interno("faisca-cv-ator-sapo")
    robo = interno("faisca-cv-ator-robo")
    mata = interno("explorador-cv-resgate-floresta")
    lagoa = interno("faisca-cv-cenario-lagoa")
    feliz = (
        sapo[: sapo.index('<circle cx="-9"')]
        + """<path d="M-16 -10q6 -13 13 0M11 -10q6 -13 13 0" fill="none" stroke="#152338" stroke-width="3.6" stroke-linecap="round"/><path d="M-7 10Q6 14 21 10C20 29 -5 29 -7 10" fill="#25263e"/><path d="M-1 21Q8 16 16 21Q7 28 -1 21" fill="#ff8997"/></g>"""
    )
    A.grava("sorri", feliz, 110, 114)
    A.grava(
        "brilho",
        '<path d="M11 19l8 6M24 10l5 10M97 15l-6 9M111 30l-11 3" fill="none" stroke="#fff9bd" stroke-width="6" stroke-linecap="round"/>',
        120,
        44,
    )

    def boneco(svg, x, y, s):
        return f'<g transform="translate({x} {y}) scale({s})">{svg}</g>'

    acento = 'stroke="#fff" stroke-width="11" stroke-linecap="round" fill="none"'
    for nome, fundo, acao in [
        (
            "salto",
            mata,
            boneco(sapo, 124, 26, 1.68)
            + f'<path d="M129 123Q67 151 83 223M64 199L83 225L111 203" transform="translate(0 350) scale(1 -1)" {acento}/><ellipse cx="215" cy="256" rx="75" ry="12" fill="#256a4e" opacity=".25"/>',
        ),
        ("passos", lagoa, boneco(robo, 184, 69, 1.75) + f'<path d="M174 164H58M97 126L57 164L97 201" {acento}/>'),
        (
            "chamado",
            lagoa,
            boneco(sapo, 49, 74, 1.72) + boneco(interno("explorador-cv-resgate-coracao"), 232, 42, 0.71),
        ),
        (
            "dupla",
            lagoa,
            boneco(sapo, 51, 79, 1.45)
            + boneco(robo, 213, 79, 1.45)
            + '<path d="M198 65l6 21M227 61l-3 24M253 72l-12 18" fill="none" stroke="#fcac25" stroke-linecap="round" stroke-width="9"/>',
        ),
        ("arvores", mata, ""),
    ]:
        fundo = re.sub("<path [^>]*stroke-dasharray[^>]*/>", "", fundo)
        moldura = '<rect x="9" y="17" width="402" height="294" rx="38" fill="#294579" opacity=".15"/><rect x="9" y="9" width="402" height="294" rx="38" fill="white"/>'
        vista = (
            A.recorte('<rect x="20" y="20" width="380" height="272" rx="30"/>')
            + boneco(fundo, -57, 20, 0.454)
            + acao
            + "</g>"
        )
        A.grava("carta-" + nome, moldura + vista, 420, 320)
    A.grava(
        "escolha",
        '<rect x="7" y="7" width="406" height="298" rx="40" fill="none" stroke="#ffa825" stroke-width="11"/>',
        420,
        320,
    )


def recortes():
    from receita_resgate_sapo import SEQ, M, CURSO, posicao

    for total, parte in [(8, "passo-5"), (11, "do-seu-jeito")]:
        # Recorte só do cabeçalho e rodapé, omitindo todos os ícones da bancada.
        A.grava(f"bordas-{total}", '<path d="M104 0H762V81H104ZM104 883H762V965H104Z" fill="white"/>', 1366, 965)
    for etapa, n in [
        ("do-seu-jeito", 8),
        ("passo-4", 6),
        ("quatro-7", 7),
        ("mata-8", 9),
        ("seis-9", 9),
        ("seis-10", 10),
        ("do-seu-jeito", 11),
        ("rolada", 11),
        ("sete-11", 11),
        ("extra-12", 12),
        ("extra-13", 13),
    ]:
        for i, arte in enumerate(SEQ[:n]):
            x, y = posicao(etapa, i)
            w, h = M[CURSO + arte][2:]
            if y + h <= 81 or y >= 883 or x + w <= 105 or x >= 762:
                continue
            if x < 105 or y < 81 or x + w > 762 or y + h > 883:
                svg = (A.SAIDA / f"explorador-cv-{CURSO}{arte}.svg").read_text(encoding="utf8")
                dx, dy = min(0, x - 105), min(0, y - 81)
                largura, altura = min(w + dx, 762 - x), min(h + dy, 883 - y)
                corpo = re.sub(r"^<svg[^>]*>|</svg>$", "", svg).replace('id="r', 'id="br').replace("url(#r", "url(#br")
                A.grava(
                    f"recorte-{etapa}-{i}",
                    A.recorte(f'<rect width="{largura}" height="{altura}"/>')
                    + f'<g transform="translate({dx} {dy})">{corpo}</g></g>',
                    largura,
                    altura,
                )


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
        ("enc", 464, 90),
        ("muda", 354, 90),
        ("lugar", 405, 90),
        ("pulo", 160, 84),
        ("cara", 233, 94),
        ("dupla", 94, 58),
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
    recortes()
    cartas()
