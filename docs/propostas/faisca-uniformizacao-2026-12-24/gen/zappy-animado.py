"""Junta os quadros em webp animado, fechando o ciclo no quadro mais parecido com o primeiro."""
import sys, glob, os
from PIL import Image, ImageChops, ImageStat
Q, A = sys.argv[1], sys.argv[2]
for n in sorted({os.path.basename(f).rsplit('-', 1)[0] for f in glob.glob(Q + '/*.png')}):
    q = [Image.open(f).convert('RGBA') for f in sorted(glob.glob(f'{Q}/{n}-*.png'))]
    d = lambda a, b: sum(ImageStat.Stat(ImageChops.difference(a.resize((60, 60)), b.resize((60, 60)))).mean)
    ini, fim = min(((i, j) for i in range(24) for j in range(i + 22, len(q))), key=lambda t: d(q[t[0]], q[t[1]]))
    q[ini].save(f'{A}/an-{n}.webp', save_all=True, append_images=q[ini + 1:fim], duration=80, loop=0, quality=82, method=4)
    print(n, ini, fim, 'fecho', round(d(q[ini], q[fim]), 2), os.path.getsize(f'{A}/an-{n}.webp') // 1024, 'KB')
