"""Estação da Mata. Cada cena se prende às palavras do roteiro, com a família no rig oficial."""

import hashlib
import json
import sys
from pathlib import Path

from vetores_aula import box as b
from vetores_aula import dot as d
from vetores_aula import group, label, piece
from vetores_aula import line as l
from vetores_aula import path as p

ROOT = Path(__file__).resolve().parents[3]
COURSE = "computacao-construtor"
DEST = ROOT / "art/aulas/receitas" / COURSE
DEST.mkdir(exist_ok=True, parents=True)
clips = json.loads((ROOT / f"art/aulas/direcao/{COURSE}.json").read_text(encoding="utf8"))["clipes"]
H, Z, D, B = "helena", "zappy", "dede-crianca", "debinha-crianca"
K, W, M, T, G, A, R, U, C, F, L = (
    "#172e46",
    "#ffffff",
    "#c5f4da",
    "#16836f",
    "#ffca48",
    "#f18432",
    "#d94b47",
    "#2853bc",
    "#cde9ff",
    "#fffae9",
    "#8dcf65",
)


def g(s, x, y, k=1):
    return group(s, f"translate({x} {y}) scale({k})")


def rect(x, y, w, h, c, r=20, line=0):
    return (b(x - line, y - line, w + 2 * line, h + 2 * line, r + line, K) if line else "") + b(
        x, y, w, h, r, c
    )


def dot(x, y, r, c, k=0):
    return (d(x, y, r + k, K) if k else "") + d(x, y, r, c)


def txt(s, x, y, size=53, c=K, w=920):
    return label(str(s), x, y, size, c, w)


def tag(s, x, y, w, col=U, fc=W, size=48):
    return b(x - w / 2, y - 45, w, 85, 25, col) + txt(s, x, y + 13, size, fc, w - 24)


def outline(path, col, sw=6):
    return p(path, col) + l(path, K, sw)


def arr(x, y, k=1, ang=0, c=A):
    return g(group(outline("M-54 -10H5V-34L55 0L5 34V10H-54Z", c, 4), f"rotate({ang})"), x, y, k)


def mark(x, y, ok=True, k=1):
    return g(
        dot(0, 0, 38, T if ok else R, 4)
        + l("M-19 0L-5 15L20 -14" if ok else "M-14 -14L14 14M-14 14L14 -14", W, 9),
        x,
        y,
        k,
    )


def tree(x, y, k=1):
    return g(
        b(-12, 0, 24, 117, 6, "#945230")
        + d(-32, -6, 47, T)
        + d(27, -4, 44, T)
        + d(-6, -50, 53, "#48b978")
        + d(-11, -74, 28, L)
        + l("M0 105V-24M0 50L33 16M0 22L-26 2", "#955532", 10),
        x,
        y,
        k,
    )


def sun(x, y, k=1):
    return g(
        "".join(group(l("M0 -75V-97", A, 9), f"rotate({i * 30})") for i in range(12)) + d(0, 0, 58, G),
        x,
        y,
        k,
    )


def sky(x, y, k=1):
    return g(
        b(-100, -6, 200, 45, 22, W) + d(-42, -13, 36, W) + d(13, -22, 51, W) + d(60, 2, 28, W), x, y, k
    )


def bird(x, y, k=1, c=U):
    return g(
        l("M-18 40V63H-6M10 40V63H22", K, 7)
        + outline("M-47 -5Q-68 10 -94 -13L-70 33L-35 39Z", T)
        + dot(0, 0, 51, c, 5)
        + dot(14, 14, 30, F)
        + dot(17, -29, 36, c, 5)
        + dot(31, -34, 13, W)
        + d(34, -34, 7, K)
        + outline("M50 -35Q93 -44 87 -10L50 -16Z", G, 4)
        + outline("M7 -4Q-19 45 -67 12Q-40 -28 7 -4Z", T, 4)
        + l("M-26 15L-44 17", M, 6),
        x,
        y,
        k,
    )


def bino(x, y, k=1):
    return g(
        rect(-84, -18, 168, 35, K, 10)
        + dot(0, -22, 22, A, 4)
        + "".join(
            g(
                rect(-27, -81, 54, 59, K, 12)
                + outline("M-31 -53L-53 20H53L31 -53Z", T)
                + dot(0, 26, 54, K)
                + d(0, 26, 41, C)
                + d(0, 26, 29, U)
                + d(-9, 14, 9, W),
                i,
                0,
            )
            for i in [-58, 58]
        ),
        x,
        y,
        k,
    )


def mapart(x, y, k=1):
    return g(
        rect(0, 0, 310, 235, L, 16, 6)
        + p("M20 0Q76 66 43 111T130 235H207Q94 177 113 112T83 0Z", "#74cafe")
        + tree(203, 65, 0.49)
        + tree(263, 124, 0.37)
        + l("M24 187Q105 200 142 127T230 115", F, 14)
        + outline("M194 86A37 37 0 1 1 266 86Q257 111 230 135Q204 113 194 86Z", R)
        + d(230, 78, 14, W),
        x,
        y,
        k,
    )


def house(x, y, k=1):
    return g(
        rect(-96, -40, 192, 136, "#f6b756", 6, 6)
        + outline("M-128 -34L0 -121L128 -34V-17H-128Z", "#dd6542")
        + rect(-22, 16, 44, 80, T, 4, 4)
        + d(11, 60, 4, G)
        + "".join(rect(z, -1, 38, 45, C, 4, 5) + l(f"M{z + 19} 0v44", K, 3) for z in [-79, 41]),
        x,
        y,
        k,
    )


def bg():
    a = b(0, 0, 1920, 1080, 0, "#c4edff") + sun(1700, 128, 1.25) + sky(415, 83, 1.1) + sky(1280, 136, 0.8)
    a += p("M0 470Q300 110 650 440T1430 386T2020 360V900H0Z", "#79cfa6")
    a += p("M0 535Q240 340 620 540T1440 515T1940 500V980H0Z", "#59b889")
    a += "".join(
        tree(x, 485 + (i % 3) * 62, 2.5 + i % 2)
        for i, x in enumerate([-36, 300, 575, 940, 1200, 1570, 1924])
    )
    a += b(0, 734, 1920, 346, 0, "#ade08b") + b(0, 819, 1920, 280, 0, "#d0e9ab")
    a += "".join(d(i * 180 + 50, 739, 94 if i % 2 else 67, "#77c164") for i in range(12))
    a += (
        b(0, 856, 1920, 230, 0, "#f9dda3") + l("M0 858H1920", "#e7bc76", 9) + l("M0 995H1920", "#efcc92", 6)
    )
    for x in [32, 1883]:
        for i in [-1, 0, 1]:
            a += g(
                group(
                    p("M0 0Q-116 -105 0 -219Q67 -154 0 0Z", T if i else "#46a65d")
                    + l("M0 0L-6 -133", M, 5),
                    f"rotate({i * 46})",
                ),
                x,
                894,
            )
    piece("mata-base", a)


def at(f, dt=0):
    return {"fala": f, "offset": dt}


def span(de, ate):
    return {k: v for k, v in [("de", de), ("ate", ate)] if v != None}


def pos(i, x, y, k, de=None, ate=None):
    return dict(id=i, x=x, y=y, escala=k, **span(de, ate))


def time(t):
    if isinstance(t, int):
        anc = cl["planos"][t]["ancora"]
        occurrence = cl["planos"][t].get("ocorrencia")
        if t and any(
            z.get("pausaS") and z["ancora"] == cl["planos"][t - 1]["ancora"] for z in cl["eventos"]
        ):
            return dict(at(anc, 0.24), vez=occurrence) if occurrence else at(anc, 0.24)
        return dict(at(anc), vez=occurrence) if occurrence else anc
    if isinstance(t, tuple):
        return at(cl["planos"][t[0]]["ancora"] if isinstance(t[0], int) else t[0], t[1])
    return t


def start(n, part, opening=None):
    global r, cl, key
    cl = clips[2 * n + part - 3]
    key = f"mata-{n:02}-{part}"
    r = {
        "versao": 1,
        "cenario": "mata-base",
        "esperaViva": True,
        "atores": [pos(H, 217, 154, 1.12)],
        "pecas": [],
        "camera": [],
        "gestos": [],
        "situacoes": [],
        "dialogos": [],
        "som": {"ambiente": "jardim", "volume": 0.21, "efeitos": []},
    }
    for who in cl["elenco"]:
        if who == H:
            continue
        if who == Z:
            r["atores"].append(pos(Z, 1560, 64, 0.58, time(opening)))
        else:
            r["atores"].append(
                pos(
                    who,
                    1722 if Z in cl["elenco"] else 1673,
                    420 if Z in cl["elenco"] else 299,
                    0.84 if Z in cl["elenco"] else 0.98,
                    time(opening),
                )
            )
    for e in cl["eventos"]:
        if e.get("pose") == "falando":
            who, f = e["alvo"], e["ancora"]
            name = "fala-" + hashlib.sha256((who + "\n" + f).encode()).hexdigest()[:24]
            r["dialogos"].append({"ator": who, "fala": f, "tomada": name})
    if opening:
        r["camera"].append(
            {
                "alvo": H,
                "plano": "medio-da-professora",
                "zoom": 2.08,
                "centroX": 960,
                "centroY": 307,
                "entradaS": 0,
                "saidaS": 0,
                "ate": time(opening),
                "compor": [{"ids": [H], "dx": 743, "dy": -66, "escala": 1}],
            }
        )
        gesture(None, "aceno", 1.5)


def gesture(t, pose, seconds=1.3, who=H, **kw):
    r["gestos"].append(dict(ator=who, em=time(t) if t != None else 0.42, pose=pose, segundos=seconds, **kw))


def sound(t, e="madeira", v=0.13):
    r["som"]["efeitos"].append({"em": time(t), "efeito": e, "volume": v})


def layer(svg, start, end=None, x=0, y=0, w=1000, h=700, k=1, moves=(), **kw):
    name = key + "-" + str(len(r["pecas"]))
    piece(name, svg, w, h)
    obj = dict(arte=name, **pos(name, x + 460, y + 173, k, time(start), time(end)), **kw)
    if moves:
        obj["mover"] = [
            {"em": time(t), "x": 460 + a, "y": 173 + c, "duracao": dur, "arco": arc}
            for t, a, c, dur, arc in moves
        ]
    r["pecas"].append(obj)
    return name


