"""Missão Aurora. Painéis vetoriais e planos ligados à fala do caderno integrado."""

import hashlib
import json
from pathlib import Path

from estacao_mata import (
    A,
    C,
    F,
    G,
    K,
    L,
    M,
    R,
    T,
    U,
    W,
    arr,
    binart,
    cursor,
    dot,
    envelope,
    folder,
    g,
    halo,
    house,
    lock,
    mark,
    outline,
    paper,
    pot,
    radio,
    rect,
    screen,
    sun,
    tag,
    txt,
    wifi,
)
from vetores_aula import box as b
from vetores_aula import dot as d
from vetores_aula import line as l
from vetores_aula import path as p
from vetores_aula import piece

ROOT = Path(__file__).resolve().parents[3]
COURSE = "computacao-inventor"
DEST = ROOT / "art/aulas/receitas" / COURSE
DEST.mkdir(exist_ok=True, parents=True)
clips = json.loads(
    (ROOT / f"art/aulas/direcao/{COURSE}.json").read_text(encoding="utf8")
)["clipes"]
H, Z, D, B = "helena", "zappy", "dede-inventor", "debinha-inventor"
N, V, Q, S = "#10244a", "#6159dc", "#51e6d3", "#ecf5ff"


def star(x, y, k=1, col=G):
    return g(
        outline(
            "M0 -59L19 -20L60 -14L30 16L37 59L0 39L-37 59L-30 16L-60 -14L-19 -20Z",
            col,
            5,
        ),
        x,
        y,
        k,
    )


def wheel(x, y, k=1):
    return g(
        dot(0, 0, 50, K) + d(0, 0, 34, "#6381a6") + d(0, 0, 16, W) + d(0, 0, 8, K),
        x,
        y,
        k,
    )


def rover(x, y, k=1):
    return g(
        l("M-101 -28V-164L-138 -188M44 -67V-132", K, 12)
        + dot(-138, -188, 16, A, 5)
        + rect(-9, -174, 140, 69, W, 27, 6)
        + rect(9, -163, 106, 45, N, 18)
        + d(39, -142, 10, Q)
        + d(85, -142, 10, Q)
        + outline("M-154 -82H92L158 -29V21H-105L-154 -7Z", G, 7)
        + rect(-132, -65, 132, 47, U, 7, 5)
        + l("M-95 -63V-21M-49 -63V-21M-127 -42H-4", C, 4)
        + d(118, -13, 12, W)
        + "".join(wheel(i, 35) for i in (-108, 0, 108)),
        x,
        y,
        k,
    )


def moon():
    return (
        b(0, 0, 1000, 690, 24, N)
        + "".join(
            d(30 + i * 107 % 942, 32 + i * 83 % 363, i % 3 + 1.6, C) for i in range(38)
        )
        + d(810, 144, 83, U)
        + p("M736 110Q814 79 818 129T882 185Q791 180 779 140Z", Q)
        + p("M0 458Q320 290 1000 477V690H0Z", "#9aaede")
        + p("M0 528Q500 385 1000 545V690H0Z", "#d2ddf8")
        + "".join(
            b(45 + i * 177, 544 + i % 3 * 42, 114, 23, 12, "#a7b5da") for i in range(5)
        )
    )


def studio():
    s = b(0, 0, 1920, 1080, 0, N) + g(moon(), -180, -220, 2.28)
    s += p("M0 0H1920V64H1680L1600 119H320L237 64H0Z", K) + b(605, 55, 710, 18, 9, Q)
    s += (
        p("M0 750H1920V1080H0Z", "#38558b")
        + b(0, 746, 1920, 37, 5, K)
        + b(0, 756, 1920, 7, 1, Q)
    )
    for x in (52, 1868):
        s += (
            rect(x - 64, 32, 128, 725, "#395b8e", 38, 8)
            + b(x - 24, 132, 48, 440, 19, N)
            + b(x - 10, 151, 20, 345, 10, Q)
        )
    for i in range(11):
        s += l(f"M{i * 192} 783L{i * 307 - 574} 1080", "#516ca0", 5)
    s += l("M0 882H1920M0 1025H1920", "#516ca0", 5)
    piece("aurora-base", s)


def when(t):
    if isinstance(t, tuple):
        return dict(**{**when(t[0]), "offset": t[1]})
    if isinstance(t, int):
        a = cl["planos"][t]
        after = t and any(
            x.get("pausaS") and x["ancora"] == cl["planos"][t - 1]["ancora"]
            for x in cl["eventos"]
        )
        return {
            "fala": a["ancora"],
            "offset": 0.24 if after else 0,
            "vez": a.get("ocorrencia", 1),
        }
    return {"fala": t, "offset": 0} if t else None


def span(start=None, end=None):
    return {k: when(v) for k, v in [("de", start), ("ate", end)] if v is not None}


def act(t, pose, who=H, secs=1.2):
    r["gestos"].append(
        {
            "ator": who,
            "em": when(t) if t is not None else 0.42,
            "pose": pose,
            "segundos": secs,
        }
    )


def start(n, part):
    global r, cl, key
    cl = clips[(n - 1) * 2 + part - 1]
    key = f"aurora-{n:02}-{part}"
    r = {
        "versao": 1,
        "cenario": "aurora-base",
        "esperaViva": True,
        "atores": [],
        "pecas": [],
        "camera": [],
        "gestos": [],
        "situacoes": [],
        "dialogos": [],
        "som": {"ambiente": "nenhum", "efeitos": []},
    }
    for who in cl["elenco"]:
        x, y, k = {
            H: (218, 151, 1.1),
            Z: (1614, 40, 0.57),
            B: (1682, 391, 0.86),
            D: (1682, 391, 0.86),
        }[who]
        if who in (D, B) and Z not in cl["elenco"]:
            x, y, k = 1678, 263, 1
        if who in (D, B) and D in cl["elenco"] and B in cl["elenco"]:
            x, y, k = (1576, 394, 0.65) if who == D else (1801, 438, 0.62)
        r["atores"].append({"id": who, "x": x, "y": y, "escala": k})
    for e in cl["eventos"]:
        if e.get("pose") == "falando":
            who, f = e["alvo"], e["ancora"]
            name = "fala-" + hashlib.sha256((who + "\n" + f).encode()).hexdigest()[:24]
            r["dialogos"].append({"ator": who, "fala": f, "tomada": name})
    if n == part == 1:
        r["camera"].append(
            {
                "alvo": H,
                "plano": "medio-da-professora",
                "zoom": 2.08,
                "centroX": 960,
                "centroY": 307,
                "entradaS": 0,
                "saidaS": 0,
                "ate": when(1),
                "compor": [{"ids": [H], "dx": 742, "dy": -66, "escala": 1}],
            }
        )
        act(None, "aceno", secs=1.55)
    else:
        act(None, "apresentar")


def layer(svg, start=None, end=None, x=0, y=0, w=1000, h=700, moves=(), **opts):
    name = f"{key}-{len(r['pecas']):02}"
    piece(name, svg, w, h)
    obj = dict(
        arte=name,
        id=name,
        x=x + 460,
        y=y + 173,
        escala=1,
        entrada="fixa",
        seca=True,
        **span(start, end),
        **opts,
    )
    if moves:
        obj["mover"] = [
            {"em": when(t), "x": 460 + a, "y": 173 + c, "duracao": dur, "arco": arc}
            for t, a, c, dur, arc in moves
        ]
    r["pecas"].append(obj)
    return name


def zoom(name, t, until, z=1.48):
    r["camera"].append(
        dict(
            alvo=name,
            plano="detalhe",
            zoom=z,
            centroX=960,
            centroY=519,
            entradaS=0,
            saidaS=0,
            **span(t, until),
            compor=[{"ids": cl["elenco"], "ocultar": True, "firme": True}],
        )
    )


def stage(svg, start=None, end=None, title=None, close=False):
    s = (
        rect(5, 10, 990, 677, N, 36, 7)
        + rect(6, 0, 988, 666, S, 35, 6)
        + b(400, 671, 200, 7, 3, Q)
    )
    if title:
        s += tag(title, 500, 77, 843, N, W, 50)
    name = layer(s + svg, start, end)
    if close:
        zoom(name, start, end)
    return name


def finish():
    for e in cl["eventos"]:
        if e.get("pausaS"):
            act(e["ancora"], "cara-curiosa", secs=0.84)
        if e.get("pose") == "falando" and e["alvo"] != Z:
            act(e["ancora"], "cara-curiosa", e["alvo"], 1.05)
    r["situacoes"] = [{"acao": cl["titulo"], "ilustracao": r["pecas"][0]["id"]}]
    (DEST / (cl["clipe"] + ".json")).write_text(
        json.dumps(r, ensure_ascii=False, indent=2) + "\n", encoding="utf8"
    )


