"""O robô da Cena Viva em 3D (`core/cena-art`, `robot`): a caixa cinza de cantos redondos, os olhos
quadrados, a boca reta e a antena. O segundo desenho acende a antena e os olhos."""
import math

from lib_mesa import Boneco, amassa, cos, sen, tres_clipes

PALETA = {
    'lata': ('#b8c4d6', 0.4),
    'ferro': ('#6b7a90', 0.45),
    'vermelha': ('#ff5a5a', 0.35),
    'acesa': ('#ffd34d', 0.35, '#ffd34d', 0.6),
    'azul': ('#4fc3f7', 0.3, '#4fc3f7', 0.4),
}


def robo():
    p = Boneco('robo', PALETA)
    cz = 0.43
    lata = p.caixa('corpo', 'lata', (0, 0, cz), (0.6, 0.44, 0.5), bisel=0.07, seg=28, aneis=16)
    for s in (1, -1):
        p.torno('corpo', 'ferro', [(0.07, 0), (0.07, 0.035), (0.05, 0.05)], de=(0.285 * s, 0, cz),
                ate=(1 * s, 0, cz), seg=16)
        braco = 'braco_esq' if s > 0 else 'braco_dir'
        p.capsula(braco, 'ferro', (0.35 * s, 0, cz - 0.01), (0.39 * s, -0.03, cz - 0.17), 0.036, seg=10)
        p.esfera(braco, 'lata', (0.395 * s, -0.035, cz - 0.19), (0.055, 0.055, 0.055), seg=12, aneis=8)
        pe = 'pata_te' if s > 0 else 'pata_td'
        p.capsula(pe, 'ferro', (0.14 * s, 0, 0.09), (0.14 * s, 0, 0.22), 0.05, seg=10)
        p.esfera(pe, 'ferro', (0.14 * s, -0.03, 0.045), (0.095, 0.125, 0.05), e1=0.6, e2=0.8, seg=14, aneis=8)
    p.capsula('corpo', 'ferro', (0, 0, cz + 0.22), (0, 0, cz + 0.36), 0.018, seg=8)
    for n, cor in ((1, 'vermelha'), (2, 'acesa')):
        p.so_na_pose(n, p.esfera('corpo', cor, (0, 0, cz + 0.4), (0.058, 0.058, 0.058), seg=16, aneis=10))

    def quadrado(x, z, l, a, m='tinta', sai=0.008):
        c = min(l, a) * 0.4
        pts = []
        for q, (sx, sz) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
            for k in range(4):
                g = math.radians(90 * q + 30 * k)
                pts.append((x + sx * (l - c) + c * math.cos(g), z + sz * (a - c) + c * math.sin(g)))
        return p.mancha('corpo', m, lata, pts, sai)
    z = cz + 0.065
    p.rosto('corpo', lata, z=z, dx=0.115, raio=(0.056, 0.058), boca=cz - 0.09, largura=0.075, sorri=False,
            sem_normal=True, traco=0.0145)
    boca = (0, cz - 0.1, 0.12, 0.024, 'ferro')
    p.cara('normal', [quadrado(s * 0.115, z, 0.056, 0.056) for s in (1, -1)] + [quadrado(*boca)])
    p.cara('outra', [quadrado(s * 0.115, z, 0.056, 0.056, 'azul') for s in (1, -1)] + [quadrado(*boca)])
    p.esqueleto([('raiz', (0, 0, 0), (0, 0, 0.1), None), ('corpo', (0, 0, 0.2), (0, 0, 0.7), 'raiz'),
                 ('braco_esq', (0.33, 0, cz), (0.39, -0.03, cz - 0.2), 'corpo'),
                 ('braco_dir', (-0.33, 0, cz), (-0.39, -0.03, cz - 0.2), 'corpo'),
                 ('pata_te', (0.14, 0, 0.22), (0.14, 0, 0), 'raiz'), ('pata_td', (-0.14, 0, 0.22), (-0.14, 0, 0), 'raiz')])
    p.inclinar('corpo', 5, (0, 0, 0.2))
    p.finalizar()

    def parado(t):
        return {'corpo': {'loc': (0, 0, 0.01 * sen(t))}, 'braco_esq': {'rot': [('X', 6 * sen(t))]},
                'braco_dir': {'rot': [('X', -6 * sen(t))]}}

    def andar(t):
        a = 28 * sen(t)
        return {'corpo': {'loc': (0, 0, 0.016 * (1 + cos(t, 2)) / 2), 'rot': [('Y', 5 * sen(t))]},
                'pata_te': {'rot': [('X', -a)]}, 'pata_td': {'rot': [('X', a)]},
                'braco_esq': {'rot': [('X', a)]}, 'braco_dir': {'rot': [('X', -a)]}}

    def pular(t):
        esc, ar = amassa(t)
        return {'raiz': {'esc': esc}, 'corpo': {'rot': [('X', -6 * ar)]},
                'braco_esq': {'rot': [('Y', -100 * ar)]}, 'braco_dir': {'rot': [('Y', 100 * ar)]},
                'pata_te': {'rot': [('X', 22 * ar)]}, 'pata_td': {'rot': [('X', -14 * ar)]}}
    tres_clipes(p, parado, andar, pular)
    return p


if __name__ == '__main__':
    robo().gravar()
