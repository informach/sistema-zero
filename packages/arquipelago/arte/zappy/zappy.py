"""O Zappy, o vagalume guia do Arquipélago Vagalume, feito a partir do desenho oficial do ediSVG.

O desenho (`zappy-desenho.svg`, o Zappy feliz de frente, lido por `desenho.py`) é o molde: cada
forma dele vira uma peça (Blender sem tela, `bpy` do PyPI, o mesmo das peças do quarto).
- cabeça, tórax e bunda: volumes que seguem o contorno exato (cada altura vira uma elipse);
- olhos, sobrancelhas, nariz e boca: pintados por cima da cabeça (projetados de frente);
- braços, pernas e antenas: tubos com a grossura do traço, bolinhas nas pontas;
- asas: as quatro folhas do desenho, soltas nas costas, com a raiz encostada no corpo.

Gera `src/assets/zappy.glb` com duas animações em laço:
- `voar`: asas batendo rápido (4 batidas por segundo) e o corpo subindo e descendo;
- `parado`: o mesmo, mais calmo, para quando o Zappy espera.

Contrato do jogo (`src/personagem/zappy.tsx`): raiz `zappy`, malha `zappy-corpo`, asas
`asa-{frente|tras}-{direita|esquerda}`, faixas `voar` e `parado`, e o material `luz` (a bunda
acesa: o jogo pulsa o `emissiveIntensity` dele e acende mais à noite). No Blender z é para cima e
a FRENTE olha para -Y (o exportador converte para o y para cima do three.js e a frente vira +Z).
Altura ~2 das patinhas às antenas (o jogo reduz).

A conferência roda a cada geração: nenhuma asa entra no corpo em nenhum quadro das duas animações
(fora da raiz, que nasce encostada); se entrar, o script para sem gravar.

Rodar (da pasta do pacote):
  /tmp/claude-0/blender-venv/bin/python arte/zappy/zappy.py            # grava src/assets/zappy.glb
  ZAPPY_OUT=/tmp/z.glb /tmp/claude-0/blender-venv/bin/python arte/zappy/zappy.py
"""
import math
import os
import sys

import bpy
import bmesh
from mathutils import Euler, Vector
from mathutils.bvhtree import BVHTree

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import desenho  # noqa: E402

FONTE = os.path.join(HERE, 'zappy-desenho.svg')
OUT = os.environ.get('ZAPPY_OUT', os.path.join(HERE, '..', '..', 'src', 'assets', 'zappy.glb'))
FPS = 24
LACO = 24
# As asas: tamanho sobre o desenho, a junta (x de cada lado, altura nas costas e o quanto entra
# na pele), a inclinação para trás e a varrida de cada par, e a descida da batida (x a subida).
ESC_ASA = 1.35
JUNTA_X = 0.08
Z_ASA = 0.10
FOLGA_ASA = -0.004
INCL_FRENTE = 70
INCL_TRAS = 55
VARRE_FRENTE = 18
VARRE_TRAS = 40
DESCIDA = 0.6
RAIZ = 0.06  # a raiz da asa (até 6 cm da junta) nasce encostada no corpo

# (cor, rugosidade, emissão, força, alfa)
PALETA = {
    'corpo': ('#373d4c', 0.6, None, 0, 1),
    'torax': ('#2c303a', 0.65, None, 0, 1),
    'olho': ('#fff2db', 0.35, None, 0, 1),
    'pupila': ('#111215', 0.32, None, 0, 1),
    'brilho': ('#ffffff', 0.3, '#ffffff', 0.6, 1),
    'sobrancelha': ('#111215', 0.6, None, 0, 1),
    'nariz': ('#fba418', 0.45, None, 0, 1),
    'boca': ('#7d2b35', 0.6, None, 0, 1),
    'dentes': ('#fbfaf5', 0.4, None, 0, 1),
    'lingua': ('#e95d5b', 0.55, None, 0, 1),
    'antena': ('#16171c', 0.5, None, 0, 1),
    'ponta': ('#fcec61', 0.45, '#fcec61', 0.7, 1),
    'luz': ('#ffa42a', 0.45, '#ff8f1f', 0.55, 1),
    'marca': ('#ffffff', 0.4, '#ffffff', 2.0, 1),
    'asa': ('#e7cfac', 0.55, None, 0, 1),
    'asa-frente': ('#fce5b4', 0.55, None, 0, 1),
}
_MATS = {}

