"""Troca a imagem de uma parte dentro de um vídeo já editado, sem mexer na música nem na vinheta.

Uso: python scripts/cursos/estudio/trocar_imagem.py EDITADO ANTIGO NOVO SAIDA

EDITADO é o vídeo com vinheta e música; ANTIGO é a parte que foi usada na edição; NOVO é a mesma parte, com a
mesma duração e a mesma voz. O programa acha onde a parte começa, troca só os quadros que mudaram e confere o
resultado. Se a parte nova ganhou um efeito (uma palma na pausa, por exemplo), só esse efeito é somado ao som da
edição; sem efeito novo, o som é copiado sem mudar nada. Ele para quando a edição cortou, acelerou ou desenhou por cima de um quadro que mudaria.
Precisa de ffmpeg e numpy. Não sobrescreve arquivo.
"""

import subprocess
import sys
import tempfile
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

W, H, FPS, HZ = 480, 270, 30, 48000


def quadros(video):
    """O brilho de cada quadro, reduzido: basta para comparar e cabe na memória."""
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', video, '-vf', f'scale=out_color_matrix=bt709,format=yuv420p,extractplanes=y,scale={W}:{H}:flags=area',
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


def som(video):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', video, '-ac', '2', '-ar', str(HZ), '-f', 'f32le', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, np.float32).reshape(-1, 2)


def efeitos_novos(editado, antigo, novo, x, pasta):
    """O que o som novo tem a mais, no lugar e no volume da edição. Devolve o arquivo pronto ou None."""
    with ThreadPoolExecutor(3) as fila:
        e, a, b = fila.map(som, (editado, antigo, novo))
    n = min(len(a), len(b))
    a, extra, passo = a[:n], b[:n] - a[:n], HZ // 50
    nivel = np.sqrt((extra[:n // passo * passo] ** 2).reshape(-1, passo * 2).mean(axis=1))
    toca = np.where(nivel > .004)[0]
    if not len(toca):
        return None
    janelas = []
    for i in map(int, toca):
        if janelas and i - janelas[-1][1] <= 10:
            janelas[-1][1] = i
        else:
            janelas.append([i, i])
    # A edição pode ter andado alguns milésimos e mudado o volume da fala: mede os dois antes de somar.
    ini, tam = max(0, toca[0] * passo - HZ * 8), HZ * 8
    fala, onde = a[ini:ini + tam].mean(axis=1), round(x / FPS * HZ) + ini
    folga = HZ // 5
    # No início do filme, uma fatia negativa buscaria a fala no fim da edição.
    # Complete apenas a janela de comparação com silêncio, preservando o instante zero.
    inicio, fim = onde - folga, onde + len(fala) + folga
    if inicio >= len(e):
        sys.exit('O trecho está fora do som editado. Confira o corte no EdiAula.')
    trecho = e[max(0, inicio):fim].mean(axis=1)
    trecho = np.pad(trecho, (max(0, -inicio), max(0, fim - len(e))))
    energia = float(fala @ fala)
    if not energia:
        sys.exit('Não há fala para sincronizar o efeito. Confira o som no EdiAula.')
    k = 1 << (len(trecho) + len(fala)).bit_length()
    c = np.fft.irfft(np.fft.rfft(trecho, k) * np.conj(np.fft.rfft(fala, k)), k)[:2 * folga + 1]
    atraso = int(c.argmax()) - folga
    ganho = float(c.max()) / energia
    if not .2 < ganho < 4:
        sys.exit(f'Não reconheci a fala da parte no som editado (volume {ganho:.2f}). Ponha o efeito no EdiAula.')
    saida, borda = e.copy(), HZ // 100
    for i, j in janelas:
        i, j = max(0, i * passo - borda), min(n, (j + 1) * passo + borda)
        curva = np.minimum(1, np.minimum(np.arange(j - i), np.arange(j - i)[::-1]) / borda)[:, None]
        em = round(x / FPS * HZ) + atraso + i
        if em < 0 or em + j - i > len(saida):
            sys.exit('O efeito ultrapassa o som editado. Confira o corte no EdiAula.')
        saida[em:em + j - i] += extra[i:j] * curva * ganho
    print(f'Efeitos novos em {[round((round(x / FPS * HZ) + atraso + i * passo) / HZ, 2) for i, _ in janelas]} s. Volume da fala na edição: {ganho:.2f}. Ajuste: {atraso / HZ * 1000:.0f} ms. Pico: {np.abs(saida).max():.2f}')
    if np.abs(saida).max() > .98:
        sys.exit('O efeito estouraria o som. Ponha no EdiAula com menos volume.')
    arquivo = str(Path(pasta) / 'som.f32')
    saida.astype(np.float32).tofile(arquivo)
    return arquivo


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
    with tempfile.TemporaryDirectory() as pasta:
        audio = efeitos_novos(editado, antigo, novo, x, pasta)
        entrada = ['-f', 'f32le', '-ar', str(HZ), '-ac', '2', '-i', audio] if audio else []
        faixa = ['-map', '2:a', '-c:a', 'aac', '-b:a', '256k'] if audio else ['-map', '0:a', '-c:a', 'copy']
        subprocess.run(['ffmpeg', '-v', 'error', '-n', '-i', editado, '-i', novo, *entrada, '-filter_complex',
                        f"[1:v]scale=out_color_matrix=bt709,setpts=PTS-STARTPTS+{x}/{FPS}/TB,setparams={cor}[n];[0:v]scale=out_color_matrix=bt709[b];[b][n]overlay=enable='{quando}':eof_action=pass:format=yuv420[v]",
                        '-map', '[v]', *faixa, '-c:v', 'libx264', '-preset', 'medium', '-crf', '11', '-pix_fmt', 'yuv420p', '-color_range', 'tv',
                        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-movflags', '+faststart', saida], check=True)
    f = quadros(saida)
    if len(f) != len(v):
        sys.exit('A saída ficou com outra duração.')
    dentro = np.zeros(len(v), bool)
    for a, b in trechos:
        dentro[a + x:b + x + 1] = True
    k = np.where(dentro)[0]
    fora, novos = float(bloco(f[~dentro] - v[~dentro]).max(initial=0)), float(bloco(f[k] - n[k - x]).max())
    print('Maior diferença fora dos trechos:', round(fora, 2), '· dentro, para a parte nova:', round(novos, 2))
    if fora > 4 or novos > 4:
        sys.exit('A troca não ficou fiel. Confira antes de usar.')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    if len(sys.argv) != 5:
        sys.exit(__doc__)
    main(*sys.argv[1:])
