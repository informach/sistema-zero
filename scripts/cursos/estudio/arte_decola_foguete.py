"""Decola, foguete! Elementos da porta do clube e realces do Estúdio."""

import arte_cena_viva as A
from arte_barra_estudio import caixa
from arte_robo_explorador import LARANJA


def clube():
    estrela = '<path d="M0-33L10-11 34-10 16 6 21 30 0 18-21 30-16 6-34-10-10-11Z" fill="#ffc942" stroke="#ee8a21" stroke-width="4" stroke-linejoin="round"/>'
    cracha = f"""<rect x="4" y="23" width="152" height="108" rx="20" fill="#07586b"/>
    <rect x="4" y="17" width="152" height="106" rx="20" fill="#fefff8" stroke="#138b87" stroke-width="7"/>
    <rect x="60" y="3" width="40" height="28" rx="8" fill="#14998c"/>
    <g transform="translate(49 70) scale(.84)">{estrela}</g>
    <path d="M91 58H132M91 80H119" stroke="#4081bb" stroke-width="10" stroke-linecap="round"/>"""
    A.grava("cracha", cracha, 160, 134)
    tabuas = "".join(f'<path d="M{u} 0V890" stroke="#f8bc74" stroke-width="5"/>' for u in range(60, 2000, 104))
    telhado = "".join(
        f'<path d="M{u} -8h120v71a60 48 0 0 1-120 0Z" fill="{cor}"/>'
        for u, cor in [(i * 120, ("#29a89b", "#f9f5df")[i % 2]) for i in range(16)]
    )
    folhas = "".join(
        f'<ellipse cx="0" cy="-94" rx="32" ry="106" transform="rotate({angulo})" fill="{cor}"/>'
        for angulo, cor in [(-52, "#20795e"), (48, "#20795e"), (28, "#2c9f72"), (-25, "#39b989"), (3, "#91cf57")]
    )
    vaso = f'<g>{folhas}<path d="M-78-6H78L52 112Q48 126 32 126H-32Q-48 126-52 112Z" fill="#e76047"/><rect x="-86" y="-10" width="172" height="33" rx="10" fill="#ff9367"/><path d="M-52 57H52" stroke="#ffcd94" stroke-width="9"/></g>'
    A.grava(
        "clube",
        f"""
    <rect width="1920" height="1080" fill="#ffda95"/>{tabuas}
    <rect y="810" width="1920" height="80" fill="#dd925b"/><rect y="886" width="1920" height="200" fill="#f6c27f"/>
    <path d="M0 953H1920M0 1037H1920" stroke="#ecaa68" stroke-width="6"/>
    <rect y="50" width="1920" height="81" fill="#b45438" opacity=".18"/>{telhado}
    <rect x="1136" y="137" width="568" height="762" rx="58" fill="#a65940"/>
    <rect x="1150" y="150" width="540" height="746" rx="45" fill="#fff5d9"/>
    <rect x="1170" y="171" width="500" height="720" rx="30" fill="#244c79"/>
    <path d="M1170 891L1260 757H1580L1670 891" fill="#85b5ce"/>
    <circle cx="1410" cy="417" r="114" fill="#4b77a4"/>
    <g transform="translate(1410 417) scale(2)">{estrela}</g>
    <ellipse cx="1410" cy="924" rx="337" ry="48" fill="#168472"/><ellipse cx="1410" cy="916" rx="314" ry="31" fill="#41c4a1"/>
    <g transform="translate(976 314)"><rect x="-118" y="-102" width="236" height="204" rx="31" fill="#bb754c"/><rect x="-118" y="-112" width="236" height="204" rx="31" fill="#2d6597" stroke="#fff6df" stroke-width="11"/><g transform="translate(-80 -80)">{cracha}</g></g>
    <g transform="translate(126 785)">{vaso}</g><g transform="translate(1805 790)">{vaso}</g>
    <rect x="81" y="191" width="375" height="321" rx="44" fill="#91def4" stroke="#fff9e6" stroke-width="26"/>
    <path d="M97 371Q132 296 198 323Q269 223 347 354Q394 329 442 371" fill="#fffeee"/>
    <path d="M268 189V509M83 371H454" stroke="#fff9e6" stroke-width="19"/>
    <rect x="56" y="502" width="428" height="32" rx="13" fill="#d78e59"/>
    """,
        1920,
        1080,
    )
    A.grava(
        "porta",
        f"""<rect width="500" height="720" rx="30" fill="#08716e"/>
    <rect x="12" y="14" width="467" height="690" rx="29" fill="#22a392"/>
    <path d="M45 410H445V666H45Z" stroke="#107e79" stroke-width="14" fill="#29978d"/>
    <circle cx="244" cy="210" r="150" fill="#fff6cf"/><circle cx="244" cy="210" r="130" fill="#183a6b"/>
    <g transform="translate(243 207) scale(2.7)">{estrela}</g>
    <path d="M168 113q30-26 62-22M320 302l18-21" stroke="white" stroke-width="10" stroke-linecap="round" fill="none"/>
    <circle cx="71" cy="387" r="38" fill="#19545e"/><circle cx="71" cy="377" r="34" fill="#ffb536"/>
    <circle cx="61" cy="364" r="11" fill="#ffeb8d"/>""",
        500,
        720,
    )
    for nome, boca in [("espera", "M145 201Q160 190 175 201"), ("feliz", "M137 191Q160 218 183 191")]:
        A.grava(
            "urso-" + nome,
            f"""
        <ellipse cx="160" cy="451" rx="146" ry="18" fill="#64394a" opacity=".16"/>
        <g stroke="#713d32" stroke-width="8" fill="#c87842">
        <ellipse cx="160" cy="321" rx="100" ry="123"/>
        <circle cx="67" cy="55" r="48"/><circle cx="253" cy="55" r="48"/>
        <g fill="#ffb57e" stroke="none"><circle cx="67" cy="55" r="28"/><circle cx="253" cy="55" r="28"/></g>
        <ellipse cx="160" cy="142" rx="132" ry="119" fill="#e19a56"/>
        <ellipse cx="49" cy="306" rx="34" ry="72" transform="rotate(18 49 306)"/><ellipse cx="271" cy="306" rx="34" ry="72" transform="rotate(-18 271 306)"/>
        <ellipse cx="81" cy="408" rx="56" ry="49"/><ellipse cx="239" cy="408" rx="56" ry="49"/>
        </g>
        <g fill="#ffce91"><ellipse cx="81" cy="413" rx="34" ry="29"/><ellipse cx="239" cy="413" rx="34" ry="29"/><ellipse cx="160" cy="175" rx="64" ry="50"/></g>
        <g fill="#3c2940"><circle cx="105" cy="118" r="14"/><circle cx="215" cy="118" r="14"/>
        <path d="M139 153Q160 140 181 153Q182 165 160 177Q138 166 139 153"/></g>
        <path d="{boca}" stroke="#65312a" stroke-width="7" stroke-linecap="round" fill="none"/>
        <g fill="#fff"><circle cx="101" cy="113" r="5"/><circle cx="211" cy="113" r="5"/></g>
        <g fill="#e97d58"><ellipse cx="77" cy="160" rx="20" ry="11"/><ellipse cx="243" cy="160" rx="20" ry="11"/></g>
        <path d="M86 243Q159 265 234 243L230 277Q154 299 90 277Z" fill="#e54b52"/>
        <path d="M204 276L247 325L216 336L185 278" fill="#f25f58"/>""",
            320,
            472,
        )


