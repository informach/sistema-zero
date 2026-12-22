"""Desenhos editáveis da Faísca. Execute depois de cenas.py."""

import re

from arte import (
    bee,
    flower,
    gold,
    group,
    ink,
    label,
    out,
    piece,
    pink,
    star,
    white,
)
from arte import box as b
from arte import dot as d
from arte import line as l
from arte import path as p

blue = "#3977d5"
mint = "#39bba0"
aqua = "#9bebee"
red = "#ee6655"
green = "#228660"
orange = "#f9983f"
violet = "#8065c9"
navy = "#264574"
dark = "#13796e"
milk = "#fff5da"
sky = "#7bcaf3"
wood = "#c77b43"
items = {}


def save(name, art, w=200, h=200):
    piece("faisca-" + name, art, w, h)
    items[name] = art


def g(body, x=0, y=0, s=1, angle=0):
    return group(body, f"translate({x} {y}) scale({s}) rotate({angle} 100 100)")


def old(name):
    return re.sub(
        "^<svg[^>]*>|</svg>$", "", (out / (name + ".svg")).read_text(encoding="utf8")
    )


def face(x, y):
    return (
        d(x - 15, y, 5, ink)
        + d(x + 15, y, 5, ink)
        + l(f"M{x - 7} {y + 9}q7 9 14 0", ink, 4)
    )


def ring(x, y, r, c, width):
    return d(x, y, r, c) + d(x, y, r - width, white)


def token(c, shadow):
    return (
        d(100, 107, 83, shadow)
        + d(100, 96, 83, c)
        + d(100, 96, 70, shadow)
        + d(100, 96, 64, c)
        + star(100, 96, 48, white)
        + l("M40 57Q55 32 81 27", milk, 7)
    )


