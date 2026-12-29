"""Pulso Verde. Painéis vetoriais e planos ligados à fala do caderno integrado."""

import hashlib
import json
from pathlib import Path

from aurora import (
    bus,
    mic,
    parcel,
    phone,
    star,
)
from estacao_aberta import server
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
    lock,
    mark,
    notebook,
    outline,
    paper,
    rect,
    robot,
    screen,
    sun,
    tag,
    tree,
    txt,
    wifi,
)
from vetores_aula import box as b
from vetores_aula import dot as d
from vetores_aula import line as l
from vetores_aula import path as p
from vetores_aula import piece

ROOT = Path(__file__).resolve().parents[3]
COURSE = "computacao-visionario"
DEST = ROOT / "art/aulas/receitas" / COURSE
DEST.mkdir(exist_ok=True, parents=True)
clips = json.loads(
    (ROOT / f"art/aulas/direcao/{COURSE}.json").read_text(encoding="utf8")
)["clipes"]
H, Z, D, B = "helena", "zappy", "dede-visionario", "debinha-visionario"
N, V, Q, S = "#13254a", "#12615d", "#70f8bd", "#f3fbf6"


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
    key = f"pulso-{n:02}-{part}"
    r = {
        "versao": 1,
        "cenario": "pulso-base",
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
            x, y, k = (1576, 369, 0.73) if who == D else (1801, 416, 0.69)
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
                {
                    "ids": [who],
                    "dx": 960 - actor["x"] * s,
                    "dy": (188 if who == Z else 136) - actor["y"] * s,
                    "escala": s,
                },
                {
                    "ids": [v for v in cl["elenco"] if v != who],
                    "ocultar": True,
                    "firme": True,
                },
            ],
        )
    )


def studio():
    # Estufa da escola ao entardecer
    s = b(0, 0, 1920, 1080, 0, "#b5ece6") + d(1300, 289, 187, "#ffdb84")
    for i in range(17):
        x = 122 * i
        y = 372 + (i * 137) % 223
        s += b(x, y, 124, 780 - y, 3, "#63b8b9")
        for j in range(3):
            s += b(x + j * 32 + 13, y + 18, 18, 38, 1, "#a0d7c8")
    for i in range(19):
        s += tree(i * 114, 642 - (i * 41) % 92, 1.35)
    s += b(0, 690, 1920, 390, 0, "#11534e")
    for x in [0, 480, 1440, 1920]:
        s += l(f"M{x} 713V60M{x - 220} 68L{x} 273L{x + 220} 68", N, 28)
        s += l(f"M{x} 716L{2 * x - 960} 1080", "#26786b", 5)
    for y in (790, 920):
        s += b(0, y, 1920, 6, 0, "#26786b")
    s += b(0, 0, 1920, 82, 0, N) + b(0, 690, 1920, 40, 0, N) + b(0, 690, 1920, 6, 0, Q)
    for x in [226, 705, 1215, 1694]:
        s += b(x - 131, 77, 262, 12, 5, F)
    s += b(0, 728, 1920, 9, 0, V)
    piece("pulso-base", s)


def plant(x, y, k=1):
    return g(
        rect(-116, 24, 232, 83, "#cf7547", 12, 5)
        + rect(-129, 18, 258, 24, A, 7, 4)
        + "".join(
            g(
                p("M0 0 Q-53 2 -46 -54 Q-2 -54 0 0Z", L)
                + p("M0 0Q0 -76 44 -67Q55 -9 0 0Z", T)
                + l("M0 0L-23 -28M0 0L22 -42", K, 4),
                i * 69,
                15 - i * i * 8,
                0.94,
            )
            for i in [-1, 0, 1]
        )
        + b(45, -104, 9, 120, 4, K)
        + dot(49, -121, 28, C, 5)
        + d(49, -121, 12, T)
        + b(-90, 67, 180, 9, 3, "#9c4a37"),
        x,
        y,
        k,
    )


def row(items, y=366, sel=-1):
    w = 874 / len(items)
    return "".join(
        tag(
            t,
            500 + (i - (len(items) - 1) / 2) * w,
            y,
            w - 20,
            G if i == sel else M,
            K,
            45,
        )
        for i, t in enumerate(items)
    )


def title(name, body, foot=""):
    return (
        txt(name, 500, 99, 57, N, 885)
        + body
        + (tag(foot, 500, 570, 868, V, W, 46) if foot else "")
    )


def cards(name, items, sel=-1, foot=""):
    # Tabela de indicadores em duas a quatro linhas.
    h = 365 / len(items)
    a = ""
    for i, item in enumerate(items):
        y = 143 + h * (i + 0.5)
        w = 884 / len(item)
        a += b(55, y - h / 2, 890, h - 11, 19, G if sel == i else C if i % 2 else M)
        a += "".join(
            txt(v, 58 + w * (j + 0.5), y + 10, 43, N, w - 18)
            for j, v in enumerate(item)
            if str(v)
        )
    return title(name, a, foot)


def horta(foot):
    return title(
        "Pulso Verde", "".join(plant(x, 335, 0.96) for x in [201, 500, 799]), foot
    )


def scene(n, part, frames):
    start(n, part)
    cues = cl["planos"]
    assert len(cues) == len(frames), (n, part, len(cues), len(frames))
    spoken = [e["ancora"] for e in cl["eventos"] if e.get("pose") == "falando"]
    assert len(spoken) == frames.count("fala") <= 1, (n, part, spoken)
    for i, svg in enumerate(frames):
        end = i + 1 if i + 1 < len(frames) else None
        if svg is None:
            continue
        if svg == "fala":
            guest(i, end)
            continue
        full = type(svg) == tuple
        if full:
            svg = svg[0]
        stage(svg, i if i else None, end, close=full)
        if (n, part, i) in motions:
            icon, sx, sy, tx, ty, duration = motions[n, part, i]
            steps = [(i, tx - 54, ty - 54, duration, 0)]
            if (n, part, i) == (5, 1, 6):
                steps = [
                    ((i, t), x - 54, y - 54, 0.46, 0)
                    for t, x, y in [(0, 282, 350), (0.54, 282, 260), (1.08, 389, 260)]
                ]
            layer(
                icon(54, 54, 0.46),
                i if i else None,
                end,
                sx - 54,
                sy - 54,
                108,
                108,
                steps,
            )
        if (n, part, i) == (2, 2, 10):
            # Tab move o foco de botão em botão, sem apontador do mouse.
            for x, y, w, a, z in [
                (340, 336, 270, i, (i, 4.7)),
                (664, 336, 270, (i, 4.7), (i, 6.15)),
                (504, 449, 250, (i, 6.15), end),
            ]:
                ring = f'<rect x="6" y="6" width="{w + 10}" height="95" fill="none" stroke="{U}" stroke-width="8" rx="28"/>'
                layer(ring, a, z, x - w / 2 - 11, y - 56, w + 22, 108)
        if (n, part, i) == (12, 2, 8):
            # A equipe ganha permissão no momento da decisão. O restante continua privado.
            layer(
                tag("Editar", 200, 56, 362, V, W, 43),
                "Posso dar à equipe",
                end,
                521,
                188,
                400,
                116,
            )
        if (n, part, i) == (6, 2, 9):
            layer(
                mark(47, 47, False), "Vou desligar o servidor.", end, 792, 355, 98, 97
            )

        if (
            i
            and not full
            and i % 2 == 0
            and not any(
                e.get("pausaS") and e["ancora"].startswith(cues[i]["ancora"])
                for e in cl["eventos"]
            )
        ):
            act(i, "apresentar")
    finish()