def stage(svg, start, end=None, title=None, **kw):
    a = rect(6, 10, 988, 685, "#1d5352", 42) + rect(6, 4, 988, 669, F, 42, 5)
    if title:
        a += tag(title, 500, 74, 810, K, W, 54)
    return layer(a + svg, start, end, entrada="fixa", seca=True, **kw)


def zoom(name, t, until, z=1.58, x=960, y=523, kind="detalhe"):
    r["camera"].append(
        dict(
            alvo=name,
            plano=kind,
            zoom=z,
            centroX=x,
            centroY=y,
            entradaS=0,
            saidaS=0,
            **span(time(t), time(until)),
            compor=[{"ids": [a["id"] for a in r["atores"]], "ocultar": True, "firme": True}],
        )
    )


def finish():
    if D in cl["elenco"] and B in cl["elenco"]:
        who = (
            next(x["ator"] for x in r["dialogos"] if x["ator"] in [B, D])
            if any(x["ator"] in [B, D] for x in r["dialogos"])
            else D
        )
        for a in r["atores"]:
            if a["id"] in [B, D]:
                a.update(
                    x=1613 if a["id"] == who else 1806,
                    y=412 if a["id"] == who else 493,
                    escala=0.68 if a["id"] == who else 0.59,
                )
    for e in cl["eventos"]:
        if e.get("pausaS") and not any(j["em"] == e["ancora"] and j["ator"] == H for j in r["gestos"]):
            gesture(e["ancora"], "cara-curiosa", 1.4)
    r["situacoes"] = [{"acao": cl["titulo"], "ilustracao": r["pecas"][0]["id"]}]
    (DEST / (cl["clipe"] + ".json")).write_text(
        json.dumps(r, ensure_ascii=False, indent=2) + "\n", encoding="utf8"
    )


def grid(cols=4, rows=3, x=230, y=173, w=173, h=142):
    return (
        "".join(txt(i + 1, x + (i + 0.5) * w, y - 14, 55) for i in range(cols))
        + "".join(txt(chr(65 + i), x - 54, y + (i + 0.5) * h + 19, 55) for i in range(rows))
        + "".join(
            rect(x + i * w, y + j * h, w - 12, h - 12, C, 13, 4)
            + b(x + 14 + i * w, y + 15 + j * h, 41, 8, 3, U)
            + d(x + w - 34 + i * w, y + h * 0.5, 7, K)
            for i in range(cols)
            for j in range(rows)
        )
    )


def halo(x, y, w, h, c=A):
    return l(f"M{x} {y}h{w}v{h}h-{w}Z", c, 10)


def robot(x, y, k=1):
    return g(
        l("M0 -56V-94", K, 8)
        + dot(0, -94, 12, G, 5)
        + rect(-65, -62, 130, 106, T, 26, 6)
        + rect(-54, -49, 108, 62, K)
        + d(-24, -21, 9, M)
        + d(24, -21, 9, M)
        + l("M-15 28H15", W, 6)
        + rect(-36, 50, 72, 38, G, 8, 5),
        x,
        y,
        k,
    )


def lesson1():
    start(1, 1, 1)
    layer(tree(177, 374, 1.9) + house(500, 373, 2) + tree(839, 375, 1.9) + bird(550, 142, 0.86), 1, 2)
    stage(rect(174, 65, 652, 550, K, 48) + mapart(221, 107, 1.8) + b(420, 563, 160, 15, 7, W), 2, 3)
    layer(bird(446, 283, 2) + bird(714, 371, 1.32), 3, 4)
    sound(3, "passarinho", 0.12)
    stage(
        mapart(71, 215, 0.79)
        + robot(499, 303, 1.17)
        + rect(707, 209, 163, 185, M, 14, 6)
        + l("M792 210L832 140", K, 8)
        + d(788, 271, 33, U)
        + l("M736 348H838", T, 16),
        4,
        7,
        "Estação da Mata",
    )
    gesture(1, "apresentar")
    gesture(6, "bracos-abertos", 1)
    a = stage(grid(), 7, 12)
    layer(halo(119, 170, 96, 423, T), 8, 9, seca=True)
    layer(halo(227, 93, 686, 70, U), 9, 10, seca=True)
    layer(tag("Matriz", 510, 65, 294, U), 10, 11)
    layer(halo(217, 302, 704, 151, A), 11, 12)
    layer(halo(391, 165, 175, 424, T), "até a coluna 2", 12)
    zoom(a, 8, 10, 1.51)
    zoom(a, 11, 12, 1.52)
    stage(
        "".join(
            rect(221 + i * 151, 242 + j * 112, 117, 84, G if i == 1 and j == 1 else R, 21, 5)
            + b(228 + i * 151, 290 + j * 112, 103, 19, 8, F)
            for i in range(4)
            for j in range(3)
        )
        + tag("B2", 450, 169, 143),
        12,
        "A Debinha guardou",
        "Cinema",
    )
    a = stage(grid(), "A Debinha guardou", 15)
    layer(tag("C3", 500, 66, 140, K), "A Debinha guardou", 15)
    layer(bino(655, 518, 0.64) + halo(568, 445, 174, 141, T), 14, 15, seca=True)
    zoom(a, 13, 15, 1.49)
    sound((14, 0.18))
    stage(grid() + tag("B2", 495, 64, 170), 15)
    layer(halo(120, 170, 92, 414, T) + halo(225, 97, 684, 66, U), 16, seca=True)
    gesture(15, "pensar", 1.6)
    gesture(16, "apresentar")
    finish()
    start(1, 2)
    r["tratamentoVoz"] = {
        "sha256": "ebfb21bbd2109b9ca34d2f9a5fb001f9ec14b71fef102ef21a6a91e0781b45e4",
        "tempos": [[0, 0], [34.37, 34.37], [35.1, 34.77], [35.11, 34.93], [35.15, 35.13], [35.35, 35.35]],
    }
    layer(bino(500, 310, 3), None, 1)

    def ficha(name, st, col):
        return bino(203, 337, 1.14) + "".join(
            txt(u, 450, 165 + i * 160, 43, K, 185) + tag(v, 740, 152 + i * 160, 352, c, W, 47)
            for i, (u, v, c) in enumerate([("Código", name, U), ("Lugar", "C3", U), ("Situação", st, col)])
        )

    a = stage(ficha("BI-4", "Disponível", T), 1, 7)
    zoom(a, 2, 4, 1.52)
    layer(halo(547, 98, 384, 103, G), 2, 3)
    layer(halo(550, 260, 380, 266, A), 3, 4)
    gesture(1, "apresentar")
    gesture(5, "bracos-abertos", 1.2, D)
    a = stage(ficha("BI-4", "Emprestado", A), 7, 9)
    sound((7, 0.2))
    zoom(a, 7, 8, 1.48)
    layer(halo(547, 98, 384, 103, R) + txt("?", 211, 194, 85, R), 8, 9)
    gesture(8, "pensar", 1.8)
    stage(
        mapart(79, 218, 1.24) + arr(508, 357) + house(741, 302, 1.04) + tag("Situação?", 740, 520, 303), 9
    )
    gesture(9, "apresentar")
    finish()


def van(x, y, k):
    return g(
        rect(0, 22, 640, 254, G, 47, 8)
        + rect(466, 109, 264, 168, A, 36, 7)
        + "".join(
            rect(i * 144 + 33, 58, 111, 101, C, 18, 5) + l(f"M{i * 144 + 51} 124l36 -42", W, 11)
            for i in range(4)
        )
        + "".join(dot(i, 262, 59, K) + d(i, 262, 29, W) + d(i, 262, 13, U) for i in (126, 598))
        + d(701, 185, 14, F),
        x,
        y,
        k,
    )


def note(x, y, k, col):
    return g(
        dot(0, 0, 48, col, 4) + l("M-12 14V-24L21 -32V8", W, 8) + d(-20, 19, 12, W) + d(13, 12, 12, W),
        x,
        y,
        k,
    )


def lesson2():
    start(2, 1)
    layer(van(0, 0, 0.87), None, 1, 35, 192, 700, 340, moves=[(0.85, 280, 192, 2.3, 5)])
    a = stage("".join(txt(i + 1, 142, 214 + 124 * i, 58) for i in range(4)), 1, None, "Na viagem")
    colors = [U, T, R, "#8545aa", A]
    for i, title in enumerate(["Rio", "Lua", "Sol", "Mar", "Mata"]):
        svg = rect(6, 6, 610, 94, colors[i], 23) + note(71, 53, 0.7, K) + txt(title, 330, 72, 52, W)
        begin = (2, 0.49 * i) if i < 4 else 10
        moves = (
            []
            if i in [0, 4]
            else [(5, 228, 141 + 124 * (i - 1), 0.63, 0), ((10, 0.08), 228, 141 + 124 * i, 0.62, 0)]
        )
        layer(
            svg,
            begin,
            5 if not i else None,
            228,
            141 + 124 * (i % 4),
            630,
            110,
            moves=moves,
            entrada="fixa",
        )
    gesture(3, "cara-preocupada", 2, D)
    gesture(4, "apresentar", 1.4, D)
    gesture(8, "bracos-abertos", 1.2, B)
    layer(arr(877, 318, 1.05, 180), 7, 8)
    zoom(a, 5, 8, 1.48)
    gesture(1, "apresentar")
    sound(5)
    sound((10, 0.4))
    finish()
    start(2, 2)

    def node(x, y, animal):
        a = tree(x, y, 0.86) + dot(x, y - 11, 89, W, 5)
        if animal == 0:
            return a + bird(x, y, 0.71)
        if animal == 1:
            return (
                a
                + dot(x, y, 58, "#945630", 5)
                + "".join(dot(x + i, y - 10, 27, F, 4) + d(x + i, y - 10, 10, K) for i in (-27, 27))
                + p(f"M{x - 9} {y + 16}h18l-9 15Z", G)
            )
        return (
            a
            + dot(x - 61, y, 25, A, 5)
            + dot(x + 61, y, 25, A, 5)
            + dot(x, y, 66, "#81492b", 5)
            + d(x, y + 13, 51, "#fbd190")
            + d(x - 21, y, 8, K)
            + d(x + 21, y, 8, K)
            + l(f"M{x - 14} {y + 26}q14 16 28 0", K, 5)
        )

    def bridge(a, b, x, y, c="#ad6733"):
        s = f"M{a} {b}L{x} {y}"
        return (
            l(s, K, 42)
            + l(s, c, 33)
            + "".join(dot(a + (x - a) * i / 12, b + (y - b) * i / 12, 6, F) for i in range(12))
        )

    nodes = node(236, 232, 0) + node(656, 232, 1) + node(453, 507, 2)
    net = bridge(236, 232, 453, 507)
    a = stage(net + bridge(453, 507, 656, 232) + nodes, None, 8, "Grafo")
    layer(arr(442, 210, 1), 4, 5)
    layer(mark(442, 210, False), 5, 6)
    gesture(3, "apresentar", 1.2, B)
    zoom(a, 6, 8, 1.53)
    layer(
        dot(40, 40, 28, G, 7),
        7,
        8,
        196,
        192,
        85,
        85,
        moves=[((7, 0.34), 413, 467, 0.69, 0), ((7, 1.12), 616, 192, 0.7, 0)],
    )
    stage(net + nodes, 8, 10, "E agora?")
    layer(mark(566, 370, False), 8, 10)
    gesture(8, "cara-surpresa", 1.6, B)
    stage(
        rect(123, 216, 220, 324, U, 66, 7)
        + rect(147, 345, 173, 149, C, 28, 5)
        + b(163, 370, 137, 11, 4, K)
        + mapart(486, 201, 1.25),
        10,
        None,
        "Mochila e trilhas",
    )
    gesture(10, "apresentar")
    finish()