def cards(items, y=293, h=180, active=-1):
    w = 905 / len(items)
    return "".join(
        rect(50 + w * i, y, w - 13, h, G if i == active else W, 22, 4)
        + txt(a, 44 + w * (i + 0.5), y + h * 0.5 + 17, 51, K, w - 40)
        for i, a in enumerate(items)
    )


def badge(items, active=-1, y=155):
    return "".join(
        tag(
            s,
            500,
            y + 151 * i,
            803,
            T if i == active else W,
            W if i == active else K,
            51,
        )
        for i, s in enumerate(items)
    )


def battery(x, y, q=3, k=1):
    return g(
        rect(-103, -55, 194, 110, W, 14, 7)
        + b(94, -25, 21, 50, 5, K)
        + "".join(b(i * 35 - 90, -41, 29, 82, 4, T if i < q else C) for i in range(5)),
        x,
        y,
        k,
    )


def sandwich(x, y, k=1):
    return g(
        rect(-133, -20, 266, 70, A, 34, 5)
        + rect(-150, -46, 300, 41, L, 18, 6)
        + p("M-120 -46L0 3L109 -48Z", G)
        + rect(-141, -97, 282, 59, "#8c4233", 29, 6)
        + outline("M-140 -94C-130 -208 130 -208 140 -94Z", G)
        + "".join(d(i, -132, 6, F) for i in range(-70, 100, 35)),
        x,
        y,
        k,
    )


def bus(x, y, k=1):
    return g(
        rect(-191, -153, 384, 185, G, 38, 7)
        + "".join(rect(i, -129, 78, 84, C, 12, 5) for i in (-171, -78, 15, 108))
        + wheel(-108, 25, 0.78)
        + wheel(117, 25, 0.78)
        + b(-180, -25, 360, 9, 3, U)
        + d(182, 0, 9, W),
        x,
        y,
        k,
    )


def lesson1():
    start(1, 1)
    layer(
        screen(star(66, -15, 0.52) + rover(-54, 30, 0.44), 505, 306, 2.25)
        + arr(509, 580, 1.2),
        1,
        2,
    )
    layer(rover(200, 373, 1.01), 4, 7)
    layer(envelope(502, 315, 1.1), 5, 7)
    layer(star(815, 297, 1.78), 6, 7)
    act(4, "apresentar")
    a = stage(
        bus(245, 379, 0.95)
        + tag("Linha 702", 708, 176, 425)
        + tag("4 minutos", 708, 330, 425)
        + tag("Lotado? Sim", 708, 484, 425),
        9,
        13,
    )
    layer(tag("4 − 2 = 2 min", 708, 330, 425, T), 10, 11)
    layer(halo(486, 121, 445, 102), 11, 12)
    layer(halo(486, 428, 445, 102), 12, 13)
    zoom(a, 10, 13)
    stage(bus(488, 323, 1.06) + cards(["Texto", "Número", "Lógico"], 438, 134), 13, 14)
    stage(
        bus(490, 304, 0.92)
        + cards(["Linha 702", "4 minutos", "Lotado? Sim"], 429, 146),
        14,
        16,
    )
    layer(halo(348, 427, 294, 148, T), 15, 16)
    stage(house(500, 384, 1.62) + tag("108", 668, 287, 165), 16, 17)
    stage(moon() + rover(488, 433, 1.84) + tag("Lua 7", 492, 129, 330), 17)
    act(17, "apresentar")
    finish()
    start(1, 2)
    a = stage(
        sandwich(500, 384, 1.41) + tag("Dá para comprar?", 500, 537, 776), None, 2
    )
    zoom(a, 1, 2)
    stage(
        cards(["Saldo", "Comparar", "?"], 250, 161)
        + arr(344, 331, 0.65)
        + arr(647, 331, 0.65)
        + tag("Entrada", 192, 172, 275),
        2,
        5,
        close=True,
    )
    layer(tag("Saída", 794, 172, 273, T) + tag("Sim ou não", 794, 502, 300, T), 3, 5)
    layer(tag("Regra", 496, 173, 265, V), 4, 5)
    stage(
        sandwich(264, 364, 1.23)
        + rect(537, 149, 371, 274, U, 33, 6)
        + tag("Dedé", 722, 239, 310, N)
        + b(563, 320, 75, 56, 10, G)
        + cards(["Preço  R$ 6", "Saldo  R$ 3"], 479, 112),
        5,
        9,
    )
    layer(tag("3 < 6", 497, 78, 341, R), 8, 9)
    act(8, "cara-preocupada", D)
    stage(
        cards(["Dedé", "Comparar", "?"])
        + tag("Nome", 199, 195, 277)
        + arr(344, 379, 0.63)
        + arr(647, 379, 0.63),
        9,
        11,
    )
    layer(tag("Falta o saldo", 499, 548, 528, R), 10, 11)
    stage(
        rover(268, 382, 1.02)
        + tag("Lua 5", 253, 530, 341)
        + battery(710, 298)
        + tag("Carga", 710, 529, 350, T),
        11,
        12,
        "Qual veículo?",
        True,
    )
    layer(battery(710, 298, 4), "Se a carga mudar", 12)
    stage(
        rover(497, 337, 1.16) + cards(["Lua 7", "4 células", "Conectado?"], 488, 114),
        12,
    )
    act(12, "apresentar")
    finish()


def door(x, y, k=1, col=U):
    return g(
        rect(-71, -132, 142, 236, col, 6, 6)
        + dot(46, -10, 11, G, 4)
        + rect(-48, -111, 96, 66, C, 7, 4)
        + l("M-89 105H89", K, 9),
        x,
        y,
        k,
    )


def rock(x, y, k=1):
    return g(
        outline("M-52 0L0 -46L52 0L0 52Z", V, 6) + p("M-39 0L0 -34L-9 0Z", C), x, y, k
    )


def trail():
    return (
        "".join(
            rect(275 + 148 * i, 105 + 149 * j, 144, 144, W, 8, 3)
            for j in range(3)
            for i in range(3)
        )
        + rover(345, 494, 0.36)
        + dot(494, 325, 55, N, 7)
        + d(492, 334, 38, "#445777")
        + l("M646 196V117M612 203H679", K, 7)
        + wifi(648, 162, 0.38)
    )


def lesson2():
    start(2, 1)
    stage(door(496, 357, 1.4) + tag("Laboratório", 490, 580, 578), None, 1)

    def route(bad=False):
        return (
            cards(
                [
                    "Escada",
                    "3ª porta" if bad else "Esquerda",
                    "Esquerda" if bad else "3ª porta",
                ],
                387,
                139,
            )
            + outline("M78 322V254H146V189H217V127H286V322Z", C, 6)
            + arr(495 if not bad else 794, 241, 1.28, 180)
            + door(798 if not bad else 495, 231, 0.92, T if not bad else R)
        )

    stage(route(), 1, 2)
    stage(route(True), 2, 4, close=True)
    layer(halo(344, 381, 603, 151), 3, 4)
    stage(door(495, 319, 1.56, R) + tag("Sala dos professores", 500, 559, 760, N), 4, 6)
    stage(route(), 6, 7, "Algoritmo")
    stage(
        cards(["Escada", "Esquerda", "3ª porta"], 146, 140)
        + cards(["Escada", "3ª porta", "Esquerda"], 349, 140),
        7,
        9,
        close=True,
    )
    layer(halo(343, 132, 609, 380), 8, 9)
    stage(trail(), 9)
    act(10, "apresentar")
    finish()
    start(2, 2)

    def table(i):
        x = 132 + 184 * i
        return l(f"M{x - 57} 339v100m114 0V339", K, 15) + rect(
            x - 75, 299, 150, 49, G, 10, 5
        )

    def box1(x, y):
        return rect(x - 55, y - 48, 110, 56, V, 17, 5) + l(
            f"M{x - 48} {y - 27}h96", W, 5
        )

    def phones(x, y):
        return l(f"M{x - 40} {y - 34}v-20a40 40 0 0 1 80 0v20", U, 14) + "".join(
            rect(x + i - 11, y - 50, 23, 51, K, 9) for i in (-40, 40)
        )

    desk = "".join(table(i) for i in range(5))
    stage(desk + box1(314, 286) + phones(688, 286), None, 4)
    layer(arr(132, 532), 1, 4, moves=[((1, 0.23), 183, 0, 0.65, 0)])
    layer(halo(243, 197, 143, 110, T), 2, 4)
    stage(
        badge(["Avançar", "Olhar", "Se houver algo, recolher"], y=220),
        4,
        6,
        "Repetir por carteira",
        True,
    )
    layer(halo(91, 464, 817, 110), 5, 6)
    stage(desk + box1(314, 286) + phones(688, 286), 6, 11)
    layer(
        "".join(
            dot(132 + 184 * i, 515, 43, U) + txt(i + 1, 132 + 184 * i, 533, 47, W)
            for i in range(5)
        ),
        8,
        9,
    )
    layer("".join(mark(132 + 184 * i, 210, False, 0.83) for i in (0, 2, 4)), 10, 11)
    stage(
        "".join(
            (rock if i != 1 else lambda x, y: dot(x, y, 43, W, 6))(165 + 220 * i, 309)
            for i in range(4)
        )
        + cards(["Pedra", "Vazio", "Pedra", "Pedra"], 425, 125),
        11,
        12,
        "Avançar e observar",
        True,
    )
    layer(
        arr(165, 188, 0.67, 90),
        "Primeiro avanço",
        12,
        moves=[(("depois observo", 0.1), 220, 0, 0.52, 0)],
    )
    stage(trail(), 12)
    act(12, "apresentar")
    finish()