save("ficha", token(gold, wood))
save("bolinha", token(blue, navy))
save(
    "moeda",
    d(100, 106, 88, wood)
    + d(100, 98, 88, gold)
    + d(100, 98, 69, "#e5eef4")
    + label("1", 100, 119, 99, navy)
    + label("REAL", 100, 149, 26, navy),
)
save(
    "nota",
    b(4, 47, 192, 111, 14, navy)
    + b(4, 40, 192, 111, 14, sky)
    + b(15, 51, 170, 89, 10, aqua)
    + d(68, 96, 38, blue)
    + label("2", 68, 119, 63, white)
    + label("REAIS", 146, 104, 21, navy),
)
save(
    "lapis",
    g(
        b(76, 10, 48, 47, 10, pink)
        + b(76, 45, 48, 99, 1, gold)
        + b(83, 46, 11, 98, 2, milk)
        + b(112, 47, 12, 97, 0, orange)
        + p("M76 144H124L100 194Z", "#edba89")
        + p("M89 171H111L100 194Z", ink)
        + b(74, 37, 52, 18, 5, navy),
        0,
        0,
        1,
        32,
    ),
)
save(
    "picole",
    b(88, 117, 24, 74, 10, wood)
    + b(44, 12, 112, 135, 45, red)
    + b(44, 24, 112, 115, 35, pink)
    + b(60, 51, 12, 50, 6, "#ffa8bd")
    + b(120, 51, 12, 50, 6, "#da396a")
    + face(99, 107),
)
save(
    "cofre",
    p("M55 64L50 21Q86 26 99 54 M124 56L157 23L154 89", pink)
    + b(34, 50, 145, 117, 53, "#ff98b0")
    + b(12, 93, 43, 41, 12, pink)
    + d(64, 87, 6, ink)
    + b(48, 140, 23, 43, 9, pink)
    + b(131, 140, 23, 43, 9, pink)
    + l("M175 92Q201 83 187 68Q173 60 174 78", pink, 8)
    + l("M89 59H123", ink, 7)
    + d(106, 31, 21, gold)
    + star(106, 31, 15, white),
)
save(
    "carteira-fichas",
    b(12, 48, 176, 117, 20, wood)
    + b(22, 60, 151, 40, 5, milk)
    + b(12, 73, 176, 105, 18, orange)
    + b(126, 96, 67, 49, 16, wood)
    + d(149, 120, 9, gold),
)
save(
    "celular",
    b(38, 4, 124, 192, 19, ink)
    + b(47, 14, 106, 167, 12, mint)
    + b(49, 17, 102, 158, 12, "#e1ffff")
    + b(79, 12, 42, 10, 5, ink)
    + d(100, 188, 5, white),
)
save(
    "maquina",
    b(33, 8, 134, 188, 23, navy)
    + b(33, 8, 134, 175, 20, mint)
    + b(47, 20, 106, 62, 8, navy)
    + l("M82 52l13 12 24-27", aqua, 9)
    + "".join(
        b(
            51 + i % 3 * 34,
            95 + i // 3 * 27,
            26,
            19,
            4,
            white if i < 6 else [red, gold, dark][i - 6],
        )
        for i in range(9)
    ),
)
save(
    "cartola",
    p("M37 30H163L145 145H55Z", ink)
    + b(49, 100, 102, 34, 5, violet)
    + b(11, 133, 178, 30, 14, navy)
    + star(100, 110, 23, gold),
)
save(
    "predio",
    b(21, 157, 158, 21, 5, navy)
    + "".join(b(37 + i * 36, 74, 19, 84, 4, sky) for i in range(4))
    + p("M7 73L100 12L193 73Z", navy)
    + star(100, 50, 19, gold),
)
save(
    "pipoca",
    "".join(
        d(x, y, 23, milk) + d(x - 5, y, 9, gold)
        for x, y in [(47, 80), (111, 46), (73, 55), (145, 62), (90, 84), (125, 82)]
    )
    + p("M34 89H166L143 185H57Z", red)
    + p("M61 89H82L88 185H73ZM139 89H118L112 185H127Z", white)
    + star(100, 128, 35, gold),
)
save(
    "bola",
    d(100, 104, 82, blue)
    + d(100, 97, 82, red)
    + p("M105 16Q45 50 80 112Q110 160 83 177Q140 160 116 97Q88 49 141 27Z", gold)
    + d(68, 55, 14, milk),
)
save("circulo", d(100, 106, 78, wood) + d(100, 98, 78, orange) + d(67, 62, 14, milk))
save(
    "quadrado",
    b(26, 30, 148, 148, 10, navy)
    + b(26, 21, 148, 148, 10, blue)
    + l("M41 64V37H70", sky, 8),
)
save(
    "triangulo",
    p("M100 24L190 178H10Z", dark)
    + p("M100 14L190 168H10Z", mint)
    + l("M71 92L100 43L115 69", aqua, 8),
)
save(
    "listras",
    d(100, 100, 84, sky)
    + p(
        "M30 53Q100 83 170 53L181 76Q100 114 19 76ZM19 114Q100 152 181 114L169 151Q100 178 31 151Z",
        navy,
    ),
)
save(
    "dado",
    b(22, 31, 156, 155, 29, navy)
    + b(22, 18, 156, 155, 29, violet)
    + "".join(
        d(x, y, 15, white)
        for x, y in [(59, 56), (141, 56), (100, 96), (59, 135), (141, 135)]
    ),
)
save(
    "pino",
    p("M40 165Q80 107 80 62H120Q120 107 160 165Z", red)
    + b(32, 158, 136, 27, 12, "#b43e55")
    + d(100, 58, 47, red)
    + d(82, 41, 11, milk),
)
save(
    "azul",
    b(10, 54, 180, 122, 4, blue)
    + b(34, 89, 132, 87, 8, navy)
    + p("M4 65L100 9L196 65Z", sky),
)
save("amarelo", items["azul"].replace(blue, gold).replace(sky, orange))
save(
    "carro",
    b(47, 43, 101, 89, 35, red)
    + b(59, 54, 79, 52, 18, aqua)
    + b(93, 49, 11, 46, 0, red)
    + b(10, 91, 180, 55, 23, red)
    + d(169, 112, 10, gold)
    + "".join(d(x, 149, 25, navy) + d(x, 149, 11, white) for x in [51, 149]),
)
save(
    "boneca",
    b(40, 80, 120, 82, 40, wood)
    + p("M82 88H118L157 180H43Z", pink)
    + d(100, 60, 53, wood)
    + d(100, 73, 41, "#ffd1a6")
    + face(100, 72)
    + star(136, 30, 26, gold)
    + star(100, 146, 17, white),
)
save(
    "pato",
    d(120, 68, 51, gold)
    + b(22, 98, 140, 79, 38, gold)
    + p("M155 64Q220 64 171 91L154 87", orange)
    + d(134, 56, 7, ink)
    + p("M23 115L3 94Q12 183 92 157Q145 111 23 115Z", orange)
    + l("M28 180H154", sky, 8),
)
save(
    "ninho",
    d(76, 82, 34, milk)
    + d(121, 83, 33, sky)
    + p("M5 93H195Q167 190 100 176Q32 190 5 93Z", wood)
    + l("M23 91L151 156M175 104L61 160M33 127H164", orange, 11),
)
save(
    "morango",
    p("M100 184Q-57 28 100 42Q257 28 100 184Z", red)
    + star(100, 50, 54, "#228660")
    + "".join(d(x, y, 6, milk) for x, y in [(62, 86), (98, 108), (134, 86), (99, 142)]),
)
save(
    "cubo",
    p("M16 55L101 14L184 55V149L101 190L16 149Z", violet)
    + p("M16 55L101 14L184 55L101 97Z", pink)
    + p("M16 55L101 97V190L16 149Z", blue),
)
for n, col in [("rosa", pink), ("azul", blue)]:
    save(
        "corda-" + n,
        l("M28 145Q8 61 90 119Q166 164 159 46", col, 31)
        + d(163, 52, 29, col)
        + face(163, 48),
    )
