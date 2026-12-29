"""O peixe azul da Cena Viva em 3D (`core/cena-art`, `FISH`): gordinho, com a cauda em leque. O
segundo desenho vira a cauda, como no 2D."""
from lib_mesa import Boneco, amassa, sen, tres_clipes

PALETA = {
    'escama': ('#4fc3f7', 0.55),
    'nada': ('#2c9fe0', 0.6),
    'claro': ('#c4eeff', 0.7),
}


def peixe():
    p = Boneco('peixe', PALETA)
    cz = 0.4

    def gota(v):
        # Afina para a cauda (atrás, +Y).
        k = 1 - 0.42 * max(0.0, v.y) ** 1.5
        return (v.x * k, v.y, v.z * k)
    corpo = p.esfera('corpo', 'escama', (0, 0, cz), (0.245, 0.34, 0.275), deformar=gota, seg=28, aneis=16)
    p.esfera('corpo', 'claro', (0, -0.035, cz - 0.05), (0.2, 0.27, 0.238), deformar=gota, seg=20, aneis=12)
    p.placa('corpo', 'nada', [(-0.16, 0.0), (0.2, 0.0), (0.24, 0.12), (0.12, 0.17), (-0.03, 0.13)], 0.045,
            centro=(0, 0.02, cz + 0.23), rot=(90, 0, 90), bisel=0.018)
    leque = [(0.0, 0.05), (0.1, 0.13), (0.24, 0.23), (0.285, 0.19), (0.225, 0.0), (0.285, -0.19), (0.24, -0.23),
             (0.1, -0.13), (0.0, -0.05)]
    for n, giro in ((1, 0), (2, 38)):
        p.so_na_pose(n, p.placa('cauda', 'nada', leque, 0.055, centro=(0, 0.27, cz), rot=(90, 0, 90 - giro),
                                bisel=0.02))
    for s, osso in ((1, 'nadadeira_esq'), (-1, 'nadadeira_dir')):
        p.esfera(osso, 'nada', (0.285 * s, 0.03, cz - 0.09), (0.085, 0.025, 0.055), rot=(0, 35 * s, 25 * s), seg=12,
                 aneis=7)
    p.rosto('corpo', corpo, z=cz + 0.055, dx=0.105, raio=(0.05, 0.057), boca=cz - 0.055, largura=0.042, traco=0.0125)
    p.esqueleto([('raiz', (0, 0, 0), (0, 0, 0.1), None), ('corpo', (0, 0.1, cz), (0, -0.2, cz), 'raiz'),
                 ('cauda', (0, 0.27, cz), (0, 0.5, cz), 'corpo'),
                 ('nadadeira_esq', (0.21, 0.02, cz - 0.05), (0.34, 0.04, cz - 0.12), 'corpo'),
                 ('nadadeira_dir', (-0.21, 0.02, cz - 0.05), (-0.34, 0.04, cz - 0.12), 'corpo')])
    p.inclinar('corpo', 6, (0, 0.1, cz))
    p.finalizar()

    def nada(t, f, a):
        return {'cauda': {'rot': [('Z', a * sen(t, f))]}, 'nadadeira_esq': {'rot': [('Y', 14 * sen(t, f))]},
                'nadadeira_dir': {'rot': [('Y', -14 * sen(t, f))]}}

    def parado(t):
        return {**nada(t, 2, 12), 'corpo': {'loc': (0, 0, 0.018 * sen(t))}}

    def andar(t):
        return {**nada(t, 1, 32), 'corpo': {'loc': (0, 0, 0.012 * sen(t, 2)), 'rot': [('Z', -9 * sen(t))]}}

    def pular(t):
        esc, ar = amassa(t)
        return {**nada(t, 3, 24), 'raiz': {'esc': esc}, 'corpo': {'rot': [('X', -20 * ar)]}}
    tres_clipes(p, parado, andar, pular)
    return p


if __name__ == '__main__':
    peixe().gravar()