def chair(x, y, k, c=U):
    return g(
        l("M-46 43V100M46 43V100M-38 42V72M38 42V72", K, 12)
        + rect(-56, -69, 112, 105, c, 15, 6)
        + rect(-68, 17, 136, 46, G, 14, 6)
        + l("M-31 -46H23", C, 8),
        x,
        y,
        k,
    )


def patch(x, y, k):
    return g(
        rect(0, 0, 850, 410, "#92563b", 60, 6)
        + "".join(
            g(
                l("M0 0V74", L, 11)
                + p("M0 30Q-84 31 -77 -37Q-21 -44 0 30M0 47Q85 40 84 -24Q20 -23 0 47Z", M),
                165 + 260 * i,
                86 + 174 * j,
            )
            for j in range(2)
            for i in range(3)
        ),
        x,
        y,
        k,
    )


def lesson3():
    start(3, 1)
    layer(chair(469, 268, 2.4) + note(733, 140, 0.85, T) + note(790, 295, 0.94, R), None, 1)
    a = stage("", 1, 8, "Fileiras")
    for j in range(3):
        for i in range(4):
            layer(
                chair(70, 68, 0.72, U if not j else T),
                (1, i * 0.65) if not j else (2, (j - 1) * 1.77 + i * 0.42),
                8,
                161 + 180 * i,
                114 + 164 * j,
                142,
                150,
                entrada="crescer",
            )
    layer(halo(131, 109, 728, 163, G), 3, 4)
    layer(arr(57, 56, 1, 90), 4, 5, 40, 180, 120, 120, moves=[((4, 0.3), 40, 389, 0.8, 0)])
    layer(tag("3 × 4 = 12", 500, 608, 419, T), 6, 7)
    zoom(a, 3, 5, 1.54)
    gesture(1, "apresentar", 1.6, D)
    gesture(7, "pensar")
    stage(
        "".join(chair(308 + i * 185, 103 + j * 132, 0.63, T) for j in range(4) for i in range(3))
        + tag("4 × 3 = 12", 500, 609, 411),
        8,
    )
    finish()
    start(3, 2)
    desk = rect(733, 260, 185, 151, K, 20) + "".join(
        b(751 + i * 26, 284, 12, 102, 5, W) + b(745 + i * 26, 302 + 19 * (i % 3), 25, 22, 6, R)
        for i in range(6)
    )
    seats = "".join(chair(163 + 215 * i, 313, 1.05) for i in range(3))
    stage(seats + chair(820, 313, 1.05), None, 0)
    a = stage(desk + seats, 0, 5, "Última fileira")
    gesture(1, "cara-surpresa", 2, D)
    gesture(2, "apresentar", 1.3, B)
    layer(mark(844, 481, False), 1, 2)
    layer(
        arr(63, 65, 1, -90),
        2,
        5,
        100,
        430,
        130,
        130,
        moves=[(3, 315, 430, 0.6, 0), ((3, 0.8), 530, 430, 0.6, 0), (4, 752, 430, 0.6, 0)],
    )
    zoom(a, 3, 5, 1.49)
    stage(
        rect(131, 454, 726, 42, "#d5964c", 9, 5)
        + rect(822, 197, 37, 269, "#d5964c", 6, 5)
        + "".join(
            rect(161 + 109 * i, 170 + 29 * (i % 3), 100, 281 - 29 * (i % 3), [U, T, R][i % 3], 9, 4)
            + b(176 + 109 * i, 356, 69, 17, 3, G)
            for i in range(6)
        ),
        5,
        6,
    )
    a = stage(desk + seats, 6, 9)
    layer(tag("3 cadeiras", 416, 528, 430, T) + mark(804, 493, False), 7, 9)
    gesture(8, "pensar")
    stage(
        patch(131, 196, 0.8) + l("M855 188V539M902 188V539M830 249H930M830 451H930", "#945230", 21),
        9,
        None,
        "O viveiro",
    )
    gesture(9, "apresentar")
    finish()


def vest(x, y, k=1):
    return g(
        outline("M-46 -114L-99 -84L-86 -22L-110 14L-102 118H102L110 14L86 -22L99 -84L46 -114L0 -18Z", A)
        + l("M0 -14V111M-91 28H91M-94 74H94", K, 12)
        + rect(-20, 14, 40, 28, G, 4, 5)
        + rect(-20, 60, 40, 28, G, 4, 5)
        + l("M-61 -63V-28M61 -63V-28", W, 20),
        x,
        y,
        k,
    )


def adult(x, y, k=1):
    return g(
        rect(-78, -5, 156, 121, T, 44, 5)
        + dot(0, -44, 58, "#fcbd86", 5)
        + p("M-61 -45Q-72 -131 28 -101Q70 -90 60 -37Q36 -73 -18 -69Z", K)
        + d(-20, -41, 6, K)
        + d(19, -41, 6, K)
        + l("M-12 -21Q0 -6 14 -21", K, 5),
        x,
        y,
        k,
    )


def rain(x, y, k=1):
    return g(
        d(0, -5, 111, C) + sky(0, -40, 0.81) + "".join(l(f"M{i} 12l-19 38", U, 12) for i in [-48, 0, 48]),
        x,
        y,
        k,
    )


def cold(x, y, k=1):
    return g(
        dot(0, 0, 96, U)
        + "".join(group(l("M0 0V-71M-16 -52L0 -37L16 -52", W, 8), f"rotate({i * 60})") for i in range(6)),
        x,
        y,
        k,
    )


def cap(x, y, k=1):
    return g(
        outline("M-99 19Q-95 -89 0 -84Q101 -74 98 22Z", R)
        + rect(-101, 18, 250, 31, G, 14, 5)
        + dot(4, -84, 10, K)
        + d(26, -28, 22, F),
        x,
        y,
        k,
    )


def coat(x, y, k=1):
    return g(
        outline("M-38 -97L-111 -56L-155 48L-96 72L-71 25V116H71V25L96 72L155 48L111 -56L38 -97Z", U)
        + l("M-35 -91L0 -48L35 -91M0 -51V111", W, 10),
        x,
        y,
        k,
    )


def lesson4():
    start(4, 1)
    r["tratamentoVoz"] = {
        "sha256": "17fd121e9eb72c089c49a12f36a1c2f04b2a1bb3f7014487a63411695382dc80",
        "tempos": [
            [13.21, 13.21],
            [13.45, 13.72],
            [13.46, 13.91],
            [13.5, 14.24],
            [14.09, 14.28],
            [14.5, 14.5],
        ],
    }
    layer(
        outline("M124 291H847L727 443H216Z", A)
        + l("M470 291V59", K, 12)
        + outline("M481 69L717 232H481Z", F)
        + l("M128 468Q205 519 271 474T412 474T552 474T692 474T832 474", U, 24),
        None,
        1,
    )
    pair = adult(728, 307, 1.12) + tag("E", 500, 314, 105) + tag("Adulto", 731, 525, 282, T)
    a = stage(pair + vest(261, 310, 1.04) + tag("Colete", 257, 525, 272, T), 1, 6, "Para entrar no barco")
    gesture("Joinha para cima", "joinha-cima", 1.25)
    gesture(4, "joinha-baixo", 1.25)
    gesture(5, "joinha-cima", 1.51, B)
    gesture(2, "apresentar")
    layer(mark(496, 495, True), 5, 6)
    stage(pair + vest(268, 304, 0.84) + mark(268, 311, False, 1.8), 6, 10, "Sem colete")
    layer(tag("Não entra", 500, 608, 368, R), 7, 10)
    gesture(7, "joinha-baixo", 1.4, B)
    gesture(9, "pensar")
    a = stage(
        "".join(
            rect(45 + i * 233, 141, 205, 420, M if i == 3 else C, 22)
            + vest(148 + i * 233, 245, 0.57)
            + adult(152 + i * 233, 402, 0.55)
            + (mark(148 + i * 233, 246, False) if i < 2 else "")
            + (mark(148 + i * 233, 400, False) if i % 2 == 0 else "")
            + mark(148 + i * 233, 555, i == 3)
            for i in range(4)
        ),
        10,
        None,
        "Colete E adulto",
    )
    zoom(a, 10, None, 1.5)
    finish()
    start(4, 2)
    layer(coat(484, 302, 1.81), None, 1)
    a = stage(
        cold(179, 306)
        + tag("OU", 342, 300, 113)
        + rain(484, 309, 0.9)
        + arr(656, 302, 0.87)
        + coat(818, 308, 0.86),
        1,
        5,
        "Quando levar o casaco?",
    )
    gesture(1, "apresentar")
    gesture(3, "cara-surpresa", 1.7, D)
    layer(tag("Um só!", 817, 547, 241, T), "Um só", 5)
    stage(
        rain(225, 315, 1.3) + arr(485, 311) + rain(742, 315, 1.3) + l("M625 428L860 172", R, 16),
        5,
        6,
        "NÃO",
    )
    stage(
        sun(189, 328)
        + tag("OU", 339, 335, 107)
        + l("M421 280h104q78 -15 25 -72M404 330h184M416 380h100q88 0 21 54", U, 14)
        + l("M420 422L580 228", R, 13)
        + arr(670, 340, 0.89)
        + cap(830, 337, 0.84),
        6,
        7,
        "Sol ou sem vento",
    )
    a = stage(dot(287, 316, 141, C) + sky(293, 316) + cap(716, 317, 1.12), 7, 10, "Nublado e sem vento")
    layer(mark(730, 513, True), 9, 10)
    gesture(9, "joinha-cima", 1.6, D)
    stage(
        dot(291, 326, 155, C)
        + sky(277, 265)
        + l("M180 335H399M207 371H446M235 409H369", U, 13)
        + cap(694, 315)
        + txt("?", 717, 525, 80),
        10,
        11,
        "E com vento?",
    )
    stage(
        sun(245, 329) + tag("E", 499, 321, 110) + p("M754 198Q593 415 754 442Q915 415 754 198Z", U),
        11,
        None,
        "A porta da irrigação",
    )
    gesture(11, "apresentar")
    finish()