def flow(
    number, operation, second, entry, selected=1, result="", branch="", compare=False
):
    # Mesma distribuição da janela Fluxograma. O diagrama fica à esquerda do formulário.
    s = (
        rect(4, 6, 992, 677, W, 23, 5)
        + b(8, 9, 984, 58, 14, "#e9e8ff")
        + txt("Fluxograma", 143, 49, 38)
        + txt("Monte e teste", 653, 104, 35)
    )
    s += rect(20, 83, 472, 570, S, 17) + txt("Início", 252, 128, 30)
    s += tag("+ Adicionar bloco", 638, 160, 247, U, W, 28) + tag(
        "Remover", 871, 160, 170, S, K, 28
    )
    s += l("M250 137V167", K, 4)
    if branch:
        s += p("M102 232L250 161L398 232L250 303Z", C) + l(
            "M102 232L250 161L398 232L250 303Z", U, 5
        )
        s += (
            l("M102 232H47V484H108", T if branch == "Não" else K, 6)
            + arr(103, 484, 0.29, 0)
            + l("M398 232H460V361H402", T if branch == "Sim" else K, 6)
            + arr(401, 361, 0.29, 180)
        )
        s += (
            txt("Não", 65, 214, 26)
            + txt("Sim", 435, 214, 26)
            + txt(f"1 · {operation} {number}?", 250, 241, 27, K, 245)
        )
        s += rect(114, 327, 277, 69, M if branch == "Sim" else W, 6, 3) + txt(
            "2 · " + second, 252, 372, 29
        )
        s += rect(114, 451, 277, 67, M if branch == "Não" else W, 6, 3) + txt(
            "3 · Trocar por 0" if compare else "Fim", 252, 495, 29
        )
        if compare:
            s += (
                l("M250 518V574M391 361H425V597H324", K, 4)
                + rect(178, 572, 145, 52, M, 23)
                + txt("Fim", 250, 608, 28)
            )
        else:
            s += l("M250 397V440", K, 4) + arr(250, 436, 0.28, 90)
    else:
        s += (
            rect(74, 173, 356, 88, M if selected == 1 else W, 9, 4)
            + txt(f"1 · {operation} {number}", 250, 229, 32, K, 332)
            + l("M250 261V348", K, 4)
            + arr(250, 340, 0.3, 90)
        )
        if second:
            s += (
                rect(74, 362, 356, 88, M if selected == 2 else W, 9, 4)
                + txt("2 · " + second, 250, 417, 32, K, 318)
                + l("M250 451V517", K, 4)
                + arr(250, 510, 0.3, 90)
            )
        y = 526 if second else 362
        s += rect(154, y, 193, 62, M, 24) + txt("Fim", 249, y + 41, 31)
    fields = [
        (
            f"Bloco {selected}",
            operation + ("?" if branch else "") if selected == 1 else second.split()[0],
        ),
        ("Número", str(number) if selected == 1 else second.split()[-1]),
        (
            "Sim" if branch else "Seguir",
            "Bloco 2" if selected == 1 and second else "Fim",
        ),
    ]
    if branch:
        fields.append(("Não", "Bloco 3" if compare else "Fim"))
    fields.append(("Entrada", str(entry)))
    for i, (field, value) in enumerate(fields):
        y = 239 + 60 * i
        s += (
            txt(field, 597, y, 29)
            + rect(692, y - 37, 263, 50, S, 10)
            + txt(value, 823, y, 29, K, 242)
        )
    s += (
        rect(520, 511, 218, 68, W, 14, 4)
        + txt("Um passo", 628, 555, 34)
        + rect(758, 511, 186, 68, U, 14)
        + txt("Rodar", 850, 555, 34, W)
    )
    if result:
        s += rect(515, 600, 453, 61, M, 12) + txt(result, 742, 641, 31, K, 425)
    return s


def demo(frames):
    first = None
    for i, (anchor, svg, point) in enumerate(frames):
        end = frames[i + 1][0] if i + 1 < len(frames) else len(cl["planos"]) - 1
        art = layer(svg + (cursor(*point, 0.54) if point else ""), anchor, end)
        first = first or art
    r["pecas"][next(i for i, item in enumerate(r["pecas"]) if item["id"] == first)][
        "ate"
    ] = when(end)
    zoom(first, frames[0][0], end, 1.46)


def ball(x, y, k=1):
    return g(
        dot(0, 0, 88, W, 7)
        + outline("M-36 -12L-3 -40L39 -14L26 31H-21Z", N, 4)
        + l(
            "M-36 -12L-82 -28M-3 -40V-86M39 -14L82 -29M26 31L49 70M-21 31L-48 70", N, 7
        ),
        x,
        y,
        k,
    )


def lesson3():
    start(3, 1)
    # Há um falso começo isolado da guia entre "conta" e o Dedé.
    r["tratamentoVoz"] = {
        "sha256": "5d38c1fda797daf2770eac3e7c3848e9d2ddcc02323a9c590d29d9d1c7862ed4",
        "silenciar": [[45.18, 45.61]],
    }
    stage(
        b(36, 41, 924, 569, 24, T) + l("M500 45V606", W, 8) + dot(500, 331, 150, T, 7),
        None,
        1,
    )
    layer(
        ball(90, 90, 0.9),
        None,
        1,
        101,
        351,
        180,
        180,
        moves=[((0, 0.3), 358, 122, 0.85, 90), ((0, 1.17), 627, 351, 0.86, 40)],
    )
    stage(cards([8, 15, 12], 169, 150), 1, 6, "10 ou mais?")
    layer(tag("Contador   0", 500, 503, 550), 2, 4)
    layer(mark(193, 368, False, 0.8), 3, 4)
    layer(tag("+ 1 por pessoa", 500, 500, 590, V), 4, 6)
    stage(
        cards([8, 15, 12], 169, 150)
        + mark(193, 368, False)
        + mark(495, 368)
        + mark(790, 368)
        + tag("Contador   2", 500, 521, 550, T),
        6,
        7,
    )
    stage(ball(210, 316, 1.16) + tag("15 + 12 = 27", 643, 328, 510), 7, 9)
    stage(cards(["2 pessoas", "27 embaixadinhas"]) + ball(488, 161, 0.96), 9)
    finish()
    start(3, 2)
    stage(
        screen(txt("12+", 0, 33, 93, U), 500, 313, 1.69)
        + tag("Cineclube", 500, 576, 550),
        None,
        1,
    )
    stage(cards(["10", "12", "15"], 243, 134), 1, 10, "Idade maior que 12?")
    layer(mark(189, 471, False), 2, 10)
    layer(mark(792, 471), 3, 10)
    layer(mark(491, 471, False), 4, 10)
    act(4, "cara-surpresa", B)
    layer(halo(335, 219, 312, 325), 8, 10)
    stage(
        cards(["10", "12", "15"], 243, 134)
        + mark(189, 471, False)
        + mark(792, 471)
        + mark(491, 471),
        10,
        11,
        "Idade maior ou igual a 12?",
        True,
    )

    def test(limit=3, choice="?", result="", value=3):
        return flow(
            limit,
            "Maior que",
            "Trocar por 1",
            value,
            result=result,
            branch=choice,
            compare=True,
        )

    demo(
        [
            (11, test(), None),
            ("Escolho a entrada", test(), (844, 472)),
            ("clico em Um passo", test(), (685, 557)),
            ("A seta do não", test(3, "Não", "3 não é maior que 3"), None),
            ("Clico no losango", test(), (301, 258)),
            ("troco três por dois", test(2), (842, 300)),
            ("Depois uso Rodar", test(2), (898, 548)),
            ("e testo antes", test(2, "Não", "Resultado 0", 2), None),
            ("no limite e depois", test(2, "Sim", "Resultado 1"), None),
            (("no limite e depois", 0.78), test(2, "Sim", "Resultado 1", 4), None),
        ]
    )
    stage(
        wifi(500, 268, 1.06) + cards(["2", "6", "4"], 434, 133),
        12,
        None,
        "Leituras da antena",
    )
    act(12, "apresentar")
    finish()


