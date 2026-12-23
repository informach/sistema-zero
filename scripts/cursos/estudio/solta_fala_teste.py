"""python scripts/cursos/estudio/solta_fala_teste.py: a fala marcada como silêncio volta para a palavra."""
import tempfile
import wave
from pathlib import Path
import numpy as np
from solta_fala import solta


def tomada(pasta, falas, fim, hz=16000):
    x = np.zeros(round(fim * hz))
    for a, b in falas:
        n = np.arange(round((b - a) * hz))
        x[round(a * hz):round(a * hz) + len(n)] = .3 * np.sin(2 * np.pi * 180 * n / hz)
    som = Path(pasta) / 'voz.wav'
    with wave.open(str(som), 'wb') as f:
        f.setnchannels(1), f.setsampwidth(2), f.setframerate(hz)
        f.writeframes((x * 32767).astype('<i2').tobytes())
    return som


def dados(palavras, fim):
    """Cada palavra tem um fonema por letra, do mesmo tamanho."""
    camadas = {'words': [], 'phones': []}
    t = 0
    for a, b, w in [*palavras, (fim, fim, None)]:
        if a > t:
            camadas['words'].append([t, a, '<eps>']), camadas['phones'].append([t, a, 'sil'])
        if w:
            camadas['words'].append([a, b, w])
            camadas['phones'] += [[a + (b - a) * i / len(w), a + (b - a) * (i + 1) / len(w), c] for i, c in enumerate(w)]
        t = b
    return {'end': fim, 'tiers': {k: {'entries': v} for k, v in camadas.items()}}


def falas(d):
    return {w: (round(a, 2), round(b, 2)) for a, b, w in d['tiers']['words']['entries'] if w != '<eps>'}


with tempfile.TemporaryDirectory() as pasta:
    # "olha" começa em 1,0 s, e o alinhador a espremeu no fim do trecho falado.
    som = tomada(pasta, [(.2, .7), (1, 1.6)], 2)
    d = dados([(.2, .7, 'nosso'), (1.55, 1.6, 'olha')], 2)
    assert solta(d, som) == 1
    assert falas(d) == {'nosso': (.2, .7), 'olha': (1.0, 1.6)}, falas(d)
    fones = d['tiers']['phones']['entries']
    assert [f[2] for f in fones] == ['sil', *'nosso', 'sil', *'olha', 'sil'], fones
    assert all(abs(x[1] - y[0]) < .001 for x, y in zip(fones, fones[1:]))

    # A pausa de verdade não muda, e o que já estava certo também não.
    d = dados([(.2, .7, 'nosso'), (1, 1.6, 'olha')], 2)
    assert solta(d, som) == 0 and falas(d) == {'nosso': (.2, .7), 'olha': (1.0, 1.6)}
print('ok')
