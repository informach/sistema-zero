"""O desenho da aula com o estilo Bichinho do Pinta, no palco e nas miniaturas."""

from pathlib import Path

PASTA = Path(__file__).resolve().parents[3] / "art/aulas/estudio"


def corpo():
    return '<circle cx="128" cy="128" r="87.5" stroke="#1d5cff" stroke-width="8" fill="#ffc12c"/>'


def rosto(feliz=False):
    partes = []
    for lado in (-1, 1):
        x = 128 + lado * 31
        partes.append(f'<path d="M{x - 11} 91q11 -5 22 0" stroke-width="4.6"/>')
        if feliz:
            partes.append(f'<path d="M{x - 12} 118q12 -21 24 0" stroke-width="6"/>')
        else:
            partes.append(
                f'<ellipse cx="{x}" cy="118" rx="17" ry="20" fill="white" stroke="none"/>'
                f'<ellipse cx="{x}" cy="117" rx="15" ry="18" fill="#301e40" stroke="none"/>'
                f'<circle cx="{x - 5}" cy="111" r="5.6" fill="white" stroke="none"/>'
                f'<circle cx="{x + 6}" cy="125" r="2.4" fill="white" stroke="none"/>'
            )
        partes.append(
            f'<ellipse cx="{128 + 44 * lado}" cy="137" rx="10" ry="5" fill="#ff9663" stroke="none"/>'
        )
        partes.append(
            f'<path d="M{128 + 39 * lado} 155l{20 * lado} -4m{-20 * lado} 11l{15 * lado} 4" stroke-width="3.2"/>'
        )
    partes.append(
        '<path d="M119 142Q128 137 137 142Q128 159 119 142Z" fill="#301e40"/>'
    )
    if feliz:
        partes.append(
            '<path d="M107 154Q128 161 149 154C147 184 109 184 107 154Z" fill="#301e40"/><path d="M115 169Q128 160 141 169Q128 182 115 169Z" fill="#ff7086" stroke="none"/>'
        )
    else:
        partes.append(
            '<path d="M109 158Q117 169 128 156Q139 169 147 158M128 156v-6" stroke-width="5"/>'
        )
    return (
        '<g fill="none" stroke="#301e40" stroke-linecap="round">'
        + "".join(partes)
        + "</g>"
    )


def salvar():
    for nome, cara in {"normal": rosto(), "feliz": rosto(True), "corpo": ""}.items():
        (PASTA / f"explorador-cv-pinta-{nome}.svg").write_text(
            '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">'
            + corpo()
            + cara
            + "</svg>\n",
            encoding="utf8",
        )


if __name__ == "__main__":
    salvar()