def notas(i):
    a = [
        ("Matemática", "nota", "meta"),
        ("Redação", "nota", "meta"),
        ("Física", "nota", "meta"),
        ("Química", "60", "60") if i >= 4 else ("Química", "nota", "meta"),
    ]
    return cards(
        "Uma função de revisão",
        a[:1] if i == 0 else a,
        3 if i >= 3 else -1,
        [
            "nota < meta",
            "Cada matéria tem sua meta",
            "4 cópias, 4 correções",
            "Revisar (nota, meta)",
            "60 < 60 ?",
            "60 = 60   •   fora da lista",
            "Por que testar a igualdade?",
        ][i],
    )


def aula(n):
    if n == 1:
        scene(
            n,
            1,
            [
                None,
                title(
                    "Decisões no aplicativo",
                    phone(
                        txt("R$ 125", 0, -50, 54) + tag("Limite 100", 0, 60, 251, G, K),
                        292,
                        333,
                        0.74,
                    )
                    + phone(outline("M-45 -81L85 0L-45 81Z", T), 702, 333, 0.74),
                    "O que dispara o aviso?",
                ),
                None,
                "fala",
                title(
                    "Da regra à decisão",
                    plant(195, 333, 0.91)
                    + arr(358, 324, 0.7)
                    + paper(500, 328, 0.86)
                    + arr(659, 324, 0.7)
                    + lock(803, 328, 0.84),
                    "Programar    •    testar    •    publicar",
                ),
                None,
                None,
                horta("Painel para o conselho da escola"),
                title(
                    "Simulado da Debinha",
                    paper(326, 328, 1.05) + textscreen("Notas")(662, 320, 1.05),
                    "Quais matérias revisar?",
                ),
                notas(0),
                notas(1),
                (notas(2),),
                (notas(3),),
                (notas(4),),
                (notas(5),),
                notas(6),
                horta("Adaptar a regra de alerta"),
            ],
        )

        def fis(i):
            return title(
                "Física   •   notas de 0 a 100",
                row(["60", "70", "650" if i else "65"], 308, 2 if i else -1),
                ["Média   65", "Erro de digitação", "780 ÷ 3 = 260    ?"][i],
            )

        scene(
            n,
            2,
            [
                title(
                    "O simulado da Debinha",
                    paper(500, 330, 1.3),
                    "A nota cabe na escala?",
                ),
                fis(0),
                (fis(1),),
                (fis(2),),
                "fala",
                cards(
                    "Refinar um objetivo",
                    [
                        ["1", "Receber as notas"],
                        ["2", "Calcular a média"],
                        ["3", "Comparar com a meta"],
                    ],
                ),
                title(
                    "Validar a entrada",
                    row(["nota", "?", "média"], 330, 1),
                    "650 é possível?",
                ),
                (
                    title(
                        "Um filtro para as notas",
                        row(["0", "100", "650"], 320, 2),
                        "Qual é o limite?",
                    ),
                ),
                (
                    title(
                        "Notas válidas",
                        row(["0", "até", "100"], 290) + mark(500, 425, True, 0.86),
                        "650 fica fora do intervalo",
                    ),
                ),
                title(
                    "Em que momento validar?",
                    row(["entrada", "média", "alerta"], 354),
                    "Onde colocar o filtro?",
                ),
                cards(
                    "Estúdio   •   opcional",
                    [["Abaixo", "<"], ["Igual", "="], ["Acima", ">"]],
                    -1,
                    "Execute a função nos três casos",
                ),
                horta("Adapte o alerta dos três canteiros"),
            ],
        )
    else:
        demais(n)


motions = {}


def move(n, p, i, art, x, y, xx, yy, dt=1.12):
    motions[n, p, i] = (art, x, y, xx, yy, dt)


def focus(s):
    return (s,)


def pair(name, one, two, foot):
    return title(name, one(257, 311, 1) + arr(500, 316) + two(742, 311, 1), foot)


def single(name, art, foot, k=1.15):
    return title(name, art(500, 310, k), foot)


def graph(name, labels, values, foot, scale=None):
    y = 429
    unit = 245 / (scale or max(values))
    w = 832 / len(labels)
    svg = l("M78 150V429H918", N, 6)
    for i, (lab, val) in enumerate(zip(labels, values)):
        x = 84 + w * (i + 0.5)
        if val > 0:
            svg += b(
                x - w * 0.27,
                y - val * unit,
                w * 0.54,
                val * unit,
                8,
                T if i % 2 == 0 else U,
            ) + txt(val, x, y - val * unit - 14, 39, N, w - 4)
        svg += txt(lab, x, 477, 36, N, w - 4)
    return title(name, svg, foot)


def dial(x, y, k=1):
    return g(
        b(-28, -128, 56, 49, 5, N)
        + dot(0, 0, 102, W, 8)
        + d(0, 0, 88, M)
        + l("M0 -76V0L50 26", T, 11)
        + d(0, 0, 12, N)
        + "".join(
            d(
                81 * __import__("math").cos(i * 0.523599),
                81 * __import__("math").sin(i * 0.523599),
                4,
                N,
            )
            for i in range(12)
        ),
        x,
        y,
        k,
    )


def textscreen(word):
    return lambda x, y, k: screen(txt(word, 0, 9, 56, N, 253), x, y, k)