save(
    "tesoura",
    l("M58 157L146 26M140 152L53 26", navy, 17)
    + d(100, 91, 8, white)
    + ring(57, 147, 33, pink, 13)
    + ring(144, 147, 33, pink, 13),
)
save(
    "livro",
    b(18, 65, 164, 106, 16, navy)
    + p("M25 43Q70 30 100 53Q130 30 175 43V156Q130 142 100 164Q70 142 25 156Z", milk)
    + l("M100 55V159", orange, 8)
    + star(64, 92, 25, pink),
)
save(
    "sabao",
    b(22, 74, 154, 97, 40, blue)
    + b(22, 61, 154, 91, 36, aqua)
    + d(142, 54, 27, white)
    + d(72, 34, 16, white)
    + face(93, 111),
)
save(
    "agua",
    p("M100 5C105 40 171 83 171 121A71 71 0 1 1 29 121C29 85 89 41 100 5Z", sky)
    + l("M56 114Q43 138 78 156", white, 10),
)
save(
    "toalha",
    b(21, 23, 158, 158, 11, mint)
    + b(21, 124, 158, 17, 0, aqua)
    + b(21, 148, 158, 10, 0, aqua),
)
save(
    "casulo",
    l("M23 23H178M94 24V74", wood, 12)
    + b(59, 44, 82, 137, 40, green)
    + l("M68 82L132 119M67 121L124 153M90 60L128 81", mint, 14),
)
save(
    "semente",
    p("M160 20Q194 181 84 175C-12 163 23 46 160 20Z", wood)
    + l("M127 68Q77 90 66 133", gold, 11),
)
save(
    "broto",
    l("M102 165V67", dark, 10)
    + p("M104 107Q12 106 17 43Q92 36 104 107M99 84Q105 10 185 17Q180 73 99 84Z", mint)
    + b(34, 153, 134, 23, 11, wood),
)
save(
    "laranja",
    d(100, 111, 79, orange)
    + p("M98 43Q104 0 167 12Q158 56 98 43Z", green)
    + l("M42 92Q43 74 63 63", gold, 13),
)
save(
    "suco",
    p("M37 45H163L140 187H60Z", sky)
    + p("M49 85H151L133 177H67Z", orange)
    + l("M104 116L119 23H173", red, 11)
    + d(47, 57, 37, orange)
    + d(47, 57, 25, gold),
)
save(
    "borboleta",
    "".join(
        d(x, y, r, c) + d(x, y, 13, milk)
        for x, y, r, c in [
            (55, 65, 43, pink),
            (145, 65, 43, pink),
            (62, 139, 35, violet),
            (138, 139, 35, violet),
        ]
    )
    + l("M100 69L78 16M100 69L124 16", ink, 6)
    + b(87, 57, 26, 92, 13, navy),
)
save(
    "peixe",
    p("M11 52L80 98L11 157Z", orange)
    + b(40, 47, 151, 109, 56, gold)
    + d(152, 86, 8, ink)
    + p("M103 75L62 99L103 125Z", orange),
)
save(
    "caracol",
    b(28, 122, 154, 53, 26, mint)
    + d(76, 102, 65, wood)
    + d(76, 102, 44, gold)
    + d(76, 102, 21, wood)
    + b(139, 65, 47, 107, 23, mint)
    + face(163, 87),
)
save(
    "pedra",
    p("M9 141L43 60L112 33L164 64L193 151L132 173L39 167Z", "#63789c")
    + p("M43 60L112 33L164 64L95 93L9 141Z", "#acbedb"),
)
save(
    "casa",
    b(36, 78, 128, 96, 8, white)
    + p("M4 91L101 14L196 91Z", red)
    + b(77, 114, 46, 61, 8, wood)
    + d(100, 65, 13, milk),
)
save(
    "chuva",
    d(57, 87, 38, white)
    + d(101, 65, 49, white)
    + d(143, 87, 37, white)
    + b(45, 78, 112, 47, 12, white)
    + l("M57 144l-12 22M104 144l-12 22M151 144l-12 22", blue, 12),
)
save(
    "sol",
    "".join(
        group(l("M100 7V25", gold, 10), f"rotate({a} 100 100)")
        for a in range(0, 360, 45)
    )
    + d(100, 100, 61, gold)
    + face(100, 97),
)
save(
    "guarda",
    l("M57 150Q56 184 80 184T100 150V25", navy, 12)
    + p("M7 107C11 6 185 6 193 107Q152 78 105 105Q56 78 7 107Z", pink)
    + p("M100 33Q66 41 60 98Q79 93 107 107Q130 90 150 96Q144 35 100 33Z", red),
)
save(
    "botao", d(100, 100, 87, navy) + l("M71 60A53 53 0 1 0 129 60M100 37V94", white, 15)
)
save(
    "lampada",
    d(100, 81, 69, gold)
    + b(69, 101, 62, 76, 12, gold)
    + b(70, 149, 60, 37, 12, navy)
    + l("M83 136V120L61 83L100 96L138 83L117 120V136", white, 8),
)
save(
    "musica",
    l("M61 140V61L155 35V120", violet, 19)
    + d(43, 146, 30, violet)
    + d(138, 124, 30, violet),
)
save(
    "camera",
    b(11, 50, 178, 122, 30, navy)
    + b(65, 30, 70, 45, 9, navy)
    + ring(100, 110, 44, sky, 15)
    + d(162, 74, 9, red),
)
save(
    "barco",
    p("M11 126H189L139 172H61Z", blue)
    + p("M90 12V111H25Z", white)
    + p("M106 34V111H176Z", red),
)
save(
    "caixa",
    b(18, 63, 164, 112, 10, wood)
    + b(6, 45, 188, 38, 7, orange)
    + b(83, 89, 34, 87, 0, gold),
)
save(
    "album",
    b(26, 12, 150, 176, 12, violet)
    + b(46, 29, 114, 129, 9, white)
    + g(flower(pink), 103, 90, 0.72)
    + b(25, 12, 14, 176, 5, navy),
)
save("folha-flor", b(33, 8, 134, 184, 8, white) + g(flower(pink), 100, 97, 0.86))
save(
    "pergunta-fala",
    b(14, 24, 172, 131, 43, navy)
    + p("M40 127L39 186L99 139Z", navy)
    + label("?", 100, 132, 115, white),
)
save("ursinho", g(old("urso-mel"), 21, 3, 0.8))
for i, name in enumerate(("direita", "cima", "esquerda")):
    save(name, g(l("M28 100H172L118 44M172 100L118 156", navy, 25), 0, 0, 1, -90 * i))