# Do espaço do desenho (500, y para baixo, girado -3 graus em volta de 250,300) para o Blender.
GIRO = math.radians(3)
K = 1 / 190  # ~2 de altura das patinhas às antenas


def srgb(h):
    h = h.lstrip('#')
    return tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))


def endireitar(p):
    dx, dy = p[0] - 250, p[1] - 300
    c, s = math.cos(GIRO), math.sin(GIRO)
    return (250 + c * dx - s * dy, 300 + s * dx + c * dy)


ELEM = desenho.ler(FONTE)
for e in ELEM:
    for s in e['subs']:
        s['pts'] = [endireitar(p) for p in s['pts']]
    if e['clip']:
        e['clip'] = [endireitar(p) for p in e['clip']]

# Onde fica o chão: o pé mais baixo (o centro do traço mais metade da grossura).
_FUNDO = max(p[1] + e['sw'] / 2 for e in ELEM for s in e['subs'] for p in s['pts'])
BAIXO = -0.47  # o mesmo pé do Zappy de antes (a raiz fica no peito)


def XZ(p):
    return ((p[0] - 250) * K, (_FUNDO - p[1]) * K + BAIXO)


def contorno(i):
    return [XZ(p) for p in ELEM[i]['subs'][0]['pts']]


def mat(chave):
    if chave in _MATS:
        return _MATS[chave]
    cor, rug, emis, forca, alfa = PALETA[chave]
    m = bpy.data.materials.new(chave)
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*srgb(cor), 1)
    b.inputs['Roughness'].default_value = rug
    b.inputs['Metallic'].default_value = 0.0
    if emis:
        b.inputs['Emission Color'].default_value = (*srgb(emis), 1)
        b.inputs['Emission Strength'].default_value = forca
    if chave.startswith('asa'):
        m.use_backface_culling = False
    _MATS[chave] = m
    return m


def objeto(nome, bm, material, liso=True):
    me = bpy.data.meshes.new(nome)
    bm.to_mesh(me)
    bm.free()
    o = bpy.data.objects.new(nome, me)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat(material))
    for p in o.data.polygons:
        p.use_smooth = liso
    return o


def largura_em(pts, z):
    """Onde a linha horizontal na altura z corta o contorno: (esquerda, direita)."""
    xs = []
    n = len(pts)
    for i in range(n):
        (x1, z1), (x2, z2) = pts[i], pts[(i + 1) % n]
        if (z1 <= z < z2) or (z2 <= z < z1):
            xs.append(x1 + (z - z1) / (z2 - z1) * (x2 - x1))
    if len(xs) < 2:
        return None
    return min(xs), max(xs)


def volume(nome, material, pts, fundo, yc, seg=48, aneis=32, achatar=0.0):
    """Um volume liso que, visto de frente, tem exatamente o contorno `pts`.

    Cada altura é uma elipse: a largura vem do contorno e a profundidade é `fundo` vezes a largura.
    `achatar` deixa a frente um pouco mais plana (o rosto)."""
    zs = [p[1] for p in pts]
    zmin, zmax = min(zs), max(zs)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=aneis, radius=1)
    eps = (zmax - zmin) * 1e-4
    for v in bm.verts:
        ux, uy, uz = v.co
        z = zmin + (uz + 1) / 2 * (zmax - zmin)
        z = min(max(z, zmin + eps), zmax - eps)
        w = largura_em(pts, z)
        if w is None:
            w = (0, 0)
        xm, hw = (w[0] + w[1]) / 2, (w[1] - w[0]) / 2
        r = math.hypot(ux, uy)
        if r < 1e-9:
            v.co = (xm, yc, z)
            continue
        cx, cy = ux / r, uy / r
        prof = hw * fundo
        if cy < 0 and achatar:
            prof *= 1 - achatar * (-cy) ** 2 * 0.0  # reservado
        v.co = (xm + cx * hw, yc + cy * prof, z)
    return objeto(nome, bm, material)


def poligono_plano(pts, niveis=1):
    """Um polígono plano (x, 0, z) triangulado e bem dividido, pronto para ir sobre uma superfície."""
    bm = bmesh.new()
    vs = [bm.verts.new((x, 0, z)) for x, z in pts]
    f = bm.faces.new(vs)
    bmesh.ops.triangulate(bm, faces=[f], quad_method='BEAUTY', ngon_method='EAR_CLIP')
    bmesh.ops.beautify_fill(bm, faces=bm.faces[:], edges=bm.edges[:])
    for _ in range(niveis):
        bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=1, use_grid_fill=True)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    return bm


