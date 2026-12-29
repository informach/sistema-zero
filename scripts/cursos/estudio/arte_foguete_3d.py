"""Palco vetorial do voo. A projeção usa a câmera ortográfica da Cena Viva."""

import math

import arte_cena_viva as A
from arte_barra_estudio import caixa

W, H = 1180, 600
AZUL = "#1b2547"


def grava(nome, desenho, w, h):
    A.PREFIXO = "explorador-cv-voo-"
    A.grava(nome, desenho, w, h)


def ponto(col, linha, nivel=0, teto=0):
    # Em runtimeView3D, 45° de azimute, elevação de 30° e alvo a 0,35.
    esc = H / (4.9 + teto * 0.60 * 0.87)
    u = (col - 2.5) / math.sqrt(2)
    v = (linha - 1.5) / math.sqrt(2)
    a = math.atan2(15 - 0.35, 30 * math.cos(math.pi / 6))
    return 590 + (u - v) * esc, 600 - esc * (2.45 - (u + v) * math.sin(a) + (0.60 * nivel - 0.35) * math.cos(a))


def caminho(pontos):
    return "M" + "L".join(f"{x:.2f} {y:.2f}" for x, y in pontos) + "Z"


def tile(c, l, teto=0, r=0.5):
    return caminho(ponto(c + x, l + y, 0, teto) for x, y in [(-r, -r), (r, -r), (r, r), (-r, r)])


def tabuleiro(teto):
    p = lambda c, l: ponto(c, l, 0, teto)
    a, b, c, d = p(-0.56, -0.56), p(5.56, -0.56), p(5.56, 3.56), p(-0.56, 3.56)
    fundo = f'<path fill="#263760" d="{caminho([a, b, c, d])}"/>'
    for (x, y), (u, v), cor in [(d, c, "#253363"), (c, b, "#111939")]:
        fundo += f'<path fill="{cor}" d="{caminho([(x, y), (u, v), (u, v + 22), (x, y + 22)])}"/>'
    for i, cor in enumerate(["#40538e", "#384a82"]):
        path = "".join(tile(x, y, teto) for y in range(4) for x in range(6) if (x + y) % 2 == i)
        fundo += f'<path fill="{cor}" d="{path}"/>'
    linha = ""
    for n, m, swap in [(6, 4, False), (4, 6, True)]:
        for y in range(m + 1):
            for x in range(6 * n):
                for op, delta in [("M", 0.01), ("L", 0.09)]:
                    l, r = x / 6 - 0.5 + delta, y - 0.5
                    u, v = p(r, l) if swap else p(l, r)
                    linha += f"{op}{u:.1f} {v:.1f}"
    return fundo + f'<path fill="none" stroke="#a4b7da" stroke-width="2" d="{linha}"/>'