def demais(n):
    if n == 2:

        def busca(i):
            nomes = ["A", "C", "F", "I", "M", "P", "S", "V", "Y", "Z"]
            return title(
                "Yara   •   lista em ordem",
                "".join(
                    b(
                        61 + 89 * j,
                        237,
                        75,
                        141,
                        12,
                        G
                        if (j == 4 and i == 3) or (i == 1 and j == 0)
                        else "#d9e1eb"
                        if (j < 5 and i >= 4)
                        else M,
                    )
                    + txt(a, 99 + 89 * j, 323, 47)
                    for j, a in enumerate(nomes)
                ),
                [
                    "1.000 nomes",
                    "Começar pelo primeiro",
                    "Até 1.000 consultas",
                    "Metade da lista",
                    "Y vem depois de M",
                    "A ordem permite eliminar metade",
                ][i],
            )

        move(2, 1, 1, cursor, 111, 356, 356, 356, 1.45)
        move(2, 1, 3, cursor, 178, 409, 455, 345)
        scene(
            n,
            1,
            [
                busca(0),
                focus(busca(1)),
                busca(2),
                focus(busca(3)),
                focus(busca(4)),
                busca(5),
                title(
                    "Busca binária",
                    row(["1.000", "500", "250", "...", "1"], 312),
                    "Quantas consultas?",
                ),
                focus(
                    cards(
                        "No máximo dez consultas",
                        [
                            ["1.000", "500", "250", "125"],
                            ["62", "31", "15", "7"],
                            ["3", "1", "0", "fim"],
                        ],
                        2,
                        "A lista diminui a cada comparação",
                    )
                ),
                pair("Custo de ordenar", paper, server, "Uma busca ou várias?"),
                horta("Localizar um sensor com menos consultas"),
            ],
        )

        def cal(t):
            return title(
                "Inscrição   •   data de nascimento",
                b(145, 146, 706, 342, 20, C)
                + tag("Dezembro   2026", 498, 224, 500, N, W)
                + tag("Anterior", 340, 336, 270, G if t == 0 else M, K, 42)
                + tag("Próximo", 664, 336, 270, M, K, 42)
                + tag("Salvar", 504, 449, 250, V, W),
                [
                    "Mês por mês",
                    "Inscrição abandonada",
                    "A página abriu. A tarefa terminou?",
                    "Tab   •   acompanhar o foco até Salvar",
                ][t],
            )

        scene(
            n,
            2,
            [
                pair(
                    "Site de inscrição",
                    textscreen("A"),
                    textscreen("B"),
                    "Qual versão funciona melhor?",
                ),
                pair(
                    "Versão A", textscreen("2 s"), wifi, "Notebook no wi-fi da escola"
                ),
                pair(
                    "Versão B",
                    lambda x, y, k: phone(txt("3 s", 0, 0), x, y, 0.6),
                    bus,
                    "Celular antigo no 4G",
                ),
                cards(
                    "Comparação justa?",
                    [["A", "Notebook", "Wi-fi", "2 s"], ["B", "Celular", "4G", "3 s"]],
                    -1,
                    "O que mais mudou?",
                ),
                focus(
                    cards(
                        "O aparelho e a rede mudaram",
                        [["A", "Notebook", "Wi-fi"], ["B", "Celular", "4G"]],
                        1,
                        "Não dá para isolar a versão",
                    )
                ),
                cards(
                    "Mude uma coisa por vez",
                    [["A", "Notebook", "Wi-fi"], ["B", "Notebook", "Wi-fi"]],
                    -1,
                    "Compare também a conclusão",
                ),
                focus(cal(0)),
                "fala",
                cal(1),
                cal(2),
                focus(cal(3)),
                horta("Compare a busca e a versão do painel"),
            ],
        )
    elif n == 3:

        def serie(rev=False, i=-1):
            seq = ["Correr   30 s", "Pausa   15 s"]
            if rev:
                seq.reverse()
            return cards(
                "Programa do cronômetro",
                [[f"Série {j + 1}", *seq] for j in range(3)],
                i,
                "Seis comandos em três séries",
            )

        move(3, 1, 2, dial, 219, 441, 763, 441, 2)
        scene(
            n,
            1,
            [
                pair(
                    "Do treino ao programa",
                    notebook,
                    dial,
                    "Vôlei   •   gerador de treino",
                ),
                focus(serie()),
                title(
                    "O cronômetro executa",
                    row(["Correr 30 s", "Pausa 15 s"], 273),
                    "Uma dupla por série",
                ),
                single("Outra saída", textscreen("3 séries"), "O que executar?"),
                "fala",
                single(
                    "Etiqueta", textscreen("3 séries"), "O número descreve o treino"
                ),
                cards(
                    "Qual é executável?",
                    [["A", "Correr 30 s", "Pausa 15 s"], ["B", "3 séries", ""]],
                    -1,
                    "O cronômetro precisa de instruções",
                ),
                focus(serie(False, 0)),
                pair(
                    "Metaprogramação",
                    textscreen("Gerador"),
                    textscreen("Programa"),
                    "Um programa escreve outro",
                ),
                single("O teste", dial, "O treino vai funcionar?"),
                horta("Gerar o programa do robô"),
            ],
        )
        scene(
            n,
            2,
            [
                single("Teste do gerador", dial, "Entrada   •   três séries"),
                focus(serie(True)),
                focus(serie(True, 0)),
                serie(True, 2),
                focus(
                    cards(
                        "Registro da execução",
                        [
                            ["0 s", "Descanso"],
                            ["15 s", "Corrida"],
                            ["135 s", "Fim sem descanso"],
                        ],
                        2,
                        "Compare a ordem, não só a contagem",
                    )
                ),
                serie(True),
                focus(serie(False, 0)),
                single("E com uma série?", dial, "O que deve acontecer primeiro?"),
                pair("Horta", robot, plant, "Gerar, executar e conferir as leituras"),
            ],
        )
    elif n == 4:

        def gel(x, y, k):
            return g(
                rect(-118, -159, 236, 318, W, 23, 6)
                + b(-97, -143, 194, 88, 14, C)
                + b(-97, -35, 194, 170, 16, M)
                + b(-88, 6, 12, 90, 4, N)
                + mark(0, 44, True),
                x,
                y,
                k,
            )

        move(4, 1, 2, parcel, 122, 428, 451, 426)
        scene(
            n,
            1,
            [
                single("Geladeira solidária", gel, "A reserva dura até sexta?", 0.94),
                single("Segunda de manhã", gel, "40 marmitas", 0.94),
                title(
                    "A cada dia",
                    row(["40", "+ 15", "− 20"], 268),
                    "Reserva mínima   •   10",
                ),
                "fala",
                cards(
                    "Modelo diário",
                    [["Início", "40"], ["Entram", "+15"], ["Saem", "−20"]],
                    -1,
                    "Repetir a mesma regra",
                ),
                graph(
                    "Saldo de marmitas",
                    ["Início", "Seg", "Ter"],
                    [40, 35, 0],
                    "Qual é o próximo saldo?",
                ),
                title(
                    "Fim do segundo dia",
                    row(["40", "35", "?"], 320, 2),
                    "Quantas sobram?",
                ),
                focus(
                    graph(
                        "Cinco a menos por dia",
                        ["Início", "Seg", "Ter"],
                        [40, 35, 30],
                        "35 + 15 − 20 = 30",
                    )
                ),
                focus(
                    graph(
                        "A previsão depende das hipóteses",
                        ["Seg", "Ter", "Qua", "Qui", "Sex"],
                        [35, 30, 25, 20, 15],
                        "E se as doações mudarem?",
                    )
                ),
                horta("Simule a reserva do tanque"),
            ],
        )

        def timer(lim):
            return title(
                "Tempo do programa",
                b(104, 258, 790, 56, 18, C)
                + b(104, 258, 79 * lim, 56, 18, T)
                + l("M499 208V365", R, 7)
                + txt("5 s", 499, 411, 44, R)
                + txt("7 s", 657, 411, 44, T),
                "Limite de tempo" if lim == 5 else "O programa termina em 7 segundos",
            )

        scene(
            n,
            2,
            [
                pair(
                    "Correção automática",
                    textscreen("Teste"),
                    dial,
                    "O programa terminou?",
                ),
                timer(5),
                focus(timer(7)),
                timer(5),
                timer(7),
                None,
                "fala",
                single("Quanto esperar?", dial, "Esperar só confirma quando termina"),
                pair(
                    "Problema da parada",
                    server,
                    textscreen("?"),
                    "Todo programa e toda entrada?",
                ),
                single(
                    "Um novo limite", textscreen("10 s"), "E se precisar de mais tempo?"
                ),
                horta("Simule o tanque e avalie a interrupção"),
            ],
        )
    else:
        seguintes(n)