def bvh_de(o):
    bm = bmesh.new()
    bm.from_mesh(o.data)
    bm.transform(o.matrix_world)
    arv = BVHTree.FromBMesh(bm)
    bm.free()
    return arv


def sobre(arv, x, z, folga):
    """O ponto da superfície vista de frente em (x, z), puxado `folga` para a frente."""
    hit = arv.ray_cast(Vector((x, -5, z)), Vector((0, 1, 0)))
    if hit[0] is None:
        return None
    return hit[0].y - folga


def pousar(arv, x, z):
    """Onde (x, z) visto de frente cai na superfície: o ponto e a normal (de fora)."""
    hit = arv.ray_cast(Vector((x, -5, z)), Vector((0, 1, 0)))
    if hit[0] is None:
        hit = arv.find_nearest(Vector((x, -0.3, z)))
    loc, nor = hit[0], hit[1].normalized()
    if nor.y > 0:
        nor = -nor
    return loc, nor


def pintar(nome, material, pts, arv, folga, bojo=0.0, bojo_centro=None, bojo_raio=1.0):
    """Pinta o polígono por cima da superfície (a cabeça), colado nela pela normal, com bojo opcional."""
    bm = poligono_plano(pts)
    for v in bm.verts:
        loc, nor = pousar(arv, v.co.x, v.co.z)
        sobe = folga
        if bojo and bojo_centro:
            d = math.hypot(v.co.x - bojo_centro[0], v.co.z - bojo_centro[1]) / bojo_raio
            sobe += bojo * max(0.0, 1 - d * d)
        v.co = loc + nor * sobe
    return objeto(nome, bm, material)


def recortar(sujeito, recorte):
    """Sutherland-Hodgman: a parte do polígono `sujeito` dentro do polígono convexo `recorte`."""
    area = sum(recorte[i][0] * recorte[(i + 1) % len(recorte)][1] - recorte[(i + 1) % len(recorte)][0] * recorte[i][1]
               for i in range(len(recorte)))
    sinal = 1 if area > 0 else -1

    def dentro(p, a, b):
        return sinal * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) >= 0

    def corte(p, q, a, b):
        x1, y1, x2, y2 = p[0], p[1], q[0], q[1]
        x3, y3, x4, y4 = a[0], a[1], b[0], b[1]
        den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4)
        t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den
        return (x1 + t * (x2 - x1), y1 + t * (y2 - y1))

    saida = sujeito
    for i in range(len(recorte)):
        a, b = recorte[i], recorte[(i + 1) % len(recorte)]
        entrada, saida = saida, []
        if not entrada:
            break
        s = entrada[-1]
        for e in entrada:
            if dentro(e, a, b):
                if not dentro(s, a, b):
                    saida.append(corte(s, e, a, b))
                saida.append(e)
            elif dentro(s, a, b):
                saida.append(corte(s, e, a, b))
            s = e
    return saida


def tubo(nome, material, pontos, raio, ponta_redonda=True):
    """Um tubo liso pelos pontos 3D (braços, pernas, antenas), com as pontas fechadas."""
    curva = bpy.data.curves.new(nome, 'CURVE')
    curva.dimensions = '3D'
    curva.resolution_u = 3
    curva.bevel_depth = raio
    curva.bevel_resolution = 2
    curva.use_fill_caps = True
    s = curva.splines.new('POLY')
    s.points.add(len(pontos) - 1)
    for sp, p in zip(s.points, pontos):
        sp.co = (*p, 1)
    o = bpy.data.objects.new(nome, curva)
    bpy.context.collection.objects.link(o)
    o.data.materials.append(mat(material))
    bpy.context.view_layer.objects.active = o
    bpy.ops.object.select_all(action='DESELECT')
    o.select_set(True)
    bpy.ops.object.convert(target='MESH')
    o = bpy.context.active_object
    for p in o.data.polygons:
        p.use_smooth = True
    pecas = [o]
    if ponta_redonda:
        for i, p in enumerate((pontos[0], pontos[-1])):
            pecas.append(esfera(f'{nome}-ponta{i}', material, raio, p))
    return pecas


