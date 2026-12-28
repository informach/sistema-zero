"""Meu jogo de explorador. Desenhos da mesma bola e do mesmo rosto nas três telas."""

import re

import arte_cena_viva as A
from arte_barra_estudio import caixa
from bichinho_pinta import salvar


def interno(nome):
    svg = (A.SAIDA / (nome + ".svg")).read_text(encoding="utf8")
    return re.sub(r"^<svg[^>]*>|</svg>$", "", svg.strip())


def abertura():
    salvar()
    A.PREFIXO = "explorador-cv-pingo-"
    estrela = re.sub(r"<ellipse[^>]*/>", "", interno("faisca-cv-ator-estrela"), count=1)
    cabo = caixa(98, 180, 24, 282, 11, "#eda44d", "#88491f", 5)
    A.grava(
        "placa",
        cabo
        + caixa(9, 13, 202, 201, 24, "#c6e4ef", "#174373", 9)
        + caixa(9, 6, 202, 199, 24, "#fffffa", "#174373", 7)
        + f'<g transform="translate(-6 -2) scale(2.1)">{estrela}</g>',
        220,
        472,
    )
    for i in range(1, 4):
        aro = caixa(9, 14, 820, 244, 68, "#96bbcc", "#153c63", 8) + caixa(
            9, 5, 820, 244, 68, "#fffffc", "#153c63", 7
        )
        for j in range(3):
            aro += f'<circle cx="{156 + 262 * j}" cy="127" r="105" fill="{("#fff1b9" if i > j else "#e6eff9")}"/><g opacity="{1 if i > j else 0.19}" transform="translate({40 + 262 * j} 14) scale(2.12)">{estrela}</g>'
        A.grava(f"pontos-{i}", aro, 840, 268)
    A.grava(
        "pingo",
        '<ellipse cx="55" cy="102" rx="46" ry="10" fill="#0f1a33" opacity=".22"/><g transform="translate(-7 -9) scale(.486)">'
        + interno("explorador-cv-pinta-normal")
        + "</g>",
        110,
        114,
    )
    A.grava(
        "feliz",
        '<ellipse cx="55" cy="102" rx="46" ry="10" fill="#0f1a33" opacity=".22"/><g transform="translate(-7 -9) scale(.486)">'
        + interno("explorador-cv-pinta-feliz")
        + "</g>",
        110,
        114,
    )
    A.grava(
        "folha",
        caixa(15, 21, 352, 395, 22, "#94cbea", "#143451", 10)
        + caixa(8, 8, 352, 395, 22, "white", "#143451", 9)
        + '<path d="M63 283L232 114L272 154L102 323L49 337Z" fill="#ffac31" stroke="#153c63" stroke-width="7" stroke-linejoin="round"/><path d="M63 283L102 323L49 337Z" fill="#ffdabe" stroke="#153c63" stroke-width="7"/><path d="M49 337L58 313L73 330Z" fill="#153c63"/><path d="M214 132L241 105Q255 91 268 104L281 118Q295 132 281 146L254 173Z" fill="#ff8296" stroke="#153c63" stroke-width="7"/>',
        380,
        430,
    )