def lamp(x, y, strength=0):
    beam = (
        outline("M-52 -19L-71 -168H71L52 -19Z", G, 3) + p("M-17 -31L-39 -149H39L17 -31Z", F)
        if strength == 2
        else p("M-52 -19L-62 -78H62L52 -19Z", "#e9db98")
        if strength
        else ""
    )
    return g(
        beam
        + rect(-36, 35, 72, 135, U, 13, 6)
        + outline("M-55 0H55V36L34 67H-34L-55 36Z", T)
        + rect(-60, -20, 120, 34, F, 8, 6)
        + dot(0, 102, 14, G if strength else W, 5)
        + l("M-24 146H24", M, 7),
        x,
        y,
    )


def cells(x, y, k=1):
    return g(
        "".join(
            g(
                rect(-12, -65, 24, 26, K, 3)
                + rect(-29, -51, 58, 112, T, 9, 5)
                + b(-29, -51, 58, 42, 7, G)
                + l("M-11 -29H11M0 -41V-17", K, 6)
                + l("M-11 41H11", W, 5),
                z,
                0,
            )
            for z in (-38, 38)
        ),
        x,
        y,
        k,
    )


def pot(x, y, k=1):
    return g(
        p("M0 0Q-90 -6 -77 -84Q0 -78 0 0Z", L)
        + p("M0 0Q0 -90 66 -93Q83 -32 0 0Z", T)
        + outline("M-68 6H68L49 96H-49Z", "#c86038")
        + rect(-77, -10, 154, 40, A, 9, 6),
        x,
        y,
        k,
    )


def lesson5():
    def row(st):
        return "".join(lamp(142 + 179 * i, 347, int(v)) for i, v in enumerate(st)) + rect(
            40, 520, 920, 35, "#bd7341", 9, 4
        )

    start(5, 1)
    a = stage(row("00000"), None, 2, "Uma por vez")
    gesture(0.65, "apresentar")
    for j, (tx, anc) in enumerate(
        zip(("Ligar", "Olhar", "Decidir", "Avançar"), (1, (1, 0.58), (1, 1.21), (1, 1.87)))
    ):
        layer(tag(tx, 162 + j * 226, 610, 213, [U, T, U, T][j], W, 41), anc, 2, seca=True)
    zoom(a, 1, 2, 1.49)
    a = stage(row("10000") + cells(358, 282, 1.1) + arr(241, 307, 0.85, 180), 2, "troca as pilhas")
    stage(row("20000") + mark(326, 300), "troca as pilhas", 3)
    sound("troca as pilhas")
    stage(row("22000") + mark(502, 306), 3, 4, "Forte • manter")
    stage(row("22000") + arr(500, 608), 4, 6, "Repetir")
    layer(arr(54, 52, 0.84, 90), 4, 6, 88, 83, 108, 92, moves=[((4, 0.28), 803, 83, 1.68, 0)])
    layer(tag("Trocar ou manter?", 499, 612, 644, T), 5, 6)
    a = stage(row("22200"), 6)
    layer(halo(418, 149, 164, 383, A) + txt("3", 500, 110, 66), 6, 8)
    zoom(a, 6, 7, 1.49)
    gesture(7, "pensar", 1.4, B)
    layer(arr(680, 102, 0.96, 90), 8, 10)
    layer("".join(mark(142 + 179 * i, 603, True, 0.84) for i in range(5)), 10)
    gesture(10, "apresentar")
    finish()
    start(5, 2)
    stage(robot(500, 328, 1.9), None, 1, "Assistente")

    def rule(reverse):
        return (
            lamp(125, 362, 2)
            + lamp(578, 362, 1)
            + cells(351 if reverse else 808, 355, 1.23)
            + tag("Manter", 814 if reverse else 355, 361, 215, T)
            + arr(224, 362, 0.5)
            + arr(678, 362, 0.49)
        )

    stage(rule(True), 1, 4, "Sugestão")
    gesture(2, "cara-surpresa", 1.66, B)
    gesture(3, "pensar")
    a = stage(row("12212"), 4, 8, "Teste")
    zoom(a, 4, 6, 1.51)
    layer(halo(53, 169, 175, 366, R) + mark(146, 606, False), 6, 8)
    layer(l("M270 602H868", T, 16) + arr(887, 602, 1, 0, T), 7, 8)
    stage(rule(False), 8, 10, "Regra corrigida")
    gesture(8, "apresentar")
    stage(
        robot(200, 333, 1.39)
        + arr(387, 340)
        + pot(549, 356, 0.83)
        + pot(716, 356, 0.83)
        + pot(876, 356, 0.83),
        10,
        None,
        "Robô da rega",
    )
    gesture(10, "bracos-abertos")
    finish()


def pix(x, y, rows, k=1):
    return g(
        "".join(
            rect(115 * j, 115 * i, 103, 103, U if v == "1" else W, 7, 5)
            for i, row in enumerate(rows)
            for j, v in enumerate(row)
        ),
        x,
        y,
        k,
    )


def radio(x, y, k=1):
    return g(
        l("M65 -55L95 -164", K, 12)
        + dot(95, -166, 11, A, 4)
        + rect(-144, -75, 288, 191, G, 25, 8)
        + dot(-53, 30, 62, K)
        + d(-53, 30, 40, T)
        + d(-53, 30, 19, K)
        + rect(31, -36, 84, 38, M, 5, 5)
        + dot(53, 55, 21, U, 5)
        + dot(102, 55, 18, W, 5),
        x,
        y,
        k,
    )


def lesson6():
    start(6, 1)
    rows = ["111", "010", "010"]
    stage(txt("T", 254, 431, 279, U) + arr(477, 350) + house(751, 361, 1.27), None, 1)
    stage(radio(263, 344, 1.17) + tag("1   0   1", 681, 350, 363), 1, 2)
    a = stage(pix(104, 176, rows), 2, 7)
    layer(
        rect(537, 153, 70, 70, U, 8, 4)
        + txt("= 1", 714, 208, 55)
        + rect(537, 265, 70, 70, W, 8, 4)
        + txt("= 0", 714, 319, 55),
        3,
        4,
    )
    layer(halo(91, 165, 361, 115, A) + tag("1   1   1", 678, 223, 310), 4, 7)
    layer(halo(93, 285, 358, 114, T) + tag("?   ?   ?", 681, 336, 310, T), 5, 6, seca=True)
    layer(tag("0   1   0", 681, 336, 310, T), 6, 7)
    zoom(a, 3, 7, 1.5)
    gesture(2, "apresentar")
    gesture(5, "pensar", 1.3, D)
    stage(pix(79, 168, rows) + arr(500, 332) + pix(583, 168, rows[::-1]), 7, 10, "Onde começar?")
    gesture(8, "cara-surpresa", 1.25, D)
    layer(arr(236, 573, 0.8, 90) + arr(753, 579, 0.8, -90), 9, 10)
    stage(
        pix(127, 167, rows)
        + "".join(
            tag(t, 714, 214 + 114 * i, 325) for i, t in enumerate(["1   1   1", "0   1   0", "0   1   0"])
        )
        + arr(59, 314, 0.84, 90),
        10,
    )
    finish()
    start(6, 2)
    # O alinhador confundiu "por quê?" com o fim de "cor". Mantenha a pergunta antes da pausa.
    r["tratamentoVoz"] = {
        "sha256": "5202d3f7fb759c6fb5e9797d146d02c4cd6eb62bd12813029fb0c982730ee41b",
        "tempos": [
            [7.71, 7.71],
            [8.118, 7.76],
            [8.22, 7.85],
            [8.52, 7.91],
            [8.69, 8.02],
            [8.72, 8.42],
            [8.93, 8.88],
            [9.44, 9.44],
            [51.02, 51.02],
            [51.52, 51.58],
            [51.7, 51.95],
            [51.71, 52.36],
            [51.85, 52.61],
            [51.89, 52.91],
            [53.43, 53.43],
        ],
    }
    stage(
        rect(181, 234, 197, 197, U, 18, 7)
        + txt("1", 277, 360, 80, W)
        + rect(628, 234, 197, 197, W, 18, 7)
        + txt("0", 726, 360, 80),
        None,
        2,
        "Um número",
    )
    gesture(1, "bracos-abertos", 1.3, B)

    def legend(color):
        return "".join(
            tag(s, 184 + i * 211, 198, 165, U)
            + rect(134 + i * 211, 280, 100, 101, co if color else F, 9, 5)
            for i, (s, co) in enumerate(zip(("00", "01", "10", "11"), (W, R, U, G)))
        )

    stage(tag("0", 412, 307, 129) + tag("1", 580, 307, 129), 2, 3, "Dois números")
    stage(legend(False), 3, 4, "Quatro combinações")
    a = stage(legend(True), 4, 9, "Legenda")
    zoom(a, 4, 7, 1.5)
    layer(tag("11", 404, 473, 152, K) + tag("00", 593, 473, 152, K), 5, 8)
    layer(rect(363, 538, 85, 82, G, 7, 5) + rect(550, 538, 85, 82, W, 7, 5), 7, 8)
    layer(halo(303, 137, 392, 265, A) + txt("Mesma cor?", 499, 535, 64), 8, 9)
    stage(
        pix(104, 191, ["010", "111", "010"], 0.86)
        + arr(479, 341)
        + "".join(rect(590 + i * 90, 291, 76, 78, W, 9, 5) for i in range(4)),
        9,
    )
    gesture(9, "apresentar")
    finish()


