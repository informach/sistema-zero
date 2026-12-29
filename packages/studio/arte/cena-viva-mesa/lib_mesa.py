"""Ajudantes dos personagens prontos da mesa 3D da Cena Viva (Blender sem tela, `bpy` do PyPI).

Usa as formas, o esqueleto e a exportação dos bichos do Arquipélago (`arte/bichos/lib_bichos.py`:
z para cima, a FRENTE olha para -Y, o lado esquerdo fica em +X) e acrescenta o que a mesa pede:

- `cara-<nome>-*`: o rosto de cada momento. `normal` é o de sempre, `outra` é o do segundo desenho
  (o gato pisca) e `feliz`, `triste`, `bravo` e `surpreso` são as escolhas do bloco Cara (pedido
  dela, 23/12/2026: "desenhar por cima das carinhas"). A mesa mostra uma e esconde as outras;
- `pose1-*` e `pose2-*`: as peças que só aparecem num dos dois desenhos do bloco "trocar desenho"
  (o gato pisca, a estrela gira). A mesa liga e desliga essas malhas pelo nome;
- a escala do osso `raiz` nos clipes, para amassar e esticar no pulo;
- os três clipes da mesa: `parado`, `andar` (um passo por volta) e `pular` (uma vez só; quem sobe e
  desce o personagem é o palco, o clipe só faz a pose).
"""
import math
import os
import sys

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.normpath(os.path.join(AQUI, '..', '..', '..', 'arquipelago', 'arte', 'bichos')))
from lib_bichos import TAU, Bicho, _prender, cos, fcurves, juntar, sen, suave  # noqa: E402,F401
import bmesh  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402

SAIDA = os.path.join(AQUI, 'glb')
CLIPES = ('parado', 'andar', 'pular')
CARAS = ('normal', 'outra', 'feliz', 'triste', 'bravo', 'surpreso')
TINTA = {
    'tinta': ('#0f1a33', 0.35),
    'brilho': ('#ffffff', 0.3, '#ffffff', 0.3),
    'lingua': ('#ff7a8a', 0.6),
    'gota': ('#5cc8ff', 0.25),
}


