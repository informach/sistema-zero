"""Folha de conferência: python gen/folha.py saida.png colunas larg Prancha Prancha..."""
import sys
from PIL import Image
o, n, w = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
im = []
for a in sys.argv[4:]:
    i = Image.open(f'shots/{a}.png').convert('RGB'); im.append(i.resize((w, round(i.height * w / i.width))))
cols = [[] for _ in range(n)]; h = [0] * n
for i in im:
    k = h.index(min(h)); cols[k].append((i, h[k])); h[k] += i.height + 10
f = Image.new('RGB', (n * (w + 10), max(h)), '#777')
for k, c in enumerate(cols):
    for i, y in c: f.paste(i, (k * (w + 10), y))
f.save(o); print(f.size)