def wing(x, y, k=1):
    q = (
        outline("M0 4C-86 -202 -183 -89 -73 -4C-127 54 -45 132 0 23Z", A)
        + d(-68, -57, 26, G)
        + d(-47, 34, 16, R)
    )
    return g(
        q
        + group(q, "scale(-1 1)")
        + b(-11, -47, 22, 107, 10, K)
        + dot(0, -54, 19, K)
        + l("M0 -56L-21 -95M0 -56L23 -95", K, 6),
        x,
        y,
        k,
    )


def screen(s, x=0, y=0, k=1):
    return g(
        rect(-162, -130, 324, 260, K, 27) + b(-146, -113, 292, 212, 14, C) + s + b(-24, 111, 48, 7, 4, W),
        x,
        y,
        k,
    )


def folder(x, y, k=1):
    return g(
        outline("M-83 -54H-21L-3 -35H85V66H-83Z", U, 5) + rect(-84, -22, 171, 88, "#4f95ef", 11, 5), x, y, k
    )


def paper(x, y, k=1):
    return g(
        outline("M-53 -68H20L54 -36V72H-53Z", W, 5)
        + p("M20 -68V-36H54Z", C)
        + l("M-30 -10H28M-30 14H30M-30 38H14", U, 8),
        x,
        y,
        k,
    )


def printer(x, y, k=1, done=False):
    return g(
        rect(-87, -133, 174, 113, W, 6, 5)
        + rect(-139, -58, 278, 130, C, 25, 7)
        + d(100, -19, 13, T)
        + rect(-113, 11, 225, 42, K, 5)
        + (rect(-91, 34, 182, 148, W, 5, 6) + wing(0, 108, 0.58) if done else ""),
        x,
        y,
        k,
    )


def cursor(x, y, k=1):
    return g(outline("M0 0L15 88L34 66L54 99L71 89L51 56L79 53Z", W, 6), x, y, k)


def app(label, content, col=U):
    return (
        rect(10, 13, 980, 663, K, 31)
        + rect(20, 23, 960, 641, W, 24)
        + rect(21, 22, 958, 72, C, 19)
        + rect(42, 36, 45, 45, col, 10)
        + txt(label, 269, 74, 43, K, 347)
        + rect(837, 46, 22, 22, C, 3, 4)
        + txt("×", 918, 74, 48)
        + content
    )


def pcdesk(names, active):
    a = (
        rect(10, 18, 980, 662, K, 34)
        + rect(21, 28, 958, 576, C, 16)
        + p("M21 396Q233 286 487 378T979 346V610H21Z", "#b5e19f")
        + b(21, 481, 958, 129, 0, "#a56c3c")
        + rect(21, 593, 958, 73, W, 18)
        + txt("Programas", 168, 640, 35)
        + txt("Internet ligada", 793, 641, 31, T)
    )
    for i, na in enumerate(names):
        x = 500 + (i - (len(names) - 1) / 2) * 310
        symbol = (
            folder(x, 297, 0.58)
            if na == "Arquivos"
            else dot(x, 295, 38, W) + dot(x, 295, 25, K) + d(x, 295, 10, W)
            if na == "Ajustes"
            else paper(x, 290, 0.63)
        )
        a += (
            rect(x - 74, 220, 148, 149, K if na == "Ajustes" else U, 32)
            + symbol
            + tag(na, x, 426, 262, U if i == active else W, W if i == active else K, 42)
        )
    return a


def lesson7():
    start(7, 1)
    layer(screen(wing(0, 0, 0.8), 500, 325, 1.97), None, 1)
    sound(0.68, "clique")
    q = [
        rect(-86, -54, 172, 115, T, 17, 5)
        + dot(0, 0, 48, K)
        + dot(0, 0, 30, C)
        + d(11, -11, 8, W)
        + b(-51, -79, 71, 25, 5, K),
        rect(-67, -66, 134, 134, U, 16, 6) + txt("010", 0, -7, 44, W) + txt("101", 0, 43, 44, W),
        folder(0, 0),
        screen(wing(0, 0, 0.82), 0, 2, 0.62),
    ]
    a = stage("", 1, 8, "A viagem da foto")
    for j, name in enumerate(["Câmera", "Processador", "Memória", "Tela"]):
        x = 149 + 233 * j
        layer(
            g(q[j], x, 322, 0.95) + txt(name, x, 491, 42, K, 205) + (arr(x - 117, 320, 0.41) if j else ""),
            j + 2,
            8,
        )
    zoom(a, 2, 6, 1.5)
    gesture(6, "apresentar")
    gesture(7, "cara-surpresa", 1.3, D)
    stage(
        folder(227, 336, 1.6)
        + screen(wing(0, -5, 0.89), 705, 336, 1.37)
        + l("M644 186L728 300L689 344L789 464M728 300L815 275", K, 10),
        8,
        None,
        "E se a tela quebrar?",
    )
    layer(mark(225, 525, True), 10)
    gesture(10, "apresentar")
    finish()
    start(7, 2)
    r["tratamentoVoz"] = {
        "sha256": "f7e7c13b13e21d1f98e785713d56d9e5ab7a74f911e7999210c70a3dad0406c2",
        "tempos": [
            [24.34, 24.34],
            [24.8, 24.92],
            [24.81, 25.12],
            [24.87, 25.67],
            [27.56, 25.98],
            [27.71, 26.42],
            [27.98, 27.17],
            [27.99, 27.32],
            [28.0, 27.54],
            [28.27, 27.82],
            [28.33, 28.34],
            [28.59, 28.59],
        ],
    }
    stage(screen(wing(0, 0, 0.8), 277, 314, 1.25) + printer(756, 336) + arr(514, 320), None, 2, "Imprimir")
    layer(cursor(553, 355, 0.71), 0.87, 1)
    sound(1, "clique")
    a = stage(
        screen(wing(0, 0, 0.76), 184, 337, 0.79)
        + arr(368, 337, 0.74)
        + robot(512, 332, 1.05)
        + arr(662, 337, 0.74)
        + printer(832, 334, 0.8),
        2,
        6,
        "Sistema operacional",
    )
    layer(
        tag("Pedido", 182, 544, 230) + tag("Organiza", 506, 544, 260, T) + tag("Imprime", 821, 544, 250),
        4,
        6,
    )
    gesture(5, "cara-surpresa", 1.7, B)

    def room(s):
        return (
            printer(256, 351, 0.95, s)
            + printer(728, 351, 0.95, not s)
            + tag("Sala", 254, 129, 261)
            + tag("Secretaria", 728, 129, 365)
        )

    stage(room(False), 6, 8)
    stage(room(True), 8, 10)
    layer(mark(409, 386), 8, 9)
    gesture(8, "joinha-baixo", 1.42, B)
    stage(bird(223, 336, 1.15) + arr(444, 327) + radio(710, 344, 1.13), 10, 11, "Caminho do som")
    a = layer(pcdesk(["Ajustes", "Arquivos"], 0) + cursor(375, 335, 0.67), 11, "Em Arquivos", seca=True)
    zoom(a, 11, "Em Arquivos", 1.49)
    layer(pcdesk(["Ajustes", "Arquivos"], 1) + cursor(686, 338, 0.7), "Em Arquivos", seca=True)
    sound("teste o canto", "passarinho", 0.11)
    finish()


def wifi(x, y, k=1, on=True):
    return g(
        dot(0, 0, 99, M if on else F, 6)
        + l("M-68 -25Q0 -94 68 -25M-45 0Q0 -42 45 0M-21 24Q0 4 21 24", U, 15)
        + d(0, 53, 9, U)
        + ("" if on else l("M-68 68L68 -68", R, 15)),
        x,
        y,
        k,
    )


def cake(x, y, k=1):
    return g(
        rect(-126, -50, 252, 139, "#d57a38", 16, 6)
        + l("M-124 23H124", F, 16)
        + b(-147, 82, 296, 25, 8, U)
        + outline("M-126 0V-59H125V0Q93 27 60 0Q23 27 0 0Q-43 28 -70 0Q-99 20 -126 0Z", "#ffcfdf")
        + "".join(dot(j, -78, 21, R, 4) for j in [-70, 0, 70]),
        x,
        y,
        k,
    )


def frog(x, y, k=1):
    return g(
        dot(0, 0, 77, L, 6)
        + "".join(dot(xx, -54, 36, L, 4) + d(xx, -55, 23, W) + d(xx, -55, 11, K) for xx in [-45, 45])
        + l("M-26 5Q0 28 26 5", K, 6),
        x,
        y,
        k,
    )


