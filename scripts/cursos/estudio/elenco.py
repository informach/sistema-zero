"""Prancha vetorial do elenco, com os originais incorporados sem alterações."""
import re
import subprocess
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.roundingPen import RoundingPen

root=Path(__file__).resolve().parents[3]
dest=Path.home()/'Videos'/'Sistema Zero - Estudio SVG'/'Elenco'
dest.mkdir(exist_ok=True, parents=True)
font=TTFont(root/'docs/aulas-interativas-tecnico/educacao-financeira/_producao/fontes/Nunito-Bold.ttf')
glyphs=font.getGlyphSet()
cast=[('helena','Helena',205,1),('julio','Júlio',533,1.045),
      ('dede-crianca','Dedé',848,.81),('debinha-crianca','Debinha',1111,.768),
      ('vivi','Vivi',1408,1)]
names=''
figures=''
for key,name,x,scale in cast:
    src=(root/'art/aulas/flat-2d/prototipos'/f'{key}.svg').read_text(encoding='utf8')
    floor=int(re.search(r'data-floor-y="(\d+)"',src)[1])
    inner=src.split('>',1)[1].rsplit('</svg>',1)[0]
    figures+=f'<g transform="translate({x} 780) scale({scale}) translate(-240 {-floor})">{inner}</g>'
    letters=[glyphs[font.getBestCmap()[ord(ch)]] for ch in name]
    pen=SVGPathPen(glyphs)
    f=39/font['head'].unitsPerEm
    dx=x-sum(a.width for a in letters)*f/2
    for glyph in letters:
        glyph.draw(TransformPen(RoundingPen(pen),(f,0,0,-f,dx,858)))
        dx+=glyph.width*f
    names+=f'<path fill="#243557" d="{pen.getCommands()}"/>'
background="""<defs><linearGradient id="fundo" x2="0" y2="1"><stop stop-color="#edf5fc"/><stop offset=".82" stop-color="#fcf9f3"/></linearGradient></defs>
<rect width="1620" height="910" fill="url(#fundo)"/>
<path d="M0 712Q810 670 1620 712V910H0Z" fill="#e8eff7"/>"""
for suffix,content in [('',background+figures+names),('-sem-texto',background+figures),('-transparente',figures)]:
    file=dest/f'Elenco{suffix}.svg'
    file.write_text('<svg xmlns="http://www.w3.org/2000/svg" width="3240" height="1820" viewBox="0 0 1620 910" role="img" aria-label="Helena, Júlio, Dedé, Debinha e Vivi">'+content+'</svg>',encoding='utf8')
    subprocess.run(['bun','-e','import sharp from "sharp";await sharp(process.argv[1]).png().toFile(process.argv[2])',str(file),str(file.with_suffix('.png'))],check=True,cwd=root)
print(dest)
