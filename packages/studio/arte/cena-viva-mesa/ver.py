"""Prévia no ângulo da mesa 3D (câmera de cima, 30 graus, e o personagem virado para a direita):

  python ver.py saida.png gato:parado:0 gato:andar:4 estrela:parado:0:2    # nome:clipe:quadro[:1|2|feliz|triste|bravo|surpreso]

FUNDO="#cor" ou FUNDO=nada (transparente, para desenhar por cima). LARG=pixels por personagem.
"""
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector

AQUI = os.path.dirname(os.path.abspath(__file__))
saida, itens = sys.argv[1], sys.argv[2:]
LARG = int(os.environ.get('LARG') or 420)
PASSO = 1.25


def cor(h):
    h = h.lstrip('#')
    return tuple((int(h[i:i + 2], 16) / 255) ** 2.2 for i in (0, 2, 4))


bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.fps = 24
for i, item in enumerate(itens):
    nome, clipe, q, *resto = item.split(':')
    desenho = resto[0] if resto else '1'
    # 1 e 2 são os dois desenhos; um nome é a escolha do bloco Cara.
    cara = desenho if desenho not in ('1', '2') else 'normal'
    desenho = '2' if desenho == '2' else '1'
    antes, acoes = set(bpy.data.objects), set(bpy.data.actions)
    bpy.ops.import_scene.gltf(filepath=os.path.join(AQUI, 'glb', f'{nome}.glb'))
    novos = [o for o in bpy.data.objects if o not in antes]
    sup = bpy.data.objects.new('sup', None)
    sc.collection.objects.link(sup)
    for o in novos:
        if o.name.startswith('Icosphere'):
            o.hide_render = True
        if o.name.startswith('pose') and not o.name.startswith('pose' + desenho):
            o.hide_render = True
        if o.name.startswith('cara-'):
            tem_outra = any(q.name.startswith('cara-outra') for q in novos)
            o.hide_render = not o.name.startswith('cara-' + ('outra' if desenho == '2' and tem_outra else cara) + '-')
        if o.parent is None:
            o.parent = sup
        if o.type == 'ARMATURE':
            ac = next(a for a in bpy.data.actions if a not in acoes and a.name.startswith(clipe))
            for f in list(o.animation_data.nla_tracks):
                o.animation_data.nla_tracks.remove(f)
            o.animation_data.action = None
            o.animation_data.nla_tracks.new().strips.new('c', -int(q), ac)
    sup.location = (i * PASSO, 0, 0)
    # Na mesa o personagem fica 0,6 rad virado para a direita de quem olha.
    sup.rotation_euler.z = 0.6
sc.frame_set(0)
n = len(itens)
sc.render.engine = 'CYCLES'
sc.cycles.device = 'CPU'
sc.cycles.samples = 24
sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = LARG * n, LARG
sc.view_settings.view_transform = 'Standard'
fundo = os.environ.get('FUNDO') or '#a5d8b0'
sc.render.film_transparent = fundo == 'nada'
w = bpy.data.worlds.new('w')
sc.world = w
bg = w.node_tree.nodes['Background']
bg.inputs[0].default_value = (*(cor(fundo) if fundo != 'nada' else (1, 1, 1)), 1)
# Só a câmera vê o fundo; a luz do ambiente é branca, como a da mesa.
lp = w.node_tree.nodes.new('ShaderNodeLightPath')
amb = w.node_tree.nodes.new('ShaderNodeBackground')
amb.inputs[1].default_value = 0.62
mix = w.node_tree.nodes.new('ShaderNodeMixShader')
L = w.node_tree.links
L.new(lp.outputs['Is Camera Ray'], mix.inputs[0])
L.new(amb.outputs[0], mix.inputs[1])
L.new(bg.outputs[0], mix.inputs[2])
L.new(mix.outputs[0], w.node_tree.nodes['World Output'].inputs[0])
sol = bpy.data.objects.new('sol', bpy.data.lights.new('sol', 'SUN'))
sc.collection.objects.link(sol)
sol.data.energy = 1.6
sol.data.angle = 0.3
# O sol da mesa vem de (-4, 10, 6) com a câmera em 45 graus: de cima, um pouco da frente e da esquerda.
sol.rotation_euler = Vector((0.55, 0.35, -1)).to_track_quat('-Z', 'Y').to_euler()
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
sc.collection.objects.link(cam)
sc.camera = cam
cam.data.type = 'ORTHO'
cam.data.ortho_scale = PASSO * n
e = math.radians(30)
alvo = Vector(((n - 1) * PASSO / 2, 0, 0.46))
cam.location = alvo + Vector((0, -math.cos(e), math.sin(e))) * 10
cam.rotation_euler = (math.radians(60), 0, 0)
sc.render.image_settings.color_mode = 'RGBA'
sc.render.filepath = os.path.abspath(saida)
bpy.ops.render.render(write_still=True)