class Boneco(Bicho):
    def __init__(self, pid, paleta, alvo=9000):
        super().__init__(pid, {**TINTA, **paleta}, alvo=alvo)
        self.das_poses = {}

    def so_na_pose(self, n, objs):
        for o in objs if isinstance(objs, (list, tuple)) else [objs]:
            self.das_poses[o.name] = n
        return objs

    def cara(self, nome, objs):
        for o in objs:
            self.das_poses[o.name] = nome

    def mancha(self, osso, m, alvo, contorno, sai=0.006):
        """Forma chapada pintada por cima de uma superfície: `contorno` = [(x, z)] visto de frente."""
        cx = sum(x for x, _ in contorno) / len(contorno)
        cz = sum(z for _, z in contorno) / len(contorno)
        bm = bmesh.new()

        def no(x, z):
            ponto, normal = self.superficie(alvo, x, z)
            return bm.verts.new(ponto + normal * sai)
        aneis = [[no(cx + (x - cx) * s, cz + (z - cz) * s) for x, z in contorno] for s in (1, 0.66, 0.33)]
        meio = no(cx, cz)
        n = len(contorno)
        for k in range(n):
            j = (k + 1) % n
            for a, b in zip(aneis, aneis[1:]):
                bm.faces.new((a[k], a[j], b[j], b[k]))
            bm.faces.new((aneis[-1][k], aneis[-1][j], meio))
        bm.normal_update()
        if sum(f.normal.y for f in bm.faces) > 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces)
        return self._objeto(bm, osso, m)

    def olho_aberto(self, osso, alvo, x, z, raio, m='tinta'):
        """Bolinha escura com um brilho, encostada na superfície."""
        rx, rz = raio
        ponto, normal = self.superficie(alvo, x, z)
        rot = normal_em_graus(normal)
        lado = Vector((-0.32 * rx, 0, 0.36 * rz))
        lado -= normal * lado.dot(normal)
        return [self.esfera(osso, m, ponto, (rx, rx * 0.4, rz), rot=rot, seg=14, aneis=8),
                self.esfera(osso, 'brilho', ponto + normal * rx * 0.33 + lado, (rx * 0.3, rx * 0.12, rx * 0.3),
                            rot=rot, seg=8, aneis=5)]

    def rosto(self, osso, alvo, z, dx, raio, boca, largura, sorri=True, com_boca=True, pisca=False, traco=0.0135,
              olhos=None, sem_normal=False, testa=1.0):
        """Os rostos do personagem. `z` e `dx`: altura e meia distância dos olhos; `boca` e `largura`:
        altura e meia largura da boca. `olhos` = superfície dos olhos, quando não é a da boca (sapo).
        `testa` encolhe as sobrancelhas de quem tem pouco lugar em cima dos olhos."""
        rx, rz = raio
        olhos = olhos or alvo

        def par(f):
            return [o for s in (1, -1) for o in f(s)]

        def abertos(k=1.0):
            return par(lambda s: self.olho_aberto(osso, olhos, dx * s, z, (rx * k, rz * k)))

        def arco(x, zz, w, alto, grosso=traco, onde=alvo):
            """`alto` > 0: ponta para cima (olho sorrindo); < 0: sorriso."""
            return self.linha(osso, 'tinta', onde, [(x + w * k / 4, zz + alto * (1 - (k / 4) ** 2)) for k in
                                                    range(-4, 5)], grosso)

        def sobrancelha(s, dentro, fora):
            w = rx * 1.15 * testa
            dentro, fora = dentro * testa, fora * testa
            return [self.linha(osso, 'tinta', olhos, [(dx * s - s * w, z + dentro), (dx * s, z + (dentro + fora) / 2),
                                                      (dx * s + s * w, z + fora)], traco * 1.15)]
        sorriso = [arco(0, boca, largura, -largura * 0.52)] if sorri else []
        if not sem_normal:
            self.cara('normal', abertos() + sorriso)
        if pisca:
            outra = [arco(0, boca, largura, -largura * 0.52)] if sorri else []
            self.cara('outra', par(lambda s: [arco(dx * s, z, rx * 1.1, -rz * 0.22, onde=olhos)]) + outra)
        # Feliz: olhos sorrindo e a boca aberta com a língua.
        feliz = par(lambda s: [arco(dx * s, z - rz * 0.35, rx * 1.15, rz * 0.95, traco * 1.15, olhos)])
        if com_boca:
            w = largura * 1.25
            meia = [(w * math.cos(a), boca + largura * 0.25 + w * 1.15 * math.sin(a)) for a in
                    (math.pi + math.pi * k / 12 for k in range(13))]
            meia += [(w * (1 - k / 4), boca + largura * 0.25) for k in range(1, 8)]
            feliz.append(self.mancha(osso, 'tinta', alvo, meia, 0.008))
            t = w * 0.55
            feliz.append(self.mancha(osso, 'lingua', alvo, [(t * math.cos(a), boca + largura * 0.25 - w * 0.78 +
                                                             t * 0.5 * math.sin(a)) for a in
                                                            (TAU * k / 12 for k in range(12))], 0.012))
        self.cara('feliz', feliz)
        # Triste: sobrancelhas para cima no meio, boca virada e uma lágrima.
        triste = abertos(0.95) + par(lambda s: sobrancelha(s, rz * 1.75, rz * 1.25))
        if com_boca:
            triste.append(arco(0, boca - largura * 0.55, largura * 0.95, largura * 0.55))
        gx, gz, g = dx + rx * 0.35, z - rz * 1.6, rx * 0.42
        gota = [(gx + g * math.sin(TAU * k / 12) * (1 if k % 12 else 0), gz + g * 1.1 * math.cos(TAU * k / 12) *
                 (1.7 if k == 0 else 1)) for k in range(12)]
        triste.append(self.mancha(osso, 'gota', olhos if olhos is not alvo else alvo, gota, 0.01))
        self.cara('triste', triste)
        # Bravo: sobrancelhas grossas para baixo no meio, boca apertada.
        bravo = abertos(0.95) + par(lambda s: sobrancelha(s, rz * 0.85, rz * 1.7))
        if com_boca:
            bravo.append(arco(0, boca - largura * 0.35, largura * 0.8, largura * 0.35))
        self.cara('bravo', bravo)
        # Surpreso: olhos maiores, sobrancelhas no alto e a boca em O.
        surpreso = abertos(1.2) + par(lambda s: [arco(dx * s, z + rz * 1.55 * testa, rx * 1.05 * testa, rz * 0.3, onde=olhos)])
        if com_boca:
            r = largura * 0.62
            surpreso.append(self.mancha(osso, 'tinta', alvo, [(r * 0.85 * math.cos(TAU * k / 14), boca - largura * 0.25 +
                                                               r * 1.15 * math.sin(TAU * k / 14)) for k in range(14)],
                                        0.008))
        self.cara('surpreso', surpreso)

    def linha(self, osso, m, alvo, pontos, raio, seg=6, sai=0.3):
        """Traço pintado por cima de uma superfície (boca, olho fechado): `pontos` = [(x, z)]."""
        pts = []
        for x, z in pontos:
            ponto, normal = self.superficie(alvo, x, z)
            pts.append(tuple(ponto + normal * raio * sai))
        n = len(pts)
        raios = [raio * (0.55 if i in (0, n - 1) else 1) for i in range(n)]
        return self.tubo(osso, m, pts, raios, seg=seg)

    def inclinar(self, osso, graus, centro):
        """Vira as peças de um osso para cima (graus > 0): a câmera da mesa olha de cima, e o rosto
        reto ficava olhando para o chão."""
        c = Matrix.Translation(Vector(centro))
        m = c @ Matrix.Rotation(math.radians(-graus), 4, 'X') @ c.inverted()
        for o in self.pecas[osso]:
            o.data.transform(m)

    def finalizar(self):
        """Uma malha para o corpo e uma para cada pose, todas presas aos ossos com peso 1."""
        self._caber_no_orcamento()
        grupos = {}
        for osso, objs in self.pecas.items():
            for o in objs:
                grupos.setdefault(self.das_poses.get(o.name, 0), {}).setdefault(osso, []).append(o)
        for n, ossos in sorted(grupos.items(), key=lambda g: str(g[0])):
            juntas = []
            for osso, objs in ossos.items():
                o = juntar(objs, f'{self.pid}-{n}-{osso}')
                o.vertex_groups.new(name=osso).add([v.index for v in o.data.vertices], 1.0, 'REPLACE')
                juntas.append(o)
            nome = f'{self.pid}-corpo' if n == 0 else f'pose{n}-{self.pid}' if n in (1, 2) else f'cara-{n}-{self.pid}'
            _prender(juntar(juntas, nome), self.arm)

    def clipe(self, nome, quadros, pose, passo=2):
        """Como o dos bichos, com `esc` (x, y, z) na `raiz` e no `fogo` do foguete."""
        arm = self.arm
        arm.animation_data_create()
        anterior = {}
        com_escala = ('raiz', 'fogo')
        for f in list(range(0, quadros, passo)) + [quadros]:
            p = pose(f / quadros)
            for n in self.ossos:
                pb = arm.pose.bones[n]
                pb.rotation_mode = 'QUATERNION'
                spec = p.get(n, {})
                q = self._rot_local(pb, spec.get('rot', []))
                if n in anterior:
                    q.make_compatible(anterior[n])
                anterior[n] = q
                pb.rotation_quaternion = q
                pb.keyframe_insert('rotation_quaternion', frame=f)
                if n in ('raiz', 'corpo'):
                    pb.location = self._loc_local(pb, spec.get('loc', (0, 0, 0)))
                    pb.keyframe_insert('location', frame=f)
                if n in com_escala:
                    # O osso aponta para cima (o y dele é o z do mundo).
                    x, y, z = spec.get('esc', (1, 1, 1))
                    pb.scale = (x, z, y)
                    pb.keyframe_insert('scale', frame=f)
        ad = arm.animation_data
        acao = ad.action
        acao.name = nome
        for fc in fcurves(acao):
            for k in fc.keyframe_points:
                k.interpolation = 'BEZIER'
                k.handle_left_type = k.handle_right_type = 'AUTO_CLAMPED'
        faixa = ad.nla_tracks.new()
        faixa.name = nome
        faixa.strips.new(nome, 0, acao)
        ad.action = None
        for pb in arm.pose.bones:
            pb.rotation_quaternion = (1, 0, 0, 0)
            pb.location = (0, 0, 0)
            pb.scale = (1, 1, 1)

    def gravar(self):
        return self.exportar(os.environ.get('MESA_OUT') or os.path.join(SAIDA, f'{self.pid}.glb'))


