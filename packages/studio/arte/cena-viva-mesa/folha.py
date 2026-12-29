"""Junta as prévias de `ver.py` numa folha com nomes: python folha.py <pasta> <saida.png>"""
import sys

from PIL import Image, ImageDraw, ImageFont

pasta, saida = sys.argv[1:3]
NOMES = {'gato': 'Gato', 'estrela': 'Estrela', 'peixe': 'Peixe', 'lampada': 'Lâmpada', 'sapo': 'Sapo',
         'cachorro': 'Cachorro', 'passaro': 'Pássaro', 'robo': 'Robô', 'foguete': 'Foguete'}
COLUNAS = ('Parado', 'Andando', 'Pulando', 'Trocar pose', 'Feliz', 'Triste', 'Bravo', 'Surpreso')
linhas = [Image.open(f'{pasta}/{n}.png').convert('RGB') for n in NOMES]
w, h = linhas[0].width // 8, linhas[0].height
o = Image.new('RGB', (170 + w * 8, 60 + h * 9), '#eaf6ff')
d = ImageDraw.Draw(o)
f = ImageFont.truetype('C:/Windows/Fonts/segoeuib.ttf', 26)
for k, c in enumerate(COLUNAS):
    d.text((170 + w * k + w / 2, 32), c, '#1b2547', f, anchor='mm')
for k, (n, im) in enumerate(zip(NOMES.values(), linhas)):
    o.paste(im, (170, 60 + h * k))
    d.text((24, 60 + h * k + h / 2), n, '#1b2547', f, anchor='lm')
o.save(saida)
