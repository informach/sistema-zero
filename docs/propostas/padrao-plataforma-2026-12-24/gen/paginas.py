"""Empilha as fotos de uma página nas sete faixas num arquivo só. Chamado por paginas.mjs."""
import json, os, sys
from PIL import Image
pasta, larg, maxi = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]); res = {}
for p in json.loads(sys.stdin.buffer.read().decode('utf8')):
    ims, y, m = [], 0, {}
    for f, a in p['fotos']:
        im = Image.open(a).convert('RGB'); im = im.resize((larg, max(1, round(im.height * larg / im.width))), Image.LANCZOS)
        if im.height > maxi: im = im.crop((0, 0, larg, maxi))
        m[f] = {'y': y, 'h': im.height}; ims.append((y, im)); y += im.height
    o = Image.new('RGB', (larg, max(1, y)), (233, 238, 246))
    for k, im in ims: o.paste(im, (0, k))
    o.save(f"{pasta}/{p['arq']}.webp", quality=80, method=4); res[p['arq']] = m
for a in os.listdir(pasta):
    if '--so' not in sys.argv and a.endswith('.webp') and a[:-5] not in res: os.remove(f'{pasta}/{a}')
print(json.dumps(res))