def oficina():
    import json
    from pathlib import Path

    from agrupar_tracos import reduzir
    from json_editorial import salvar_json

    raiz = Path(__file__).resolve().parents[3]
    dados = json.loads(
        (raiz / ".cache/estudio-aulas/pinta-explorador.json").read_text(encoding="utf8")
    )
    medidas = dados["medidas"]
    medidas.update(
        {
            "ferramentas": [22, 174, 104, 461],
            "cores": [1043, 207, 296, 109],
            "figura": [259, 237, 207, 195],
        }
    )
    salvar_json(Path(__file__).with_name("pinta-explorador-medidas.json"), medidas)

    def antes(d, nome):
        return next(i for i, q in enumerate(d) if q.get("texto") == nome)

    def tinta(d):
        return "".join(A.pecinha(q) for q in d)

    def escrever(nome, svg, w=1366, h=965):
        A.grava(nome, svg, w, h)
        f = A.SAIDA / (A.PREFIXO + nome + ".svg")
        f.write_text(reduzir(f.read_text(encoding="utf8")), encoding="utf8")

    for n, c in dados["imagens"].items():
        d = c["d"]
        if n == "envio":
            escrever(n, tinta(d))
            continue
        if n in ("redonda", "estilos", "teste"):
            j = antes(d, "Tamanho")
            i = next(i for i, q in enumerate(d) if q.get("tracejada"))
            if n == "estilos":
                escrever(
                    "rosto",
                    '<g transform="translate(-256 -230)">' + tinta(d[i:j]) + "</g>",
                    215,
                    217,
                )
                escrever(
                    "final",
                    '<g transform="translate(-407 -382) scale(1.63)">'
                    + tinta(d[i + 1 : j])
                    + "</g>",
                    370,
                    345,
                )
                d = d[:i] + d[j:]
            if n == "teste":
                escrever(
                    "sorriso",
                    '<g transform="translate(-256 -265)">' + tinta(d[i:j]) + "</g>",
                    215,
                    217,
                )
                continue
            escrever(n, tinta(d))
            continue
        if n == "base":
            # Não congelar o estado transitório do salvamento nem a dica da primeira ferramenta.
            i = antes(d, "Guardando") - 5
            j = antes(d, "Desenhe")
            k = next(r for r in range(j, len(d)) if d[r].get("texto") == "Ouvir")
            escrever(n, tinta(d[:i] + d[i + 6 : j - 3] + d[k + 1 :]))
        elif n in ("maior", "formas", "contorno"):
            # Só o painel que mudou. O restante é compartilhado para manter o ediSVG leve.
            i = next(i for i, q in enumerate(d) if q.get("texto") == "Lápis")
            i = (
                max(
                    a
                    for a in range(i)
                    if d[a]["t"] == "caixa"
                    and d[a]["w"] > 92
                    and d[a]["x"] < 30
                    and d[a]["y"] > 169
                )
                - 2
            )
            fim = next(i for i, q in enumerate(d) if q.get("x") == 1023)
            if n == "maior":
                fim = next(
                    i for i, q in enumerate(d) if q["t"] == "ellipse" and q["m"][0] > 3
                )
            escrever(
                n,
                '<rect x="17" y="162" width="115" height="660" fill="white"/><rect x="137" y="162" width="886" height="681" fill="#e9eef6"/>'
                + tinta(d[i:fim]),
            )
        else:
            i = antes(d, "Cores")
            j = antes(d, "Partes")
            escrever(
                "amarelo",
                '<rect x="1035" y="205" width="300" height="122" fill="white"/>'
                + tinta(d[i + 1 : j]),
            )
            escrever("tinta", tinta([q for q in d if q["t"] == "ellipse"]))
            escrever(
                "prontinho",
                tinta(
                    [
                        d[
                            next(
                                i
                                for i, q in enumerate(d)
                                if q["t"] == "ellipse" and q["m"][0] > 5
                            )
                        ]
                    ]
                ),
            )
    for i in range(6):
        r = round(74.24 * 1.2**i, 1)
        caixa_selecao = f'<rect x="30" y="30" width="{2 * r}" height="{2 * r}" stroke="#00beed" stroke-width="2" stroke-dasharray="5 4" fill="none"/>'
        for x in [30, r + 30, 2 * r + 30]:
            for y in [30, r + 30, 2 * r + 30]:
                if x != y or x == 30 or x > r + 30:
                    caixa_selecao += f'<rect x="{x - 7}" y="{y - 7}" width="14" height="14" stroke="#00beed" stroke-width="2" fill="white"/>'
        escrever(
            "bola-" + str(i),
            f'<circle cx="{r + 30}" cy="{r + 30}" r="{r}" fill="none" stroke="#1b5cf3" stroke-width="17"/>'
            + caixa_selecao,
            2 * r + 60,
            2 * r + 60,
        )
    escrever("sombra", '<rect width="1366" height="965" fill="#5e6a81"/>')
    for nome, (_, _, w, h) in medidas.items():
        escrever(
            "olhe-" + A.simples(nome),
            caixa(8, 8, w + 16, h + 16, 23, "none", "#172b4d", 12)
            + caixa(8, 8, w + 16, h + 16, 23, "none", "#ffcd39", 7),
            w + 32,
            h + 32,
        )


def blocos():
    from receita_meu_jogo import CURSO, M, posicao
    from receita_meu_jogo import PILHA as SEQ

    A.PREFIXO = "explorador-cv-pingo-"
    for nome, medida in M.items():
        alvo = nome.removeprefix(CURSO)
        if alvo.startswith(
            (
                "pega-dois",
                "pega-tres",
                "pega-extra",
                "campo-",
                "item-heroi-9",
                "item-meta-2",
                "item-casas-1",
                "pos-tres-8-7",
                "pos-tres-8-8",
                "pos-rolada-4",
                "pos-rolada-6",
                "pos-rolada-7",
            )
        ):
            w, h = medida[2:]
            A.grava(
                "bloco-" + alvo,
                caixa(8, 8, w + 16, h + 16, 23, "none", "#172b4d", 12)
                + caixa(8, 8, w + 16, h + 16, 23, "none", "#ffcd39", 7),
                w + 32,
                h + 32,
            )
    for etapa, n in [("tres-7", 8), ("tres-8", 9), ("do-seu-jeito", 9)]:
        for i, arte in enumerate(SEQ[:n]):
            x, y = posicao(etapa, i)
            w, h = M[CURSO + arte][2:]
            if y + h <= 81 or y >= 883 or x + w <= 105 or x >= 762:
                continue
            if x < 105 or y < 81 or x + w > 762 or y + h > 883:
                svg = (A.SAIDA / f"explorador-cv-{CURSO}{arte}.svg").read_text(
                    encoding="utf8"
                )
                dx, dy = min(0, x - 105), min(0, y - 81)
                largura, altura = min(w + dx, 762 - x), min(h + dy, 883 - y)
                corpo = (
                    re.sub(r"^<svg[^>]*>|</svg>$", "", svg)
                    .replace('id="r', 'id="br')
                    .replace("url(#r", "url(#br")
                )
                A.grava(
                    f"recorte-{etapa}-{i}",
                    A.recorte(f'<rect width="{largura}" height="{altura}"/>')
                    + f'<g transform="translate({dx} {dy})">{corpo}</g></g>',
                    largura,
                    altura,
                )


if __name__ == "__main__":
    abertura()
    oficina()
    blocos()