def lesson8():
    start(8, 1)
    layer(van(28, 203, 0.89) + wifi(845, 324, 0.94, False), None, 1)
    stage(screen(note(0, 0, 1.25, U), 261, 349, 1.13) + wifi(709, 320, 1.34, False), 1, 3)
    gesture(2, "cara-preocupada", 1.65, B)
    stage(
        screen(note(0, 0, 1.18, U), 218, 350, 1.04) + wifi(494, 347, 0.8) + house(780, 348, 1.12),
        3,
        5,
        "Remoto",
    )
    layer(note(54, 55, 0.83, T), 3, 5, 718, 116, 116, 116, moves=[((3, 0.46), 188, 116, 1.86, 37)])
    a = stage(screen(note(0, 0, 1, T), 320, 341, 1.43) + wifi(753, 330, 1.15, False), 5, 7, "Local")
    zoom(a, 6, 7, 1.48)
    stage(
        tag("Link", 246, 159, 221)
        + paper(253, 345, 1.79)
        + tag("Cópia", 732, 159, 236, T)
        + screen(house(0, -6, 0.63), 734, 358, 1.33),
        7,
        8,
    )
    stage(paper(245, 339, 1.64) + wifi(509, 335, 0.86, False) + note(755, 339, 1.81, U), 8, 11, "Só o link")
    layer(mark(766, 525, False), 9, 11)
    gesture(9, "joinha-baixo", 1.5, B)
    stage(
        note(201, 315, 1.75, T) + arr(412, 327) + screen(note(0, 0, 0.9, T), 696, 333, 1.35),
        11,
        None,
        "Baixar com sinal",
    )
    gesture(11, "apresentar")
    finish()
    start(8, 2)

    def poster(x, y, k=1):
        return g(rect(-141, -147, 282, 293, M, 17, 5) + frog(0, -18) + txt("Dia 8", 0, 101, 57), x, y, k)

    stage(poster(496, 339, 1.77), None, 1)
    a = stage(
        rect(56, 202, 257, 282, M, 23, 5) + frog(479, 334, 1.43) + tag("Dia 8", 804, 338, 228),
        1,
        2,
        "Projeto",
    )
    zoom(a, 1, 2, 1.5)
    stage(poster(499, 384, 1.39), 2, 5, "Imagem")
    layer(rect(307, 392, 379, 130, W, 3) + mark(761, 444, False), 4, 5)
    gesture(4, "cara-preocupada", 1.45, D)
    a = stage(paper(236, 354, 1.95) + arr(492, 341) + cake(744, 359, 1.11), 5, 6, "Receita e bolo")
    stage(
        poster(714, 335, 1.13)
        + rect(69, 195, 165, 265, M, 14, 4)
        + frog(331, 266, 0.86)
        + tag("Dia 8", 333, 441, 164)
        + tag("Projeto", 253, 572, 269)
        + tag("Imagem", 710, 572, 265, T),
        6,
        9,
    )
    layer(paper(247, 103, 0.87) + cake(712, 105, 0.58), 7, 9)
    gesture(7, "apresentar")
    gesture(8, "pensar")
    layer(
        app(
            "Este PC",
            paper(222, 261, 1.25)
            + txt("Mapa de hoje", 225, 431, 43)
            + wifi(795, 313, 1.31, False)
            + cursor(242, 299),
        ),
        9,
        10,
        seca=True,
    )
    a = layer(
        app(
            "Desenho",
            pix(144, 132, ["00100", "01100", "11111", "01100", "00100"], 0.59)
            + tag("Cores", 667, 208, 255, T)
            + rect(79, 549, 347, 80, C, 18)
            + txt("Seta", 239, 603, 44)
            + tag("Exportar imagem", 582, 587, 281, U, W, 31)
            + tag("Salvar o projeto", 849, 587, 239, T, W, 31),
            R,
        ),
        10,
        seca=True,
    )
    zoom(a, 10, None, 1.49)
    layer(cursor(850, 600, 0.72), "salve o projeto", "exporte a imagem")
    layer(cursor(596, 596, 0.73), "exporte a imagem")
    finish()


def ice(x, y, k=1):
    return g(
        outline("M-65 -31H65L0 132Z", A)
        + l("M-39 -20L18 57M39 -20L-20 54", G, 10)
        + dot(0, -60, 71, "#ff99ac", 5)
        + rect(-86, -34, 172, 36, "#ffbcca", 14, 5)
        + dot(2, -136, 14, R, 4),
        x,
        y,
        k,
    )


def clean(x, y, k=1):
    return g(
        rect(-33, -63, 66, 30, T, 8, 4)
        + outline("M-30 -36L-51 -8V106Q0 127 51 106V-8L30 -36Z", C)
        + rect(-50, 9, 100, 57, U, 5)
        + l("M-31 33H30", W, 7)
        + outline(
            "M52 -161L124 -93L66 -50L54 -13Q42 5 26 -10L31 -42L-18 -42Q-44 -43 -36 -62L-22 -101Q-16 -119 28 -126Z",
            G,
        )
        + rect(-37, -72, 57, 23, A, 11, 4)
        + l("M-15 -94H21", A, 8),
        x,
        y,
        k,
    )


def binart(x, y, k=1):
    return g(
        outline("M-77 -72H77L60 111H-60Z", G)
        + rect(-91, -93, 182, 31, A, 8, 6)
        + rect(-38, -117, 76, 24, K, 7)
        + l("M-30 -43V75M0 -43V75M30 -43V75", A, 8),
        x,
        y,
        k,
    )


def lesson9():
    start(9, 1)

    def poster(x, good):
        return (
            rect(x - 206, 87, 412, 491, W if not good else M, 25, 7)
            + txt("Trilha limpa", x, 196, 57, K if good else "#ffe569", 376)
            + (clean(x - 12, 396) if good else ice(x, 391))
        )

    stage(paper(283, 336, 2.24) + paper(726, 336, 2.24), None, 1)
    a = stage(poster(264, False), 1, 8)
    layer(poster(740, True), 3, 8)
    gesture(2, "bracos-abertos", 1.44, B)
    zoom(a, 4, 6, 1.49)
    layer(mark(898, 573, True), 5, 8)
    layer(halo(539, 122, 397, 108, T), 6, 7)
    layer(txt("?", 398, 394, 103, R), 7, 8)
    stage(
        poster(275, True)
        + txt("Imagem", 722, 225, 65)
        + txt("+", 722, 337, 69, U)
        + txt("Mensagem", 722, 439, 62),
        8,
        9,
    )
    stage(
        tree(233, 296, 1.45)
        + tag("Ilustração", 226, 544, 274)
        + paper(515, 339, 1.34)
        + tag("Mensagem", 517, 544, 276, T)
        + rect(714, 226, 185, 186, C, 21, 6)
        + tag("Fundo", 812, 544, 230),
        9,
    )
    gesture(9, "apresentar")
    finish()
    start(9, 2)

    def tops(x, y, k=1):
        return g(
            "".join(
                dot(i * 35, j * 35, 14, U if (i + j) % 2 else R, 2) + d(i * 35 - 3, j * 35 - 4, 5, F)
                for i in range(8)
                for j in range(5)
            ),
            x,
            y,
            k,
        )

    def slide(x, find, num):
        return (
            rect(x - 201, 140, 402, 357, C if find else M, 23, 6)
            + txt("40 tampinhas" if find else "No coletor!", x, 224, 48, K, 365)
            + (tops(x - 127, 295, 1.04) if find else binart(x, 364, 0.86))
            + tag(num, x, 577, 125)
        )

    stage(screen(tree(0, -30, 0.95), 305, 336, 1.28) + arr(611, 339) + paper(785, 332, 1.48), None, 2)
    stage(slide(261, True, 1), 2, 4)
    layer(slide(737, False, 2), 3, 4)
    stage(slide(261, False, 1) + slide(737, True, 2), 4, 7)
    gesture(5, "cara-curiosa", 1.6, D)
    a = stage(slide(261, True, 1) + slide(737, False, 2), 7, 9)
    zoom(a, 7, 8, 1.46)
    layer(arr(505, 583), 7, 8)
    gesture(8, "pensar")
    stage(tree(304, 277, 1.79) + paper(688, 325, 1.72), 9, 10, "Cartaz da reserva")
    a = layer(
        app(
            "Slides",
            tag("1", 109, 186, 121)
            + tag("2", 109, 305, 121, T)
            + rect(205, 145, 470, 337, C, 13)
            + txt("A reserva", 440, 322, 61)
            + txt("Sua ideia", 819, 185, 45)
            + rect(705, 234, 232, 185, F, 13, 4)
            + tag("Apresentar", 658, 587, 256, U)
            + tag("Salvar", 881, 587, 165, T),
        ),
        10,
        seca=True,
    )
    zoom(a, 10, None, 1.49)
    layer(cursor(866, 598, 0.69), "Salve", "apresente")
    layer(cursor(666, 598, 0.69), "apresente")
    finish()


def bovine(x, y, k, horse=False):
    col = "#b16634" if horse else W
    legs = "".join(rect(j, 32, 24, 69, col, 7, 4) + b(j, 84, 24, 18, 3, K) for j in [-78, -45, 32, 62])
    head = (
        outline("M42 7L57 -109L116 -105L163 -34L123 -19L87 -47L81 6Z", col)
        + p("M33 -4Q7 -88 60 -116L68 -100L52 -14Z", K)
        + outline("M72 -108L76 -144L95 -107Z", col, 4)
        + d(108, -81, 7, K)
        + l("M143 -41L138 -39", K, 5)
        if horse
        else d(-40, -20, 31, K)
        + d(1, 12, 24, K)
        + outline("M53 -42L38 -82L77 -66H109L152 -73L132 -31Z", col)
        + rect(58, -62, 72, 87, col, 21, 4)
        + rect(52, -12, 86, 43, "#f9b9ac", 16, 4)
        + d(78, -32, 6, K)
        + d(111, -32, 6, K)
        + d(78, 8, 4, K)
        + d(112, 8, 4, K)
    )
    return g(
        legs
        + l("M-64 -29Q-103 -50 -115 36", K, 8)
        + d(-116, 38, 11, K)
        + rect(-90, -50, 180, 110, col, 49, 6)
        + head,
        x,
        y,
        k,
    )


def lesson10():
    start(10, 1)
    stage(screen(txt("Trilha", 0, -7, 58) + txt("fechada!", 0, 55, 57, R), 501, 323, 1.97), None, 2)
    gesture(1, "cara-surpresa", 1.5, H)
    stage(
        tag("Quem?", 194, 334, 259)
        + tag("Quando?", 485, 334, 272, T)
        + tag("Como sabe?", 788, 334, 288, U, W, 41),
        2,
        3,
    )
    a = stage("", 3, 8, "Fontes")
    layer(paper(192, 332, 1.57) + tag("Ano passado", 192, 549, 278, U, W, 38), 3, 8)
    layer(
        "".join(paper(475 + 38 * j, 355 - j * 34, 1.14) for j in range(3)) + tag("Repasses", 515, 549, 251),
        4,
        8,
    )
    layer(adult(812, 320, 0.86) + tag("Hoje", 812, 549, 224), 5, 8)
    zoom(a, 6, 7, 1.5)
    layer(mark(904, 230, True), 7, 8)
    stage("".join(paper(276 + i * 227, 443, 1.31) for i in range(3)), 8, None, "Quantas fontes?")
    layer(
        paper(505, 207, 0.94) + "".join(arr(503 + j * 123, 306, 0.68, 90 - 40 * j) for j in (-1, 0, 1)), 9
    )
    gesture(9, "apresentar")
    finish()
    start(10, 2)
    stage(van(130, 216, 1.01), None, 1)
    stage(robot(230, 305, 1.24) + tag("Só há vacas.", 650, 315, 492), 1, 3, "Palpite do assistente")
    gesture(2, "pensar")
    grass = (
        rect(34, 38, 930, 591, C, 26)
        + b(34, 255, 930, 374, 24, "#a4dd75")
        + tree(215, 194, 1.53)
        + tree(361, 224, 1.18)
        + sun(686, 156, 0.8)
    )
    grass += l("M611 287H948M611 339H948M645 236V391M741 236V391M839 236V391M919 236V391", "#905139", 15)
    a = stage(
        grass
        + bovine(243, 329, 0.81)
        + bovine(217, 492, 0.92)
        + bovine(509, 478, 1.11)
        + bovine(799, 363, 0.89, True),
        3,
        8,
    )
    zoom(a, 3, 5, 1.51)
    layer(halo(677, 221, 272, 253, R), 5, 8)
    layer(tag("Vacas e um cavalo", 641, 567, 533, T), 6, 7)
    gesture(5, "apresentar")
    stage(
        robot(211, 364, 1.44) + arr(436, 345) + paper(655, 347, 1.88) + mark(761, 453),
        8,
        9,
        "Ideia conferida",
    )
    layer(
        app(
            "Navegador",
            rect(160, 138, 698, 78, W, 20, 5)
            + txt("ponte da reserva", 472, 189, 44)
            + cursor(809, 187, 0.7)
            + "".join(
                rect(58, 266 + i * 111, 883, 91, C, 16) + txt(st, 361, 327 + i * 111, 39)
                for i, st in enumerate(
                    [
                        "Inspeção: ponte da reserva",
                        "Meu passeio: ponte da reserva",
                        "Ronda: ponte da reserva",
                    ]
                )
            ),
        ),
        9,
        10,
        seca=True,
    )
    stage(robot(214, 345, 1.3) + bird(523, 326) + bird(771, 317, 0.99, T), 10, None, "E as aves?")
    finish()