def buns(groups, empty=False):
    return "".join(
        rect(63 + 180 * j, 217, 153, 226, W, 26, 5)
        + (
            ""
            if empty and j == groups - 1
            else "".join(
                dot(140 + j * 180, 256 + 72 * i, 32, G, 4)
                + d(131 + j * 180, 246 + 72 * i, 11, F)
                for i in range(3)
            )
        )
        for j in range(groups)
    )


def panel(x, y):
    return (
        l(f"M{x} {y}v114m-55 0h110", K, 16)
        + rect(x - 112, y - 92, 224, 162, U, 7, 6)
        + l(f"M{x - 37} {y - 90}v158m74 0v-158M{x - 110} {y - 11}h220", C, 6)
    )


def lesson4():
    start(4, 1)
    stage(g(buns(1), 240, -182, 1.8), None, 1, "3 por pessoa")
    stage(g(buns(4), 90, 0), 1, 2, "4 pessoas")
    stage(buns(5, True), 2, 3, "5 pessoas")
    layer(mark(855, 322, False), (2, 0.63), 3)
    stage(cards(["Pessoas", "×", "3"], 257, 153, 0), 3, 5)
    layer(tag("Parâmetro", 196, 160, 291, V), 4, 5)
    stage(cards(["5", "× 3", "?"]), 5, 6)
    stage(buns(5), 6, 7, "5 × 3 = 15", True)
    stage(cards(["Pessoas", "× 3", "Total"]), 7, 8)
    stage(g(buns(2), 227, 0), 8, None, "2 × 3 = 6")
    act(8, "apresentar")
    finish()
    start(4, 2)
    stage(
        bus(491, 310, 1.16) + cards(["Saldo  R$ 20", "Passagem  R$ 4"], 436, 129),
        None,
        2,
    )
    stage(bus(500, 309, 1.14) + tag("20 − 4 = 16", 500, 518, 662), 2, 3)
    stage(
        "".join(bus(199 + i * 298, 282, 0.65) for i in range(3))
        + tag("20 − 4 = 16?", 500, 485, 685, R),
        3,
        4,
    )
    act(3, "cara-surpresa", D)
    stage(cards(["Viagens", "× 4", "Gasto"]), 4, 5, close=True)
    stage(cards(["20", "− gasto", "Saldo"]), 5, 6)
    stage(
        bus(291, 284, 0.88)
        + bus(704, 284, 0.88)
        + tag("20 − (2 × 4) = ?", 500, 496, 670),
        6,
        8,
    )
    layer(tag("20 − 8 = 12", 500, 496, 670, T), 7, 8)
    stage(badge(["1 viagem     20 − 4", "2 viagens     20 − 4 − 4"], y=261), 8, 10)

    def rule(second="", i=1, e=3, result=""):
        return flow("−2", "Multiplicar por", second, e, i, result)

    demo(
        [
            (10, rule(), (676, 160)),
            ("multiplico por menos dois", rule(), (815, 300)),
            ("Com três trechos", rule(result="3 × (−2) = −6"), None),
            ("Adiciono outro bloco", rule("Somar 10", 2), (642, 148)),
            ("A seta Seguir", rule("Somar 10"), (823, 352)),
            ("Sobram quatro", rule("Somar 10", 2, 3, "−6 + 10 = 4"), None),
            ("uma viagem de zero", rule("Somar 10", 2, 0, "0 + 10 = 10"), None),
        ]
    )
    stage(
        panel(289, 345)
        + panel(702, 345)
        + sun(499, 146, 0.79)
        + tag("Energia por painel", 500, 561, 682),
        11,
    )
    act(11, "apresentar")
    finish()


def sheet(values, sel=-1, names=("Raio", "Brisa", "Tora"), keys=("Vida", "Velocidade")):
    return "".join(
        txt(z, x, 112, 44, K, 288) for x, z in zip([217, 524, 799], ["Ficha", *keys])
    ) + "".join(
        rect(54, 151 + 152 * i, 883, 124, G if i == sel else W, 19, 4)
        + txt(f"{i + 1}   {name}", 212, 230 + 152 * i, 44)
        + txt(values[i], 524, 230 + 152 * i, 48, U)
        + txt([4, 5, 2][i], 799, 230 + 152 * i, 46)
        for i, name in enumerate(names)
    )


def lesson5():
    start(5, 1)
    stage(sheet([2, 5, 3]), None, 6)
    layer(halo(62, 153, 285, 417), 2, 3)
    layer(halo(416, 149, 218, 441), 4, 5)
    stage(sheet([2, 8, 3], 1) + halo(427, 307, 202, 111), 6, 7, close=True)
    stage(sheet([8, 8, 8]) + halo(427, 148, 202, 442, R), 7, 8)
    stage(sheet([2, 8, 3]), 8, 10)
    stage(sheet([2, 8, 3], 1), 10)
    act(10, "apresentar")
    finish()
    start(5, 2)
    stage(sheet([2, 8, 3]), None, 1)
    stage(badge(["Vida até 3?", "Sim    + 4", "Não    manter"], y=185), 1, 3)
    stage(sheet([2, 8, 3]), 3, 4)
    stage(sheet([6, 8, 3], 0), 4, 5)
    stage(sheet([6, 8, 3], 1), 5, 6)
    stage(sheet([6, 8, "?"], 2), 6, 7)
    stage(sheet([6, 8, 7], 2), 7, 8)
    stage(badge(["Tora    3", "Menor que 3?"], y=234), 8, 10)
    layer(tag("3 = 3", 500, 526, 500, R), 9, 10)

    def heal(n, out="", br="?"):
        return flow(4, "Menor que", "Somar 4", n, 1, out, br)

    demo(
        [
            (10, heal(3), None),
            ("Adiciono o teste", heal(3), (653, 162)),
            ("Ligo o Sim", heal(3), (789, 354)),
            ("A seta do Não", heal(3), (794, 416)),
            ("Testo com três", heal(3, "3 + 4 = 7", "Sim"), (847, 551)),
            ("e com quatro", heal(4, "4 foi mantido", "Não"), None),
        ]
    )
    stage(rover(488, 325, 1.19) + cards(["Sol", "Lua", "Íris"], 482, 126), 11)
    act(11, "apresentar")
    finish()


def film(x, y, k=1):
    return g(
        rect(-132, -102, 264, 195, N, 15, 5)
        + rect(-112, -57, 224, 112, U, 5)
        + p("M-29 -42L48 0L-29 42Z", W)
        + "".join(
            b(i, j, 24, 16, 4, S) for j in (-87, 66) for i in range(-112, 105, 39)
        ),
        x,
        y,
        k,
    )


def parcel(x, y, k=1):
    return g(
        rect(-106, -95, 212, 190, "#e69c52", 10, 5)
        + rect(-116, -111, 232, 45, G, 5, 4)
        + b(-16, -108, 32, 199, 1, F)
        + rect(29, 17, 60, 51, W, 5)
        + l("M39 34h38M39 50h24", K, 5),
        x,
        y,
        k,
    )