def normal_em_graus(normal):
    return tuple(math.degrees(a) for a in Vector((0, -1, 0)).rotation_difference(normal).to_euler())


def amassa(t):
    """O amassar e esticar do pulo: sai do agachado (o palco já começa a subir),
    estica, volta e amassa ao pousar."""
    agacha = 1 - suave(0.0, 0.12, t)
    estica = suave(0.06, 0.22, t) * (1 - suave(0.4, 0.6, t))
    pousa = suave(0.88, 0.96, t) * (1 - suave(0.96, 1.0, t) * 0.5)
    z = 1 - 0.14 * agacha + 0.1 * estica - 0.12 * pousa
    l = 1 / math.sqrt(z)
    no_ar = suave(0.04, 0.2, t) * (1 - suave(0.8, 0.95, t))
    return (l, l, z), no_ar


def quadrupede(p, passo=30):
    """Os três clipes de quem anda em quatro patas (o gato e o cachorro)."""
    def parado(t):
        return {'corpo': {'loc': (0, 0, 0.006 * sen(t))},
                'cabeca': {'rot': [('X', 1.5 * sen(t, 1, 0.1)), ('Y', 3 * sen(t, 1, 0.4))]},
                'cauda': {'rot': [('Y', 16 * sen(t, 1))]}}

    def andar(t):
        a = passo * sen(t)
        return {'corpo': {'loc': (0, 0, 0.018 * (1 + cos(t, 2)) / 2), 'rot': [('Y', 3 * sen(t))]},
                'cabeca': {'rot': [('X', 3 * cos(t, 2)), ('Y', -5 * sen(t))]},
                'pata_fe': {'rot': [('X', -a)]}, 'pata_td': {'rot': [('X', -a)]},
                'pata_fd': {'rot': [('X', a)]}, 'pata_te': {'rot': [('X', a)]},
                'cauda': {'rot': [('Y', 14 * sen(t))]}}

    def pular(t):
        esc, ar = amassa(t)
        return {'raiz': {'esc': esc}, 'corpo': {'rot': [('X', -8 * ar)]}, 'cabeca': {'rot': [('X', -4 * ar)]},
                'pata_fe': {'rot': [('X', -42 * ar)]}, 'pata_fd': {'rot': [('X', -42 * ar)]},
                'pata_te': {'rot': [('X', 40 * ar)]}, 'pata_td': {'rot': [('X', 40 * ar)]},
                'cauda': {'rot': [('X', 24 * ar)]}}
    tres_clipes(p, parado, andar, pular)