def lock(x, y, k=1):
    return g(
        l("M-56 18V-30C-56 -116 56 -116 56 -30V18", K, 22)
        + rect(-86, -6, 172, 114, G, 22, 6)
        + dot(0, 40, 17, K)
        + l("M0 40V76", K, 13),
        x,
        y,
        k,
    )


def envelope(x, y, k=1):
    return g(
        rect(-126, -83, 252, 166, W, 19, 7) + l("M-116 -69L0 18L116 -69M-112 70L-31 -3M112 70L31 -3", U, 9),
        x,
        y,
        k,
    )


def toucan(x, y, k=1, sketch=False):
    a = l("M-93 92H95", "#8f5534", 14) + l("M-38 81V63M-14 81V63", A, 9)
    a += outline("M-52 -58Q-130 6 -80 61L-124 93L-60 84Q6 104 24 30L14 -53Z", K)
    a += (
        dot(-29, -37, 59, K)
        + d(-4, -25, 39, F)
        + d(-29, -56, 21, C)
        + d(-27, -56, 12, K)
        + d(-22, -60, 5, W)
    )
    a += (
        outline("M6 -74Q140 -118 129 -13Q100 -34 7 -13Z", G)
        + p("M99 -66Q123 -59 125 -20L93 -26Z", R)
        + l("M20 -38L95 -44", A, 5)
    )
    a += outline("M-70 8Q-42 -3 -36 23Q-56 59 -86 55Z", T)
    return g(group(a, "rotate(-7)") if sketch else a, x, y, k)


def lesson11():
    start(11, 1)
    stage(ice(282, 363, 1.24) + paper(683, 350, 2.19), None, 1, "Votação")
    gesture(0, "bracos-abertos", 1.21, D)
    a = stage(
        "".join(
            txt(v, 339, 160 + i * 104, 46, K, 471) + rect(623, 113 + i * 104, 248, 62, C, 14, 4)
            for i, v in enumerate(["Nome completo", "Endereço", "Foto", "Aniversário", "Sabor preferido"])
        ),
        1,
        5,
    )
    zoom(a, 2, 3, 1.5)
    layer(halo(91, 504, 811, 103, T) + mark(743, 559), 3, 5)
    gesture(3, "apresentar")
    stage(
        lock(266, 327, 1.23)
        + rect(492, 188, 394, 274, A, 19, 5)
        + rect(508, 202, 360, 245, F, 12)
        + tag("Guardar", 269, 566, 312)
        + tag("Mostrar", 678, 566, 312, T),
        5,
        8,
    )
    layer(paper(126, 120, 1.05), 6, 8, 542, 190, 208, 210, moves=[((6, 0.16), 291, 182, 1.08, 32)])
    stage(
        "".join(
            txt(s, 241, 216 + 139 * i, 49, K, 301)
            + rect(422, 159 + 139 * i, 60 * v, 68, color, 14)
            + txt(v, 476 + 60 * v, 210 + 139 * i, 49)
            for i, (s, v, color) in enumerate(
                [("Morango", 6, R), ("Chocolate", 7, "#995133"), ("Limão", 3, T)]
            )
        ),
        8,
        None,
        "Votos por sabor",
    )
    gesture(8, "apresentar")
    finish()
    start(11, 2)
    # Inclua a sibilante final de "cartaz" antes da espera.
    r["tratamentoVoz"] = {
        "sha256": "1859d2400fa58b8b498ceaccdfae18d0ffbac73b268a6bc33e7ac5497f1346f4",
        "tempos": [[47, 47], [47.37, 47.38], [47.43, 47.7], [48.12, 48.12]],
    }

    def card(x):
        return rect(x - 132, 182, 264, 255, F if x == 814 else C, 15, 6) + toucan(x, 302, 0.81, x == 814)

    a = stage(card(186), None, 8, "Imagens para o cartaz")
    layer(tag("Sem autor?", 186, 536, 284, U, W, 40), 1, 8)
    layer(card(501) + tag("Do tio", 501, 536, 262, T), 2, 8)
    layer(card(814) + tag("Meu desenho", 814, 536, 283, U, W, 39), 3, 8)
    zoom(a, 6, 7, 1.48)
    layer(mark(184, 310, False, 1.28), 7, 8)
    gesture(4, "cara-curiosa", 1.45, B)
    gesture(7, "apresentar")
    stage(card(500) + tag("Foto de ...", 498, 546, 415), 8, 9, "Foto do tio")
    layer(
        app(
            "Mensagens",
            txt("Recado", 184, 228, 47)
            + rect(63, 271, 416, 189, C, 16)
            + txt("Anexo", 639, 203, 48)
            + paper(624, 317)
            + paper(839, 317)
            + txt("Total de aves", 620, 447, 32, K, 210)
            + txt("Lista particular", 848, 447, 32, K, 214)
            + tag("Enviar", 842, 581, 197)
            + cursor(855, 590, 0.6),
        ),
        9,
        10,
        seca=True,
    )
    stage(note(250, 347, 1.74, T) + arr(444, 339) + tag("Som de ...", 695, 339, 338), 10, None, "Crédito")
    finish()


def drone(x, y, k=1):
    return g(
        "".join(
            l(f"M{j * 76} 0L{j * 121} -56V-94", K, 14) + rect(j * 121 - 72, -96, 144, 15, U, 6, 4)
            for j in [-1, 1]
        )
        + rect(-91, -44, 182, 66, G, 22, 6)
        + rect(-47, 29, 94, 57, T, 8, 6)
        + dot(0, 57, 22, K)
        + d(6, 52, 10, C),
        x,
        y,
        k,
    )


def barcode(x, y, k=1):
    return g(
        rect(-129, -87, 258, 174, W, 9, 6)
        + "".join(b(i * 18 - 107, -58, 6 + [0, 6, 3, 4, 7][i % 5], 121, 1, K) for i in range(12)),
        x,
        y,
        k,
    )


def eggs(x, y, k=1):
    def one(j):
        return g(
            outline("M0 -78C-49 -75 -84 55 0 54C84 55 49 -75 0 -78Z", W)
            + (l("M-7 -74L14 -47L-8 -25L18 -4L-17 28", K, 6) if j == 2 else ""),
            j * 108,
            0,
        )

    return g(
        "".join(one(j) for j in range(4))
        + outline("M-54 22H383L361 111H-33Z", "#db9960")
        + l("M54 34V97M162 34V97M270 34V97", "#9e5d34", 9),
        x,
        y,
        k,
    )