def lesson6():
    start(6, 1)
    stage(rover(504, 388, 1.28) + film(799, 242, 0.81), None, 1)

    def chain():
        return (
            paper(193, 260, 0.73)
            + film(496, 253, 0.82)
            + screen(rover(4, 20, 0.53), 790, 257, 0.75)
            + cards(["Roteiro", "Gravação", "Edição"], 420, 117)
        )

    stage(chain(), 1, 4)
    layer(tag("Módulos", 499, 89, 430, V), 3, 4)
    stage(screen(txt("Sem vídeo", 1, 3, 47, K, 250), 500, 367, 1.87), 4, 6)
    act(5, "cara-preocupada", D)
    stage(chain(), 6, 8)
    layer(halo(40, 408, 302, 144, T), 7, 8)
    stage(film(497, 302, 1.46) + tag("Sem som", 500, 534, 475, R), 8, 10)
    stage(chain() + halo(348, 410, 298, 140, T), 10)
    finish()
    start(6, 2)
    stage(parcel(493, 347, 1.75), None, 1)
    stage(
        parcel(191, 280, 0.88)
        + paper(493, 265, 0.8)
        + star(797, 271, 1.29)
        + cards(["Caixa", "Manual", "Peças"], 422, 108),
        1,
        2,
    )
    stage(parcel(501, 320, 1.07) + tag("Montar kits", 500, 527, 603), 2, 3)

    def kits():
        return "".join(
            tag(f"6º {letter}", 143, 232 + i * 210, 167, V)
            + "".join(parcel(323 + 164 * j, 228 + 210 * i, 0.62) for j in range(3 + i))
            for i, letter in enumerate(["A", "B"])
        )

    stage(kits(), 3, 7)
    stage(kits(), 7, 8, "2 chamadas", True)
    stage(paper(510, 337, 1.35) + tag("Um só manual", 500, 562, 677, T), 8, 10)

    def kit(op="", i=1, r=""):
        return flow(3, "Multiplicar por", op, 2, i, r)

    demo(
        [
            (10, kit(), None),
            ("Em Adicionar bloco", kit(), (640, 148)),
            ("Adiciono a operação", kit("Somar 1", 2), (832, 290)),
            ("a seta Seguir", kit("Somar 1"), (844, 359)),
            ("Na última", kit("Somar 1", 2), (845, 364)),
            ("Agora acompanho", kit("Somar 1"), (655, 538)),
            ("virou seis", kit("Somar 1", 2, "2 × 3 = 6"), None),
            ("e saiu sete", kit("Somar 1", 2, "6 + 1 = 7"), None),
        ]
    )
    stage(rover(279, 367, 1.1) + arr(497, 359) + parcel(737, 354, 1.21), 11)
    act(11, "apresentar")
    finish()


def graph(extra=False, fault=False, mode=0):
    points = [(165, 306), (478, 140), (473, 516), (822, 167), (824, 506)]
    edges = [(0, 1), (0, 2), (1, 2), (2, 4)] + ([(1, 3), (3, 4)] if extra else [])
    s = ""
    if mode == 4:
        edges.append((2, 3))
    for i, j in edges:
        a, b1 = points[i]
        x, y = points[j]
        pick = (i, j) in {
            1: [(1, 2), (2, 4)],
            2: [(0, 1), (1, 2), (1, 3)],
            3: [(0, 1), (1, 3), (3, 4)],
            4: [(2, 3)],
        }.get(mode, [])
        if fault and (i, j) == (2, 4):
            s += l(f"M{a} {b1}H596M698 {y}H{x}", R, 8) + mark(645, 511, False)
        elif mode != -1:
            s += l(f"M{a} {b1}L{x} {y}", T if pick else "#8da2c6", 20 if pick else 8)
    for (x, y), name in zip(
        points, ["Portaria", "Quadra", "Biblioteca", "Cantina", "Laboratório"]
    ):
        s += dot(x, y, 92, W, 7) + txt(name, x, y + 12, 34, K, 171)
    return s


def lesson7():
    start(7, 1)
    stage(radio(265, 341, 1.25) + wifi(515, 312, 0.79) + radio(753, 355, 1.14), None, 1)
    stage(graph(mode=-1), 1, 2)
    stage(graph(), 2, 5)
    act(3, "apresentar")
    layer(tag("Grafo", 735, 341, 264, V), 3, 4)
    stage(graph(), 5, 6, close=True)
    stage(graph(mode=1), 6, 7, close=True)
    stage(graph(), 7, 8)
    stage(graph(mode=4), 8)
    finish()
    start(7, 2)
    # Preserve o silêncio após "também" e descarte o sopro da guia.
    r["tratamentoVoz"] = {
        "sha256": "ce0423123c5261a2468214e432f5b2e3c24b19efb81b612764f6c9223908ccc7",
        "tempos": [[24.27, 24.27], [24.6, 24.73], [25.02, 25.02]],
    }
    stage(graph(), None, 0)
    stage(graph(True), 0, 4)
    act(1, "pensar", B)
    layer(tag("Grau", 717, 341, 219, V), 3, 4)
    stage(graph(True), 4, 7)
    stage(graph(True, False, 2), 7, 8, close=True)
    stage(graph(True, True), 8, 10)
    stage(graph(True, True, 3), 10, 11, close=True)
    stage(
        l("M151 329L493 157L832 329L493 532Z", U, 9)
        + "".join(
            dot(x, y, 61, W, 5) + txt(letter, x, y + 16, 51)
            for x, y, letter in [
                (151, 329, "A"),
                (493, 157, "B"),
                (493, 532, "C"),
                (832, 329, "D"),
            ]
        ),
        11,
        12,
    )
    stage(
        l("M151 329L493 157M151 329L493 532", U, 9)
        + "".join(
            dot(x, y, 61, W, 5) + txt(letter, x, y + 16, 51)
            for x, y, letter in [
                (151, 329, "A"),
                (493, 157, "B"),
                (493, 532, "C"),
                (832, 329, "D"),
            ]
        ),
        12,
    )
    act(12, "apresentar")
    finish()


def packets(order, words=("Cachorro", "come", "pizza"), y=248):
    return "".join(
        rect(55 + i * 301, y, 277, 156, W, 18, 5)
        + tag(n, 194 + i * 301, y - 9, 98, [U, T, V][n - 1])
        + txt(words[n - 1], 194 + i * 301, y + 104, 47, K, 248)
        for i, n in enumerate(order)
    )


def pizza(x, y, k=1):
    return g(
        dot(0, 0, 91, A, 5)
        + d(0, 0, 76, G)
        + "".join(d(i, j, 16, R) for i, j in [(-42, 0), (0, -46), (45, 0), (-6, 44)])
        + l("M-59 -60L59 60M-56 62L56 -62", K, 4),
        x,
        y,
        k,
    )


def lesson8():
    start(8, 1)
    # O alinhador pôs a última sílaba de "aponte" dentro da pausa e antecipou "por que".
    r["tratamentoVoz"] = {
        "sha256": "4c61b776321e9c012502ef32e2c72b368b9d3c0e6c51e32d54edb1cc80ebc4c8",
        "tempos": [
            [38.73, 38.73],
            [39.27, 39.53],
            [39.31, 39.76],
            [39.69, 39.8],
            [40.25, 40.25],
            [41.76, 41.76],
            [42.1, 42.14],
            [42.14, 42.43],
            [42.96, 42.9],
            [43.45, 43.45],
            [43.98, 43.98],
            [44.43, 44.83],
            [44.59, 45.17],
            [44.63, 45.32],
            [45.44, 45.44],
        ],
    }
    stage(envelope(274, 311, 1.22) + pizza(699, 315, 1.38), None, 1)
    stage(packets([1, 2, 3]), 1, 2)
    stage(
        "".join(
            l(f"M135 345L475 {y}L845 345", c, 8)
            for y, c in [(101, U), (345, T), (598, V)]
        )
        + radio(100, 355, 0.51)
        + radio(884, 355, 0.5),
        2,
        3,
    )
    for i in range(3):
        layer(
            dot(40, 40, 33, [U, T, V][i]) + txt(i + 1, 40, 52, 37, W),
            2,
            3,
            112,
            303,
            80,
            80,
            [
                ((2, 0.11), 432, 65 + 236 * i, 0.66, 0),
                ((2, 0.83), 780, 303, 0.88 - i * 0.16, 0),
            ],
        )
    stage(packets([3, 2, 1]) + pizza(508, 535, 0.83), 3, 5)
    act(3, "cara-surpresa", D)
    stage(packets([3, 2, 1]), 5, 8)
    layer(tag("Pacotes", 490, 558, 510), 5, 6)
    stage(packets([1, 2, 3]), 8, 10, close=True)
    stage(packets([3, 1, 2], ("AU", "RO", "RA")), 10)
    finish()
    start(8, 2)
    stage(envelope(502, 313, 1.65), None, 1)
    stage(packets([2, 2, 3]), 1, 6)
    act(2, "cara-curiosa", D)
    layer(tag("Protocolo", 493, 546, 545), 4, 5)
    act(4, "apresentar")
    stage(
        packets([1, 2, 3]) + tag("Pedir o cartão 1", 500, 545, 686, T), 6, 7, close=True
    )
    stage(
        radio(221, 339, 1.09) + tag("1?", 501, 293, 164, V) + radio(794, 339, 0.98),
        7,
        9,
    )
    stage(packets([3, 1, 3], ("FO", "GU", "ETE")), 9, 10)
    stage(packets([3, 1, 2], ("AU", "RO", "RA")), 10)
    act(10, "apresentar")
    finish()


def flags(seq):
    return l("M55 207H945", K, 8) + "".join(
        outline(f"M{73 + i * 96} 210h80v154l-40 -33l-40 33Z", col, 5)
        for i, col in enumerate(seq)
    )