def percurso(i):
    s = ""
    for j in range(16):
        x = 282 + j % 4 * 145
        y = 170 + j // 4 * 90
        s += rect(x - 66, y - 40, 132, 80, M if j not in (3, 12) else G, 9, 2)
        if i >= 3 and j in (5, 10):
            s += parcel(x, y, 0.34)
        if j == 3:
            s += star(x, y, 0.41)
    if i != 6:
        s += robot(282, 440, 0.37)
    if i in (8, 9):
        s += l("M282 421V170H671", U, 10) + arr(668, 171, 0.45, 0, U)
    return title(
        "Robótica   •   4 × 4",
        s,
        [
            "",
            "Norte, sul, leste ou oeste",
            "Da largada à estrela",
            "Duas caixas no caminho",
            "Norte, norte, leste...",
            "",
            "O terceiro comando encontra a caixa",
            "Qual a distância mínima?",
            "3 ao norte + 3 a leste",
            "Mesma distância, outro caminho",
            "Simule cada comando",
        ][i],
    )


def trilha(i):
    return title(
        "Leitura antes do movimento",
        "".join(
            rect(120 + j * 254, 225, 253, 156, col, 3, 4)
            for j, col in enumerate([W, G, R])
        )
        + (robot(730 if i == 6 else 230, 295, 0.68) if i != 4 else ""),
        [
            "A pista mudou",
            "Sensor de cor",
            "Avançar   •   devagar   •   parar",
            "Sensor   •   regra   •   motor",
            "Branco, amarelo e vermelho",
            "Onde parar?",
            "Vermelho   •   motor parado",
        ][i],
    )


def rede(i):
    s = l("M167 311H837", R if i == 10 else U, 11)
    for j, art in enumerate([textscreen("4G"), wifi, server, server]):
        x = 160 + 225 * j
        s += art(x, 312, 0.59 if j == 0 else 0.73) + txt(
            ["Celular", "Antena", "Redes", "Servidor"][j], x, 474, 37, N, 195
        )
    return title(
        "O caminho da consulta",
        s,
        [
            "",
            "Um pedido sai do celular",
            "Operadora",
            "Outras redes",
            "Destino",
            "Rede de redes",
            "No wi-fi, o roteador",
            "",
            "",
            "",
            "E se a conexão cair?",
        ][i],
    )


def carga(a, c, foot):
    return title(
        "Envio   •   megabits por segundo",
        b(111, 230, 650, 106, 14, C)
        + b(111, 230, a * 65, 106, 14, T)
        + (b(111 + a * 65, 230, c * 65, 106, 14, A) if c else "")
        + l("M761 177V365", N, 7)
        + txt("10", 761, 164, 41)
        + txt("Ao vivo", 305, 405, 43, T)
        + txt("Fotos", 662, 405, 43, N),
        foot,
    )


def seguintes(n):
    if n == 5:
        move(5, 1, 6, robot, 282, 436, 419, 262, 1.04)
        move(5, 2, 4, robot, 228, 291, 715, 290, 1.8)
        scene(
            n,
            1,
            [
                single("Equipe de robótica", robot, "Teste no simulador"),
                *[
                    (focus(percurso(i)) if i in (3, 4, 6, 8, 9) else percurso(i))
                    if i != 5
                    else "fala"
                    for i in range(1, 11)
                ],
                horta("Chegar ao sensor"),
            ],
        )
        scene(
            n,
            2,
            [
                trilha(0),
                trilha(1),
                focus(trilha(2)),
                trilha(3),
                focus(trilha(4)),
                trilha(5),
                focus(trilha(6)),
                None,
                "fala",
                pair("Um teste de cada vez", robot, plant, "Mesmo piso, sensor limpo"),
                focus(
                    cards(
                        "Fluxograma    •    Um passo",
                        [
                            ["Ler", "Margem", "Avançar"],
                            ["11 cm", "10 cm", "1 cm"],
                            ["3 cm", "10 cm", "0 cm"],
                        ],
                        1,
                        "Abaixo da margem, mantenha parado",
                    )
                ),
                pair(
                    "Perto da caixa", robot, parcel, "Na horta, confira a nova margem"
                ),
            ],
        )
    elif n == 6:
        for i in [2, 3, 4]:
            move(
                6,
                1,
                i,
                envelope,
                160 + 225 * (i - 2),
                190,
                160 + 225 * (i - 1),
                190,
                0.69,
            )
        scene(
            n,
            1,
            [
                pair(
                    "Ponto de ônibus", bus, textscreen("Resultado"), "Consulta pelo 4G"
                ),
                rede(1),
                focus(rede(2)),
                focus(rede(3)),
                focus(rede(4)),
                rede(5),
                rede(6),
                pair("HTTPS", envelope, lock, "Conteúdo protegido em trânsito"),
                single("Entre as duas pontas", lock, "É possível ler a nota?"),
                pair(
                    "O que fica visível?",
                    wifi,
                    lock,
                    "Conexão visível   •   conteúdo protegido",
                ),
                rede(10),
                horta("Conecte o tablet ao servidor"),
            ],
        )
        scene(
            n,
            2,
            [
                pair("Formatura ao vivo", mic, wifi, "Transmitir pela rede da escola"),
                carga(0, 0, "Limite de 10 Mb/s"),
                carga(6, 0, "6 Mb/s para a transmissão"),
                focus(carga(6, 6, "Mais 6 Mb/s para as fotos")),
                carga(6, 6, "Quanto as duas pedem?"),
                focus(carga(6, 6, "Pico de 12 Mb/s   •   acima de 10")),
                carga(6, 6, "Pico simultâneo"),
                focus(carga(0, 6, "Depois da festa   •   só as fotos")),
                pair("Sem adiar", wifi, server, "O que teria de mudar?"),
                focus(
                    title(
                        "Conexão e serviço",
                        textscreen("Pedido")(209, 302, 0.76)
                        + l("M336 312H663", T, 12)
                        + server(776, 300, 1.04),
                        "Cabo ativo    •    teste do servidor",
                    )
                ),
                horta("Entregue os lotes sem estourar o link"),
            ],
        )
    elif n == 7:

        def form(i):
            fields = ["Nome e turma", "Celular", "Perfil", "Horário"]
            return cards(
                "Votação do intervalo",
                [
                    [a, "Manter?" if i != 7 else "Manter" if j == 3 else "Retirar"]
                    for j, a in enumerate(fields)
                ],
                3 if i == 7 else -1,
                "Preferência de horário",
            )

        scene(
            n,
            1,
            [
                single("Votação do grêmio", paper, "Qual intervalo você prefere?"),
                "fala",
                form(2),
                focus(form(3)),
                pair("Dados pessoais", paper, lock, "O que precisamos proteger?"),
                single("LGPD", lock, "Finalidade e necessidade"),
                form(6),
                focus(form(7)),
                pair("Depois da votação", folder, binart, "Quem acessa? Até quando?"),
                horta("Escolha o que guardar"),
            ],
        )
        scene(
            n,
            2,
            [
                pair("Jovem aprendiz", envelope, paper, "Oferta por mensagem"),
                focus(
                    title(
                        "Para garantir a vaga",
                        paper(252, 312, 1.42)
                        + phone(
                            txt("SMS", 0, -110, 48) + txt("• • • • • •", 0, 30, 48),
                            674,
                            320,
                            0.65,
                        ),
                        "Documento + código pessoal?",
                    )
                ),
                single("Pedido de código", lock, "O que a empresa precisa saber?"),
                pair("Código de acesso", envelope, lock, "Guarde a chave da sua conta"),
                None,
                "fala",
                cards(
                    "Antes de responder",
                    [
                        ["1", "Pare o contato"],
                        ["2", "Verifique o canal oficial"],
                        ["3", "Peça apoio para denunciar"],
                    ],
                ),
                pair(
                    "Repassar a mensagem?", envelope, lock, "Que dados seriam expostos?"
                ),
                horta("Conte as visitas sem identificar pessoas"),
            ],
        )
    else:
        parteFinal(n)


