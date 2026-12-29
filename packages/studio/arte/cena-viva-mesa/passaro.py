"""O pássaro azul da Cena Viva em 3D (`core/cena-art`, `BIRD`): redondo, de bico laranja. O segundo
desenho levanta as asas."""
from lib_mesa import Boneco, amassa, sen, tres_clipes

PALETA = {
    'pena': ('#6fa8ff', 0.7),
    'asa': ('#3f7fe0', 0.7),
    'claro': ('#d6e6ff', 0.8),
    'bico': ('#ffb020', 0.5),
}


def passaro():
    p = Boneco('passaro', PALETA)
    cz = 0.43
    corpo = p.esfera('corpo', 'pena', (0, 0, cz), (0.28, 0.275, 0.29), seg=28, aneis=16)
    p.esfera('corpo', 'claro', (0, -0.055, cz - 0.075), (0.215, 0.235, 0.21), seg=20, aneis=12)
    for x, g in ((0, 0), (0.035, 24), (-0.035, -24)):
        p.capsula('corpo', 'pena', (x, 0, cz + 0.27), (x * 2.4, 0.03, cz + 0.36), 0.026, 0.016, seg=8)
    p.torno('corpo', 'bico', [(0.062, 0), (0.05, 0.04), (0.022, 0.1), (0, 0.13)], de=(0, -0.245, cz - 0.01),
            ate=(0, -1, cz - 0.1), seg=14, escala=(1, 0.8))
    p.rosto('corpo', corpo, z=cz + 0.075, dx=0.105, raio=(0.047, 0.054), boca=cz - 0.1, largura=0.05, sorri=False,
            com_boca=False, traco=0.0125)
    p.placa('cauda', 'asa', [(-0.06, 0), (0.06, 0), (0.1, 0.2), (0.0, 0.235), (-0.1, 0.2)], 0.04,
            centro=(0, 0.23, cz - 0.03), rot=(-62, 0, 0), bisel=0.016)
    for s, osso in ((1, 'asa_esq'), (-1, 'asa_dir')):
        p.so_na_pose(1, p.esfera(osso, 'asa', (0.29 * s, 0.04, cz - 0.04), (0.045, 0.14, 0.17),
                                 rot=(-24, -12 * s, 0), seg=14, aneis=9))
        p.so_na_pose(2, p.esfera(osso, 'asa', (0.35 * s, 0.05, cz + 0.17), (0.045, 0.14, 0.18),
                                 rot=(-18, 38 * s, 0), seg=14, aneis=9))
        pe = 'pata_te' if s > 0 else 'pata_td'
        p.capsula(pe, 'bico', (0.09 * s, 0.0, 0.17), (0.09 * s, -0.01, 0.03), 0.02, 0.018, seg=8)
        for k in (-1, 0, 1):
            p.capsula(pe, 'bico', (0.09 * s, 0.0, 0.02), (0.09 * s + 0.045 * k, -0.085, 0.018), 0.02, 0.016, seg=7)
    p.esqueleto([('raiz', (0, 0, 0), (0, 0, 0.1), None), ('corpo', (0, 0, 0.18), (0, 0, 0.6), 'raiz'),
                 ('cauda', (0, 0.23, cz - 0.03), (0, 0.42, cz + 0.06), 'corpo'),
                 ('asa_esq', (0.25, 0.02, cz + 0.08), (0.33, 0.06, cz - 0.18), 'corpo'),
                 ('asa_dir', (-0.25, 0.02, cz + 0.08), (-0.33, 0.06, cz - 0.18), 'corpo'),
                 ('pata_te', (0.09, 0, 0.18), (0.09, 0, 0.0), 'raiz'),
                 ('pata_td', (-0.09, 0, 0.18), (-0.09, 0, 0.0), 'raiz')])
    p.inclinar('corpo', 6, (0, 0, 0.2))
    p.finalizar()

    def asas(g):
        # Y negativo levanta a asa esquerda (+X).
        return {'asa_esq': {'rot': [('Y', -g)]}, 'asa_dir': {'rot': [('Y', g)]}}

    def parado(t):
        return {**asas(3 + 3 * sen(t, 2)), 'corpo': {'loc': (0, 0, 0.008 * sen(t)), 'rot': [('Y', 3 * sen(t))]},
                'cauda': {'rot': [('X', 5 * sen(t, 2))]}}

    def andar(t):
        return {**asas(16 + 14 * sen(t, 2)), 'corpo': {'loc': (0, 0, 0.03 * abs(sen(t))), 'rot': [('Y', 7 * sen(t))]},
                'pata_te': {'rot': [('X', -30 * sen(t))]}, 'pata_td': {'rot': [('X', 30 * sen(t))]}}

    def pular(t):
        esc, ar = amassa(t)
        return {**asas(ar * (62 + 34 * sen(t, 4))), 'raiz': {'esc': esc}, 'corpo': {'rot': [('X', -8 * ar)]},
                'pata_te': {'rot': [('X', 35 * ar)]}, 'pata_td': {'rot': [('X', 35 * ar)]}}
    tres_clipes(p, parado, andar, pular)
    return p


if __name__ == '__main__':
    passaro().gravar()
