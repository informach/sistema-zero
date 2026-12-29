"""O gato laranja da Cena Viva em 3D: a cabeça redonda, as orelhas pontudas, os dois olhinhos e o
sorriso do desenho (`core/cena-art`, `CAT`), com corpo, patas e rabo para andar na mesa."""
from lib_mesa import Boneco, quadrupede

PALETA = {
    'pelo': ('#ffb347', 0.8),
    'claro': ('#ffe3b8', 0.85),
    'orelha': ('#ff9d7a', 0.85),
}


def patas(p, pelo, claro):
    for nome, x, y in (('pata_fe', 0.1, -0.01), ('pata_fd', -0.1, -0.01), ('pata_te', 0.105, 0.26),
                       ('pata_td', -0.105, 0.26)):
        p.capsula(nome, pelo, (x, y, 0.075), (x, y, 0.22), 0.068, 0.072, seg=12)
        p.esfera(nome, claro, (x, y - 0.02, 0.045), (0.074, 0.088, 0.045), seg=12, aneis=6)


def gato():
    p = Boneco('gato', PALETA)
    p.esfera('corpo', 'pelo', (0, 0.13, 0.27), (0.18, 0.24, 0.17), seg=18, aneis=10)
    p.esfera('corpo', 'claro', (0, -0.035, 0.25), (0.115, 0.1, 0.125), seg=14, aneis=8)
    c = (0, -0.13, 0.57)
    cab = p.esfera('cabeca', 'pelo', c, (0.315, 0.275, 0.285), seg=30, aneis=16)
    for s in (1, -1):
        p.torno('cabeca', 'pelo', [(0.13, 0), (0.112, 0.07), (0.075, 0.15), (0.046, 0.2), (0.022, 0.224), (0, 0.23)],
                de=(0.165 * s, -0.12, 0.74), ate=(0.235 * s, -0.12, 1.0), seg=14, escala=(1, 0.6))
        p.torno('cabeca', 'orelha', [(0.078, 0), (0.064, 0.05), (0.036, 0.115), (0, 0.155)],
                de=(0.172 * s, -0.166, 0.772), ate=(0.232 * s, -0.142, 1.0), seg=10, escala=(1, 0.4))
    p.no_rosto('cabeca', 'orelha', cab, 0, c[2] - 0.045, (0.024, 0.014, 0.017), seg=10, aneis=6)
    p.rosto('cabeca', cab, z=c[2] + 0.035, dx=0.112, raio=(0.055, 0.062), boca=c[2] - 0.095, largura=0.065, pisca=True)
    patas(p, 'pelo', 'claro')
    rabo = [(0, 0.33, 0.32), (0, 0.42, 0.34), (0, 0.49, 0.42), (0, 0.505, 0.53), (0, 0.47, 0.63)]
    p.tubo('cauda', 'pelo', rabo, [0.05, 0.05, 0.05, 0.048, 0.046], seg=10)
    p.esfera('cauda', 'claro', (0, 0.455, 0.655), (0.056, 0.056, 0.062), rot=(25, 0, 0), seg=10, aneis=7)
    p.esqueleto_quadrupede(hc=0.27, anca=(0.105, 0.26, 0.22), ombro=(0.1, -0.01, 0.22), pescoco=(0, -0.06, 0.36),
                           topo=(0, -0.13, 0.85), cauda=((0, 0.33, 0.32), (0, 0.47, 0.6)))
    p.inclinar('cabeca', 12, (0, -0.08, 0.42))
    p.finalizar()
    quadrupede(p)
    return p


if __name__ == '__main__':
    gato().gravar()