def trend(ordenado, foot):
    dados = [("Mar", 40), ("Abr", 55), ("Mai", 50)]
    if not ordenado:
        dados.sort(key=lambda v: v[1])
    pontos = [(190 + 315 * i, 446 - (v - 35) * 12) for i, (_, v) in enumerate(dados)]
    svg = l("M110 150V457H917", N, 5)
    for t in range(4):
        y = 386 - t * 60
        svg += l(f"M110 {y}H909", C, 3) + txt(40 + 5 * t, 69, y + 8, 26)
    svg += l("M" + "L".join(f"{x} {y}" for x, y in pontos), T, 10)
    for (x, y), (mes, v) in zip(pontos, dados):
        svg += (
            dot(x, y, 13, G, 5)
            + txt(str(v) + "%", x, y - 28, 40)
            + txt(mes, x, 499, 35)
        )
    return title("Acertos por mês", svg, foot)


def barras(tarifa=False, zero=False):
    mini, label = (
        (["4,80", "5,00"], "Tarifa do ônibus")
        if tarifa
        else (["10", "12"], "Espera em minutos")
    )
    base = "0" if zero else "4,70" if tarifa else "9"
    h = ([240, 250] if tarifa else [210, 252]) if zero else [82, 246]
    svg = l("M180 152V459H868", K, 6) + txt(base, 107, 466, 42, R, 113)
    for j in range(2):
        x = 369 + 304 * j
        svg += b(x - 79, 458 - h[j], 158, h[j], 7, U if j == 0 else T) + txt(
            mini[j], x, 441 - h[j], 44
        )
    return title(label, svg, "Mesmos dados, eixo a partir de " + base)


def artigo(x, y, k=1):
    return g(
        rect(-129, -146, 258, 297, W, 16, 6)
        + dot(-81, -98, 24, T)
        + b(-40, -112, 126, 28, 9, C)
        + b(-103, -55, 206, 123, 9, M)
        + p("M-102 65L-42 -30L-2 11L34 -14L103 65Z", T)
        + d(66, -19, 20, G)
        + l("M-94 99H29", N, 12),
        x,
        y,
        k,
    )


def comment(line, foot):
    return title(
        "Comentários do canal",
        dot(145, 319, 68, C, 5)
        + d(145, 300, 21, U)
        + b(108, 332, 74, 29, 14, U)
        + rect(254, 216, 626, 202, W, 32, 5)
        + txt(line, 566, 331, 46, N, 569),
        foot,
    )


def acerto(t):
    return cards(
        "Classificador   •   teste independente",
        [
            ["Grupo", "Casos", "Acertos", "Taxa"],
            ["Sem gíria", "20", "19" if t >= 2 else "?", "95%" if t >= 5 else "?"],
            ["Com gíria", "12", "9" if t >= 2 else "?", "75%" if t >= 5 else "?"],
        ],
        2 if t >= 4 else -1,
        [
            "",
            "32 comentários",
            "Confira cada grupo",
            "28 em 32   •   87,5%",
            "Quanto é 9 de 12?",
            "Diferença de 20 pontos",
        ][t],
    )