def poster(x, y, k=1):
    return g(
        rect(-129, -151, 258, 302, N, 18, 6)
        + txt("FEIRA", 0, -69, 48, W)
        + rover(1, 56, 0.62),
        x,
        y,
        k,
    )


def lesson9():
    start(9, 1)
    stage(folder(253, 326, 1.55) + poster(707, 325, 1.47), None, 1)
    names = ["Cartaz final", "Cartaz final 2", "Cartaz final de verdade"]
    stage(badge(names, y=177), 1, 2)

    def catalog():
        return "".join(
            paper(111, 171 + i * 164, 0.72)
            + txt(v, 425, 187 + i * 164, 39, K, 480)
            + tag(t1, 797, 169 + i * 164, 218, U, W, 35)
            for i, (v, t1) in enumerate(
                zip(names, ["Seg. • Editor", "Seg. • PNG", "Ter. • Editor"])
            )
        )

    stage(catalog(), 2, 3, close=True)
    stage(
        rect(183, 149, 396, 354, N, 18)
        + rover(528, 393, 0.94)
        + tag("FEIRA", 709, 147, 337, V),
        3,
        4,
    )
    stage(poster(500, 331, 1.62), 4, 5)
    act(5, "cara-surpresa", B)
    stage(catalog(), 5, 8)
    layer(halo(43, 433, 894, 136, T), 7, 8)
    stage(poster(255, 348, 1.36), 8)
    layer(arr(500, 344) + poster(751, 348, 1.36), 9)
    finish()
    start(9, 2)
    seq = [G] * 4 + [R] * 3 + [G] * 2
    stage(flags(seq), None, 3)
    stage(
        flags(seq) + cards(["4 amarelas", "3 vermelhas", "2 amarelas"], 428, 141),
        3,
        6,
        close=True,
    )
    stage(flags(seq), 6, 8)
    layer(tag("4 + 3 + 2 = 9", 486, 493, 567, T), 7, 8)
    stage(flags(([G, R] * 5)[:-1]), 8, 10)
    layer(tag("1A  1V  1A  1V  1A  1V  1A  1V  1A", 500, 490, 849, V), 9, 10)
    stage(
        paper(258, 303, 1.42) + tag("Original", 257, 515, 359),
        10,
        11,
        "Helena    •    dia 6",
    )
    layer(
        arr(493, 301) + paper(732, 303, 1.42) + tag("Cópia", 731, 515, 355, T),
        "Copiar e colar",
        "Dou um nome",
    )
    layer(paper(732, 303, 1.42) + tag("Rascunho", 731, 515, 355, T), "Dou um nome", 11)
    stage(folder(505, 275, 1.44) + cards(["Dia 8", "PNG", "Dia 9"], 480, 109), 11)
    act(11, "apresentar")
    finish()


def phone(content, x=500, y=336, k=1):
    return g(
        rect(-162, -280, 324, 560, N, 38, 6)
        + b(-145, -243, 290, 464, 25, W)
        + b(-35, -266, 70, 9, 5, S)
        + d(0, 250, 15, S)
        + content,
        x,
        y,
        k,
    )


def chat(text, x, y, col=U, w=580):
    return (
        rect(x, y, w, 96, col, 30)
        + p(f"M{x + 25} {y + 78}l-5 43l57 -41Z", col)
        + txt(text, x + w / 2, y + 64, 44, W, w - 45)
    )


def mic(x, y, k=1):
    return g(
        rect(-45, -115, 90, 164, T, 45, 6)
        + l("M-80 -28V-9A80 80 0 0 0 80 -9V-28M0 70V110M-47 110H47", N, 13)
        + l("M-40 -69H-18M-40 -38H-18M-40 -7H-18", W, 7),
        x,
        y,
        k,
    )


def tokens(x, y):
    return "".join(
        rect(x + 51 * i, y, 38, 57, S, 8, 3) + d(x + 51 * i + 19, y + 28, 8, K)
        for i in range(4)
    )


def lesson10():
    start(10, 1)
    layer(
        phone(star(0, -85, 1.26) + txt("1 nova mensagem", 0, 93, 29, K, 268)), None, 1
    )
    stage(
        chat("Perfil desconhecido", 64, 82)
        + chat("Ganhe uma roupa rara!", 184, 221, V, 727)
        + chat("Envie seu código", 64, 360),
        1,
        3,
    )
    layer(tag("05:00", 760, 550, 296, R), 2, 3)
    act(2, "cara-preocupada", D)
    stage(
        cards(["Desconhecido", "Pressa", "Código"], 406, 123)
        + dot(204, 254, 77, V)
        + txt("?", 204, 283, 98, W)
        + dot(494, 254, 76, W, 5)
        + l("M494 199V254L529 277", K, 9)
        + tokens(699, 223),
        3,
        4,
        close=True,
    )
    stage(
        phone(tokens(-95, 0) + txt("Código", 3, -94, 44), 239, 329, 0.84)
        + arr(492, 350, 1.22)
        + lock(744, 354, 1.24),
        4,
        7,
    )
    layer(mark(494, 348, False, 1.65), 6, 7)
    stage(
        envelope(239, 285, 1.04)
        + phone(mic(0, -33, 1.05), 738, 316, 0.76)
        + tag("Como confirmar?", 481, 588, 718, V),
        7,
        8,
    )
    stage(
        phone(mic(0, -33, 0.88), 500, 281, 0.78)
        + tag("Outro canal conhecido", 500, 561, 803, T),
        8,
    )
    act(8, "apresentar")
    finish()
    start(10, 2)
    stage(poster(480, 327, 1.63), None, 1)

    def rights(allow=()):
        return "".join(
            txt(a, 303, 222 + 147 * i, 43, K, 382)
            + rect(604, 159 + 147 * i, 196, 82, T if i in allow else "#a9bbd2", 44, 4)
            + dot(756 if i in allow else 647, 200 + 147 * i, 32, W)
            for i, a in enumerate(("Fotos", "Contatos", "Localização"))
        )

    stage(rights(), 1, 2, "Permissões")
    stage(rights([0, 1, 2]), 2, 3, "Permissões")
    act(2, "cara-preocupada", B)
    stage(rights(), 3, 6, "O editor precisa disso?")
    stage(rights([0]), 6, 7, "Permissões", True)
    stage(poster(508, 325, 1.63), 7, 8)
    stage(rights([0]), 8, 9, "Permissões")
    stage(rights(), 9, 10, "Permissões")
    stage(
        mic(229, 324, 1.25) + tag("Bloqueado", 640, 343, 483, R),
        10,
        11,
        "Gravador simulado",
        True,
    )
    layer(tag("Só durante o uso", 640, 343, 500, T), "depois concedo", 11)
    stage(
        mic(475, 253, 1.06) + cards(["Microfone", "Contatos", "Localização"], 454, 141),
        11,
    )
    act(11, "apresentar")
    finish()


def wave(x, y, n, c):
    return "".join(
        b(x + 22 * i, y - h * 0.5, 14, h, 6, c)
        for i in range(n)
        for h in [26 + ((i * 23) % 9) * 16]
    )


def lesson11():
    start(11, 1)
    stage(film(495, 318, 1.58), None, 1)
    stage(wave(114, 202, 12, T) + tag("Calma", 665, 199, 391, T), 1, 3)
    layer(wave(93, 455, 20, V) + tag("Rápida", 710, 456, 353, V), 2, 3)
    stage(wave(139, 206, 12, T) + film(711, 304, 1.22) + wave(98, 433, 20, V), 3, 4)
    stage(chat("Que ideia sem noção!", 81, 108, R, 686), 4, 7)
    layer(
        chat("Entendi. Você quer energia.", 127, 290, V, 801)
        + chat("Vamos testar as duas?", 211, 427, V, 717),
        "entendi você quer",
        7,
    )
    stage(
        chat("Você quer energia.", 83, 131, T)
        + chat("Vamos testar as duas?", 152, 336, T, 733),
        7,
        9,
        close=True,
    )
    stage(graph(True), 9)
    act(9, "apresentar")
    finish()
    start(11, 2)

    def cases():
        return (
            rect(44, 55, 437, 534, W, 21, 4)
            + rect(521, 55, 433, 534, W, 21, 4)
            + txt("Caso 1", 257, 134, 44)
            + txt("Caso 2", 735, 134, 44)
        )

    stage(cases(), None, 8)
    layer(
        chat("Até 5 pontos?", 71, 229, U, 350) + chat("Prefiro 8.", 112, 389, V, 338),
        1,
        8,
    )
    layer(
        chat("Apelidos", 571, 179, R, 302)
        + chat("Parem, por favor.", 602, 310, V, 328),
        2,
        8,
    )
    layer(chat("Mais ataques", 571, 448, R, 341), 3, 8)
    act(3, "cara-preocupada", B, 4)
    act(4, "cara-preocupada", H, 4)
    act(5, "cara-preocupada", B, 4)
    layer(halo(512, 44, 454, 553, R), 7, 8)
    stage(
        envelope(502, 291, 1.19)
        + lock(593, 326, 0.51)
        + tag("Como ajudar?", 498, 508, 654),
        8,
        10,
    )
    stage(
        chat("Estou aqui com você.", 124, 158, T, 688)
        + tag("Adulto de confiança", 501, 465, 701),
        10,
        11,
    )
    stage(
        envelope(244, 243, 0.92)
        + lock(717, 245, 0.77)
        + cards(["Em particular", "Denunciar"], 438, 125),
        11,
        12,
    )
    stage(
        l("M202 383L504 178L812 383M202 383H812", U, 10)
        + "".join(dot(x, y, 49, T, 6) for x, y in [(202, 383), (504, 178), (812, 383)])
        + tag("Qual caminho?", 500, 539, 570),
        12,
    )
    act(12, "apresentar")
    finish()


