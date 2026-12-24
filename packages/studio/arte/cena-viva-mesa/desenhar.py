"""Desenha em vetor, com cores chapadas, um personagem da mesa no ângulo da mesa (para os vídeos flat 2D).

  python desenhar.py <pasta> gato:parado:0:gato gato:andar:4:gato-anda-1 gato:parado:0:gato-feliz:feliz

Cada item é nome:clipe:quadro:arquivo[:cara][:2]. O desenho sai do próprio modelo (`glb/<nome>.glb`): as
faces à vista viram manchas de três tons por material (luz, cor e sombra) e cada mancha vira uma curva.
Quem usa: `scripts/cursos/estudio/arte_mesa_3d.py`. LADO é o quadro em unidades de casa, PX é o tamanho de
uma casa no desenho e PE é o ponto do chão embaixo do personagem.
"""
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Matrix, Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
PX, LADO = 150, 1.6
PE = (120, 188)
FINO = 5                     # pontos por unidade do desenho na hora de recortar as manchas
SEM_SOMBRA = ('tinta', 'brilho', 'lingua', 'gota')
LUZ = Vector((-0.5, -0.45, 1)).normalized()
ELEVACAO, VIRADO = math.radians(30), 0.6


def srgb(c):
    return c * 12.92 if c <= 0.0031308 else 1.055 * c ** (1 / 2.4) - 0.055


def hexa(rgb):
    return '#' + ''.join(f'{max(0, min(255, round(v * 255))):02x}' for v in rgb)


def tons(rgb):
    """Cor de luz, cor e cor de sombra. A sombra esfria um pouco, como na mesa."""
    r, g, b = rgb
    return (hexa([v + (1 - v) * 0.2 for v in rgb]), hexa(rgb), hexa([r * 0.87, g * 0.83, b * 0.84]))


def triangulos(nome, clipe, quadro, cara, segundo):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.fps = 24
    bpy.ops.import_scene.gltf(filepath=os.path.join(AQUI, 'glb', f'{nome}.glb'))
    objs = list(bpy.data.objects)
    for o in objs:
        if o.type == 'ARMATURE':
            acao = next(a for a in bpy.data.actions if a.name.startswith(clipe))
            for f in list(o.animation_data.nla_tracks):
                o.animation_data.nla_tracks.remove(f)
            o.animation_data.action = None
            o.animation_data.nla_tracks.new().strips.new('c', -quadro, acao)
    sc.frame_set(0)
    outra = any(o.name.startswith('cara-outra') for o in objs)
    rosto = cara or ('outra' if segundo and outra else 'normal')
    dep = bpy.context.evaluated_depsgraph_get()
    gira = Matrix.Rotation(VIRADO, 4, 'Z')
    olho = Vector((0, -math.cos(ELEVACAO), math.sin(ELEVACAO)))
    cima = Vector((0, math.sin(ELEVACAO), math.cos(ELEVACAO)))
    saida = []
    for o in objs:
        if o.type != 'MESH' or o.name.startswith('Icosphere'):
            continue
        if o.name.startswith('pose') and not o.name.startswith('pose2' if segundo else 'pose1'):
            continue
        if o.name.startswith('cara-') and not o.name.startswith(f'cara-{rosto}-'):
            continue
        av = o.evaluated_get(dep)
        me = av.to_mesh()
        me.calc_loop_triangles()
        mw = gira @ av.matrix_world
        n3 = mw.to_3x3().inverted().transposed()
        for tri in me.loop_triangles:
            mat = me.materials[tri.material_index]
            pts, luz = [], []
            for v, lo in zip(tri.vertices, tri.loops):
                w = mw @ me.vertices[v].co
                nn = (n3 @ me.corner_normals[lo].vector).normalized()
                pts.append((PE[0] + w.x * PX, PE[1] - w.dot(cima) * PX, w.dot(olho)))
                luz.append(nn.dot(LUZ))
            saida.append((mat.name.split('.')[0], pts, luz))
    cores = {m.name.split('.')[0]: tuple(srgb(c) for c in next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
                                         .inputs['Base Color'].default_value[:3]) for m in bpy.data.materials if m.node_tree}
    return saida, cores


