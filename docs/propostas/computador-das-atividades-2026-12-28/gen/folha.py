"""Junta as fotos de uma tela nas faixas numa folha só, para conferir. python gen/folha.py Tela saida.png [faixas] [colunas]"""
import sys, pathlib
from PIL import Image
aqui = pathlib.Path(__file__).resolve().parent.parent
telas, saida = sys.argv[1].split(','), sys.argv[2]
fx = (sys.argv[3] if len(sys.argv) > 3 and sys.argv[3] != '-' else 'faisca,explorador,construtor,inventor,arquiteto,visionario,realizador').split(',')
col = int(sys.argv[4]) if len(sys.argv) > 4 else 2
im = [Image.open(aqui / 'shots' / f / f'{t}.png').convert('RGB') for t in telas for f in fx if (aqui / 'shots' / f / f'{t}.png').exists()]
L = 1880 // col; im = [i.resize((L, round(i.height * L / i.width)), Image.LANCZOS) for i in im]
ls = [im[i:i + col] for i in range(0, len(im), col)]; H = sum(max(i.height for i in l) + 10 for l in ls)
f = Image.new('RGB', (L * col + 10 * (col - 1), H), '#888'); y = 0
for l in ls:
    for k, i in enumerate(l): f.paste(i, (k * (L + 10), y))
    y += max(i.height for i in l) + 10
f.save(saida); print(f.size)