def esfera(nome, material, raio, pos, seg=10, aneis=7):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=aneis, radius=raio)
    bmesh.ops.translate(bm, verts=bm.verts, vec=Vector(pos))
    return objeto(nome, bm, material)


def amostrar(pts, n):
    """n pontos igualmente espaçados ao longo da linha."""
    comp = [0.0]
    for a, b in zip(pts, pts[1:]):
        comp.append(comp[-1] + math.dist(a, b))
    total = comp[-1]
    out = []
    j = 0
    for k in range(n):
        alvo = total * k / (n - 1)
        while j < len(comp) - 2 and comp[j + 1] < alvo:
            j += 1
        seg = comp[j + 1] - comp[j] or 1
        t = (alvo - comp[j]) / seg
        a, b = pts[j], pts[j + 1]
        out.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
    return out


def traco(i, n=8):
    """A linha do traço i no Blender (x, z) e o raio do tubo."""
    pts = amostrar(contorno(i), n)
    return pts, ELEM[i]['sw'] / 2 * K


def centro(i):
    pts = contorno(i)
    return (sum(p[0] for p in pts) / len(pts), sum(p[1] for p in pts) / len(pts))


def juntar(objs, nome):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    o = bpy.context.active_object
    o.name = nome
    o.data.name = nome
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    return o


