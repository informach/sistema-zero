"""O sapo da Cena Viva em 3D (`core/cena-art`, `FROG`): largo e baixinho, com os olhos no alto. O
segundo desenho estica as pernas de trás."""
from lib_mesa import Boneco, amassa, sen, tres_clipes

PALETA = {
    'pele': ('#5cc35c', 0.6),
    'claro': ('#c9efa8', 0.7),
    'pe': ('#3f9f3f', 0.65),
}


def sapo():
    p = Boneco('sapo', PALETA)
    corpo = p.esfera('corpo', 'pele', (0, 0, 0.3), (0.34, 0.29, 0.245), seg=28, aneis=16)
    p.esfera('corpo', 'claro', (0, -0.05, 0.215), (0.265, 0.235, 0.17), seg=20, aneis=12)
    bolas = [p.esfera('corpo', 'pele', (0.155 * s, -0.06, 0.545), (0.118, 0.115, 0.118), seg=18, aneis=12) for s in
             (1, -1)]
    p.rosto('corpo', corpo, z=0.56, dx=0.155, raio=(0.047, 0.052), boca=0.37, largura=0.12, olhos=[corpo, *bolas],
            traco=0.0135, testa=0.75)
    for s, f, t in ((1, 'pata_fe', 'pata_te'), (-1, 'pata_fd', 'pata_td')):
        p.capsula(f, 'pele', (0.19 * s, -0.17, 0.2), (0.21 * s, -0.22, 0.05), 0.05, 0.042, seg=10)
        p.esfera(f, 'pe', (0.215 * s, -0.255, 0.024), (0.075, 0.085, 0.024), rot=(0, 0, 12 * s), seg=12, aneis=6)
        p.so_na_pose(1, [
            p.esfera(t, 'pele', (0.3 * s, 0.1, 0.15), (0.105, 0.18, 0.12), rot=(18, 0, -10 * s), seg=16, aneis=10),
            p.esfera(t, 'pe', (0.35 * s, -0.045, 0.026), (0.075, 0.13, 0.026), rot=(0, 0, 14 * s), seg=12, aneis=6)])
        p.so_na_pose(2, [
            p.capsula(t, 'pele', (0.24 * s, 0.1, 0.17), (0.38 * s, 0.24, 0.09), 0.095, 0.05, seg=12),
            p.esfera(t, 'pe', (0.41 * s, 0.31, 0.03), (0.07, 0.13, 0.028), rot=(0, 0, -30 * s), seg=12, aneis=6)])
    p.esqueleto_quadrupede(hc=0.28, anca=(0.26, 0.12, 0.2), ombro=(0.19, -0.17, 0.2), pescoco=(0, -0.1, 0.4),
                           topo=(0, -0.1, 0.65))
    p.finalizar()

    def patas(ar):
        return {'pata_fe': {'rot': [('X', -38 * ar)]}, 'pata_fd': {'rot': [('X', -38 * ar)]},
                'pata_te': {'rot': [('X', 52 * ar)]}, 'pata_td': {'rot': [('X', 52 * ar)]}}

    def parado(t):
        return {'corpo': {'loc': (0, 0, 0.012 * sen(t))}}

    def andar(t):
        # Sapo anda aos pulinhos.
        ar = max(0.0, sen(t)) ** 0.8
        return {**patas(0.7 * ar), 'raiz': {'loc': (0, 0, 0.1 * ar)}, 'corpo': {'rot': [('X', -7 * sen(t))]}}

    def pular(t):
        esc, ar = amassa(t)
        return {**patas(ar), 'raiz': {'esc': esc}, 'corpo': {'rot': [('X', -14 * ar)]}}
    tres_clipes(p, parado, andar, pular)
    return p


if __name__ == '__main__':
    sapo().gravar()
