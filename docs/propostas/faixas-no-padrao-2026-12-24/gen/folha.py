"""Folha de conferencia. python gen/folha.py saida.png colunas largura faixa/Prancha faixa/Prancha ...
   ou --lado Prancha: a mesma prancha nas seis faixas."""
import sys, os
from PIL import Image, ImageDraw
FX = ['explorador', 'construtor', 'inventor', 'arquiteto', 'visionario', 'realizador']
o, n, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); a = sys.argv[4:]
if a[0] == '--lado': a = [f'{f}/{p}' for p in a[1:] for f in FX if os.path.exists(f'shots/{f}/{p}.png')]
im = []
for x in a:
    i = Image.open(f'shots/{x}.png').convert('RGB'); i = i.resize((w, round(i.height * w / i.width)), Image.LANCZOS)
    q = Image.new('RGB', (w, i.height + 16), '#333'); q.paste(i, (0, 16)); ImageDraw.Draw(q).text((4, 2), x, fill='#fff'); im.append(q)
cols = [[] for _ in range(n)]; h = [0] * n
for k, i in enumerate(im):
    c = k % n; cols[c].append((i, h[c])); h[c] += i.height + 8
f = Image.new('RGB', (n * (w + 8), max(h)), '#777')
for k, c in enumerate(cols):
    for i, y in c: f.paste(i, (k * (w + 8), y))
f.save(o); print(f.size)