def construir():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    _MATS.clear()
    sc = bpy.context.scene
    sc.render.fps = FPS
    pecas = []

    # Os volumes. A cabeça na frente de tudo; o tórax na frente do alto da bunda.
    cabeca = volume('cabeca', 'corpo', contorno(18), 0.86, 0.0, 44, 28)
    pecas.append(cabeca)
    bunda = volume('bunda', 'luz', contorno(6), 0.86, 0.05, 32, 20)
    pecas.append(bunda)
    torax = volume('torax', 'torax', contorno(17), 0.9, 0.0, 32, 18)
    pecas.append(torax)

    # O rosto, pintado na cabeça de frente.
    arv = bvh_de(cabeca)
    olhos = {20: (23, 24), 25: (26, 27)}
    for branco, (pupila, brilho) in olhos.items():
        cb = centro(branco)
        raio = max(math.dist(cb, p) for p in contorno(branco))
        pecas.append(pintar(f'olho{branco}', 'olho', contorno(branco), arv, 0.006, 0.035, cb, raio))
        recorte = contorno(branco)
        pp = recortar(contorno(pupila), recorte)
        pecas.append(pintar(f'pupila{pupila}', 'pupila', pp, arv, 0.012, 0.035, cb, raio))
        pecas.append(pintar(f'brilho{brilho}', 'brilho', recortar(contorno(brilho), recorte), arv, 0.018, 0.035, cb, raio))
    for i in (19, 22):
        pecas.append(pintar(f'sobrancelha{i}', 'sobrancelha', contorno(i), arv, 0.006))
    pecas.append(pintar('nariz', 'nariz', contorno(21), arv, 0.008, 0.012, centro(21), 0.04))
    pecas.append(pintar('boca', 'boca', contorno(32), arv, 0.006))
    pecas.append(pintar('dentes', 'dentes', contorno(33), arv, 0.011))
    pecas.append(pintar('lingua', 'lingua', contorno(34), arv, 0.011))

    # A marca Z na bunda: um tubo fino colado na frente dela.
    arv_bunda = bvh_de(bunda)
    zpts, zr = traco(7, 24)
    z3 = []
    for x, z in zpts:
        y = sobre(arv_bunda, x, z, 0.004)
        z3.append((x, y if y is not None else -0.1, z))
    pecas += tubo('marca', 'marca', z3, 0.011)

    # Antenas: do alto da cabeça para cima, a ponta um pouco para trás; bolinhas acesas.
    for linha, bola in ((28, 29), (30, 31)):
        pts, r = traco(linha, 10)
        base = min(pts, key=lambda p: p[1])
        pts = sorted(pts, key=lambda p: p[1])  # de baixo para cima
        n = len(pts)
        p3 = [(x, 0.02 + 0.06 * k / (n - 1), z) for k, (x, z) in enumerate(pts)]
        pecas += tubo(f'antena{linha}', 'antena', p3, r * 1.2)
        cx, cz = centro(bola)
        pecas.append(esfera(f'ponta{bola}', 'ponta', ELEM[bola]['sw'] / 2 * K, (cx, p3[-1][1], cz), 14, 10))

    # Braços e pernas: a manga e a coxa (cor do tórax) e o resto (cor do corpo), mãos e pés redondos.
    def membro(fino, grosso, ponta, y0, y1, nome):
        pts, r = traco(fino, 7)
        # do corpo para a ponta
        cp = centro(ponta)
        if math.dist(pts[0], cp) < math.dist(pts[-1], cp):
            pts = pts[::-1]
        n = len(pts)
        p3 = [(x, y0 + (y1 - y0) * k / (n - 1), z) for k, (x, z) in enumerate(pts)]
        out = tubo(nome, 'corpo', p3, r, ponta_redonda=False)
        out.append(esfera(f'{nome}-mao', 'corpo', ELEM[ponta]['sw'] / 2 * K * 1.05, p3[-1]))
        gp, gr = traco(grosso, 4)
        if math.dist(gp[0], p3[0][::2]) > math.dist(gp[-1], p3[0][::2]):
            gp = gp[::-1]
        g3 = []
        for x, z in gp:
            # a mesma profundidade do braço naquele ponto
            k = min(range(n), key=lambda j: math.dist((x, z), (p3[j][0], p3[j][2])))
            g3.append((x, p3[k][1], z))
        out += tubo(f'{nome}-manga', 'torax', g3, gr)
        return out

    pecas += membro(8, 9, 10, 0.0, -0.16, 'braco-d')
    pecas += membro(35, 37, 36, 0.0, -0.16, 'braco-e')
    pecas += membro(11, 12, 13, -0.02, -0.12, 'perna-d')
    pecas += membro(14, 15, 16, -0.02, -0.12, 'perna-e')

    corpo = juntar(pecas, 'zappy-corpo')

    raiz = bpy.data.objects.new('zappy', None)
    sc.collection.objects.link(raiz)
    corpo.parent = raiz

    # Asas: as quatro folhas do desenho, soltas nas costas (como no Zappy antigo). A folha fica no
    # plano local XY (x para fora, y a largura dela), com o pivô na junta; a inclinação em X a
    # levanta para trás e o giro em Y do `animar` bate de verdade (a ponta sobe e desce).
    arv_corpo = bvh_de(corpo)
    asas = {}
    for i, par, nome_lado in ((0, 'tras', 'direita'), (2, 'tras', 'esquerda'),
                              (1, 'frente', 'direita'), (3, 'frente', 'esquerda')):
        pts = contorno(i)
        lado = 1 if centro(i)[0] > 0 else -1
        junta = min(pts, key=lambda p: p[0] * lado)
        rel = [((x - junta[0]) * lado * ESC_ASA, (z - junta[1]) * ESC_ASA) for x, z in pts]
        bm = poligono_plano([(x * lado, y) for x, y in rel], 0)
        a = objeto(f'asa-{par}-{nome_lado}', bm, 'asa' if par == 'tras' else 'asa-frente')
        z = Z_ASA - (0.07 if par == 'tras' else 0.0)
        x = JUNTA_X * lado
        hit = arv_corpo.ray_cast(Vector((x, 5, z)), Vector((0, -1, 0)))
        nor = hit[1].normalized()
        if nor.y < 0:
            nor = -nor
        # a junta na pele das costas, só um tiquinho para dentro: a asa nasce encostada
        a.location = hit[0] + nor * FOLGA_ASA
        incl = INCL_FRENTE if par == 'frente' else INCL_TRAS
        varre = VARRE_FRENTE if par == 'frente' else VARRE_TRAS
        a.rotation_euler = Euler((math.radians(incl), 0, math.radians(varre * lado)))
        a.parent = raiz
        asas[(par, lado)] = a
    return raiz, corpo, asas


def chave(o, quadro, **props):
    for nome, valor in props.items():
        setattr(o, nome, valor)
        o.keyframe_insert(data_path=nome, frame=quadro)


def animar(nome, raiz, asas, batidas, abertura, subida):
    passo = LACO / (batidas * 2)
    for (par, lado), a in asas.items():
        base = a.rotation_euler.copy()
        amp = abertura * (1 if par == 'frente' else 0.8)
        atraso = 0 if par == 'frente' else passo * 0.35
        for i in range(batidas * 2 + 1):
            q = i * passo
            cima = i % 2 == 0
            ang = math.radians(-(amp if cima else -amp * DESCIDA) * lado)
            r = base.copy()
            r.y = ang
            chave(a, min(LACO, q + atraso) if i < batidas * 2 else LACO, rotation_euler=r)
        _empurrar(a, nome)
        a.rotation_euler = base
    for i in range(5):
        q = i * LACO / 4
        z = subida * math.sin(i * math.pi / 2)
        inc = math.radians(4 * math.sin(i * math.pi / 2 + math.pi / 2))
        chave(raiz, q, location=Vector((0, 0, z)), rotation_euler=Euler((inc, 0, 0)))
    _empurrar(raiz, nome)
    raiz.location = (0, 0, 0)
    raiz.rotation_euler = (0, 0, 0)