def recortar(tris):
    """Um z-buffer pequeno: em cada ponto, o material à vista e a luz dele."""
    n = round(PX * LADO * FINO)
    fundo = np.full((n, n), -1e9)
    qual = np.full((n, n), -1, int)
    luz = np.zeros((n, n))
    nomes = sorted({t[0] for t in tris})
    for mat, pts, ls in tris:
        (x0, y0, z0), (x1, y1, z1), (x2, y2, z2) = [(p[0] * FINO, p[1] * FINO, p[2]) for p in pts]
        area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(area) < 1e-9:
            continue
        a, b = max(0, int(min(x0, x1, x2))), min(n - 1, int(max(x0, x1, x2)) + 1)
        c, d = max(0, int(min(y0, y1, y2))), min(n - 1, int(max(y0, y1, y2)) + 1)
        if a > b or c > d:
            continue
        gx, gy = np.meshgrid(np.arange(a, b + 1) + .5, np.arange(c, d + 1) + .5)
        u = ((x1 - gx) * (y2 - gy) - (x2 - gx) * (y1 - gy)) / area
        v = ((x2 - gx) * (y0 - gy) - (x0 - gx) * (y2 - gy)) / area
        w = 1 - u - v
        dentro = (u >= -1e-6) & (v >= -1e-6) & (w >= -1e-6)
        z = u * z0 + v * z1 + w * z2
        corte = (slice(c, d + 1), slice(a, b + 1))
        vence = dentro & (z > fundo[corte])
        fundo[corte] = np.where(vence, z, fundo[corte])
        qual[corte] = np.where(vence, nomes.index(mat), qual[corte])
        luz[corte] = np.where(vence, u * ls[0] + v * ls[1] + w * ls[2], luz[corte])
    return nomes, qual, luz


def borrar(m, raio):
    k = np.exp(-np.arange(-2 * raio, 2 * raio + 1) ** 2 / (2 * (raio / 1.5) ** 2))
    k /= k.sum()
    for eixo in (0, 1):
        m = np.apply_along_axis(lambda v: np.convolve(v, k, 'same'), eixo, m)
    return m


def voltas(mascara):
    """As beiradas de uma mancha, em voltas fechadas pelos cantos dos pontos."""
    m = np.pad(mascara, 1)
    liga = {}
    ys, xs = np.nonzero(m)
    for y, x in zip(ys, xs):
        if not m[y - 1, x]:
            liga.setdefault((x, y), []).append((x + 1, y))
        if not m[y, x + 1]:
            liga.setdefault((x + 1, y), []).append((x + 1, y + 1))
        if not m[y + 1, x]:
            liga.setdefault((x + 1, y + 1), []).append((x, y + 1))
        if not m[y, x - 1]:
            liga.setdefault((x, y + 1), []).append((x, y))
    while liga:
        ini = p = next(iter(liga))
        volta = []
        while True:
            volta.append(p)
            q = liga[p].pop()
            if not liga[p]:
                del liga[p]
            p = q
            if p == ini:
                break
        yield np.array(volta, float) - 1


