"""A estrelinha da Cena Viva em 3D: as cinco pontas fofas, a beirada mais escura e os dois olhinhos
do desenho (`core/cena-art`, `STAR`), em pé nas duas pontas de baixo. O segundo desenho gira o
corpo; o rosto fica em pé."""
import math

from lib_mesa import Boneco, almofada, bamboleia

PALETA = {
    'estrela': ('#ffd34d', 0.6),
    'beirada': ('#e0a800', 0.65),
}
RAIO, VALE, ARCO = 0.5, 0.27, 5


def contorno():
    """As cinco pontas com os cantos redondos (cada canto vira uma curvinha)."""
    cantos = []
    for i in range(10):
        a = math.pi / 2 + i * math.pi / 5
        r = VALE if i % 2 else RAIO
        cantos.append((r * math.cos(a), r * math.sin(a)))
    pts = []
    for i, (x, z) in enumerate(cantos):
        ax, az = cantos[i - 1]
        bx, bz = cantos[(i + 1) % 10]
        f = 0.2 if i % 2 else 0.34
        p0 = (x + (ax - x) * f, z + (az - z) * f)
        p2 = (x + (bx - x) * f, z + (bz - z) * f)
        for k in range(ARCO):
            t = k / (ARCO - 1)
            pts.append(tuple((1 - t) ** 2 * p0[j] + 2 * t * (1 - t) * (x, z)[j] + t * t * p2[j] for j in (0, 1)))
    return pts


def estrela():
    p = Boneco('estrela', PALETA)
    forma = contorno()
    perfil = [(1.0, 0.035, 'beirada'), (0.98, 0.058, 'beirada'), (0.94, 0.076, 'beirada'), (0.86, 0.096, 'estrela'),
              (0.66, 0.125, 'estrela'), (0.42, 0.145, 'estrela'), (0.0, 0.155, 'estrela')]
    for n, giro in ((1, 0), (2, 36)):
        g = math.radians(giro)
        sobe = -min(x * math.sin(g) + z * math.cos(g) for x, z in forma)
        partes = almofada(p, 'corpo', forma, perfil, (0, 0, sobe), giro)
        p.so_na_pose(n, partes)
        if n == 1:
            p.rosto('corpo', partes, z=sobe + 0.045, dx=0.082, raio=(0.05, 0.058), boca=sobe - 0.05, largura=0.05,
                    sorri=False)
    p.esqueleto([('raiz', (0, 0, 0), (0, 0, 0.1), None), ('corpo', (0, 0, 0.02), (0, 0, 0.4), 'raiz')])
    p.inclinar('corpo', 10, (0, 0, 0.04))
    p.finalizar()
    bamboleia(p)
    return p


if __name__ == '__main__':
    estrela().gravar()