def pad(x, y, k=1):
    return g(
        outline(
            "M-171 -62Q-142 -126 -73 -82H73Q142 -126 171 -62L215 76Q231 200 102 96L70 52H-70L-102 96Q-231 200 -215 76Z",
            V,
            9,
        )
        + l("M-147 -12H-65M-106 -53V26", N, 25)
        + dot(98, 4, 21, G, 4)
        + dot(141, -30, 21, Q, 4)
        + rect(-29, -24, 58, 21, W, 9),
        x,
        y,
        k,
    )


def truck(x, y, k=1):
    return g(
        rect(-150, -121, 188, 151, U, 19, 6)
        + outline("M38 -71H108L160 -5V32H38Z", G)
        + rect(54, -56, 52, 40, C, 6)
        + wheel(-83, 36, 0.69)
        + wheel(98, 36, 0.69),
        x,
        y,
        k,
    )


def lesson12():
    start(12, 1)
    # Na guia há uma sílaba isolada antes do "Aposto" do Dedé.
    r["tratamentoVoz"] = {
        "sha256": "1ed5846a1cbf80bb6471b8aa86a30a31c211e4c35f34655b3839e422e60b7999",
        "silenciar": [[5.78, 6.22]],
    }
    stage(
        rect(80, 52, 838, 326, C, 24, 6)
        + b(95, 278, 810, 78, 12, T)
        + pad(509, 514, 0.91),
        None,
        1,
    )
    layer(
        rover(76, 91, 0.43), None, 1, 137, 167, 154, 145, [((0, 0.52), 650, 167, 2, 0)]
    )
    stage(pad(497, 317, 1.46) + star(160, 129, 0.74) + star(815, 142, 0.79), 1, 2)
    stage(rock(159, 284, 1.41) + tag("Extração", 167, 459, 257, V, W, 40), 2, 6)
    layer(pad(485, 292, 0.6) + tag("Montagem", 486, 459, 270, U, W, 40), 3, 6)
    layer(truck(810, 294, 0.88) + tag("Transporte", 810, 459, 251, T, W, 40), 4, 6)
    layer(tag("Descarte", 502, 577, 406, R), 5, 6)
    stage(pad(502, 302, 1.43), 6, 9)
    layer(dot(649, 303, 56, G, 5), 7, 8)
    stage(pad(496, 262, 1.23) + tag("Ainda funciona", 500, 516, 662, T), 9, 10)
    stage(
        dot(224, 281, 82, G, 6)
        + pad(712, 272, 0.94)
        + cards(["Trocar a peça", "Trocar tudo"], 439, 153),
        10,
        11,
        close=True,
    )
    stage(
        screen(battery(0, -13, 0, 0.86), 498, 289, 1.4)
        + tag("O que falhou?", 500, 561, 565),
        11,
    )
    finish()
    start(12, 2)
    stage(
        screen(mark(0, -17, False), 500, 312, 1.66) + rect(181, 537, 641, 37, K),
        None,
        1,
    )
    stage(binart(500, 339, 1.65), 1, 2)
    act(1, "cara-preocupada", H, 2)
    stage(paper(232, 272, 1.46) + tag("Arquivos", 242, 490, 361), 2, 5)
    layer(battery(727, 276, 2, 1.25) + tag("Bateria", 731, 490, 357, T), 3, 5)
    stage(
        battery(251, 269, 2, 1.3)
        + arr(492, 272)
        + binart(720, 285, 1.13)
        + tag("Lixo comum?", 500, 518, 658),
        5,
        7,
    )
    stage(
        mark(498, 197, False, 1.82) + tag("Coleta de eletrônicos", 499, 430, 758, T),
        7,
        8,
    )
    stage(
        screen(lock(0, -17, 0.72), 499, 301, 1.51)
        + tag("Dados pessoais", 500, 558, 656),
        8,
        10,
    )
    stage(
        screen(battery(0, -12, 5), 251, 315, 1.1)
        + screen(battery(0, -12, 5), 746, 315, 1.1)
        + cards(["Novo aparelho", "Outra bateria"], 485, 119),
        10,
        11,
        "4 anos de uso",
        True,
    )
    stage(
        screen(battery(0, -12, 0), 456, 321, 1.54)
        + l("M180 524Q417 649 653 560T786 350", K, 15)
        + rect(750, 259, 75, 111, W, 12, 5),
        11,
    )
    act(11, "apresentar")
    finish()


def rain(x, y, k=1):
    return g(
        d(-40, 3, 39, U)
        + d(0, -18, 49, U)
        + d(47, 4, 37, U)
        + b(-48, -2, 101, 43, 3, U)
        + "".join(l(f"M{i} 61l-13 39", U, 12) for i in (-44, 0, 44)),
        x,
        y,
        k,
    )


def weather(days):
    return "".join(
        rect(59 + 177 * i, 171, 165, 279, W, 16, 4)
        + (rain if wet else sun)(143 + 177 * i, 277, 0.73)
        + txt(f"Dia {i + 1}", 143 + 177 * i, 407, 35)
        for i, wet in enumerate(days)
    )


def lesson13():
    start(13, 1)
    # A guia atribui o fim de "litros" ao começo da pergunta do Zappy.
    # A fronteira real entre locutores fica na pausa de 40,70 a 41,05 s.
    r["tratamentoVoz"] = {
        "sha256": "38cb28e23735e10a7ca84d59077d47a37cb07ad3ace5d1ba88cd65aac481f829",
        "tempos": [
            [39.1, 39.1],
            [39.44, 39.58],
            [39.712, 40.08],
            [40.12, 40.86],
            [40.46, 41.38],
            [41.1, 41.42],
            [41.71, 41.71],
        ],
    }
    stage(rain(288, 170, 1.11) + pot(321, 469, 1.22) + pot(663, 469, 1.24), None, 1)
    stage(
        rain(257, 243)
        + sun(734, 256, 0.88)
        + cards(["+ 5 litros", "+ 0 litros"], 434, 123),
        1,
        3,
        "Modelo da horta",
    )
    days = [1, 0, 0, 1, 1]
    stage(weather(days), 3, 6)
    act(2, "apresentar")
    layer(
        arr(40, 40, 0.66, -90), 4, 5, 105, 483, 82, 84, [((4, 0.21), 816, 483, 2.37, 0)]
    )
    stage(weather(days) + tag("3 × 5 = 15 litros", 500, 555, 683, T), 6, 7, close=True)
    stage(weather(days), 7, 9)
    stage(
        weather(days)
        + tag("5 × 5 = 25 litros?", 500, 552, 715, R)
        + mark(324, 222, False, 0.82)
        + mark(500, 222, False, 0.82),
        9,
    )
    act(9, "cara-preocupada")
    finish()
    start(13, 2)
    stage(weather([1, 0, 0, 1, 1]) + tag("15 litros", 500, 559, 503), None, 1)
    stage(weather([1, 0, 0, 0, 0]), 1, 4)
    layer(tag("15 − 5 = 10 litros", 500, 559, 632, T), 3, 4)
    stage(pot(505, 317, 1.38) + tag("5 litros por dia de chuva", 500, 536, 790), 4, 6)
    layer(tag("Medição?", 499, 103, 525, R), 5, 6)
    stage(
        rain(248, 249, 1.42)
        + rain(746, 297, 0.59)
        + cards(["5 litros", "5 litros"], 431, 129),
        6,
        7,
    )
    stage(pot(490, 414, 1.34) + arr(497, 143, 0.93, -90), 7, 9)
    stage(pot(490, 306, 1.33) + tag("Na simulação", 500, 554, 616, T), 9, 10)
    stage(
        rect(74, 65, 849, 95, W, 26, 4)
        + txt("Buscar    •    chuva na horta", 502, 127, 46)
        + badge(["Boletim de previsão", "Relatório de medições"], y=306),
        10,
        11,
        close=True,
    )
    layer(halo(89, 399, 820, 111, T), "confiro como", 11)
    stage(
        rect(49, 166, 443, 339, W, 17, 5)
        + txt("Hora", 166, 244, 47)
        + txt("Energia", 367, 244, 43)
        + l("M50 278H491M253 166V505M50 393H491", N, 4)
        + txt("Luz", 160, 353, 45)
        + txt("2", 363, 353, 47, U),
        11,
        12,
        "Energia por hora",
        True,
    )
    layer(txt("Sombra", 154, 468, 41) + txt("0", 363, 468, 47, U), "na sombra", 12)
    layer(
        l("M547 202V459H926", K, 5)
        + b(597, 232, 94, 225, 8, U)
        + txt("2", 643, 215, 42)
        + txt("0", 832, 446, 42)
        + txt("Luz", 642, 505, 39)
        + txt("Sombra", 834, 505, 38)
        + tag("Soma   2", 495, 581, 405, T),
        "A soma e o gráfico",
        12,
    )
    stage(
        cards(["Luz", "Sombra", "Luz", "Luz"], 421, 119)
        + sun(163, 254, 0.64)
        + dot(381, 254, 46, N)
        + sun(612, 254, 0.64)
        + sun(837, 254, 0.64),
        12,
    )
    act(12, "apresentar")
    finish()