def personagens():
    grava(
        "foguete",
        """<path fill="#ed4a52" d="M36 59Q16 65 13 103L35 91H65L87 103Q84 65 64 59Z"/>
<path fill="#a92f47" d="M64 59Q84 65 87 103L75 96L65 87Z"/>
<path d="M30 75Q31 91 38 96H63Q70 89 70 75Z" fill="#61647b"/>
<path d="M50 2C21 27 17 64 34 86Q49 94 67 86C85 57 76 24 50 2" fill="#f3f1e9"/>
<path d="M50 2C73 36 61 79 46 89Q58 91 67 86C85 57 76 24 50 2" fill="#bec8d5"/>
<path d="M50 2Q36 15 31 29Q50 38 70 29Q64 13 50 2" fill="#f34d49"/>
<path d="M50 2Q61 17 61 32L70 29Q63 11 50 2" fill="#c32b41"/>
<ellipse cx="57" cy="54" rx="13" ry="15" fill="#727e95"/><ellipse cx="59" cy="53" rx="10" ry="12" fill="#3b9dd9"/><path fill="#abe8ff" d="M54 54Q52 43 62 45Z"/>
<path fill="#e54543" d="M44 78Q47 68 50 74Q55 90 51 106L45 103Z"/>""",
        100,
        110,
    )
    grava(
        "estrela",
        """<path fill="#c87c18" d="M42 17Q49 -2 60 11L71 33L99 41Q111 45 101 57L83 74L86 96Q88 111 76 108L50 96L29 106Q13 110 16 95L19 71L3 53Q-5 41 8 38L32 35Z"/>
<path fill="#ffcb25" d="M51 15Q56 6 61 15L74 39L99 42Q110 44 102 55L84 74L87 96Q89 108 77 104L55 93L33 105Q21 111 24 96L27 71L10 53Q3 44 15 42L40 38Z"/>
<path fill="#ffe978" d="M13 45L42 40L57 15L49 47L21 54Z"/><path fill="#f6ab16" d="M61 80L74 79L84 98L56 87L30 100L40 85Z"/>
<path fill="#2f2537" d="M48 60a4 7 0 1 0 8 0a4 7 0 1 0 -8 0M70 58a4 7 0 1 0 8 0a4 7 0 1 0 -8 0"/>
<path d="M59 68Q63 72 68 67" fill="none" stroke="#683828" stroke-width="3" stroke-linecap="round"/>""",
        110,
        114,
    )
    grava(
        "cachorro",
        """<path fill="#9e5d2e" d="M18 70Q1 70 9 51Q17 45 18 58L34 62Q35 42 72 49Q91 57 86 98L72 102L58 88L30 99L14 96Z"/>
<path fill="#ce863f" d="M22 62Q25 41 58 55Q88 54 84 84Q75 94 73 97L65 102L58 95L48 102L37 96L36 82L29 92L17 91Q14 78 22 62"/>
<path fill="#ffedce" d="M43 63Q50 97 71 89L74 64ZM17 91Q24 85 31 92L32 101Q11 104 17 91M36 96Q48 86 51 99Q52 107 35 105ZM63 96Q75 89 78 99L77 104L62 105Z"/>
<path fill="#95532c" d="M73 20Q93 15 99 48T83 67L72 48Z"/>
<path fill="#d88e46" d="M22 41C22 -3 87 -8 90 37C96 57 78 74 53 69Q20 63 22 41"/>
<path fill="#985028" d="M35 14C17 6 4 42 9 60Q16 78 29 64Q44 27 35 14"/>
<path fill="#bf733c" d="M15 47Q18 23 31 18Q24 25 20 47Z"/>
<path fill="#ffe6bd" d="M47 56Q49 44 61 45Q68 40 80 47Q93 54 78 65Q65 76 51 65Z"/>
<path fill="#2e2430" d="M45 37a5 7 0 1 0 10 0a5 7 0 1 0 -10 0M73 35a5 7 0 1 0 10 0a5 7 0 1 0 -10 0M60 51Q68 44 77 49Q78 55 69 58Q61 56 60 51"/>
<path fill="#fff" d="M48 35h3v3h-3ZM76 33h3v3h-3Z"/>
<path fill="#f56772" d="M63 62L77 61Q73 78 64 70Z"/><path d="M55 60Q60 66 68 60Q73 65 80 59" fill="none" stroke="#623430" stroke-width="3" stroke-linecap="round"/>""",
        104,
        110,
    )


