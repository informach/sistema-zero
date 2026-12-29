"""O foguete da Cena Viva em 3D (`core/cena-art`, `ROCKET_BODY`): branco, com a janela azul e as
aletas vermelhas, em pé nelas. O fogo aparece no segundo desenho e enquanto ele anda ou pula. O
desenho não tem rosto; as carinhas aparecem embaixo da janela quando o bloco Cara pede."""
import math

from lib_mesa import Boneco, amassa, cos, sen, tres_clipes

PALETA = {
    'casco': ('#f2f4f8', 0.4),
    'aleta': ('#ff5a5a', 0.5),
    'aro': ('#8a97ab', 0.45),
    'vidro': ('#4fc3f7', 0.15),
    'chama': ('#ffb020', 0.5, '#ff9a1a', 0.6),
    'miolo': ('#fff0a0', 0.5, '#fff0a0', 0.7),
}


def foguete():
    p = Boneco('foguete', PALETA)
    casco = p.torno('corpo', 'casco', [(0.15, 0.2), (0.185, 0.23), (0.212, 0.34), (0.218, 0.46), (0.205, 0.58),
                                       (0.178, 0.69), (0.145, 0.775)], seg=28)
    p.torno('corpo', 'aleta', [(0.147, 0.772), (0.118, 0.84), (0.082, 0.9), (0.042, 0.95), (0.016, 0.972), (0, 0.976)],
            seg=28)
    p.torno('corpo', 'aro', [(0.1, 0.15), (0.12, 0.155), (0.125, 0.21)], seg=20)
    for g in (0, 90, 180):
        # Dos lados e atrás: a janela e o rosto ficam livres na frente.
        a = math.radians(g)
        p.placa('corpo', 'aleta', [(0.0, 0.42), (0.1, 0.28), (0.17, 0.05), (0.165, 0.0), (0.11, 0.0), (0.05, 0.13),
                                   (-0.02, 0.16)], 0.05,
                centro=(0.185 * math.cos(a), 0.185 * math.sin(a), 0.0), rot=(90, 0, g), bisel=0.018)
    ponto, normal = p.superficie(casco, 0, 0.59)
    alvo = tuple(ponto + normal)
    p.torno('corpo', 'aro', [(0.098, 0), (0.098, 0.022), (0.078, 0.034)], de=tuple(ponto - normal * 0.012), ate=alvo,
            seg=22)
    p.torno('corpo', 'vidro', [(0.079, 0), (0.079, 0.028), (0.05, 0.04), (0, 0.045)],
            de=tuple(ponto - normal * 0.01), ate=alvo, seg=22)
    p.rosto('corpo', casco, z=0.435, dx=0.072, raio=(0.036, 0.042), boca=0.355, largura=0.04, sorri=False,
            sem_normal=True, traco=0.0105)

    def fogo(osso):
        return [p.torno(osso, 'chama', [(0, 0.0), (0.045, 0.045), (0.085, 0.12), (0.088, 0.16)], seg=16),
                p.torno(osso, 'miolo', [(0, 0.045), (0.05, 0.1), (0.094, 0.158)], seg=12)]
    p.so_na_pose(1, fogo('fogo'))
    p.so_na_pose(2, fogo('corpo'))
    p.esqueleto([('raiz', (0, 0, 0), (0, 0, 0.1), None), ('corpo', (0, 0, 0.1), (0, 0, 0.7), 'raiz'),
                 ('fogo', (0, 0, 0.16), (0, 0, 0.3), 'corpo')])
    p.finalizar()
    apagado = {'esc': (0.02, 0.02, 0.02)}

    def acesa(t, k=1.0):
        s = max(0.02, k * (1 + 0.14 * sen(t, 4)))
        return {'esc': (max(0.02, k), max(0.02, k), s)}

    def parado(t):
        return {'corpo': {'rot': [('Y', 2 * sen(t))]}, 'fogo': apagado}

    def andar(t):
        return {'corpo': {'loc': (0, 0, 0.04 + 0.015 * sen(t, 2)), 'rot': [('Y', 6 * sen(t)), ('X', 9)]},
                'fogo': acesa(t)}

    def pular(t):
        esc, ar = amassa(t)
        return {'raiz': {'esc': esc}, 'corpo': {'rot': [('Y', 5 * sen(t) * ar)]}, 'fogo': acesa(t, ar)}
    tres_clipes(p, parado, andar, pular)
    return p


if __name__ == '__main__':
    foguete().gravar()