def _empurrar(o, nome):
    ad = o.animation_data
    acao = ad.action
    acao.name = f'{nome}-{o.name}'
    for fc in _fcurves(acao):
        for k in fc.keyframe_points:
            k.interpolation = 'SINE' if 'rotation' in fc.data_path else 'BEZIER'
    faixa = ad.nla_tracks.new()
    faixa.name = nome
    faixa.strips.new(nome, 0, acao)
    ad.action = None


def _fcurves(acao):
    if hasattr(acao, 'fcurves') and len(getattr(acao, 'fcurves', [])) > 0:
        return list(acao.fcurves)
    curvas = []
    for camada in getattr(acao, 'layers', []):
        for faixa in camada.strips:
            for cb in faixa.channelbags:
                curvas.extend(cb.fcurves)
    return curvas


def conferir(corpo, asas):
    """Quantos vértices de asa ficam dentro do corpo (ou a menos de 1 cm), por animação."""
    sc = bpy.context.scene
    dg = bpy.context.evaluated_depsgraph_get()
    arv = bvh_de(corpo)
    objs = [corpo.parent] + list(asas.values())
    res = {}
    for nome in ('voar', 'parado'):
        for o in objs:
            for t in o.animation_data.nla_tracks:
                t.mute = t.name != nome
        pior = 1e9
        dentro = 0
        for q in range(0, LACO + 1):
            sc.frame_set(q)
            dg = bpy.context.evaluated_depsgraph_get()
            mc = corpo.evaluated_get(dg).matrix_world
            inv = mc.inverted()
            for a in asas.values():
                ae = a.evaluated_get(dg)
                for v in ae.data.vertices:
                    if v.co.length < RAIZ:
                        continue
                    p = inv @ (ae.matrix_world @ v.co)
                    loc, nor, _, d = arv.find_nearest(p)
                    if loc is None:
                        continue
                    lado_fora = (p - loc).dot(nor) > 0
                    dist = d if lado_fora else -d
                    pior = min(pior, dist)
                    if dist < 0.01:
                        dentro += 1
        res[nome] = (round(pior, 3), dentro)
    # a raiz encosta: a junta de cada asa fica a menos de 1 cm da superfície
    raiz = {}
    for a in asas.values():
        loc, _, _, d = arv.find_nearest(corpo.matrix_world.inverted() @ a.matrix_world.translation)
        raiz[a.name] = round(d, 3)
    print('raiz das asas (distância ao corpo):', raiz)
    for o in objs:
        for t in o.animation_data.nla_tracks:
            t.mute = False
    sc.frame_set(0)
    print('conferência das asas (menor distância, vértices a menos de 1 cm):', res)
    if any(pior < 0 for pior, _ in res.values()):
        sys.exit('zappy: uma asa entra no corpo; nada foi gravado')
    return res


def exportar(caminho):
    os.makedirs(os.path.dirname(os.path.abspath(caminho)), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=caminho,
        export_format='GLB',
        export_animations=True,
        export_animation_mode='NLA_TRACKS',
        export_apply=True,
        export_yup=True,
        export_texcoords=False,
        export_normals=True,
        export_draco_mesh_compression_enable=False,
    )


def main():
    raiz, corpo, asas = construir()
    animar('voar', raiz, asas, batidas=4, abertura=40, subida=0.05)
    animar('parado', raiz, asas, batidas=2, abertura=25, subida=0.08)
    conferir(corpo, asas)
    bpy.context.scene.frame_start = 0
    bpy.context.scene.frame_end = LACO
    tris = sum(len(p.vertices) - 2 for o in bpy.data.objects if o.type == 'MESH' for p in o.data.polygons)
    print(f'zappy: {tris} triângulos')
    exportar(OUT)
    print(f'zappy: gravado em {os.path.abspath(OUT)}')


if __name__ == '__main__':
    main()