def curva(volta, macio, folga):
    """Alisa a volta, tira os pontos que não mudam o desenho e escreve em curvas."""
    n = len(volta)
    if n < 10:
        return ''
    r = min(macio, max(1, n // 14))
    k = np.exp(-np.arange(-2 * r, 2 * r + 1) ** 2 / (2 * r ** 2))
    k /= k.sum()
    p = sum(w * np.roll(volta, -i, 0) for i, w in zip(range(-2 * r, 2 * r + 1), k)) / FINO

    def reduz(a, b):
        if b - a < 2:
            return []
        base, seg = p[a], p[b % n] - p[a]
        cv = np.arange(a + 1, b)
        d = p[cv] - base
        t = np.hypot(*seg)
        dist = np.abs(d[:, 0] * seg[1] - d[:, 1] * seg[0]) / t if t > 1e-6 else np.hypot(d[:, 0], d[:, 1])
        i = int(dist.argmax())
        if dist[i] <= folga:
            return []
        return reduz(a, a + 1 + i) + [a + 1 + i] + reduz(a + 1 + i, b)
    longe = int(np.hypot(*(p - p[0]).T).argmax())
    ids = [0, *reduz(0, longe), longe, *reduz(longe, n)]
    q = p[ids]
    if len(q) < 3:
        return ''
    f = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.').replace('-0.', '-.') or '0'
    par = lambda v: f'{f(v[0])} {f(v[1])}'
    d = 'M' + par(q[0])
    m = len(q)
    for i in range(m):
        a, b, c, e = q[i - 1], q[i], q[(i + 1) % m], q[(i + 2) % m]
        passo = np.hypot(*(c - b))
        t1, t2 = c - a, e - b
        t1 = t1 / max(np.hypot(*t1), 1e-6) * passo / 3
        t2 = t2 / max(np.hypot(*t2), 1e-6) * passo / 3
        d += f'C{par(b + t1)} {par(c - t2)} {par(c)}'
    return d + 'Z'


def caminho(mascara, macio=5, folga=.22, minimo=2.5):
    d = ''
    for v in voltas(mascara):
        area = abs(np.sum(v[:, 0] * np.roll(v[:, 1], -1) - v[:, 1] * np.roll(v[:, 0], -1))) / 2 / FINO ** 2
        if area >= minimo:
            d += curva(v, macio, folga)
    return d


def desenho(nome, clipe, quadro, cara=None, segundo=False):
    tris, cores = triangulos(nome, clipe, quadro, cara, segundo)
    nomes, qual, luz = recortar(tris)
    s = ''

    def mancha(m, cor, **k):
        nonlocal s
        d = caminho(m, **k)
        if d:
            s += f'<path d="{d}" fill="{cor}" stroke="{cor}" stroke-width=".7"/>'
    ordem = sorted(range(len(nomes)), key=lambda i: (nomes[i] in SEM_SOMBRA, SEM_SOMBRA.index(nomes[i]) if nomes[i] in
                                                     SEM_SOMBRA else -int((qual == i).sum())))
    detalhes = np.isin(qual, [i for i, x in enumerate(nomes) if x in SEM_SOMBRA])
    primeiro = True
    for i in ordem:
        m = qual == i
        if not m.any():
            continue
        clara, cor, escura = tons(cores[nomes[i]])
        if nomes[i] in SEM_SOMBRA:
            # O brilho e a língua ficam por cima da tinta, sem buraco embaixo.
            mancha(m | (np.isin(qual, [j for j in range(len(nomes)) if nomes[j] in ('brilho', 'lingua')]) if nomes[i] == 'tinta'
                        else False), cor, macio=3, folga=.12, minimo=.8)
            continue
        # O rosto é tapado: a cor passa por baixo dele, e a mancha maior também fecha as frestas.
        inteira = m | detalhes if primeiro else m
        primeiro = False
        mancha(inteira, cor)
        l = borrar(np.where(m, luz, 0), 6) / np.maximum(borrar(m.astype(float), 6), 1e-3)
        grande = m.sum() > 900 * FINO ** 2 / 25
        if grande:
            mancha((m | detalhes) & inteira & (l < .16) & (qual >= 0), escura, minimo=6)
            mancha(m & (l > .93), clara, minimo=14)
    w = round(PX * LADO)
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{w}" viewBox="0 0 {w} {w}">{s}</svg>\n'


if __name__ == '__main__':
    pasta, itens = sys.argv[1], sys.argv[2:]
    os.makedirs(pasta, exist_ok=True)
    for item in itens:
        nome, clipe, quadro, arquivo, *resto = item.split(':')
        segundo = '2' in resto
        cara = next((r for r in resto if r != '2'), None)
        texto = desenho(nome, clipe, int(quadro), cara, segundo)
        with open(os.path.join(pasta, arquivo + '.svg'), 'w', encoding='utf-8', newline='\n') as f:
            f.write(texto)
        print(arquivo, texto.count('<path'), 'manchas', len(texto), 'letras')
