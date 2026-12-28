"""Agrupa formas de mesma tinta sem misturar as peças animáveis da aula."""

import re
import xml.etree.ElementTree as ET
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.svgLib.path import parse_path
from fontTools.misc.transform import Transform


def valor(n):
    return f"{n:.4f}".rstrip("0").rstrip(".") or "0"


def forma(e):
    a = dict(e.attrib)
    if "id" in a or "clip-path" in a or "opacity" in a or "stroke-dasharray" in a:
        return

    def num(k, d=0):
        return float(a.pop(k, d))

    t = a.pop("transform", "")
    m = Transform()
    if t:
        if not re.fullmatch(r"matrix\([-.0-9, eE]+\)", t):
            return
        m = Transform(*map(float, t[7:-1].replace(",", " ").split()))
    if e.tag == "path":
        d = a.pop("d")
    elif e.tag in ("circle", "ellipse"):
        x, y = num("cx"), num("cy")
        if e.tag == "circle":
            w = h = num("r")
        else:
            w, h = num("rx"), num("ry")
        d = f"M{x - w} {y}a{w} {h} 0 1 0 {2 * w} 0a{w} {h} 0 1 0 {-2 * w} 0Z"
    elif e.tag == "rect":
        x, y, w, h = num("x"), num("y"), num("width"), num("height")
        r = min(w / 2, num("rx", a.get("ry", 0)))
        s = min(h / 2, num("ry", r))
        d = (
            f"M{x + r} {y}h{w - 2 * r}a{r} {s} 0 0 1 {r} {s}v{h - 2 * s}a{r} {s} 0 0 1 {-r} {s}h{2 * r - w}a{r} {s} 0 0 1 {-r} {-s}v{2 * s - h}a{r} {s} 0 0 1 {r} {-s}Z"
            if r * s
            else f"M{x} {y}h{w}v{h}h{-w}Z"
        )
    elif e.tag == "line":
        d = f"M{num('x1')} {num('y1')}L{num('x2')} {num('y2')}"
    else:
        return
    b = BoundsPen(None)
    parse_path(d, TransformPen(b, m))
    if not b.bounds:
        return
    delta = 0.05
    if a.get("stroke", "none") != "none":
        if m.xy or m.yx or m.xx != m.yy:
            return
        a["stroke-width"] = valor(num("stroke-width", 1) * abs(m.xx))
        delta += float(a["stroke-width"])
    x0, y0, x1, y1 = b.bounds
    pen = SVGPathPen(None, ntos=valor)
    parse_path(d, TransformPen(pen, m))
    return a, pen.getCommands(), (x0 - delta, y0 - delta, x1 + delta, y1 + delta)


def juntar(g):
    filas = []
    for el in list(g):
        if el.tag == "g":
            juntar(el)
        v = forma(el)
        if not v:
            filas = []
            continue
        tinta, d, b = v
        for destino, a, dados, caixas in reversed(filas):
            if (
                tinta == a
                and len(dados[0]) + len(d) < 24000
                and (a.get("fill") == "none" or all(separados(b, q) for q in caixas))
            ):
                caixas.append(b)
                dados[0] += d
                destino.tag = "path"
                destino.attrib = dict(tinta, d=dados[0])
                g.remove(el)
                break
            if any(not separados(b, q) for q in caixas):
                break
        else:
            filas.append((el, tinta, [d], [b]))
            continue
        if el in g:
            filas.append((el, tinta, [d], [b]))


def separados(b, q):
    return b[0] > q[2] or b[2] < q[0] or b[1] > q[3] or b[3] < q[1]


def reduzir(svg):
    cabeca, corpo = svg.split(">", 1)
    raiz = ET.fromstring("<svg>" + corpo)
    juntar(raiz)
    return cabeca + ">" + ET.tostring(raiz, encoding="unicode")[5:]