def lesson12():
    start(12, 1)
    layer(
        rect(324, 85, 349, 471, K, 32)
        + rect(356, 125, 285, 94, M, 9)
        + txt("3 + 2", 507, 191, 56)
        + "".join(tag(str(j + 1), 402 + j % 3 * 96, 286 + j // 3 * 97, 83, U) for j in range(9)),
        None,
        1,
    )
    a = stage(
        barcode(281, 321, 1.29) + arr(529, 321) + screen(txt("3 + 2 = 5", 0, 17, 53), 756, 319, 1.06), 1, 2
    )
    layer(b(2, 8, 340, 9, 4, R), 1, 2, 111, 209, 347, 22, moves=[((1, 0.2), 111, 402, 1.13, 0)])
    zoom(a, 1, 2, 1.48)
    stage(eggs(145, 327) + barcode(761, 337), 2, 5, "Leitor de código")
    gesture(3, "cara-surpresa", 1.36, D)
    layer(halo(299, 221, 125, 157, A), 3, 5)
    stage(barcode(281, 336, 1.22) + eggs(574, 354, 0.82), 5, None, "Máquina e pessoa")
    gesture(5, "joinha-baixo", 1.4, D)
    layer(tag("Somar", 282, 543, 269) + tag("Conferir", 693, 543, 284, T), 8)
    finish()
    start(12, 2)
    layer(
        l("M193 550L275 231L373 550M225 435L339 361M205 472L341 475M256 330H309", K, 23)
        + house(279, 184, 0.92)
        + tree(607, 337, 2.21)
        + tree(809, 358, 2.23),
        None,
        1,
    )
    stage(tree(168, 433, 1.28) + tree(425, 411, 1.39) + tree(772, 404, 1.7), 1, 4)
    layer(drone(171, 107, 0.82), 1, 4, 55, 82, 346, 214, moves=[(2, 567, 73, 1.83, 30)])
    gesture(3, "cara-curiosa", 1.57, B)
    stage(
        house(669, 429, 1.4)
        + tree(291, 393, 1.49)
        + drone(565, 148, 0.71)
        + l("M567 227L513 551H868L638 220", R, 7),
        4,
        6,
    )
    stage(
        tag("Vantagem", 245, 496, 338)
        + tag("Cuidado", 748, 496, 318, T)
        + drone(242, 288, 0.83)
        + lock(738, 282, 1.13),
        6,
        8,
    )
    layer(txt("Título?", 488, 99, 65), 7, 8)
    gesture(6, "apresentar")
    stage(paper(495, 340, 2.65), 8, 9, "Reportagem")
    layer(
        app(
            "Texto",
            rect(142, 138, 704, 335, C, 13)
            + txt("Câmera da trilha", 510, 220, 52)
            + txt("Vantagem ...", 432, 315, 48)
            + txt("Cuidado ...", 415, 405, 48)
            + txt("Nome do arquivo", 223, 564, 35)
            + txt("Este PC", 612, 568, 41)
            + tag("Salvar", 843, 571, 202, T),
        ),
        9,
        seca=True,
    )
    layer(cursor(845, 591, 0.68), "Salve a nota")
    finish()


def notebook(x, y, k=1):
    return g(
        rect(-73, -98, 153, 196, G, 16, 6)
        + rect(-60, -85, 126, 171, F, 12)
        + "".join(l(f"M-87 {z}h29", K, 10) for z in range(-69, 80, 34))
        + l("M-28 -38H38M-28 -6H38M-28 26H25", U, 7)
        + outline("M41 77L105 -81L127 -70L66 87L39 104Z", A, 4),
        x,
        y,
        k,
    )


def choices():
    return (
        notebook(188, 325)
        + screen(paper(0, -8, 0.84), 505, 323, 0.78)
        + paper(811, 311, 1.41)
        + tag("Caderno", 194, 541, 255)
        + tag("Tablet", 500, 541, 231)
        + tag("Formulário", 807, 541, 271, T, W, 42)
    )


def lesson13():
    start(13, 1)
    # A guia termina "acabou" até 21,69. A próxima frase começa depois da respiração.
    r["tratamentoVoz"] = {
        "sha256": "cd8cb86f82a9d3dfe9245007284ec2331e31c954e38f3309b32f88f3ba463804",
        "tempos": [
            [20.92, 20.92],
            [21.57, 21.7],
            [21.58, 21.94],
            [21.66, 22.22],
            [22.09, 22.29],
            [22.54, 22.54],
        ],
    }
    stage(
        rect(29, 28, 942, 603, K, 20)
        + d(764, 140, 62, F)
        + d(804, 108, 62, K)
        + tree(204, 355, 1.74)
        + tree(802, 326, 1.56)
        + outline("M258 529L470 168H612L761 529Z", A)
        + p("M259 529L470 168L620 529Z", G)
        + p("M377 529L468 317L559 529Z", K)
        + "".join(d(i * 131, 82 + 47 * (i % 3), 6, W) for i in range(1, 6)),
        None,
        1,
    )
    a = stage(choices(), 1, 6)
    layer(wifi(815, 132, 0.7, False), 2, 6)
    layer(rect(450, 105, 111, 53, F, 6, 6) + rect(564, 113, 13, 38, K, 3) + b(459, 111, 16, 39, 1, R), 3, 6)
    gesture(3, "cara-preocupada", 1.38, D)
    zoom(a, 4, 5, 1.47)
    layer(mark(182, 137), 5, 6)
    stage(choices() + wifi(819, 109, 0.64), 6)
    layer(mark(679, 245), 8)
    gesture(8, "apresentar")
    finish()
    start(13, 2)
    homes = "".join(house(190 + 307 * j, 375, 0.82) for j in range(3))
    stage(homes, None, 1, "De casa")
    stage(screen(paper(0, 0, 1.13), 492, 325, 1.95), 1, 3)
    layer(mark(710, 425, False, 1.21), 2, 3)
    stage(homes + l("M196 243L431 150M808 241L574 150M501 159V253", T, 11) + paper(500, 139, 1.24), 3, 5)
    gesture(4, "cara-curiosa", 1.4, B)
    a = stage(
        notebook(186, 333)
        + bino(515, 326, 0.99)
        + lock(826, 336)
        + tag("Editar", 188, 542, 246)
        + tag("Ver", 505, 542, 211, T)
        + tag("Sem acesso", 824, 542, 292, U, W, 41),
        5,
        9,
        "Quem pode abrir?",
    )
    layer(mark(500, 190), 7, 9, seca=True)
    gesture(7, "apresentar")
    layer(
        app(
            "Texto",
            wifi(238, 291, 0.97, False)
            + paper(679, 297, 1.75)
            + txt("Guardar em", 551, 502, 33)
            + tag("Este PC", 554, 572, 260)
            + tag("Salvar", 846, 572, 200, T)
            + cursor(585, 598, 0.68),
        ),
        9,
        10,
        seca=True,
    )
    layer(
        app(
            "Arquivos",
            tag("Abrir", 112, 164, 135, C, K, 37)
            + tag("Copiar", 283, 164, 171, C, K, 36)
            + tag("Compartilhar", 711, 164, 345)
            + txt("Este PC", 148, 301, 41)
            + tag("Nuvem", 150, 427, 219, C, U)
            + paper(465, 374, 1.4)
            + txt("Mapa", 469, 542, 52)
            + cursor(720, 188, 0.91),
        ),
        10,
        seca=True,
    )
    finish()


def jaguar(x, y, k=1):
    ears = "".join(dot(j * 69, -68, 32, G, 6) + d(j * 69, -68, 19, K) for j in (-1, 1))
    face = (
        dot(0, 0, 89, G, 6)
        + d(0, 42, 42, F)
        + p("M-19 11H19Q0 53 -19 11Z", K)
        + l("M0 30V43M-19 47Q-12 58 0 43Q13 58 22 47", K, 5)
    )
    spots = "".join(
        d(j * 41, -12, 11, K) + d(j * 39, -15, 4, W) + d(j * 60, 28, 9, K) + d(j * 27, -52, 10, K)
        for j in (-1, 1)
    )
    return g(ears + face + spots + d(0, -67, 8, K), x, y, k)


def armadillo(x, y, k=1):
    return g(
        l("M-61 3L-155 39M-51 24V60M49 25V60", "#7a5039", 17)
        + outline("M-101 31C-112 -91 93 -119 95 31Z", "#bc7643")
        + l("M-40 27Q-54 -36 -22 -61M0 29Q-23 -12 12 -64M40 29Q15 -22 47 -54", "#713b30", 7)
        + outline("M64 25Q82 -62 150 33Z", "#e9b884")
        + d(108, 8, 6, K)
        + d(150, 32, 10, K),
        x,
        y,
        k,
    )


def lesson14():
    start(14, 1)
    stage(
        rect(137, 112, 721, 430, M, 27, 7)
        + l("M496 123V530", T, 10)
        + toucan(310, 315, 1.12)
        + halo(571, 175, 232, 268, T)
        + txt("?", 688, 337, 101),
        None,
        2,
    )
    gesture(1, "bracos-abertos", 1.42, D)
    stage(
        tag("Deste álbum?", 275, 326, 366) + tag("E", 509, 326, 78, T) + tag("É nova?", 741, 326, 306),
        2,
        4,
        "Duas perguntas",
    )
    layer(mark(260, 464) + mark(738, 464), 3, 4)
    a = stage("", 4, None, "Quais entram?")
    player = adult(0, -25, 0.61) + dot(29, 48, 31, W, 4) + d(31, 45, 12, K) + d(53, 58, 7, K)
    for j, icon in enumerate(
        [jaguar(0, 0, 0.71), toucan(0, 0, 0.57), player, frog(0, 0, 0.73), toucan(0, 0, 0.57)]
    ):
        x = 132 + j * 184
        layer(
            rect(x - 84, 181, 167, 234, C, 20, 5) + g(icon, x, 305) + txt(j + 1, x, 482, 49),
            [4, "o tucano, que já", "um jogador de futebol", "o sapo, novinho", "e o tucano de novo"][j],
        )
        layer(mark(x, 566, j in (0, 3), 0.92), 6)
    zoom(a, 5, 6, 1.48)
    gesture(6, "joinha-cima", 1.41, D)
    gesture(8, "apresentar")
    finish()
    start(14, 2)
    # Apresente o mural inteiro antes de examinar a manchete, a foto e o crédito.
    a = stage(
        b(219, 187, 549, 42, 17, C)
        + rect(125, 322, 295, 240, C, 15)
        + rect(568, 322, 295, 240, M, 15)
        + txt("Foto", 275, 463, 51)
        + txt("Desenho", 718, 463, 51),
        None, 8, "Rascunho do mural",
    )
    layer(tag("30 pegadas", 500, 208, 609), 1, 8)
    layer(rect(119, 317, 315, 254, C, 14, 5) + adult(275, 441, 0.84), 2, 8)
    layer(rect(553, 317, 320, 254, M, 14, 5) + armadillo(731, 435, 0.82), 3, 8)
    gesture(4, "cara-preocupada")
    layer(halo(182, 150, 639, 117), 5, "A imagem tem permissão")
    layer(halo(99, 296, 355, 297), "A imagem tem permissão", "O crédito diz")
    layer(halo(533, 296, 361, 297), "O crédito diz", 6)
    gesture(5, "pensar", 1.5, D)
    zoom(a, 6, 8, 1.48)
    stage(
        tag("Contagem", 198, 425, 283)
        + tag("Permissão", 499, 425, 281, T)
        + tag("Crédito", 801, 425, 273)
        + mark(201, 260)
        + mark(496, 260)
        + mark(802, 260),
        8,
        9,
    )
    stage(paper(500, 328, 1.82) + txt("?", 709, 323, 99), 9, 10, "Conferir os registros")
    a = layer(
        app(
            "Mensagens",
            rect(61, 157, 416, 334, C, 9)
            + txt("Registros", 265, 257, 55)
            + paper(260, 371, 1.1)
            + txt("Anexo", 736, 174, 41)
            + bird(664, 294, 0.66)
            + house(871, 293, 0.57)
            + txt("Desenho", 657, 414, 36)
            + txt("Foto", 865, 414, 36)
            + tag("Enviar", 826, 572, 216, T),
        ),
        10,
        seca=True,
    )
    layer(cursor(853, 580, 0.65), "Envie a imagem")
    zoom(a, 10, None, 1.46)
    finish()


if __name__ == "__main__":
    bg()
    for n in sys.argv[1:] or range(1, 15):
        if int(n) not in range(1, 15):
            raise SystemExit("Use uma aula de 1 a 14")
        globals()[f"lesson{int(n)}"]()