def brinquedos():
    tampo = (
        caixa(60, 15, 1100, 60, 19, "#aa5640")
        + caixa(60, 2, 1100, 49, 19, "#f3a958")
        + caixa(76, 6, 1068, 7, 3, "#ffdd93")
    )
    for x in [133, 991]:
        tampo += caixa(x, 69, 87, 252, 12, "#935338") + caixa(x, 75, 64, 239, 9, "#b66a43")
    grava("bancada", tampo, 1200, 330)
    grava(
        "caixa",
        """<path fill="#bd6028" d="M4 26L53 3H266L230 26ZM230 26L266 3V188L230 221Z"/><rect x="4" y="26" width="226" height="195" fill="#e89741"/><path fill="#f4ba66" d="M4 26L53 3H266L230 26Z"/><path fill="#ffdd94" d="M92 26L140 3H185L139 26V100L116 88L92 100Z"/><path fill="#faf2de" d="M23 142H99V203H23Z"/><path fill="none" stroke="#945439" stroke-width="6" d="M33 191H90M48 184V155M37 167L48 155L59 167M74 184V155M63 167L74 155L85 167"/><path d="M172 172L185 181L211 151" fill="none" stroke="#fff2ba" stroke-width="9" stroke-linecap="round"/>""",
        270,
        223,
    )
    grava(
        "meta",
        """<rect x="10" y="188" width="118" height="14" rx="7" fill="#4a6d8f"/><path stroke="#345586" stroke-width="12" d="M65 190V16"/><circle cx="65" cy="13" r="12" fill="#ffd459"/><path fill="#11876e" d="M71 31Q111 3 181 35L154 64L181 101Q117 69 71 96Z"/><path d="M89 57L104 70L132 36" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>""",
        185,
        204,
    )
    grava(
        "aviao",
        """<path fill="#137ba0" d="M87 70L53 12Q50 0 80 5L158 66Z"/><path fill="#f7af28" d="M19 90L2 40Q0 26 26 34L72 81Z"/><path fill="#cdedfc" stroke="#166389" stroke-width="5" d="M110 71Q130 16 185 68Z"/><path fill="#0ea3b1" d="M17 70Q39 81 130 58Q195 47 209 82C210 126 85 124 17 88Z"/><path fill="#127198" d="M22 89C90 106 144 96 204 80L197 104Q141 142 22 89"/><path fill="#ffcc45" d="M184 63Q226 66 208 105L180 111Q195 85 184 63"/><path fill="#d9f4ff" d="M43 84L43 77L137 69L161 77Z"/><path fill="#20bfd3" stroke="#10799b" stroke-width="4" d="M115 89L56 145Q53 155 92 150L166 95Z"/><path fill="#f98e3f" d="M63 139L107 142L92 151L58 149Z"/>""",
        226,
        158,
    )
    grava(
        "helice",
        """<path fill="#374979" d="M17 58C-9 18 16 -18 21 15L23 63C45 124 14 135 16 96Z"/><circle cx="20" cy="63" r="13" fill="#ec5357"/>""",
        40,
        126,
    )
    for nome, (x, y) in {
        "sobe": (0, -202),
        "desce": (0, 202),
        "anda": (590, 0),
        "direita": (126, 62),
        "esquerda": (-126, -62),
        "frente": (-126, 62),
        "tras": (126, -62),
        "subir": (0, -85),
        "descer": (0, 85),
    }.items():
        cx, cy = 24 + max(-x, 0), 24 + max(-y, 0)
        ex, ey = cx + x, cy + y
        u, v = x / math.hypot(x, y), y / math.hypot(x, y)
        path = f"M{cx} {cy}L{ex} {ey}M{ex - 21 * u + 16 * v} {ey - 21 * v - 16 * u}L{ex} {ey}L{ex - 21 * u - 16 * v} {ey - 21 * v + 16 * u}"
        grava(
            nome,
            "".join(
                f'<path d="{path}" stroke="{cor}" stroke-linecap="round" stroke-linejoin="round" stroke-width="{esp}" fill="none"/>'
                for cor, esp in [("#173267", 18), ("#ffdc56", 10)]
            ),
            abs(x) + 48,
            abs(y) + 48,
        )


if __name__ == "__main__":
    personagens()
    grava(
        "um",
        '<path fill="#fff" d="M0 0H19V23H0Z"/><path fill="#0f1a33" d="M3 8L9 3H12V16H16V19H4V16H8V8L5 10Z"/>',
        19,
        23,
    )
    grava("encaixe", '<path fill="#ffcb3e" d="M3 1H22L29 8H49L56 1H302V7H57L51 14H27L20 7H3Z"/>', 305, 15)
    brinquedos()
    grava("mesa", caixa(0, 0, 1180, 600, 31, AZUL) + tabuleiro(0), W, H)
    grava("sombra", '<ellipse cx="43" cy="12" rx="42" ry="11" fill="#172344"/>', 86, 24)
    grava("rastro", '<circle cx="10" cy="10" r="9" fill="#fff"/>', 20, 20)
    grava(
        "casa",
        f'<path fill="none" stroke="#ffce3e" stroke-width="7" d="{caminho([(4, 47), (91, 4), (178, 47), (91, 90)])}"/>',
        182,
        94,
    )
    for nome, w, h in [
        ("andar", 378, 82),
        ("medio", 399, 84),
        ("largo", 440, 84),
        ("inicio", 318, 81),
        ("campo", 96, 66),
        ("item", 88, 86),
        ("setas", 288, 284),
        ("altura", 88, 284),
        ("encostar", 464, 81),
        ("ganho", 300, 76),
        ("musica", 248, 84),
        ("fim", 136, 69),
        ("placar", 111, 36),
        ("nota", 302, 84),
        ("caixa", 270, 221),
        ("meta", 160, 210),
    ]:
        grava(
            "foco-" + nome,
            caixa(12, 12, w + 4, h + 4, 22, "none", "#243353", 12)
            + caixa(12, 12, w + 4, h + 4, 22, "none", "#ffd445", 7),
            w + 28,
            h + 28,
        )
