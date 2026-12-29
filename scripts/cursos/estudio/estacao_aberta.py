"""Estação Aberta. Painéis vetoriais e planos ligados à fala do caderno integrado."""

import hashlib
import json
from pathlib import Path

from aurora import (
    ball,
    battery,
    bus,
    chat,
    mic,
    pad,
    parcel,
    phone,
    star,
)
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
    barcode,
    bird,
    cursor,
    dot,
    envelope,
    folder,
    frog,
    g,
    halo,
    house,
    lock,
    mapart,
    mark,
    outline,
    paper,
    radio,
    rect,
    screen,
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
COURSE = "computacao-arquiteto"
DEST = ROOT / "art/aulas/receitas" / COURSE
DEST.mkdir(exist_ok=True, parents=True)
clips = json.loads(
    (ROOT / f"art/aulas/direcao/{COURSE}.json").read_text(encoding="utf8")
)["clipes"]
H, Z, D, B = "helena", "zappy", "dede-arquiteto", "debinha-arquiteto"
N, V, Q, S = "#13254a", "#6242d5", "#66ecd6", "#f2f5ff"


def when(t):
    if isinstance(t, tuple):
        return dict(**{**when(t[0]), "offset": t[1]})
    if isinstance(t, int):
        a = cl["planos"][t]
        after = t and any(
            x.get("pausaS") and x["ancora"].startswith(cl["planos"][t - 1]["ancora"])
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
    key = f"aberta-{n:02}-{part}"
    r = {
        "versao": 1,
        "cenario": "aberta-base",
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


def studio():
    # Antiga estação ferroviária, luz do fim da tarde por trás das treliças.
    sky = "#a1d4ef"
    s = b(0, 0, 1920, 1080, 0, sky) + d(1375, 317, 179, "#ffdf98")
    for i in range(21):
        x = i * 100
        y = 352 + (i * 71) % 219
        s += b(x, y, 101, 760 - y, 4, "#709bbb")
        for j in range(3):
            s += b(x + 12 + j * 26, y + 19, 15, 30, 3, "#9cc2db")
    s += p("M0 640L360 590L843 612L1450 520L1920 572V800H0Z", "#508396")
    steel = "#234870"
    s += b(0, 0, 1920, 108, 0, N) + b(0, 710, 1920, 370, 0, steel)
    for x in range(0, 1921, 480):
        s += l(f"M{x} 733V103M{x - 220} 93L{x} 300L{x + 220} 93", N, 30)
        s += b(x - 9, 95, 14, 610, 3, steel) + b(x - 36, 561, 72, 155, 5, N)
    s += b(0, 685, 1920, 54, 0, N) + b(0, 700, 1920, 8, 1, Q)
    for j in range(13):
        x = j * 160
        s += l(f"M{x} 740L{2 * x - 960} 1080", "#38608a", 4)
    for y in [827, 990]:
        s += b(0, y, 1920, 4, 1, "#38608a")
    for x in (240, 720, 1200, 1680):
        s += b(x - 123, 84, 246, 12, 6, F)
    piece("aberta-base", s)


def station(x, y, k=1):
    s = rect(-268, -42, 536, 171, "#ffa862", 9, 7) + rect(-93, -122, 186, 255, F, 7, 7)
    for a in (-215, -151, 151, 215):
        s += rect(a - 21, -5, 42, 92, N, 16, 4) + b(a - 13, 3, 26, 45, 10, Q)
    s += outline("M-297 -38L-262 -95H262L297 -38H99V-6H-99V-38Z", U)
    s += outline("M-111 133V-112L0 -182L111 -112V133Z", F)
    s += (
        l("M-136 -111L0 -200L136 -111", N, 22)
        + dot(0, -84, 42, W, 6)
        + l("M0 -114V-84L24 -71", N, 7)
    )
    s += (
        rect(-63, -15, 126, 146, U, 31, 7)
        + b(-4, -15, 8, 143, 1, K)
        + rect(-300, 127, 600, 21, K)
    )
    return g(s, x, y, k)


def apple(x, y, k=1):
    return g(
        l("M0 -20Q0 -55 -20 -64", K, 8)
        + outline("M0 -36Q19 -71 48 -60Q43 -29 0 -36", L)
        + outline("M0 -29C80 -65 53 52 15 45Q0 40 -15 45C-53 52 -80 -65 0 -29Z", R)
        + l("M-29 -12L-32 4", F, 8),
        x,
        y,
        k,
    )


def item(i, x, y, k=1):
    if i == 2:
        return apple(x, y, k)
    if i == 1:
        return g(
            l("M-35 36L31 -30", K, 10)
            + outline("M44 -45L32 -8L7 -34Z", A)
            + outline("M-9 22L-37 50L-51 50L-48 29L-21 6Z", T),
            x,
            y,
            k,
        )
    return g(
        outline("M-15 -40H15V-17A37 37 0 1 1 -15 -17Z", C)
        + d(0, 17, 27, V)
        + rect(-20, -54, 40, 21, G, 5, 5)
        + d(-9, 9, 7, W),
        x,
        y,
        k,
    )


def disc(x, y, k=1, col=Q):
    return g(
        dot(0, 0, 101, N, 5)
        + d(0, 0, 81, "#304872")
        + d(0, 0, 68, N)
        + d(0, 0, 44, col)
        + d(0, 0, 13, K)
        + l("M-74 -27Q-67 -53 -39 -69", W, 7),
        x,
        y,
        k,
    )


def mix(index=-1, solution=0, strict=False):
    s = tag("Menos de 3 min" if strict else "Até 3 min", 500, 92, 565, V)
    for j, (name, t) in enumerate(zip(["Sol", "Brisa", "Lua", "Eco"], [4, 3, 5, 2])):
        x = 157 + j * 228
        s += rect(
            x - 99, 184, 198, 284, M if j == index else W, 22, 6 if j == index else 0
        ) + disc(x, 274, 0.62, [G, Q, A, C][j])
        s += txt(name, x, 388, 45) + txt(str(t) + " min", x, 439, 42, U)
        if index == j:
            s += arr(x, 159, 0.51, 90)
        if solution:
            s += mark(x, 531, t < 3 or (t == 3 and solution == 1), 0.8)
    return s


def bag(values, y, sel=-1):
    s = ""
    for i, v in enumerate(values):
        x = 106 + 277 * i
        s += (
            rect(x, y, 246, 124, G if sel == i else W, 20, 4)
            + item(i, x + 63, y + 61, 0.74)
            + txt(v, x + 170, y + 81, 56)
        )
    return s


def flow(seq=False, state=0, limit=False):
    s = (
        rect(4, 6, 992, 667, W, 23, 5)
        + b(8, 9, 984, 58, 14, "#e9e8ff")
        + txt("Fluxograma", 161, 49, 39)
        + txt("Monte e teste", 666, 107, 35)
    )
    s += rect(23, 83, 448, 565, S, 17)
    q = "Há item?" if seq else "Maior que 10?" if limit else "Menor que 2?"
    if seq:
        # O retorno passa por Avançar nos dois ramos. A saída é opcional.
        s += txt("Início", 247, 115, 26) + l(
            "M247 119V135M247 220V254M247 304V327", N, 4
        )
        s += outline("M95 176L247 131L399 176L247 221Z", C) + txt(q, 247, 185, 28)
        s += (
            l("M95 176H51V604H137", N, 4)
            + arr(131, 604, 0.27)
            + txt("Não", 99, 225, 25)
        )
        s += (
            txt("Sim", 299, 248, 25, T)
            + rect(104, 259, 285, 45, W, 10, 3)
            + txt("Ler item", 247, 291, 27)
        )
        s += outline("M95 363L247 315L399 363L247 411Z", C) + txt(
            "Menor que 2?", 247, 372, 27
        )
        s += (
            l("M95 363H78V531H101M247 411V509", K, 4)
            + txt("Não", 116, 406, 25)
            + txt("Sim", 302, 436, 25, T)
        )
        s += rect(129, 441, 240, 46, M if state == 1 else W, 9, 3) + txt(
            "Enviar à saída", 248, 473, 27
        )
        s += rect(101, 509, 291, 48, W, 9, 3) + txt("Avançar na lista", 247, 542, 27)
        s += l("M392 532H441V176H405", V, 5) + arr(411, 176, 0.26, 180, V)
        s += rect(146, 582, 201, 46, M, 22) + txt("Fim", 246, 615, 27)
    else:
        s += txt("Início", 244, 125, 32) + arr(245, 151, 0.32, 90)
        s += outline("M76 234L246 171L416 234L246 297Z", C) + txt(q, 246, 246, 34)
        s += (
            l("M76 234H51V584H152", K, 5)
            + arr(148, 584, 0.31)
            + txt("Não", 102, 290, 30)
        )
        s += (
            l("M416 234H445V327H247V355", U, 5)
            + arr(247, 352, 0.31, 90)
            + txt("Sim", 391, 290, 30, U)
        )
        s += rect(121, 368, 253, 67, M if state == 1 else W, 12, 4) + txt(
            "Subtrair 10" if limit else "Trocar por 2", 248, 413, 34
        )
        s += (
            l("M247 435V544", K, 4)
            + arr(247, 540, 0.34, 90)
            + rect(155, 558, 186, 58, M, 28)
            + txt("Fim", 247, 598, 35)
        )
    s += (
        rect(510, 129, 294, 51, S, 9)
        + txt("+ Adicionar bloco", 658, 164, 29, U)
        + txt("Remover 1", 612, 218, 29)
    )
    for j, (a, v) in enumerate(
        [
            ("Bloco 1", q),
            ("Sim", "Bloco 2"),
            ("Não", "Fim"),
            (
                "Lista" if seq else "Entrada",
                "1   2   3" if seq else "10" if limit else str(max(1, state)),
            ),
        ]
    ):
        y = 267 + 56 * j
        s += txt(a, 580, y, 29) + rect(670, y - 34, 274, 48, S, 7) + txt(v, 806, y, 28)
    s += (
        rect(510, 488, 197, 64, W, 14, 4)
        + txt("Um passo", 607, 530, 31)
        + rect(724, 488, 177, 64, U, 14)
        + txt("Rodar", 812, 530, 32, W)
    )
    if state or limit:
        res = (
            "Não · 10 fica de fora"
            if limit
            else ("Saída   1" if state < 3 else "Fim   ·   Saída   1")
            if seq
            else f"{state}   para   {max(2, state)}"
        )
        s += (
            rect(508, 576, 437, 65, M, 11)
            + txt(res, 728, 621, 36, T, 410)
            + cursor(623 if limit else 829, 520, 0.55)
        )
    return s


def sequence(frames, end=None, close=True):
    first = None
    for i, (t, svg) in enumerate(frames):
        until = frames[i + 1][0] if i + 1 < len(frames) else end
        a = stage(svg, t, end if i == 0 else until)
        first = first or a
    if close:
        zoom(first, frames[0][0], end, 1.46)


def lesson1():
    start(1, 1)
    stage(disc(235, 359, 1.55) + mapart(490, 186, 1.38), 1, 2)
    r["camera"].append(
        dict(
            alvo=Z,
            plano="proximo",
            zoom=1.6,
            centroX=960,
            centroY=456,
            entradaS=0,
            saidaS=0,
            **span(2, 4),
            compor=[dict(ids=[Z], dx=-654, dy=228, escala=1)],
        )
    )
    stage(disc(200, 337, 0.96) + wifi(506, 335, 1.15) + lock(800, 338, 1.04), 4, 6)
    act(5, "apresentar")
    layer(station(500, 357, 1.36), 6, 8)
    stage(radio(476, 366, 1.39), 8, 9)
    sequence(
        [
            (9, mix()),
            (10, mix(0)),
            (11, mix(1)),
            (12, mix()),
            (13, mix(-1, 1)),
            (14, mix(-1, 0, True)),
            (15, mix(-1, 2, True)),
        ],
        16,
    )
    layer(station(500, 353, 1.14), 16)
    act(16, "apresentar")
    finish()
    start(1, 2)

    def inv(vals, sel=-1, caption=""):
        return (
            "".join(
                txt("Posição " + str(i + 1), 229 + 277 * i, 205, 36, U)
                for i in range(3)
            )
            + bag(vals, 257, sel)
            + (tag(caption, 500, 504, 636, V) if caption else "")
        )

    stage(inv([2, 10, 1]), 0, 2)
    stage(inv([2, 10, 1]), 2, 4)
    layer(
        "".join(apple(355 + 145 * j, 505, 0.8) for j in range(3)),
        2,
        4,
        moves=[((2, 0.25), 0, -34, 0.52, 32)],
    )
    sequence(
        [
            (4, inv([2, 3, 1], 1, "As flechas mudaram!")),
            ("Depois, pôs", inv([2, 10, 3], 2, "Trocar")),
            (6, inv([2, 10, 1], 2, "Trocar ou somar?")),
            (7, bag([2, 10, 1], 151) + bag([2, 10, "?"], 394, 2)),
            (
                9,
                bag([2, 10, 1], 151)
                + bag([2, 10, 4], 394, 2)
                + txt("1 + 3 = 4", 775, 365, 42, T),
            ),
            (10, bag([2, 13, 1], 123) + bag([2, 10, 4], 381)),
            (
                11,
                bag([2, 13, 1], 123, 1)
                + bag([2, 10, 4], 381, 2)
                + txt("16 itens", 500, 313, 42)
                + txt("16 itens", 500, 583, 42),
            ),
        ],
        12,
    )
    sequence(
        [
            (12, flow()),
            ("testaria um", flow(False, 1)),
            (("testaria um", 0.85), flow(False, 2)),
            (("testaria um", 1.55), flow(False, 3)),
            ("bem na fronteira", flow(False, 2)),
            (13, flow(True)),
            ("A saída só recebe", flow(True, 1)),
            ("Se não houver outro", flow(True, 3)),
        ],
        14,
    )
    stage(station(500, 335, 1.12), 14, 15)
    stage(flow(), 15)
    act(14, "apresentar")
    finish()


def ribbon(items, y=340, sel=-1, col=V):
    dx = min(891 / len(items), 740)
    return "".join(
        tag(
            str(x),
            500 + dx * (j - (len(items) - 1) / 2),
            y,
            dx - 13,
            col if j == sel else W,
            W if j == sel else K,
            46,
        )
        for j, x in enumerate(items)
    )


def words(title, items, y=482, sel=-1):
    return tag(title, 500, 100, 850, N) + ribbon(items, y, sel)


def guest(t, end):
    who = cl["eventos"][
        next(j for j, e in enumerate(cl["eventos"]) if e.get("pose") == "falando")
    ]["alvo"]
    actor = next(a for a in r["atores"] if a["id"] == who)
    k = 1 / actor["escala"]
    s = 1 if who == Z else k
    r["camera"].append(
        dict(
            alvo=who,
            plano="proximo",
            zoom=1.92,
            centroX=960,
            centroY=350,
            entradaS=0,
            saidaS=0,
            **span(t, end),
            compor=[
                dict(
                    ids=[who],
                    dx=960 - actor["x"] * s,
                    dy=(188 if who == Z else 136) - actor["y"] * s,
                    escala=s,
                ),
                dict(
                    ids=[v for v in cl["elenco"] if v != who], ocultar=True, firme=True
                ),
            ],
        )
    )


def exitshot(t, art=None):
    stage(art or station(500, 340, 1.15), t)
    act(t, "apresentar")
    finish()


def lesson2():
    start(2, 1)

    def cards(a, q=(), sel=-1):
        s = ""
        for items, y in [(a, 201), (q, 486)]:
            for j, v in enumerate(items):
                x = 179 + j * 214
                s += (
                    rect(x - 84, y - 111, 168, 222, G if sel == v else W, 19, 4)
                    + {31: frog, 7: bird, 22: apple, 15: star}[v](x, y - 41, 0.58)
                    + txt(v, x, y + 80, 61)
                )
        return s

    stage(cards([31, 7, 22, 15]), 0, 2)
    sequence(
        [
            (2, cards([7, 22, 15, 31]) + l("M326 312H658", R, 9)),
            (3, cards([31, 7, 22, 15])),
            (4, cards([31, 7, 22, 15]) + arr(180, 350, 0.62, 90)),
            (5, cards([31, 7, 22, 15]) + tag("Ordenação por seleção", 500, 491, 736)),
            (6, cards([31, 7, 22, 15]) + txt("?", 181, 522, 89)),
            (7, cards([31, 22, 15], [7], 7)),
            ("sai a 15", cards([31, 22], [7, 15], 15)),
        ],
        8,
    )
    guest(8, 9)
    sequence(
        [
            (9, cards([31, 22, 15], [7])),
            (10, cards([31, 22, 15], [7], 15)),
            ("comparar todas", cards([], [7, 15, 22, 31])),
        ],
        11,
    )
    exitshot(11, badges())
    start(2, 2)

    def numbers(state):
        s = tag("De 1 a 100", 500, 113, 570, N)
        for i in range(100):
            x = 103 + i * 8
            s += b(x, 301, 6, 86, 2, (T if i < 49 else "#c2cfe2") if state >= 2 else U)
        s += (
            txt("1", 102, 448)
            + txt("100", 890, 448)
            + arr(499, 254, 0.86, 90)
            + txt("50", 499, 456, 46)
        )
        if state >= 2:
            s += tag("1 a 49", 298, 550, 307, T)
        if state == 3:
            s += arr(294, 250, 0.92, 90, T) + txt("25", 292, 456, 51, T)
        return s

    stage(
        words("Qual é o número?", ["1", "…", "100"]) + txt("?", 500, 359, 143, V), 0, 1
    )
    stage(ribbon([1, 2, 3, "…", 30], 340, 4), 1, 2)
    sequence(
        [
            (2, numbers(1)),
            (3, numbers(2)),
            (
                5,
                words("Dois meios", [1, 2, 3, 4, 5, 6], 361, 2)
                + arr(575, 250, 0.8, 90),
            ),
        ],
        6,
    )
    guest(6, 7)
    sequence(
        [
            (7, numbers(2)),
            (8, numbers(3)),
            (9, words("Fora de ordem", [40, 22, 50, 76, 18], 350, 2)),
            (
                10,
                words("Fora de ordem", [40, 22, 50, 76, 18], 350, 4)
                + arr(856, 251, 0.7, 90),
            ),
            (
                11,
                tag("Proposta", 500, 102, 565, N)
                + tag("3", 372, 288, 128, V)
                + tag("60", 572, 288, 228, T)
                + ribbon(["3 dias", "R$ 60"], 490),
            ),
        ],
        12,
    )
    exitshot(12, badges())


def lighttree():
    s = rect(44, 39, 912, 587, N, 24)

    def branch(x, y, dx, dy, i):
        X, Y = x + dx, y + dy
        return l(f"M{x} {y}L{X} {Y}", Q, 6 + i * 3) + (
            branch(X, Y, dx / 2 - 42 * i, dy * 0.74, i - 1)
            + branch(X, Y, dx / 2 + 42 * i, dy * 0.74, i - 1)
            if i
            else star(X, Y, 0.44)
        )

    return s + branch(500, 566, 0, -156, 3) + b(378, 558, 244, 29, 12, W)


def face(x, y, i):
    skin = [F, "#de965b", "#f5cb89", "#bc754b", "#f5b796"][i]
    hair = [N, K, "#ae4822", N, "#672c30"][i]
    return g(
        dot(0, 0, 61, skin, 6)
        + p("M-62 3Q-90 -80 10 -64Q79 -65 63 -5L42 -25Q-17 -4 -42 -22Z", hair)
        + d(-21, 3, 6, K)
        + d(21, 3, 6, K)
        + l("M-14 25Q0 39 14 25", K, 6),
        x,
        y,
    )


def lesson3():
    start(3, 1)

    def triangle(n):
        s = ""
        if n:
            s += outline("M500 153L303 489H697Z", V)
        if n == 2:
            for x, y in [(500, 121), (302, 462), (698, 462)]:
                s += outline(f"M{x} {y - 63}l-62 108h124Z", Q)
        return s + txt("Nível " + str(n), 500, 613, 46)

    stage(triangle(2), 0, 2)
    sequence(
        [
            (2, triangle(1)),
            (3, triangle(2)),
            (4, triangle(0) + tag("Parar", 500, 325, 438, T)),
            (5, ribbon([2, 1, 0], 340, 2) + tag("Recursão", 500, 145, 577, N)),
            (6, triangle(2) + tag("Limite de segurança", 500, 326, 659, R)),
        ],
        7,
    )
    stage(tag("Nível 2", 500, 136, 410) + txt("?", 500, 445, 189, V), 7, 8)
    sequence(
        [
            (8, triangle(2)),
            (9, ribbon([2, 2, 2, "…"], 310, 2)),
            (10, ribbon([2, 1, 0], 310, 2, T) + tag("Parar", 500, 497, 394, T)),
        ],
        11,
    )
    exitshot(11, lighttree())
    start(3, 2)

    def queue(ns):
        s = ""
        for i, n in enumerate(ns):
            x = 163 + i * 169
            s += (
                rect(x - 69, 310, 138, 129, [U, T, A, V, R][i], 55, 5)
                + face(x, 244, i)
                + txt(n, x, 400, 57, W)
            )
        return (
            s
            + arr(130, 530, 0.64, 180)
            + txt("Início", 266, 544, 41)
            + txt("Debinha", 827, 544, 41)
        )

    stage(queue("?????"), 0, 1)
    guest(1, "A pessoa da frente também")
    stage(queue("?????"), "A pessoa da frente também", 2)
    sequence(
        [
            (2, queue("1????")),
            (3, queue("12???")),
            (("somou 1 e devolveu", 0.01), queue("123??")),
            (4, queue("?????") + arr(489, 116, 1.2, 180)),
            ("o cálculo acontece", queue("123??") + arr(489, 116, 1.2)),
        ],
        5,
    )
    stage(queue("123?5"), 5, 6)
    sequence(
        [
            (6, queue("12345") + txt("4 + 1", 759, 122, 51, T)),
            (7, queue("1????")),
            (8, queue("11111")),
            (9, words("Pilha de chamadas", ["3", "2", "1", "0"], 359, 3)),
            ("Guardo o valor atual", ribbon(["3 +", "2 +", "1 +", "0"], 332, 2)),
            (
                "volto pela pilha",
                words("Volta", ["0", "1", "3", "6"], 368, 3)
                + txt("3 + 2 + 1 + 0", 500, 538, 49, T),
            ),
        ],
        10,
    )
    exitshot(10, lighttree())


def badges():
    s = ""
    for i, value in enumerate([43, 17, 29]):
        x = 211 + i * 290
        s += (
            l(f"M{x - 63} 85L{x} 224L{x + 63} 85", V, 19)
            + rect(x - 116, 203, 232, 326, W, 22, 5)
            + b(x - 47, 222, 94, 15, 6, N)
            + txt(value, x, 374, 96)
            + barcode(x, 460, 0.54)
        )
    return s


def network(state, code=False):
    s = ""
    pts = [(153, 300), (492, 87), (492, 300), (492, 513), (831, 187)]
    for j, (a, b1) in enumerate([(0, 1), (0, 2), (0, 3), (1, 4), (2, 4)]):
        if j >= state and state < 5:
            continue
        x, y = pts[a]
        u, v = pts[b1]
        s += l(
            f"M{x} {y}L{u} {v}",
            (
                T
                if j in [0, 3] and state == 7
                else R
                if j == 4 and state in (6, 7)
                else U
            ),
            12,
        )
        if j == 4 and state in (6, 7):
            s += mark(666, 243, False, 0.71)
    for j, (x, y) in enumerate(pts):
        name = (
            ["A", "B", "C", "E", "D"]
            if code
            else ["Casa", "Terminal", "Praça", "Padaria", "Cinema"]
        )[j]
        s += dot(
            x, y, 43, G if (j in [1, 2, 3] and state == 8 and not code) else W, 6
        ) + txt(name if code else str(j + 1), x, y + 15, 45)
        if not code:
            s += tag(name, x, y + 98, 199, N, W, 35)
    return s


def lesson4():
    start(4, 1)

    def decision(n=3, sel=0):
        s = l("M500 119V176H238V274M500 176H713V274", N, 8) + tag(
            "Pagamento?", 500, 94, 468, V
        )
        s += txt("Sim", 166, 239, 37, T) + txt("Não", 789, 239, 37, R)
        s += tag("Equipe", 236, 316, 318, T if sel == 1 else U)
        if n >= 2:
            s += l("M713 332V398H514V535M713 398H862V535", N, 7) + tag(
                "Trava?", 713, 316, 352, V
            )
            s += (
                txt("Sim", 440, 471, 37, T)
                + txt("Não", 777, 471, 37, R)
                + tag("Atualização", 507, 552, 326, U)
            )
        if n >= 3:
            s += tag("Fórum", 849, 552, 215, T if sel == 3 else U)
        if sel:
            s += mark(235 if sel == 1 else 838, 390 if sel == 1 else 613, True, 0.62)
        return s

    stage(pad(500, 309, 1.46), 0, 1)
    sequence(
        [
            (1, decision(1)),
            (2, decision(2)),
            (3, decision()),
            (4, decision() + arr(179, 90, 0.84, 0)),
            (5, decision()),
        ],
        6,
    )
    guest(6, "Boa, Zappy")
    stage(decision(), "Boa, Zappy", 7)
    sequence(
        [(7, decision()), (8, decision(3, 3)), (9, decision()), (10, decision(1, 1))],
        11,
    )
    exitshot(11)
    start(4, 2)
    stage(mapart(217, 116, 1.82), 0, 1)
    sequence(
        [
            (1, network(0)),
            (2, network(3)),
            (3, network(4)),
            ("a praça também", network(5)),
            (4, network(5) + arr(329, 300, 0.62)),
            (5, network(5)),
            (6, network(5)),
            (7, network(8)),
            (8, network(6)),
            (9, network(7)),
            (10, network(5, True)),
            ("consigo chegar a D", network(7, True)),
            ("mudo uma ligação", network(6, True)),
            (11, network(4)),
            ("Se a praça fechar", network(7)),
        ],
        12,
    )
    exitshot(12, network(5))


def gate(opened=False):
    return (
        rect(180, 154, 192, 391, U, 31, 7)
        + rect(635, 154, 192, 391, U, 31, 7)
        + rect(205, 178, 141, 118, N, 18)
        + mark(276, 236, opened, 0.9)
        + l("M713 329V95" if opened else "M713 329H313", K, 53)
        + l("M713 329V95" if opened else "M713 329H313", Q if opened else G, 40)
        + dot(713, 329, 49, N, 5)
        + d(713, 329, 28, W)
    )


def pair(left, right, top, bottom, state):
    return (
        l("M239 330V190H758V300M758 347V505H239V354", K, 8)
        + arr(758, 272, 0.55, 90)
        + arr(239, 394, 0.55, -90)
        + tag(left, 239, 330, 412, T if state == 0 else N)
        + tag(right, 758, 330, 412, T if state == 1 else N)
        + txt(top, 500, 156, 43, V, 821)
        + txt(bottom, 500, 572, 43, U, 820)
    )


def lesson5():
    start(5, 1)

    def guard(state=0, bug=False):
        return pair(
            "Patrulha",
            "Persegue",
            "Pula" if bug else "Vê o jogador",
            "Perde de vista",
            state,
        ) + (mark(632, 130, False, 0.65) if bug else "")

    stage(pad(496, 341, 1.45), 0, 1)
    stage(ribbon(["Patrulha", "Persegue"], 333, 0), 1, 2)
    sequence(
        [
            (2, guard()),
            (3, guard(1)),
            (4, guard()),
            (6, guard(1, True)),
            ("Começando em patrulha", guard()),
            (7, guard(-1)),
            (8, guard(1)),
            (9, guard(0, True)),
            (10, guard(1, True)),
            ("Quem deve disparar", guard(1)),
        ],
        11,
    )
    exitshot(11, gate())
    start(5, 2)

    def mobile(opened=False):
        return phone(
            frog(0, 0, 1.12) if opened else lock(0, 0, 0.76), 484, 335, 0.97
        ) + tag(
            "Livre" if opened else "Bloqueado", 489, 523, 252, T if opened else N, W, 34
        )

    stage(mobile(), 0, 1)
    stage(mobile(True), 1, 3)
    guest(3, 4)

    def states(i, back="Tempo sem uso"):
        return pair("Bloqueado", "Livre", "Digital", back, i)

    sequence(
        [
            (4, states(1, "?")),
            (5, states(1, "Botão lateral")),
            (6, phone(txt("?", 0, 25, 79, V)) + tag("5 min", 778, 213, 195)),
            (7, mobile(True)),
            (8, states(1)),
            (9, states(0)),
            ("Teste o desbloqueio", states(1)),
            ("espere o tempo", states(0)),
            ("tente desbloquear", states(1)),
            (10, gate()),
            ("logo depois", gate(True)),
        ],
        11,
    )
    exitshot(11, gate())


def lesson6():
    start(6, 1)

    def urna(x, y):
        return (
            rect(x - 47, y - 44, 94, 92, G, 7, 4)
            + b(x - 35, y - 33, 70, 11, 4, N)
            + rect(x - 22, y - 78, 44, 49, W, 4, 3)
            + l(f"M{x - 11} {y - 55}l9 10l14 -19", T, 6)
        )

    def boxes(n=6, dup=False):
        s = ""
        for j, (name, values) in enumerate(
            [("Debinha", range(1, n + 1)), ("Dedé", range(n if dup else n + 1, 7))]
        ):
            y = 173 + 284 * j
            s += txt(name, 136, y + 13, 37)
            for i, v in enumerate(values):
                x = 283 + i * 117
                s += (
                    urna(x, y)
                    + dot(x, y + 17, 28, R if dup and v == n else N)
                    + txt(v, x, y + 28, 32, W)
                )
        return s

    stage(boxes(), 0, 2)
    stage(boxes(2), 2, 3)
    guest(3, 4)
    sequence(
        [
            (4, boxes(2) + txt("4 min", 817, 478, 37, V)),
            (5, boxes(2) + txt("2 + 4 = 6 urnas", 500, 312, 46)),
            (6, boxes()),
            (7, boxes(3) + txt("3 min", 500, 312, 46, T)),
            (8, boxes(3, True)),
            (9, boxes(3, True) + txt("A urna 3 entrou duas vezes", 500, 312, 43, R)),
        ],
        10,
    )
    exitshot(10, parcel(304, 337, 1.08) + parcel(693, 337, 1.08))
    start(6, 2)

    def score(total, a="", b1="", em=-1):
        s = tag("Placar", 500, 93, 487, N) + txt(total, 500, 270, 112, U)
        for i, v in enumerate([a, b1]):
            x = 282 + i * 433
            s += txt(["Dedé", "Debinha"][i], x, 386, 44) + tag(
                v or "…", x, 489, 395, T if em == i else V, W, 43
            )
        return s

    stage(score(10), 0, 1)
    sequence(
        [
            (1, score(10, "10 + 3")),
            (2, score(10, "10 + 3", "10 + 5")),
            (3, score(13, "10 + 3 = 13", "10 + 5", 0)),
            (4, score(15, "10 + 3 = 13", "10 + 5 = 15", 1)),
            (5, score(15, "13", "15", 1) + mark(281, 586, False, 0.68)),
            (6, score("?", "10 + 3", "10 + 5")),
            (7, score(18, "10 + 3 = 13", "13 + 5 = 18", 1)),
            (8, score(15, "10 + 3", "10 + 5")),
            (9, score(15, "10 + 3", "10 + 5", 1)),
            (10, words("Estoque", ["8 - 1", "8 - 2"], 328) + parcel(502, 519, 0.67)),
            (
                "mudar só a ordem",
                words("Estoque", ["8 - 1 = 7", "7 - 2 = 5"], 337, 1)
                + parcel(500, 519, 0.68),
            ),
        ],
        11,
    )
    exitshot(11, parcel(500, 337, 1.47))


def server(x, y, k=1):
    s = rect(-98, -118, 196, 236, N, 14, 6)
    for i in range(3):
        a = -80 + i * 78
        s += (
            rect(-85, a - 26, 170, 60, U, 8)
            + d(47, a + 3, 11, Q)
            + b(-62, a - 1, 75, 9, 3, C)
        )
    return g(s, x, y, k)


def play(x=0, y=0):
    return g(dot(0, 0, 72, V, 4) + p("M-19 -35L39 0L-19 35Z", W), x, y)


def lesson7():
    start(7, 1)
    stage(phone(play()), 0, 1)
    guest(1, "Parece, Zappy")
    stage(
        phone(play(), 252, 322, 0.75) + server(747, 318, 1.23) + arr(498, 316, 1.12),
        "Parece, Zappy",
        3,
    )

    def net(step=4):
        s = (
            phone(play(), 109, 333, 0.36)
            + server(883, 319, 0.68)
            + wifi(323, 321, 0.68)
        )
        s += l("M183 330H245", U, 9)
        s += txt("Roteador", 320, 458, 33) + txt("Servidor", 882, 458, 33)
        if step >= 2:
            s += (
                l("M394 324L480 232", U, 8)
                + dot(524, 185, 64, V, 5)
                + txt("Provedor", 523, 90, 35)
                + l("M485 160L526 214L561 153Z", W, 5)
            )
        if step >= 3:
            s += l("M588 187L713 221L827 299", U, 8) + dot(703, 218, 42, Q, 6)
            s += l("M565 227L631 436L819 385", T if step == 6 else U, 8) + dot(
                636, 436, 44, G, 5
            )
        if step >= 5:
            s += mark(670, 212, False, 0.69)
        if step == 7:
            s += mark(702, 417, False, 0.69)
        if step == 4:
            s += arr(503, 325, 0.61, 180)
        return s

    sequence(
        [
            (3, net(1)),
            (4, net(2)),
            (5, net(3)),
            (7, net(4)),
            (8, net(3)),
            (9, net(3) + arr(323, 186, 0.8, 90)),
            (10, net(5)),
            (11, net(6)),
            ("Sem uma rota", net(7)),
        ],
        12,
    )
    exitshot(12, net(3))
    start(7, 2)
    # Respiração curta antes da entrada da Debinha. Vinculada à gravação revisada.
    r["tratamentoVoz"] = dict(
        sha256="484d50d54594799cc7af98b2f88b8f92af929cff14d6bf0411d9cd1f74e37642",
        silenciar=[[5.66, 6.03]],
    )

    def times(ok=False):
        return (
            phone(
                txt("Ontem", 0, -106, 47) + bus(2, 19, 0.57) + txt("13h30", 0, 137, 56),
                225,
                330,
                0.8,
            )
            + server(737, 306, 0.77)
            + tag(
                "Hoje · 14h" if ok else "Hoje · ?", 720, 505, 349, T if ok else N, W, 42
            )
        )

    stage(phone(bus(0, 63, 0.66)), 0, 1)
    guest(1, "Só que hoje")
    stage(times(), "Só que hoje", 3)
    sequence(
        [
            (3, times() + wifi(477, 301, 0.66, False)),
            (4, times() + arr(441, 302, 0.65, 180)),
            (5, times(True)),
            (6, times(True) + tag("Dados móveis", 517, 124, 301, T, W, 34)),
            (7, times()),
            (8, times() + mark(415, 319, True, 0.67)),
            (9, times()),
            (10, times(True) + arr(465, 294, 0.73, 180)),
            (11, words("Ordem de chegada", [2, 1, 2, 3], 348, 2)),
            (
                "posição de cada",
                words("Posição", [1, 2, 3], 355) + txt("2 repetido", 500, 518, 46, R),
            ),
        ],
        12,
    )
    exitshot(12, net(3))


def alert(x, y, k=1):
    return g(outline("M0 -86L93 74H-93Z", G) + txt("!", 0, 54, 112), x, y, k)


def lesson8():
    start(8, 1)
    msg = envelope(484, 297, 1.53)
    stage(msg, 0, 1)
    stage(
        chat("Skin infinita!", 197, 148, V, 581) + chat("Só hoje!", 365, 291, U, 421),
        1,
        3,
    )
    layer(paper(285, 468, 1.26), 2, 3)
    guest(3, 4)

    def clues(j):
        s = chat("Skin infinita! Só hoje!", 197, 114, U, 610) + paper(500, 352, 1.05)
        return s + ribbon(["Tom estranho", "Anexo", "Pressa"], 545, j, R)

    sequence(
        [
            (4, clues(0)),
            ("arquivo chegou", clues(1)),
            ("mensagem tem pressa", clues(2)),
            (5, pad(294, 350, 1) + alert(740, 337, 1.29)),
            (6, paper(490, 323, 1.82) + txt("?", 683, 297, 108, V)),
            (7, paper(464, 318, 1.8) + mark(622, 395, False, 1.24)),
            (8, envelope(283, 342, 1.07) + txt("?", 666, 377, 123)),
            (
                9,
                phone(mic(0, 0, 0.87), 268, 338, 0.77)
                + tag("Outro contato", 680, 332, 435, T),
            ),
        ],
        10,
    )
    exitshot(10, msg + paper(678, 396, 1.14))
    start(8, 2)

    def tablet(n):
        s = screen(
            frog(0, 0, 0.8)
            if n == 0
            else (txt("Busca", 0, -48, 34) + b(-119, -24, 238, 37, 12, W)),
            498,
            336,
            2.12,
        )
        if n >= 2:
            s += tag("Oferta!", 319, 335, 224, R) + tag("Prêmio!", 657, 433, 293, V)
        return s

    stage(tablet(0), 0, 1)
    stage(tablet(1), 1, 2)
    stage(tablet(2), 2, 3)
    guest(3, "Calma, Zappy")
    stage(tablet(2), "Calma, Zappy", 5)
    sequence(
        [
            (5, tablet(2) + alert(495, 322, 1.25)),
            (
                6,
                words("O que ela viu?", ["A página mudou", "É vírus"], 496)
                + screen(txt("Busca", 0, 0, 35), 500, 303, 0.95),
            ),
            (7, words("Observação", ["A página mudou", "É vírus"], 355, 0)),
            (8, tablet(2)),
            (9, tablet(1) + tag("A página mudou", 500, 528, 618, T)),
        ],
        10,
    )
    exitshot(10, tablet(2))


def pic(x, y, k=1):
    return g(
        rect(-129, -94, 258, 188, W, 8, 6)
        + b(-112, -79, 224, 142, 7, C)
        + d(53, -37, 22, G)
        + p("M-112 63L-51 -37L0 20L43 -7L111 63Z", T),
        x,
        y,
        k,
    )


def lesson9():
    start(9, 1)
    drive = (
        rect(90, 266, 298, 154, V, 40, 7)
        + rect(384, 295, 93, 94, C, 4, 7)
        + dot(176, 343, 29, W, 5)
    )
    stage(drive + phone(pic(0, 0, 0.75), 751, 330, 0.68), 0, 1)
    stage(folder(487, 295, 1.87) + tag("Geografia", 488, 530, 522, N), 1, 2)
    guest(2, "Quem achar abre")
    stage(folder(301, 335, 1.48) + pic(706, 330, 1.16), "Quem achar abre", 4)

    def crypt(on):
        return phone(
            txt("n6kV8", 0, 7, 49, V) if on else pic(0, 0, 0.83), 301, 338, 0.79
        ) + (lock(712, 332, 1.34) if on else pic(712, 332, 1.18))

    sequence(
        [
            (4, crypt(True)),
            (5, crypt(False)),
            (6, drive + txt("?", 712, 378, 122)),
            (7, drive + pic(718, 325, 1.29)),
            (8, crypt(False)),
            (9, crypt(True)),
            ("Com a tela já aberta", crypt(False)),
            ("Falta bloquear", crypt(True)),
        ],
        10,
    )
    exitshot(10, lock(505, 318, 1.46))
    start(9, 2)

    def tls(z=0):
        return (
            l("M226 331H810", T, 22)
            + phone(
                pic(0, 0, 0.86) if z == 3 else txt("*****", 0, 28, 58), 151, 335, 0.58
            )
            + lock(485, 293, 0.89)
            + server(847, 322, 0.85)
            + tag("TLS", 485, 473, 181, T)
            + (
                pic(802, 501, 0.89) + mark(924, 493, False, 0.67)
                if z == 3
                else tag(
                    ["Site", "Destino?", "Site falso"][z],
                    820,
                    513,
                    285,
                    N if z != 2 else R,
                    W,
                    39,
                )
            )
        )

    stage(phone(lock(0, 0, 0.77), 268, 338, 0.74) + wifi(681, 345, 1.27), 0, 1)
    sequence(
        [
            (1, tls()),
            (2, tls() + arr(647, 272, 0.65)),
            (3, tls() + txt("c9wXp", 494, 154, 55, V)),
            (4, tls() + arr(839, 147, 0.73, 90)),
            (5, tls(2)),
            (6, tls(1)),
            (7, tls() + txt("c9wXp", 494, 154, 55, V)),
            (8, tls(3)),
            (9, tls(3) + txt("Grupo errado", 774, 141, 41, R)),
            (
                10,
                folder(194, 313, 1.04)
                + lock(497, 300, 1)
                + pic(794, 318, 0.93)
                + ribbon(["Guardar", "Enviar", "Compartilhar"], 511),
            ),
        ],
        11,
    )
    exitshot(11, paper(297, 335, 1.46) + lock(644, 307, 1.09))


def camera(x, y, k=1):
    return g(
        rect(-59, -89, 115, 73, N, 13)
        + rect(-122, -64, 244, 162, V, 28, 5)
        + dot(0, 14, 62, W, 6)
        + dot(0, 14, 43, U, 6)
        + d(-13, 4, 12, Q)
        + d(82, -35, 12, F),
        x,
        y,
        k,
    )


def people(x, y, k=1):
    return g(
        "".join(
            rect(i * 74 - 46, -5, 95, 97, [A, T, U][i + 1], 37, 6)
            + dot(i * 74, -46, 41, F, 6)
            for i in [-1, 1, 0]
        ),
        x,
        y,
        k,
    )


def headset(x, y, k=1):
    return g(
        l("M-116 18V-21C-116 -173 116 -173 116 -21V31", N, 29)
        + l("M-108 -72Q-4 -210 108 -72", V, 16)
        + l("M113 71Q111 136 23 136", N, 13)
        + rect(-13, 122, 64, 28, Q, 12, 5)
        + "".join(
            rect(xx - 33, -20, 66, 125, U, 22, 7) + b(xx - 12, -7, 24, 95, 8, Q)
            for xx in [-107, 107]
        ),
        x,
        y,
        k,
    )


def editor(title, lines, sel=-1, saved=False):
    s = (
        rect(54, 52, 892, 548, W, 21, 5)
        + b(56, 56, 888, 79, 14, "#e9e8ff")
        + txt(title, 486, 108, 40, K, 801)
    )
    for j, v in enumerate(lines):
        y = 215 + 79 * j
        if j == sel:
            s += rect(111, y - 49, 778, 67, G, 11)
        s += txt(v, 500, y, 38, K, 741)
    if saved:
        s += mark(861, 547, True, 0.64)
    return s


def lesson10():
    start(10, 1)
    # A vogal isolada de “A câmera” antecede a consoante em 250 ms.
    r["tratamentoVoz"] = dict(
        sha256="fa8c570676a2708f879fe8c476cd06303117ffe4824959c9f74b89adb07ac8bc",
        tempos=[
            [39.99, 39.99],
            [40.41, 40.52],
            [41.66, 41.42],
            [41.69, 41.67],
            [42.18, 42.18],
        ],
    )

    def asks(n, yes=False):
        s = tag("Montar uma foto", 500, 117, 673, N)
        for i, v in enumerate(
            [camera, lambda x, y, k: mapart(x - 104, y - 80, 0.67), people]
        ):
            if i <= n:
                x = 201 + i * 298
                s += v(x, 305, 0.81) + txt(
                    ["Câmera", "Localização", "Contatos"][i], x, 474, 42, K, 269
                )
                if yes:
                    s += mark(x, 552, i == 0, 0.73)
        return s

    stage(phone(face(0, -28, 2) + txt("?", 0, 138, 67, V)), 0, 1)
    sequence(
        [
            (1, asks(0)),
            (2, asks(1)),
            (3, asks(2)),
            (4, mapart(228, 82, 1.78) + ribbon(["Casa", "Escola", "Horário"], 556)),
            (5, people(501, 284, 1.23) + ribbon(["Nome", "Número"], 533)),
            (6, asks(2)),
            (7, asks(2, True)),
            (
                8,
                phone(people(0, 0, 0.81), 246, 310, 0.75)
                + arr(497, 317, 0.82)
                + server(747, 314, 1),
            ),
            (
                9,
                editor(
                    "Contatos",
                    [
                        "Jogador 1   ·   *** 42",
                        "Jogador 2   ·   *** 71",
                        "Jogador 3   ·   *** 05",
                    ],
                    1,
                ),
            ),
        ],
        10,
    )
    exitshot(10, mapart(233, 128, 1.72))
    start(10, 2)
    clause = [
        "Dados compartilhados",
        "com empresas parceiras",
        "para fins de marketing",
        "por prazo indeterminado",
    ]

    def perm(on):
        return mic(225, 334, 1.29) + editor_box(on)

    def editor_box(on):
        s = tag("Gravador", 628, 126, 541, N)
        for i, k in enumerate(["Microfone", "Contatos", "Câmera"]):
            y = 256 + i * 115
            s += txt(k, 512, y, 38) + tag(
                "Em uso" if on and not i else "Negado",
                794,
                y - 10,
                212,
                T if on and not i else V,
                W,
                36,
            )
        return s

    stage(headset(500, 333, 1.41), 0, 1)
    stage(headset(495, 278, 1.01) + ribbon(["Nome", "E-mail", "Telefone"], 521), 1, 2)
    sequence(
        [
            (2, editor("Termos", clause, 0)),
            (3, editor("Termos", clause, 1)),
            ("por prazo indeterminado", editor("Termos", clause, 3)),
            (
                4,
                editor(
                    "Antes de aceitar", ["Para quê?", "Por quanto tempo?", "Com quem?"]
                ),
            ),
            (5, headset(493, 273, 1.05) + ribbon(["Contato?"], 538)),
            (6, editor("Termos", clause, 2)),
            (7, editor("Termos", clause, 3)),
            (8, editor("Termos", clause, 1)),
            (9, perm(False)),
            ("A gente testa", perm(True)),
        ],
        10,
    )
    exitshot(10, mapart(228, 119, 1.72))


def bars(values, names, top=10):
    s = l("M129 201V510H895", N, 6)
    for j, v in enumerate(values):
        x = 159 + (j + 0.5) * 696 / len(values)
        y = 505 - int(249 * v / top)
        s += (
            rect(x - 57, y, 114, 505 - y, [U, T, V, A][j], 9)
            + txt(v, x, y - 18, 41)
            + txt(names[j], x, 569, 38, K, 620 / len(values))
        )
    return s


def lesson11():
    start(11, 1)

    def team(phrase, sel=-1):
        return "".join(
            dot(189 + 123 * (j % 6), 207 + 138 * (j // 6), 47, T if j < 9 else N, 3)
            + txt(
                "Sim" if j < 9 else "Não",
                189 + 123 * (j % 6),
                219 + 138 * (j // 6),
                34,
                W,
            )
            for j in range(12)
        ) + tag(phrase, 500, 525, 818, U if sel < 0 else [T, R][sel], W, 44)

    stage(ball(500, 329, 1.48) + tag("Sábado de manhã?", 500, 546, 732, V), 0, 1)
    sequence(
        [
            (1, team("9 de 12 jogadores")),
            (2, team("75% dos alunos da escola?", 1)),
            (3, team("9 / 12 = 75%", 0)),
            (4, team("Time ou escola inteira?")),
            (5, team("Amostra · 12 jogadores")),
            (6, team("Quem respondeu?")),
            (7, team("Time de futsal", 0)),
            (
                8,
                editor(
                    "Resumo da IA",
                    ["75% dos alunos da escola", "preferem treinar no sábado."],
                    0,
                ),
            ),
            (9, team("9 de 12 jogadores", 0)),
        ],
        10,
    )
    exitshot(10, station(500, 328, 1.08))
    start(11, 2)

    def advert(n):
        s = screen(headset(0, -9, 0.53), 499, 325, 2.32)
        if n >= 1:
            s += txt("#publi", 282, 141, 42, R)
        if n >= 2:
            s += tag("Comprar com desconto", 503, 487, 609, V, W, 41)
        if n == 3:
            s += halo(206, 96, 154, 64) + halo(192, 433, 619, 103)
        return s

    stage(advert(0), 0, 1)
    sequence(
        [
            (1, advert(1)),
            (2, advert(2)),
            (
                4,
                battery(499, 297, 4, 1.55)
                + ribbon(["Quem?", "Como?", "Duração?"], 522),
            ),
        ],
        5,
    )
    guest(5, "Provam outra")
    stage(
        people(242, 317, 0.91)
        + battery(714, 325, 3, 0.97)
        + txt("Comentários", 248, 492, 44)
        + txt("Horas", 717, 491, 44),
        "Provam outra",
        7,
    )
    sequence(
        [
            (7, advert(2)),
            (8, advert(3)),
            (9, advert(2)),
            (
                10,
                battery(285, 303, 4, 1.15)
                + battery(701, 303, 4, 1.15)
                + tag("Mesmo uso · Mesmo brilho", 504, 513, 819, T),
            ),
            (
                11,
                tag("Turma · 20 respostas", 500, 107, 817, N)
                + bars([6, 9, 5], ["Arte", "Robótica", "Vídeo"]),
            ),
            (
                "só um clube",
                tag("Clube · 8 respostas", 500, 107, 817, N)
                + bars([5, 1, 2], ["Arte", "Robótica", "Vídeo"]),
            ),
            (
                12,
                editor(
                    "Tempo de espera",
                    [
                        "2 min    4 min    9 min    13 min",
                        "Primeiras duas linhas · média de 3 min",
                        "Quatro linhas · média de 7 min",
                    ],
                    1,
                ),
            ),
            (
                "Outra declara",
                editor(
                    "Tempo de espera",
                    [
                        "2 min    4 min    9 min    13 min",
                        "Primeiras duas linhas · média de 3 min",
                        "Quatro linhas · média de 7 min",
                    ],
                    2,
                ),
            ),
        ],
        13,
    )
    exitshot(13, headset(501, 318, 1.27))


def shield(x, y, k=1):
    return g(
        outline("M0 -108L108 -73L84 51L0 123L-84 51L-108 -73Z", U) + star(0, 0, 1.08),
        x,
        y,
        k,
    )


def keeper(x, y, k=1):
    return g(
        rect(-120, -134, 240, 273, W, 13, 5)
        + rect(-105, -119, 210, 222, C, 10)
        + rect(-81, 20, 162, 82, T, 23)
        + face(0, -30, 1)
        + ball(63, 66, 0.47),
        x,
        y,
        k,
    )


def lesson12():
    start(12, 1)

    def post(verified=False):
        return editor(
            "Canal da escola" if verified else "Grupo da turma",
            [
                "Hoje   ·   Direção" if verified else "Data?    Autor?",
                "Aula normal" if verified else "Escola fechada amanhã?",
            ],
            1,
        ) + (mark(498, 485, True, 1.17) if verified else alert(496, 476, 0.92))

    stage(chat("Escola fechada amanhã?", 145, 252, V, 712), 0, 1)
    stage(post(), 1, 2)
    guest(2, "Antes de repassar")
    stage(post(), "Antes de repassar", 3)

    def spread(ok):
        return (
            people(484, 179, 0.95)
            + l("M486 284V326H205V389M486 326H779V389", K, 8)
            + "".join(people(x, 492, 0.95) for x in [205, 779])
            + (mark(486, 504, True, 1.1) if ok else alert(486, 504, 0.9))
        )

    sequence(
        [
            (3, post(True)),
            (4, spread(False)),
            (5, chat("Escola fechada amanhã?", 145, 254, U, 712)),
            (6, post()),
            (7, spread(False)),
            (8, spread(True)),
            ("aviso confirmado", post(True)),
        ],
        9,
    )
    exitshot(9, envelope(500, 324, 1.57))
    start(12, 2)

    def arts(n, sel=-1):
        s = ""
        for j in range(n):
            x = 199 + 301 * j
            s += [keeper, ball, shield][j](x, 284, 0.93)
            s += tag(
                ["Só o grupo", "Com crédito", "Do Dedé"][j],
                x,
                493,
                268,
                T if j == sel else N,
                W,
                38,
            )
        return s

    stage(shield(498, 315, 1.41), 0, 1)
    sequence(
        [
            (1, arts(1)),
            (2, arts(2)),
            (3, arts(3)),
            (4, arts(3, 0)),
            (
                5,
                editor(
                    "Onde posso usar?",
                    ["Crédito · Quem fez", "Autorização · Onde publicar"],
                    1,
                ),
            ),
            (6, arts(1)),
            (7, arts(1) + mark(549, 298, False, 1.23)),
            (8, arts(3, 1)),
            (9, ball(498, 278, 1.22) + tag("Ilustração do autor", 498, 511, 635, T)),
            (
                10,
                editor(
                    "Notícias da escola",
                    [
                        "Feira de ciências",
                        "Coordenação  ·  Dia 10",
                        "Acesso pela praça",
                    ],
                    1,
                ),
            ),
            (
                11,
                editor("Arquivos", ["Aviso do dia 10", "Correção do dia 11"], 1, True),
            ),
            (
                "A prévia permite",
                editor(
                    "Prévia do aviso",
                    [
                        "Dia 11  ·  Coordenação",
                        "Entrada pela quadra",
                        "Público  ·  Inscritos",
                    ],
                    2,
                ),
            ),
        ],
        12,
    )
    exitshot(12, shield(503, 313, 1.42))


def mobile_data(x, y):
    return g(
        "".join(
            b(
                -96 + 50 * j,
                62 - 41 * (j + 1),
                38,
                41 * (j + 1),
                8,
                R if j == 0 else "#c7d7ee",
            )
            for j in range(4)
        )
        + txt("4G", -54, -38, 38),
        x,
        y,
    )


def lesson13():
    start(13, 1)

    def grade(mode):
        s = ""
        for j, (n, h) in enumerate([(10, 40), (9, 20)]):
            x = 75 + j * 448
            s += tag("8º " + ("B" if j else "A"), x + 204, 102, 355, N)
            if j and mode == 1:
                continue
            for i in range(h):
                s += dot(x + i % 10 * 43, 208 + i // 10 * 53, 17, R if i < n else C, 2)
            s += txt(str(n) + " de " + str(h), x + 197, 457, 47)
            if mode in (4, 5, 9) and (not j or mode != 4):
                s += tag(str(int(100 * n / h)) + "%", x + 197, 554, 270, V)
            if mode == 7 and j == 0 or mode == 9 and j == 1:
                s += halo(x - 9, 394, 407, 86, T)
        return s

    stage(screen(people(0, -4, 0.63), 494, 336, 1.48), 0, 1)
    sequence(
        [
            (1, grade(1)),
            (2, grade(2)),
            (3, grade(2) + txt("10 > 9", 495, 571, 54, R)),
            (4, grade(4)),
            (5, grade(5)),
            (6, grade(2)),
            (7, grade(7)),
            (8, grade(5)),
            (9, grade(9)),
        ],
        10,
    )
    exitshot(10, bus(500, 409, 1.51))
    start(13, 2)

    def upload(step):
        s = phone(play(), 232, 329, 0.76) + tag("Vídeo · 2 min", 662, 132, 436, V)
        if step == 0:
            return s
        s += wifi(668, 320, 1.06, step == 1)
        s += rect(476, 503, 381, 56, W, 13, 5) + b(
            484, 511, 365 if step == 1 else 99, 40, 7, T if step == 1 else R
        )
        return s

    stage(upload(0), 0, 1)
    sequence(
        [
            (1, upload(1)),
            (2, upload(2)),
            (3, upload(2) + mark(883, 536, False, 0.68)),
            (4, pad(495, 334, 1.22) + lock(670, 358, 0.74)),
            (
                5,
                house(228, 291, 0.9)
                + house(745, 291, 0.9)
                + wifi(225, 499, 0.88)
                + wifi(738, 499, 0.88, False),
            ),
            (
                6,
                ribbon(["Wi-fi", "Poucos dados"], 465)
                + wifi(266, 278, 0.91)
                + mobile_data(739, 275),
            ),
            (7, upload(2)),
            (8, upload(1)),
            (
                9,
                play(253, 304)
                + paper(740, 307, 1.47)
                + ribbon(["Vídeo", "Texto leve"], 510),
            ),
            (
                10,
                editor(
                    "Aviso da feira",
                    ["Quem recebe?", "Site da escola", "Painel na entrada"],
                    0,
                ),
            ),
            (
                "O crescimento",
                people(250, 330, 1)
                + wifi(723, 322, 1, False)
                + txt("Crescer não é chegar a todos", 502, 563, 46),
            ),
        ],
        11,
    )
    exitshot(11, bus(492, 412, 1.53))


def lesson14():
    start(14, 1)

    def energy(caption):
        return (
            screen(disc(0, -5, 0.75), 270, 256, 1.13)
            + txt("50 W", 733, 279, 81, V)
            + tag(caption, 500, 509, 807, N)
        )

    stage(radio(488, 354, 1.32), 0, 1)
    sequence(
        [
            (1, energy("Potência × tempo")),
            (2, energy("50 W × 24 h = 1.200 Wh")),
            (
                3,
                disc(253, 305, 1.1)
                + disc(740, 305, 1.1)
                + ribbon(["Top nacional", "Bandas locais"], 533, 0),
            ),
            (
                4,
                disc(249, 305, 1.1)
                + mic(744, 302, 1.07)
                + mark(804, 381, False, 0.84)
                + ribbon(["Top nacional", "Bandas locais"], 533, 0),
            ),
            (
                5,
                battery(247, 326, 3, 1.19)
                + mic(738, 315, 1.17)
                + ribbon(["Energia", "Cultura"], 541),
            ),
            (6, energy("50 W × 2 h = ?")),
            (7, energy("50 W × 2 h = 100 Wh")),
            (8, radio(266, 333, 0.91) + mic(742, 317, 1) + mark(834, 375, False, 0.72)),
            (
                9,
                radio(275, 349, 0.93)
                + mic(736, 324, 1)
                + tag("Horário das bandas locais", 500, 537, 821, T),
            ),
        ],
        10,
    )
    exitshot(10, screen(mic(0, 0, 0.59), 486, 314, 1.61))
    start(14, 2)

    def bike():
        return (
            dot(295, 422, 113, W, 10)
            + dot(697, 422, 113, W, 10)
            + l(
                "M295 422L401 236L480 422H295M401 236H635L480 422M697 422L610 145H673M402 236L368 163H309",
                V,
                19,
            )
            + rect(309, 146, 120, 31, N)
            + parcel(231, 194, 0.64)
        )

    stage(bike(), 0, 1)
    stage(mapart(213, 128, 1.76), 1, 2)
    sequence(
        [
            (2, words("Tempo de entrega", ["40 min", "30 min"], 408, 1)),
            (3, editor("Turno", ["Entrega   ·   30 min", "Pausas   ·   0"], 1)),
            (
                4,
                editor(
                    "Turno",
                    [
                        "Entrega   ·   30 min",
                        "Pausas   ·   0",
                        "Contestar   ·   Indisponível",
                    ],
                    2,
                ),
            ),
        ],
        5,
    )
    guest(5, "Um teste responsável")
    stage(
        people(493, 319, 1.22) + ribbon(["Tempo", "Pausas", "Revisão"], 535),
        "Um teste responsável",
        7,
    )
    sequence(
        [
            (7, words("Tempo de entrega", ["30 min"], 317)),
            (
                8,
                editor("Turno", ["Tempo   ·   30 min", "Almoço   ·   Sem registro"], 1),
            ),
            (9, people(497, 287, 1.19) + ribbon(["30 min", "?"], 506)),
            (10, people(497, 287, 1.19) + ribbon(["30 min", "Pausas"], 506, 1)),
            (11, words("Acima de 10?", [9, 10, 11], 354, 1)),
            ("Vou seguir as setas", flow(limit=True)),
            (
                12,
                editor(
                    "Painel da feira",
                    ["Tempo de espera", "Horas de uso", "Gasto de energia"],
                    0,
                ),
            ),
            (
                "quem paga",
                editor(
                    "Painel da feira",
                    ["Tempo de espera", "Horas de uso", "Gasto de energia"],
                    2,
                ),
            ),
        ],
        13,
    )
    exitshot(13, screen(people(0, 0, 0.68), 490, 309, 1.57))


def scooter(x, y, k=1):
    return g(
        l("M-92 29H43L81 -26L60 -132H16", V, 18)
        + dot(-86, 53, 32, N, 4)
        + dot(87, 53, 32, N, 4)
        + d(-86, 53, 12, Q)
        + d(87, 53, 12, Q),
        x,
        y,
        k,
    )


def trophy(x, y, k=1):
    return g(
        l("M-64 -75H-105Q-112 0 -50 -12M62 -75H106Q103 0 51 -12", A, 15)
        + rect(-14, -6, 28, 83, G)
        + outline("M-73 -94H73Q69 19 0 27Q-69 19 -73 -94Z", G)
        + star(0, -42, 0.52, F)
        + rect(-67, 66, 134, 36, N, 11),
        x,
        y,
        k,
    )


def route(caption, charge=3, at=0, detour=False):
    s = l("M162 240H832", U, 13) + l(
        "M161 240L335 443L497 240", T if detour else "#a9bfdc", 12
    )
    for j, (x, y) in enumerate([(162, 240), (498, 240), (832, 240), (335, 443)]):
        s += dot(x, y, 60, Q if j == at else W, 5)
        if j == 1:
            s += trophy(x, y, 0.43)
        if j == 2:
            s += txt("1º", x, y + 16, 40)
        if j == 3:
            s += txt("+" + str(charge), x, y + 15, 43, T)
        if j == 0:
            s += ball(x, y, 0.41)
        s += txt(
            ["Quadra", "Secretaria", "Pódio", "Tomada"][j],
            x + [-36, 77, 0, 0][j],
            y + (113 if j != 3 else 116),
            35,
        )
    s += (
        txt("4", 332, 215, 39)
        + txt("2", 662, 215, 39)
        + txt("2", 233, 418, 36)
        + txt("2", 466, 417, 36)
    )
    return s + tag(caption, 500, 91, 807, N, W, 43)


def lesson15():
    start(15, 1)
    stage(scooter(266, 368, 1.41) + trophy(695, 315, 1.49), 0, 1)
    sequence(
        [
            (1, route("Custo de cada trecho")),
            (2, route("Carga inicial   7")),
            (3, route("Rota direta   4 + 2", 3, 1)),
            (4, route("Pela tomada", 3, 3, True)),
            (5, gate(True) + trophy(502, 342, 0.87)),
        ],
        6,
    )
    layer(
        scooter(60, 68, 0.43),
        8,
        9,
        x=100,
        y=175,
        w=120,
        h=120,
        moves=[
            (("menos 4, menos 2", 0), 438, 175, 0.64, 50),
            (("menos 4, menos 2", 0.74), 772, 175, 0.64, 48),
        ],
    )
    guest(6, "Guarde esse teste")
    stage(lock(496, 295, 1.38), "Guarde esse teste", 7)
    sequence(
        [
            (7, route("7 - 4 - 2 = ?")),
            (8, route("7 - 4 - 2 = 1", 3, 2)),
            (9, route("Sem troféu?", 3, 2)),
            (10, gate()),
            ("Sem carga", scooter(297, 339, 1.17) + battery(710, 321, 0, 1.33)),
        ],
        11,
    )
    exitshot(11, battery(498, 336, 5, 1.86))
    start(15, 2)
    stage(scooter(270, 370, 1.3) + battery(715, 322, 3, 1.16), 0, 1)
    sequence(
        [
            (1, route("Carga inicial   3", 1, 0, True)),
            (2, route("3 < 4", 1)),
            ("Pela tomada, chegou", route("3 - 2 + 1 - 2 = 0", 1, 1, True)),
            (3, lock(496, 329, 1.46)),
        ],
        4,
    )
    guest(4, "A carga ficou")
    stage(route("Carga inicial   3", "?", 3, True), "A carga ficou", 5)
    sequence(
        [
            (5, editor("Teste da fase", ["Previsão", "Tentativa", "O que mudou?"])),
            ("Com 3 de carga, gasta", route("3 - 2 + ? - 2", "?", 3, True)),
            (6, route("3 - 2 + ? - 2 = 2", "?", 3, True)),
            (7, route("3 - 2 + 3 - 2 = 2", 3, 1, True)),
            (8, route("Mesma rota", 3, 3, True)),
            (
                9,
                editor(
                    "Plano de teste",
                    [
                        "Carga inicial   3",
                        "Custo até a secretaria   4",
                        "Recarga   1 ou 3",
                    ],
                    2,
                ),
            ),
            (10, editor("Plano 1", ["Energia   4", "Recarga   1", "Custo   5"], 2)),
            (
                "recuperar meu primeiro",
                editor("Plano 2", ["Energia   4", "Recarga   2", "Custo   6"], 1, True),
            ),
        ],
        11,
    )
    exitshot(11, station(490, 337, 1.09))


if __name__ == "__main__":
    import sys

    studio()
    for number in map(int, sys.argv[1:]) if sys.argv[1:] else range(1, 16):
        globals()["lesson" + str(number)]()