def parteFinal(n):
    if n == 8:

        def media(v, foot):
            return title(
                "Simulado   •   2º A",
                row(["70", "80", v, "90"], 272, 2)
                + txt("Dedé faltou", 612, 392, 35, V),
                foot,
            )

        move(8, 1, 3, cursor, 200, 410, 610, 306)
        move(8, 2, 3, cursor, 185, 398, 808, 292, 2.4)
        scene(
            n,
            1,
            [
                cards(
                    "Notas por turma",
                    [["2º A", "2º B", "2º C"]],
                    -1,
                    "Qual é a média do 2º A?",
                ),
                title(
                    "Filtrar linhas",
                    row(["2º A", "2º B", "2º C"], 319, 0),
                    "Somente as notas da turma A",
                ),
                media("vazio", "Quais células têm nota?"),
                focus(media("0 ?", "A fórmula substituiu o vazio")),
                "fala",
                media("0", "Se contar quatro notas, quanto dá?"),
                focus(media("0", "240 ÷ 4 = 60")),
                focus(media("vazio", "240 ÷ 3 = 80")),
                media("vazio", "Três notas válidas"),
                media("vazio", "Qual foi o tamanho da amostra?"),
                horta("Filtre as leituras da manhã"),
            ],
        )
        scene(
            n,
            2,
            [
                single("Simulados de Matemática", notebook, "Como foi o desempenho?"),
                cards(
                    "Porcentagem de acertos",
                    [["Março", "40%"], ["Abril", "55%"], ["Maio", "50%"]],
                ),
                focus(trend(False, "Por valor   •   meses fora de ordem")),
                focus(trend(True, "Série temporal   •   ordem do calendário")),
                trend(True, "Cada ponto representa um mês"),
                trend(True, "De março a maio, quanto mudou?"),
                focus(trend(True, "50% − 40% = 10 pontos percentuais")),
                trend(True, "De 40 para 50   •   qual é a base?"),
                focus(barras()),
                horta("Calcule a média e mostre a evolução"),
            ],
        )
    elif n == 9:
        move(9, 1, 4, cursor, 814, 436, 567, 345)
        scene(
            n,
            1,
            [
                pair(
                    "Dois filtros",
                    artigo,
                    textscreen("Canal"),
                    "O que vai para revisão?",
                ),
                title(
                    "Regra do Dedé",
                    row(["Com link", "Revisão"], 312, 0),
                    "Critério escrito por uma pessoa",
                ),
                pair("Treinamento", folder, server, "Exemplos com classificação"),
                title(
                    "Aprender padrões",
                    row(["Mensagem", "Modelo", "Classe"], 317, 1),
                    "Exemplos do treino",
                ),
                comment("Esse vídeo ficou monstro.", "Regra   •   passou"),
                focus(comment("Esse vídeo ficou monstro.", "Modelo   •   bloqueou")),
                comment("Esse vídeo ficou monstro.", "Por que a regra deixou passar?"),
                focus(comment("Esse vídeo ficou monstro.", "Não há link")),
                None,
                "fala",
                cards(
                    "O contexto importa",
                    [["Treino", "Insultos"], ["Neste vídeo", "Elogio"]],
                    1,
                    "Uma palavra, sentidos diferentes",
                ),
                pair(
                    "Filtros em desacordo",
                    paper,
                    server,
                    "O que verificar antes de decidir?",
                ),
                horta("Compare a regra com o modelo"),
            ],
        )
        scene(
            n,
            2,
            [
                single("Como avaliar o filtro?", server, "Ofensivo ou não ofensivo?"),
                acerto(1),
                focus(acerto(2)),
                acerto(3),
                focus(acerto(4)),
                focus(acerto(5)),
                graph(
                    "Acerto por grupo",
                    ["Sem gíria", "Com gíria"],
                    [95, 75],
                    "Porcentagem de acertos",
                    100,
                ),
                "fala",
                pair(
                    "Treino e teste",
                    folder,
                    paper,
                    "Como saber se funciona em casos novos?",
                ),
                focus(
                    cards(
                        "Planilha da feira",
                        [
                            ["Início", "Amostra parcial"],
                            ["Manhã e tarde", "Mais horários"],
                        ],
                        -1,
                        "Quem ficou fora do teste?",
                    )
                ),
                focus(
                    title(
                        "Vizinho mais próximo",
                        l("M100 314H900", N, 6)
                        + dot(215, 314, 26, U, 5)
                        + dot(574, 314, 26, G, 5)
                        + dot(742, 314, 26, G, 5)
                        + txt("?", 510, 245, 60)
                        + arr(510, 271, 0.46, 90),
                        "Compare o sinal com os exemplos",
                    )
                ),
                horta("Teste os dois grupos e compare os erros"),
            ],
        )
    elif n == 10:
        move(10, 1, 2, cursor, 736, 331, 144, 442, 1.4)
        move(10, 2, 9, cursor, 760, 395, 499, 323, 1)
        scene(
            n,
            1,
            [
                pair("Uma postagem sem autor", artigo, bus, "A passagem explodiu?"),
                barras(True),
                focus(barras(True)),
                focus(
                    title(
                        "Parte acima de R$ 4,70",
                        row(["10 centavos", "30 centavos"], 320),
                        "Três vezes a altura",
                    )
                ),
                barras(True),
                title(
                    "Mudança na tarifa",
                    row(["R$ 5,00", "− R$ 4,80"], 288)
                    + txt("R$ 0,20", 500, 434, 59, T),
                    "Cerca de 4,17% de aumento",
                ),
                None,
                "fala",
                pair(
                    "Conferir a origem",
                    artigo,
                    paper,
                    "Fonte oficial   •   data   •   tarifa",
                ),
                title(
                    "Refaça o gráfico",
                    l("M180 152V450H868", K, 6)
                    + txt("?", 103, 457, 52, R)
                    + txt("Antes", 365, 502, 36)
                    + txt("Agora", 676, 502, 36),
                    "Onde começa o eixo? Qual é a fonte?",
                ),
                horta("Refaça o gráfico do boletim"),
            ],
        )
        scene(
            n,
            2,
            [
                pair("Campanha solidária", parcel, artigo, "Aviso aos voluntários"),
                single("Postagem", textscreen("1.200 kg"), "Arrecadação anunciada"),
                focus(
                    cards(
                        "Conferir o registro",
                        [["Postagem", "1.200 kg"], ["Planilha", "1.020 kg"]],
                        1,
                        "A ordem dos algarismos mudou",
                    )
                ),
                title(
                    "Qual é a diferença?",
                    row(["1.200", "− 1.020"], 320),
                    "Quantos quilos a mais?",
                ),
                focus(
                    title(
                        "Compare com a fonte",
                        row(["1.200", "− 1.020", "180 kg"], 308, 2),
                        "O post exagerou a arrecadação",
                    )
                ),
                "fala",
                pair("A mensagem circulou", envelope, envelope, "Qual número vale?"),
                focus(
                    cards(
                        "Correção no grupo original",
                        [
                            ["Antes", "1.200 kg"],
                            ["Correto", "1.020 kg"],
                            ["Fonte", "Planilha de hoje"],
                        ],
                        1,
                        "Errata para os voluntários",
                    )
                ),
                pair(
                    "Quem precisa receber?", artigo, envelope, "Alcance a mesma turma"
                ),
                focus(
                    title(
                        "Investigar a origem",
                        row(["Post A", "Aviso", "Post B"], 316, 1),
                        "Dois repasses da mesma fonte",
                    )
                ),
                focus(barras(False, True)),
                horta("Corrija o gráfico e avise a turma"),
            ],
        )
    else:
        projeto(n)


from estacao_mata import note


def lua(x, y, k=1):
    return g(
        p("M-20 -104C-164 -46 -80 147 64 83L103 38Q-17 78 -20 -104", U)
        + star(47, -57, 0.49)
        + star(95, -5, 0.22),
        x,
        y,
        k,
    )


def livros(x, y, k=1):
    return g(
        "".join(
            rect(-110, v, 220, 52, c, 7, 5)
            + b(-87, v + 7, 168, 38, 6, F)
            + b(-78, v + 24, 126, 4, 2, N)
            for v, c in zip([-83, -19, 45], [T, R, U])
        ),
        x,
        y,
        k,
    )


def loja(i):
    return title(
        "Expediente na livraria",
        lua(221, 312, 1.04)
        + phone(
            "".join(
                b(-117, -205 + j * 108, 232, 86, 17, C)
                + txt(t, 0, -150 + j * 108, 33, N, 205)
                for j, t in enumerate(["Escala", "Estante", "Grupo", "Aviso"])
            ),
            530,
            316,
            0.65,
        )
        + livros(812, 312, 0.9),
        i,
    )


def thumb(x, y, k=1):
    return g(
        b(-115, -140, 230, 279, 14, N)
        + b(-96, -121, 192, 241, 12, C)
        + d(0, -39, 52, U)
        + p("M-82 119V81Q-80 21 0 21Q80 21 82 81V119Z", U)
        + l("M-119 -144L119 144", R, 16),
        x,
        y,
        k,
    )


def ficha(status, permissao):
    return title(
        "Trilha para o canal",
        note(174, 315, 1.38, U)
        + rect(312, 182, 584, 267, W, 19, 6)
        + txt(status, 604, 290, 44, N, 534)
        + txt(permissao, 604, 382, 39, V, 539),
        "Crédito e autorização",
    )


