"""Troca a imagem de uma parte dentro de um vídeo já editado, sem mexer no som.

Uso: python scripts/cursos/estudio/trocar_imagem.py EDITADO ANTIGO NOVO SAIDA

EDITADO é o vídeo com vinheta e música; ANTIGO é a parte que foi usada na edição; NOVO é a mesma parte, com a
mesma duração e a mesma voz. O programa acha onde a parte começa, troca só os quadros que mudaram e confere o
resultado. Ele para quando a edição cortou, acelerou ou desenhou por cima de um quadro que mudaria.
Precisa de ffmpeg e numpy. Não sobrescreve arquivo.
"""

import subprocess
import sys
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

W, H, FPS = 480, 270, 30


def quadros(video):
    """O brilho de cada quadro, reduzido: basta para comparar e cabe na memória."""
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', video, '-vf', f'extractplanes=y,scale={W}:{H}:flags=area',
                        '-pix_fmt', 'gray', '-f', 'rawvideo', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.uint8).reshape(-1, H, W).astype(np.int16)


def bloco(d):
    """O bloco de 6 × 6 que mais mudou em cada quadro: um detalhe pequeno também conta."""
    return np.abs(d).reshape(-1, H // 6, 6, W // 6, 6).mean(axis=(2, 4)).max(axis=(1, 2))


def comeco(editado, antigo):
    """Em que quadro do editado a parte começa. Vale o deslocamento mais comum entre quadros de movimento."""
    a, b = editado[:, ::5, ::5], antigo[:, ::5, ::5]
    votos = Counter()
    for i in range(0, len(a), 30):
        d = np.abs(b - a[i]).mean(axis=(1, 2))
        j = int(d.argmin())
        if d[j] < 3 and (d < d[j] + .05).sum() < 4:     # quadro parado combina com muitos: não vota
            votos[i - j] += 1
    if not votos:
        sys.exit('Não achei a parte antiga dentro do vídeo editado.')
    return votos.most_common(1)[0][0]


def main(editado, antigo, novo, saida):
    if Path(saida).exists():
        sys.exit(f'Já existe: {saida}')
    with ThreadPoolExecutor(3) as fila:
        v, o, n = fila.map(quadros, (editado, antigo, novo))
    if len(o) != len(n):
        sys.exit(f'A parte nova tem outra duração: {len(o)} e {len(n)} quadros.')
    x = comeco(v, o)
    if x < 0:
        sys.exit('A edição cortou o começo da parte. Troque no EdiAula.')
    total = min(len(v) - x, len(o))
    editou = bloco(v[x:x + total] - o[:total]) > 8
    trechos = []
    for i in map(int, np.where(bloco(n[:total] - o[:total]) > 2.5)[0]):
        if trechos and i - trechos[-1][1] <= 12:        # trocas próximas viram um trecho só
            trechos[-1][1] = i
        else:
            trechos.append([i, i])
    if not trechos:
        sys.exit('Nada mudou na imagem.')
    choque = [i for a, b in trechos for i in range(a, b + 1) if editou[i]]
    if choque:
        sys.exit(f'A edição mudou a imagem em {(choque[0] + x) / FPS:.2f} s, dentro de um trecho novo. Troque no EdiAula.')
    print('A parte começa em', round(x / FPS, 2), 's. Trechos novos:', [(round((a + x) / FPS, 2), round((b + x) / FPS, 2)) for a, b in trechos])
    quando = '+'.join(f'between(n,{a + x},{b + x})' for a, b in trechos)
    cor = 'range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709'
    subprocess.run(['ffmpeg', '-v', 'error', '-n', '-i', editado, '-i', novo, '-filter_complex',
                    f"[1:v]setpts=PTS-STARTPTS+{x}/{FPS}/TB,setparams={cor}[n];[0:v][n]overlay=enable='{quando}':eof_action=pass:format=yuv420[v]",
                    '-map', '[v]', '-map', '0:a', '-c:a', 'copy', '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p',
                    '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', saida], check=True)
    f = quadros(saida)
    if len(f) != len(v):
        sys.exit('A saída ficou com outra duração.')
    dentro = np.zeros(len(v), bool)
    for a, b in trechos:
        dentro[a + x:b + x + 1] = True
    k = np.where(dentro)[0]
    fora, novos = float(bloco(f[~dentro] - v[~dentro]).max()), float(bloco(f[k] - n[k - x]).max())
    print('Maior diferença fora dos trechos:', round(fora, 2), '· dentro, para a parte nova:', round(novos, 2))
    if fora > 4 or novos > 4:
        sys.exit('A troca não ficou fiel. Confira antes de usar.')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    if len(sys.argv) != 5:
        sys.exit(__doc__)
    main(*sys.argv[1:])