# Fundos e objetos de cena em camadas. As peças animadas nunca ficam presas ao fundo.
# Lagoa vista da margem. O ninho fica fora da água para distinguir os dois grupos.
water = b(0, 0, 1920, 1080, 0, "#d1f1ff") + d(340, 148, 89, "#ffe58c")
for x, y in [(650, 108), (1401, 72)]:
    water += (
        b(x, y, 223, 61, 31, white)
        + d(x + 73, y - 4, 41, white)
        + d(x + 131, y - 9, 55, white)
    )
water += p("M0 284Q357 116 845 295Q1378 139 1920 298V1080H0Z", "#a3dd97")
water += p("M0 336Q400 257 960 316Q1660 227 1920 337V1080H0Z", "#67c49b")
water += b(302, 362, 1316, 503, 225, "#489fa3") + b(302, 382, 1316, 500, 225, "#88e1f1")
for x, y in [(454, 734), (705, 462), (831, 794), (1232, 705), (1406, 494)]:
    water += l(f"M{x} {y}q30 10 60 0m14 0h18", white, 7)
for x, y in [(354, 440), (427, 397), (1508, 817), (1572, 780)]:
    water += p(
        f"M{x} {y}q-41 -10 -50 -79q31 23 50 53q1 -66 30 -98q9 104 -30 124Z", green
    )
    water += d(x - 28, y - 41, 21, pink) + d(x - 28, y - 41, 9, gold)