def projeto(n):
    if n == 11:
        move(11, 1, 1, envelope, 827, 432, 555, 364)
        scene(
            n,
            1,
            [
                pair(
                    "Rotina do Dedé",
                    notebook,
                    livros,
                    "Manhã   •   estudos      Tarde   •   trabalho",
                ),
                loja("Depois da meia-noite"),
                pair("Manhã seguinte", lua, notebook, "Pouco sono, menos atenção"),
                loja("Uma notificação a cada mensagem"),
                focus(loja("Depois das 22 h   •   quatro avisos de rotina")),
                single(
                    "O que é urgente?", lua, "Quantas mensagens precisam acordá-lo?"
                ),
                loja("As quatro podem esperar"),
                pair("Acordo da equipe", lua, dial, "Quem está de plantão?"),
                horta("Organize os alertas fora do turno"),
            ],
        )
        scene(
            n,
            2,
            [
                pair("Reposição de livros", livros, server, "Pedido automático"),
                graph("Tempo de trabalho", ["Manual"], [40], "Minutos"),
                graph("Antes da revisão", ["Manual", "Sistema"], [40, 10], "Minutos"),
                single("Pedido sugerido", livros, "200 exemplares após o vestibular"),
                pair(
                    "Revisar antes de enviar",
                    notebook,
                    livros,
                    "O calendário mudou a procura",
                ),
                title(
                    "Tempo total",
                    row(["10 min", "+ 15 min", "?"], 311),
                    "Inclua a conferência humana",
                ),
                focus(
                    graph(
                        "Do pedido à revisão",
                        ["Antes", "Agora"],
                        [40, 25],
                        "Minutos   •   10 + 15 = 25",
                    )
                ),
                pair("Decisão final", server, paper, "Quem pode discordar do pedido?"),
                horta("Planeje o turno com revisão"),
            ],
        )
    elif n == 12:
        move(12, 1, 6, cursor, 733, 375, 295, 261)
        move(12, 2, 8, cursor, 186, 457, 699, 305, 1.3)
        scene(
            n,
            1,
            [
                pair("Roteiro em colaboração", paper, notebook, "Dedé e Debinha"),
                single(
                    "Link compartilhado",
                    textscreen("Editar"),
                    "Qualquer pessoa com o link",
                ),
                None,
                "fala",
                cards(
                    "Roteiro alterado",
                    [
                        ["Introdução", "Ausente"],
                        ["Desenvolvimento", "Salvo"],
                        ["Final", "Salvo"],
                    ],
                    0,
                    "Quem fez a mudança?",
                ),
                title(
                    "Permissões",
                    row(["Editar", "Comentar", "Ler"], 316),
                    "Uma função para cada papel",
                ),
                focus(
                    cards(
                        "Histórico de versões",
                        [["Ontem", "Introdução salva"], ["Hoje", "Introdução ausente"]],
                        0,
                        "Rever ou restaurar uma versão",
                    )
                ),
                single("Roteiro em equipe", paper, "Quem precisa editar?"),
                focus(
                    cards(
                        "Equipe do vídeo",
                        [["Roteiristas", "Editar"], ["Voluntários", "Comentar e ler"]],
                        0,
                        "Permissões conforme a tarefa",
                    )
                ),
                pair("Em horários diferentes", sun, lua, "Como trocar sugestões?"),
                horta("Configure o mural da equipe"),
            ],
        )
        scene(
            n,
            2,
            [
                single("Mensagem no grupo", thumb, "Uma pessoa virou alvo"),
                pair("A montagem circulou", thumb, envelope, "O colega saiu do grupo"),
                single("Cyberbullying", thumb, "Agressão repetida e exposição"),
                pair(
                    "Enviar a outro grupo?",
                    envelope,
                    envelope,
                    "Ajuda ou amplia a exposição?",
                ),
                single("Nova cópia", thumb, "A foto circula de novo"),
                pair("Conversa privada", envelope, lock, "Ouvir a pessoa sem repassar"),
                cards(
                    "Apoio e remoção",
                    [["Escola", "Moderação"], ["Adulto de confiança", "Apoio"]],
                    -1,
                    "Peça a retirada da imagem",
                ),
                single("Antes de agir", envelope, "O que o colega deseja?"),
                focus(
                    cards(
                        "Sala privada   •   acesso",
                        [["Equipe", "Só leitura"], ["Público", "Sem acesso"]],
                        0,
                        "Confira o papel de quem revisa",
                    )
                ),
                horta("Acolha sem ampliar a exposição"),
            ],
        )
    elif n == 13:
        scene(
            n,
            1,
            [
                single(
                    "Edição do vídeo",
                    lambda x, y, k: note(x, y, 2, U),
                    "Qual trilha usar?",
                ),
                ficha("Música conhecida", "Direitos reservados"),
                focus(ficha("Creative Commons", "Pode adaptar com crédito")),
                ficha("Áudio da internet", "Licença não informada"),
                None,
                "fala",
                pair("Acesso e autorização", wifi, lock, "Confira os termos da obra"),
                ficha("Direitos reservados", "Basta dar crédito?"),
                focus(ficha("Sem permissão", "Deixar de fora")),
                cards(
                    "Ficha da faixa adaptada",
                    [
                        ["Obra e artista", "..."],
                        ["Fonte e licença", "..."],
                        ["Alterações", "..."],
                    ],
                    -1,
                    "O que mudou no áudio?",
                ),
                horta("Escolha a trilha e registre o crédito"),
            ],
        )

        def semsom(foot):
            return title(
                "Campanha da escola",
                b(201, 301, 158, 150, 8, U)
                + b(443, 196, 158, 255, 8, T)
                + l("M150 451H688", N, 7)
                + mic(814, 318, 0.76)
                + l("M743 242L870 393", R, 14),
                foot,
            )

        move(13, 2, 9, cursor, 713, 398, 309, 321)
        scene(
            n,
            2,
            [
                pair(
                    "Campanha da escola",
                    parcel,
                    mic,
                    "Alimentos para a geladeira solidária",
                ),
                focus(
                    graph(
                        "Alimentos em quilos",
                        ["Antes", "Depois"],
                        [600, 1020],
                        "Aumento na arrecadação",
                    )
                ),
                pair("Viagem de ônibus", bus, artigo, "Sem fone"),
                pair("Leitor de tela", artigo, paper, "Como ler a figura?"),
                semsom("Qual é o número exato?"),
                focus(semsom("Legenda   •   de 600 para 1.020 quilos")),
                "fala",
                semsom("“Gráfico colorido” explica a mudança?"),
                single(
                    "Descrição e permissão",
                    paper,
                    "Como contar a mudança? Quem pode ver?",
                ),
                focus(
                    cards(
                        "Boletim   •   prévia sem som",
                        [
                            ["Legenda", "Resultado em litros"],
                            ["Imagem", "Crédito e autorização"],
                            ["Destino", "Sala da escola"],
                        ],
                        0,
                        "Revise a mensagem com o som desligado",
                    )
                ),
                horta("Escolha a trilha e prepare o boletim"),
            ],
        )
    elif n == 14:
        move(14, 1, 7, cursor, 787, 260, 426, 358)

        def horas(a, limite=8):
            x = 68 + 85 * limite
            return title(
                "Oito horas para entregar" if limite == 8 else "E se perder uma hora?",
                "".join(
                    b(
                        74 + j * 85,
                        254,
                        74,
                        112,
                        12,
                        U if j < a else T if j < a + 3 else G,
                    )
                    for j in range(a + 5)
                )
                + l(f"M{x} 196V399", R, 7)
                + txt(f"{limite} h", x, 171, 39, R)
                + txt(
                    "Capa     •     Texto e formulário     •     Testes",
                    500,
                    449,
                    37,
                    N,
                    867,
                ),
                "Capa animada"
                if a == 5
                else "Capa simples   •   sobram duas horas"
                if limite == 8
                else "Mantenha os testes   •   sobra uma hora",
            )

        scene(
            n,
            1,
            [
                single("Inscrições na segunda", textscreen("Site"), "Qual é o prazo?"),
                single("Fim de semana", dial, "Oito horas disponíveis"),
                "fala",
                cards(
                    "Duas versões",
                    [["Animada", "5 h"], ["Simples", "1 h"]],
                    -1,
                    "Mesma data de entrega",
                ),
                cards(
                    "Some o restante",
                    [["Textos e formulário", "3 h"], ["Testes", "2 h"]],
                    -1,
                    "Inclua a capa",
                ),
                title(
                    "Quanto tempo?",
                    row(["5 h", "+ 3 h", "+ 2 h"], 316),
                    "Compare com o prazo",
                ),
                focus(horas(5)),
                focus(horas(1)),
                pair(
                    "Dividir o trabalho",
                    notebook,
                    paper,
                    "Produção e conferência por pessoas diferentes",
                ),
                single("Escolha de projeto", dial, "O que adiar sem perder os testes?"),
                horta("Planeje a entrega do painel"),
            ],
        )
        scene(
            n,
            2,
            [
                title(
                    "Intervalos escalonados",
                    row(["10h00", "10h15"], 304),
                    "Metade da escola em cada horário",
                ),
                pair(
                    "Dois interesses",
                    dial,
                    livros,
                    "Tempo de fila   •   atraso em aula",
                ),
                focus(
                    graph(
                        "Teste de dois dias",
                        ["Antes", "Depois"],
                        [15, 8],
                        "Minutos de fila",
                    )
                ),
                graph(
                    "Qual é o alcance do teste?",
                    ["Antes", "Depois"],
                    [15, 8],
                    "Dois dias representam um ano?",
                ),
                graph(
                    "Menos fila nesses dois dias",
                    ["Antes", "Depois"],
                    [15, 8],
                    "O ano inteiro ainda é uma hipótese",
                ),
                None,
                "fala",
                cards(
                    "Proposta verificável",
                    [
                        ["Piloto", "Um mês"],
                        ["Acordo", "Reversível"],
                        ["Revisão", "Fim do mês"],
                    ],
                    -1,
                    "Marque a data para decidir",
                ),
                title(
                    "Quais indicadores?",
                    row(["Grêmio", "Direção"], 306),
                    "O que cada lado quer verificar?",
                ),
                focus(horas(1, 7)),
                horta("Defenda o piloto e os critérios de revisão"),
            ],
        )
    elif n == 15:

        def bateria(x, y, k, cheias=4):
            return g(
                rect(-103, -55, 194, 110, W, 14, 7)
                + b(94, -25, 21, 50, 5, K)
                + "".join(
                    b(j * 44 - 92, -41, 37, 82, 4, T if j < cheias else C)
                    for j in range(4)
                ),
                x,
                y,
                k,
            )

        def carga(q):
            return title(
                "Bateria portátil   •   simulação",
                bateria(500, 221, 1.18, 4 if q >= 3 else 2)
                + row(["15%", "18%", "25%", "40%"], 399),
                [
                    "",
                    "E com mais um celular a 19%?",
                    "Restam 5.000 mAh",
                    "Quem recebe carga?",
                    "Uma carga usa 2.500 mAh",
                    "10.000 mAh",
                ][q],
            )

        move(15, 1, 5, cursor, 175, 403, 370, 414)
        scene(
            n,
            1,
            [
                pair("Viagem de estudos", bus, bateria, "Bateria de 10.000 mAh"),
                cards(
                    "Regra da turma",
                    [
                        ["Carregar", "Abaixo de 20%"],
                        ["Cada carga", "2.500 mAh"],
                        ["Reserva", "2.500 mAh"],
                    ],
                    -1,
                    "Preserve a emergência",
                ),
                carga(5),
                focus(carga(4)),
                carga(3),
                focus(carga(2)),
                carga(1),
                horta("Use a reserva no dia quente"),
            ],
        )
        scene(
            n,
            2,
            [
                pair(
                    "Apresentação do plano",
                    textscreen("Bateria"),
                    paper,
                    "Turma e coordenação",
                ),
                "fala",
                pair(
                    "Condições diferentes", sun, chuva, "Dia comum   •   dia de chuva"
                ),
                focus(
                    cards(
                        "O que o painel explica?",
                        [
                            ["Regra", "Quem carrega"],
                            ["Gráfico", "Saldo nos dois dias"],
                            ["Aviso", "Dados simulados"],
                        ],
                    )
                ),
                pair("Autoria", paper, notebook, "Calculadora cedida por outra turma"),
                title(
                    "Saldo simulado",
                    l("M155 160V436H884", N, 6)
                    + b(246, 264, 181, 170, 6, T)
                    + txt("5.000 mAh", 337, 236, 39)
                    + txt("?", 702, 330, 72)
                    + txt("Dia comum", 337, 488, 39)
                    + txt("Chuva", 702, 488, 39),
                    "O que falta testar?",
                ),
                single("Dia de chuva", lambda x, y, k: chuva(x, y), "O consumo muda"),
                pair(
                    "Para decidir com segurança",
                    paper,
                    lock,
                    "Simulação, limites e créditos",
                ),
                focus(
                    cards(
                        "Teste de falha",
                        [["−1%", "Sensor fora da faixa"], ["0%", "Leitura válida"]],
                        0,
                        "Primeiro, valide a leitura",
                    )
                ),
                focus(
                    cards(
                        "Pulso Verde   •   prévia",
                        [
                            ["Teste", "Falha, zero e limite"],
                            ["Fonte", "Fluxograma da horta"],
                            ["Destino", "Conselho da escola"],
                        ],
                        2,
                        "O que você corrigiu e por quê?",
                    )
                ),
                horta("Prepare e revise o painel do conselho"),
            ],
        )


def chuva(x, y, k=1):
    return g(
        d(-70, -38, 47, C)
        + d(0, -75, 69, C)
        + d(70, -39, 49, C)
        + b(-70, -70, 140, 79, 18, C)
        + "".join(l(f"M{i} 42l-26 64", U, 9) for i in range(-82, 106, 46)),
        x,
        y,
        k,
    )


if __name__ == "__main__":
    import sys

    studio()
    for numero in map(int, sys.argv[1:]) if sys.argv[1:] else range(1, 16):
        aula(numero)
