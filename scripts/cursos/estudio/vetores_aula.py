"""Peças vetoriais para os pilotos. Converte as legendas de arte em contornos Nunito."""

from pathlib import Path

from fontTools.pens.roundingPen import RoundingPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

root = Path(__file__).resolve().parents[3]
font = TTFont(root / "docs/aulas-interativas-tecnico/educacao-financeira/_producao/fontes/Nunito-Bold.ttf")
gs = font.getGlyphSet()
out = root / "art/aulas/estudio"
out.mkdir(parents=True, exist_ok=True)
ink = "#14284b"
blue = "#1b5cf3"
green = "#0b7a54"
white = "#ffffff"
gold = "#ffbd3d"
pink = "#ef5a87"


def path(d, c):
    return f'<path d="{d}" fill="{c}"/>'


def line(d, c, w):
    return f'<path d="{d}" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>'


def dot(x, y, r, c):
    return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}"/>'


def box(x, y, w, h, r, c):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{c}"/>'


def group(s, t):
    return f'<g transform="{t}">{s}</g>'


def label(t, x, y, size, c=ink, maxw=1200):
    names = [font.getBestCmap()[ord(a)] for a in t]
    widths = [gs[n].width for n in names]
    f = min(size / font["head"].unitsPerEm, maxw / sum(widths))
    x -= sum(widths) * f / 2
    pen = SVGPathPen(gs)
    for name, w in zip(names, widths):
        gs[name].draw(TransformPen(RoundingPen(pen), (f, 0, 0, -f, x, y)))
        x += w * f
    return path(pen.getCommands(), c)


def piece(name, s, w=1920, h=1080):
    (out / (name + ".svg")).write_text(
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">' + s + "</svg>", encoding="utf8"
    )
