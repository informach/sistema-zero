"""O cachorro da Cena Viva em 3D (`core/cena-art`, `DOG`): cabeça caramelo, orelhas caídas escuras e
o nariz grande. O segundo desenho põe a língua para fora."""
from gato import patas
from lib_mesa import Boneco, quadrupede

PALETA = {
    'pelo': ('#c98b4f', 0.8),
    'orelha': ('#8a5a2b', 0.85),
    'claro': ('#f0d0a4', 0.85),
}


def cachorro():
    p = Boneco('cachorro', PALETA)
    p.esfera('corpo', 'pelo', (0, 0.13, 0.27), (0.185, 0.25, 0.17), seg=18, aneis=10)
    p.esfera('corpo', 'claro', (0, -0.04, 0.25), (0.12, 0.1, 0.125), seg=14, aneis=8)
    c = (0, -0.12, 0.58)
    cab = p.esfera('cabeca', 'pelo', c, (0.29, 0.265, 0.27), seg=28, aneis=16)
    foc = p.esfera('cabeca', 'claro', (0, -0.33, 0.5), (0.135, 0.12, 0.1), seg=20, aneis=12)
    p.esfera('cabeca', 'tinta', (0, -0.435, 0.555), (0.058, 0.04, 0.042), seg=14, aneis=8)
    for s in (1, -1):
        p.esfera('orelha_esq' if s > 0 else 'orelha_dir', 'orelha', (0.295 * s, -0.09, 0.55), (0.06, 0.105, 0.2),
                 rot=(0, -10 * s, 0), seg=14, aneis=10)
    p.rosto('cabeca', [cab, foc], z=c[2] + 0.075, dx=0.115, raio=(0.048, 0.055), boca=0.485, largura=0.055,
            traco=0.0125)
    p.so_na_pose(2, p.esfera('cabeca', 'lingua', (0, -0.425, 0.425), (0.036, 0.018, 0.055), rot=(-18, 0, 0), seg=12,
                             aneis=8))
    patas(p, 'pelo', 'claro')
    p.tubo('cauda', 'orelha', [(0, 0.34, 0.34), (0, 0.43, 0.42), (0, 0.47, 0.53)], [0.045, 0.042, 0.03], seg=10)
    p.esfera('cauda', 'orelha', (0, 0.472, 0.54), (0.032, 0.032, 0.034), seg=10, aneis=6)
    p.esqueleto_quadrupede(hc=0.27, anca=(0.105, 0.26, 0.22), ombro=(0.1, -0.01, 0.22), pescoco=(0, -0.06, 0.36),
                           topo=(0, -0.13, 0.85), cauda=((0, 0.34, 0.34), (0, 0.47, 0.54)),
                           orelha=((0.26, -0.09, 0.72), (0.3, -0.09, 0.4)))
    p.inclinar('cabeca', 10, (0, -0.08, 0.42))
    p.inclinar('orelha_esq', 10, (0, -0.08, 0.42))
    p.inclinar('orelha_dir', 10, (0, -0.08, 0.42))
    p.finalizar()
    quadrupede(p)
    return p


if __name__ == '__main__':
    cachorro().gravar()
