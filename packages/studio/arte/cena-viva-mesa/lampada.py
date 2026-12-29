"""A lâmpada da Cena Viva em 3D (`core/cena-art`, `LAMP`): o vidro amarelo com os olhinhos e a rosca
cinza. O segundo desenho acende os raios."""
import math

from lib_mesa import Boneco, bamboleia

PALETA = {
    'vidro': ('#ffe680', 0.25, '#ffdf5e', 0.18),
    'rosca': ('#8a97ab', 0.45),
    'friso': ('#6b7a90', 0.5),
    'raio': ('#ffd34d', 0.5, '#ffd34d', 0.4),
}


def lampada():
    p = Boneco('lampada', PALETA)
    p.torno('corpo', 'rosca', [(0.12, 0.0), (0.15, 0.015), (0.155, 0.05), (0.155, 0.19), (0.14, 0.21)], seg=24)
    for z in (0.065, 0.125):
        p.toro('corpo', 'friso', (0, 0, z), 0.155, 0.014, seg=24, rseg=6)
    vidro = [(0.145, 0.0), (0.155, 0.03), (0.18, 0.085)]
    r, cz = 0.285, 0.33
    vidro += [(r * math.cos(a), cz + r * math.sin(a)) for a in
              (math.radians(-50 + 140 * k / 14) for k in range(15))]
    vidro[-1] = (0, cz + r)
    bulbo = p.torno('corpo', 'vidro', vidro, de=(0, 0, 0.2), ate=(0, 0, 2), seg=30)
    p.rosto('corpo', bulbo, z=0.575, dx=0.09, raio=(0.047, 0.054), boca=0.475, largura=0.05, sorri=False,
            traco=0.0125)
    raios = []
    for g in (-100, -50, 0, 50, 100):
        a = math.radians(g)
        d = (math.sin(a), 0, math.cos(a))
        raios.append(p.capsula('corpo', 'raio', tuple(q * 0.35 + z for q, z in zip(d, (0, 0, 0.53))),
                               tuple(q * 0.43 + z for q, z in zip(d, (0, 0, 0.53))), 0.022, seg=8))
    p.so_na_pose(2, raios)
    p.esqueleto([('raiz', (0, 0, 0), (0, 0, 0.1), None), ('corpo', (0, 0, 0.02), (0, 0, 0.5), 'raiz')])
    p.inclinar('corpo', 5, (0, 0, 0.0))
    p.finalizar()
    bamboleia(p, balanco=11)
    return p


if __name__ == '__main__':
    lampada().gravar()