def bamboleia(p, balanco=12, giro=8, salto=0.05):
    """Os três clipes de quem não tem pernas (a estrela, a lâmpada, o robô): anda bamboleando."""
    def parado(t):
        return {'corpo': {'loc': (0, 0, 0.01 * (1 + sen(t, 1, -0.25))), 'rot': [('Y', 3 * sen(t))]}}

    def andar(t):
        return {'corpo': {'loc': (0, 0, salto * abs(sen(t))), 'rot': [('Y', balanco * sen(t)), ('Z', giro * cos(t))]}}

    def pular(t):
        esc, ar = amassa(t)
        return {'raiz': {'esc': esc}, 'corpo': {'rot': [('X', -8 * ar)]}}
    tres_clipes(p, parado, andar, pular)


def tres_clipes(p, parado, andar, pular):
    p.clipe('parado', 48, parado)
    p.clipe('andar', 16, andar)
    p.clipe('pular', 24, pular, passo=1)


def almofada(p, osso, contorno, perfil, centro, giro=0.0):
    """Forma fofa a partir de um contorno (x, z) visto de frente: `perfil` = [(tamanho, meia
    espessura, material)] da beirada para o meio. Uma peça por material (sem face repetida)."""
    g = math.radians(giro)
    pts = [(x * math.cos(g) - z * math.sin(g), x * math.sin(g) + z * math.cos(g)) for x, z in contorno]
    n = len(pts)
    c = Vector(centro)
    objs = []
    faixas = [(0, 0)] + list(zip(range(len(perfil) - 1), range(1, len(perfil))))
    for mat in dict.fromkeys(f[2] for f in perfil):
        bm = bmesh.new()
        cache = {}

        def v(i, k, lado):
            s, h, _ = perfil[i]
            if s == 0:
                k = 0
            ch = (i, k, lado)
            if ch not in cache:
                cache[ch] = bm.verts.new(c + Vector((pts[k][0] * s, -lado * h, pts[k][1] * s)))
            return cache[ch]
        for a, b in faixas:
            if perfil[b][2] != mat:
                continue
            for k in range(n):
                j = (k + 1) % n
                if a == b:
                    bm.faces.new((v(0, k, 1), v(0, j, 1), v(0, j, -1), v(0, k, -1)))
                    continue
                for lado in (1, -1):
                    cara = [v(a, k, lado), v(a, j, lado), v(b, j, lado), v(b, k, lado)]
                    cara = list(dict.fromkeys(cara))
                    bm.faces.new(cara)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        # A normal média da casca aberta pode sair virada: a da frente aponta para -Y.
        frente = max(bm.faces, key=lambda f: -f.calc_center_median().y)
        frente.normal_update()
        if frente.normal.y > 0:
            bmesh.ops.reverse_faces(bm, faces=bm.faces)
        objs.append(p._objeto(bm, osso, mat))
    return objs