def corn(x, y, good=True, k=1):
    return g(
        (
            dot(0, 0, 46, F, 6)
            + dot(-28, 17, 27, F, 4)
            + dot(20, 22, 31, F, 4)
            + d(0, 6, 26, G)
            + d(-15, -26, 25, F)
        )
        if good
        else dot(0, 0, 29, "#814d43", 6) + d(-9, -7, 9, "#b17868"),
        x,
        y,
        k,
    )


def popcorn(x, y, k=1):
    return g(
        outline("M-122 -80H122L92 111H-92Z", R, 7)
        + p("M-81 -75H-48L-31 106H-63ZM-17 -75H17V106H-17ZM48 -75H81L63 106H31Z", W)
        + rect(-126, -98, 252, 37, W, 10, 6),
        x,
        y,
        k,
    )


def lesson14():
    start(14, 1)
    # Inclua a vogal final de "pronto" na substituição por Dedé.
    r["tratamentoVoz"] = {
        "sha256": "c66fcdece568c377f1a6515cf07ae1e45ece5ce7a7515f94e84b99b6b5b04376",
        "tempos": [
            [42.49, 42.49],
            [42.97, 43.17],
            [43.04, 43.5],
            [43.08, 43.71],
            [43.42, 43.77],
            [44.12, 44.12],
        ],
    }
    stage(popcorn(502, 480, 1.14), None, 1)
    layer(corn(78, 72), None, 1, 432, 95, 156, 146, [((0, 0.23), 432, 232, 0.72, 0)])
    stage(
        cards(["Valor", "Placar", "Meta"], 417, 135)
        + corn(192, 250, True, 1.51)
        + tag("0", 496, 251, 178, V)
        + star(788, 251, 1.31),
        1,
        2,
    )
    stage(
        corn(209, 279, True, 1.62)
        + corn(488, 278, False, 1.86)
        + star(780, 271, 1.4)
        + cards(["+ 1", "+ 0", "Meta 5"], 431, 116),
        2,
        3,
    )
    stage(popcorn(487, 367, 1.32) + tag("Placar   0", 499, 121, 487), 3, 4)
    stage(popcorn(499, 490), 4, 7)
    for i, q1 in enumerate([1, 1, 0, 1]):
        layer(corn(167 + 214 * i, 190, q1), (4, 0.42 * i), 7)
    layer(tag("3 pontos", 494, 306, 484, T), 6, 7)
    stage(popcorn(498, 465) + star(496, 196, 1.23), 7, 8)
    stage(
        "".join(corn(205 + 192 * i, 253, False, 1.36) for i in range(4))
        + popcorn(488, 483, 0.93),
        8,
        "Na corrida",
    )
    layer(tag("Placar   0", 492, 116, 439, T), 9, "Na corrida")
    # Dedé mostra a contagem após a previsão. Ao falar, assume a expressão do diálogo.
    act(6, "mostrar-tres", D, 1.6)
    stage(rover(241, 381, 0.96) + rock(553, 367) + rock(748, 367), "Na corrida")
    finish()
    start(14, 2)
    stage(popcorn(495, 383, 1.36), None, 2, "Meta   8")
    layer(tag("Fase 2", 503, 557, 421, V), 1, 2)
    stage(popcorn(485, 328) + tag("Fim com 5?", 499, 546, 584, R), 2, 3)
    act(2, "cara-surpresa", D)
    stage(
        corn(190, 281, True, 1.4)
        + tag("5", 489, 258, 146, V)
        + star(797, 254, 1.29)
        + cards(["Valor 1", "Placar 5", "Meta 5"], 439, 117),
        3,
        8,
    )
    layer(halo(45, 426, 298, 145, T), 6, 7)
    stage(
        popcorn(247, 393) + tag("7   Continua", 670, 243, 503, U),
        8,
        9,
        "Meta   8",
        True,
    )
    layer(tag("8   Fim", 670, 424, 503, T), "Com 8, precisa terminar", 9)
    stage(
        star(180, 312)
        + rock(381, 312)
        + star(597, 312)
        + rock(817, 312)
        + tag("Meta   3", 499, 538, 486, V),
        9,
        10,
    )
    stage(rover(218, 394, 0.82) + star(482, 333) + rock(677, 333) + star(839, 333), 10)
    act(10, "apresentar")
    finish()


def leaflet(goal):
    return (
        rect(72, 49, 853, 548, W, 21, 4)
        + tag("Pega-Pipoca", 498, 126, 580, V)
        + popcorn(219, 376, 0.91)
        + txt("Pegue as pipocas.", 615, 285, 45, K, 476)
        + txt("Milho queimado vale 0.", 615, 361, 43, K, 474)
        + tag(f"Faça {goal} pontos.", 614, 472, 470, T)
    )


def lesson15():
    start(15, 1)
    stage(screen(popcorn(0, -11, 0.82), 501, 337, 1.71), None, 1)
    stage(
        popcorn(494, 243, 1.03)
        + cards(["Jogo", "Regras", "Meta", "Autoria"], 422, 144),
        1,
        3,
    )
    layer(tag("Documentação", 500, 86, 723, V), 2, 3)
    stage(leaflet(5), 3, 4, close=True)
    act(2, "apresentar")
    stage(tag("Pega-Pipoca", 500, 326, 601), 4, 5)
    stage(leaflet(5) + halo(355, 404, 521, 137, T), 5, 6)
    stage(leaflet(5), 6, 7)
    stage(leaflet(8), 7)
    finish()
    start(15, 2)
    stage(leaflet(5), None, 2)
    stage(
        rect(92, 75, 311, 374, C, 19, 4)
        + dot(248, 219, 78, W)
        + p("M125 419Q145 215 370 419Z", W)
        + tag("Sem autorização", 251, 516, 421, R, W, 38),
        2,
        8,
    )
    layer(tag("Feito pelo Dedé", 709, 195, 453, U, W, 40), 3, 4)
    layer(
        "".join(
            tag(z, 710, 157 + i * 118, 443, V, W, 40)
            for i, z in enumerate(["Placar", "Base pronta", "Ideia da IA"])
        ),
        4,
        8,
    )
    layer(tag("Público", 708, 514, 435, R), 5, 8)
    act(2, "cara-preocupada", H, 2)
    layer(mark(344, 128, False, 1.11), 7, 8)
    stage(
        badge(
            [
                "Dupla    •    jogo e placar",
                "Adaptação    •    base pronta",
                "Ideia da IA    •    milho queimado",
            ],
            y=233,
        ),
        8,
        10,
        "Créditos",
    )
    stage(
        star(284, 252) + star(485, 252) + tag("Pegue 2 estrelas.", 500, 482, 648, T),
        10,
        11,
        "Regra da corrida",
        True,
    )
    layer(
        star(694, 252) + tag("Pegue 3 estrelas.", 500, 482, 648, U),
        "Se eu mudar a meta",
        11,
    )
    stage(
        rover(278, 337, 1.02)
        + paper(724, 317, 1.86)
        + tag("Como jogar?", 502, 559, 576),
        11,
    )
    act(11, "apresentar")
    finish()