save("lagoa", water, 1920, 1080)
save(
    "cesto",
    p("M8 12Q110 56 212 12L189 78Q114 110 31 78Z", wood)
    + l("M22 32Q111 69 198 32M36 62Q111 93 184 62", gold, 9),
    220,
    105,
)
save(
    "carretinha",
    b(14, 75, 292, 62, 18, red)
    + b(0, 65, 320, 26, 12, orange)
    + "".join(d(x, 139, 31, navy) + d(x, 139, 12, white) for x in (73, 248)),
    320,
    175,
)

garden = old("jardim")
cut = garden.index('<path d="M370 199')
save("jardim", garden[:cut], 1920, 1080)
pairs = "".join(
    g(old(name), 415 + i * 186, 300)
    for i, name in enumerate(["flor", "abelha", "flor", "abelha", "vazio", "vazio"])
)
pairs += g(old("arco"), 423, 474) + g(old("arco"), 795, 474)
save("retomada-jardim", garden + pairs, 1920, 1080)
save("cordao", group(garden[cut:], "translate(-350 -182)"), 1220, 320)
night = old("ceu")
split = night.index('<path d="M370 199')
save("noite", night[:split], 1920, 1080)
save("cordao-noite", group(night[split:], "translate(-350 -182)"), 1220, 320)
s = (
    b(0, 0, 1920, 1080, 0, "#ffedce")
    + b(0, 708, 1920, 372, 0, "#f4c287")
    + b(0, 698, 1920, 26, 4, white)
)
for i in range(15):
    x = i * 132 - 30
    c = [mint, "#fff8e7"][i % 2]
    s += b(x, -60, 132, 187, 57, "#d7b793") + b(x, -71, 132, 187, 57, c)
s += (
    b(304, 792, 1312, 310, 30, wood)
    + b(320, 831, 1280, 280, 30, orange)
    + b(264, 755, 1392, 85, 28, wood)
    + b(264, 742, 1392, 67, 28, "#f8af69")
    + b(282, 753, 1356, 10, 4, milk)
)
for x in [418, 1502]:
    s += star(x, 197, 42, gold) + d(x + 55, 238, 8, pink) + d(x - 44, 157, 6, mint)