def gerar():
    A.PREFIXO = "explorador-cv-decola-"
    clube()
    # A última parte usa apenas detalhes da bancada e do envio. Exclua da cópia
    # o rodapé de objetivos que fica além do quadro para preservar os três atores.
    base = (A.SAIDA / "explorador-cv-decola-foguete-base-do-seu-jeito.svg").read_text(encoding="utf8")
    inicio = base.index('<rect x="0" y="881.5"')
    A.grava("bancada", base[base.index(">") + 1 : inicio] + "</g>", 1366, 883)
    for n, w, h in [
        ("gaveta", 72, 93),
        ("comecar", 317, 83),
        ("luz", 241, 88),
        ("item", 88, 88),
        ("campo", 92, 67),
        ("tocar", 312, 83),
        ("acender", 353, 83),
        ("cara", 233, 88),
        ("apagar", 225, 88),
        ("apaga-grupo", 317, 169),
        ("acende-grupo", 312, 169),
        ("cara-grupo", 354, 169),
        ("se", 220, 159),
        ("espaco", 183, 37),
        ("andar", 379, 94),
        ("repete", 347, 159),
        ("pulo", 160, 84),
        ("numero", 101, 88),
        ("som", 248, 94),
        ("altura", 138, 67),
    ]:
        A.grava(
            "foco-" + n,
            caixa(6, 6, w + 16, h + 16, 16, "none", "#fff", 10) + caixa(6, 6, w + 16, h + 16, 16, "none", LARANJA, 6),
            w + 28,
            h + 28,
        )
    A.grava("sombra", '<rect width="1180" height="600" rx="14" fill="#050a1e" opacity=".55"/>', 1180, 600)
    for quem in ["lampada", "passaro", "foguete"]:
        desenho = (
            (A.SAIDA / f"faisca-cv-ator-{quem}.svg").read_text(encoding="utf8").split(">", 1)[1].split("</svg>")[0]
        )
        opacidade = ".45" if quem == "lampada" else ".75"
        A.grava(quem + "-noite", f'<g opacity="{opacidade}">{desenho}</g>', 110, 114)
        if quem == "passaro":
            # O mesmo olhar e bico do runtimeFaces2D no bloco Carinha feliz.
            ini, fim = desenho.index('<path d="M24'), desenho.index('<path d="M-22')
            sorriso = '<path d="M23 0L38 5L23 16Z" fill="#ffae16"/><g stroke="#101d38" stroke-linecap="round" fill="none"><path d="M24 5Q28 12 36 6" stroke-width="2"/><path transform="translate(10 -4) scale(1.12)" d="M-4.5 1Q0-6 4.5 1" stroke-width="3.5"/></g>'
            A.grava("feliz", desenho[:ini] + sorriso + desenho[fim:], 110, 114)
    A.grava(
        "apagada",
        '<rect width="27" height="31" fill="#e8eef6"/><path d="M10 20C10 14 6 15 6 10A7 7 0 0 1 20 10C20 15 16 15 16 20ZM11 24H15" fill="none" stroke="#854306" stroke-width="2.8" stroke-linecap="round"/>',
        27,
        31,
    )
    A.grava(
        "certo",
        '<rect width="29" height="31" fill="#e8eef6"/><path d="M6 16L12 23L24 8" fill="none" stroke="#13844e" stroke-linejoin="round" stroke-linecap="round" stroke-width="4"/>',
        29,
        31,
    )
    A.grava(
        "sim",
        '<rect width="27" height="31" fill="#1b2540"/><path d="M4 16L11 24L24 7" fill="none" stroke="#55dc97" stroke-width="4" stroke-linecap="round"/>',
        27,
        31,
    )


if __name__ == "__main__":
    gerar()
