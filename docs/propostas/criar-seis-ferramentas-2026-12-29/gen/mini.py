"""Miniaturas do quadro da equipe, tiradas das fotos das telas. python gen/mini.py (depois do monta.mjs)"""
from pathlib import Path
from PIL import Image
R = Path(__file__).resolve().parent.parent
F = ['faisca', 'explorador', 'construtor', 'inventor', 'arquiteto', 'visionario', 'realizador']
(R / 'out/mini').mkdir(parents=True, exist_ok=True)
def mini(f, tela, nome, larg=900, prop=.625):
    im = Image.open(R / f'shots/{f}/{tela}.png').convert('RGB')
    im = im.crop((0, 0, im.width, min(im.height, round(im.width * prop))))
    im.resize((larg, round(im.height * larg / im.width)), Image.LANCZOS).save(R / f'out/mini/{nome}.webp', quality=84, method=6)
for f in F: mini(f, 'Criar', f'cr-{f}', prop=.82)
mini('familia', 'FamCriar', 'cr-familia', prop=.82)
for n, f, t in (('so-gal', 'arquiteto', 'SonGal'), ('so-brinca', 'faisca', 'SonEd'), ('so-grade', 'construtor', 'SonEd'), ('so-mix', 'visionario', 'SonMix'), ('so-fam', 'familia', 'FamSonEd'), ('so-pc', 'construtor', 'PcMesa')): mini(f, t, n, 1100)
print('ok')