save("loja", s, 1920, 1080)
save(
    "tablet",
    b(0, 12, 790, 394, 40, navy)
    + b(0, 0, 790, 390, 40, ink)
    + b(25, 20, 740, 349, 26, "#dcf6ff")
    + d(777, 185, 6, sky)
    + "".join(
        b(53 + i * 178, 74, 151, 217, 26, "#93ceb9")
        + b(53 + i * 178, 60, 151, 217, 26, white)
        for i in range(4)
    )
    + b(305, 331, 180, 12, 6, sky),
    790,
    406,
)
save(
    "maca",
    d(100, 111, 61, red)
    + p("M98 55Q106 7 158 22Q143 59 98 55Z", green)
    + l("M100 66L89 26", wood, 9)
    + face(101, 108),
)
save(
    "toque",
    p(
        "M61 175L19 112C4 86 32 68 54 95L66 107V29C66 2 99 2 99 29V76C104 58 126 60 131 78C146 69 159 77 160 93C175 85 192 100 187 124L162 175Z",
        "#da8458",
    )
    + p(
        "M67 170L25 109C15 91 34 82 50 101L71 125V29C71 10 94 10 94 29V103Q101 107 103 101V79Q115 59 125 81V112Q133 114 134 105V83Q148 75 154 91V120Q161 124 163 115V102Q188 93 179 131L157 170Z",
        "#ffc28e",
    )
    + b(52, 160, 118, 37, 14, blue)
    + d(140, 180, 8, white),
)
save(
    "lupa",
    l("M123 123L181 181", ink, 33)
    + l("M144 144L181 181", orange, 30)
    + d(80, 80, 71, navy)
    + d(80, 80, 55, aqua)
    + l("M45 69Q53 42 79 42", white, 9)
    + star(87, 87, 29, blue),
)
save(
    "conta",
    b(0, 0, 412, 166, 48, white)
    + p("M320 150L381 198L370 139Z", white)
    + d(64, 81, 31, pink)
    + l("M115 81H161M138 58V104", ink, 13)
    + d(218, 81, 31, blue)
    + l("M274 69H303M274 93H303", ink, 11)
    + label("?", 357, 119, 99, navy),
    412,
    200,
)
save(
    "reais",
    b(0, 0, 722, 184, 45, wood)
    + b(0, 0, 722, 168, 40, "#258578")
    + b(16, 15, 690, 138, 30, "#b1e9ce")
    + "".join(d(90 + 135 * i, 84, 57, "#85cdb0") for i in range(5)),
    722,
    185,
)
save(
    "tela",
    b(0, 0, 748, 231, 45, ink)
    + b(24, 15, 686, 201, 34, "#e8fbff")
    + d(729, 111, 9, white)
    + "".join(d(96 + 135 * i, 114, 57, "#cee4f5") for i in range(5)),
    748,
    231,
)
save("direto", l("M9 39H150L119 8M150 39L119 70", dark, 14), 160, 80)


def card(name, art):
    save(
        "quadro-" + name,
        b(2, 12, 302, 256, 39, "#64a6b6")
        + b(2, 0, 302, 255, 39, white)
        + b(16, 14, 274, 227, 28, "#effaff")
        + art,
        308,
        270,
    )


def small(k, x, y, scale):
    return g(items[k], x, y, scale)


card(
    "fila",
    g(flower(pink), 61, 131, 0.62)
    + g(bee(), 154, 133, 0.59)
    + g(old("vazio"), 198, 85, 0.55),
)
card(
    "semente",
    small("semente", 18, 102, 0.41)
    + small("broto", 94, 75, 0.49)
    + g(flower(pink), 236, 109, 0.69)
    + l("M51 187H252", wood, 6),
)
card(
    "rota",
    small("direita", 90, 155, 0.33)
    + small("cima", 172, 154, 0.29)
    + g(flower(pink), 234, 67, 0.64),
)
card(
    "voo",
    g(bee(), 69, 149, 0.65)
    + small("direita", 110, 126, 0.31)
    + small("cima", 182, 127, 0.29)
    + g(flower(pink), 232, 79, 0.64),
)
card(
    "contar",
    small("ursinho", 16, 99, 0.47)
    + small("ursinho", 84, 64, 0.67)
    + small("ursinho", 198, 99, 0.47),
)
card("figura", p("M66 44H232L66 210Z", pink) + p("M241 53V219H75Z", blue))
card("lupa", small("lupa", 55, 30, 1))
card(
    "pagar",
    small("ficha", 23, 87, 0.46)
    + small("direita", 112, 94, 0.33)
    + small("lapis", 151, 54, 0.74),
)
card(
    "escolher",
    small("bola", 26, 76, 0.54)
    + small("picole", 149, 69, 0.6)
    + label("?", 144, 82, 58, navy),
)
card("guardar", small("cofre", 52, 31, 1))
