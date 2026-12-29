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
for f in F:
    mini(f, 'DigMeio', f'dig-{f}'); mini(f, 'OfiMeio', f'ofi-{f}')
for t, n in (('DigMeio', 'l-dig-bib'), ('DigAula', 'l-dig-aula'), ('DigPcTreino', 'l-dig-pc'), ('OfiMeio', 'l-ofi-bib'), ('OfiAula', 'l-ofi-aula'), ('OfiPc', 'l-ofi-pc'), ('DigAulaCerto', 'l-dig-fim'), ('OfiAulaCerto', 'l-ofi-fim')):
    mini('construtor', t, n, 1100, .71 if n.endswith('fim') or n.endswith('aula') else .625)
print('ok')
