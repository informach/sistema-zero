"""Família flat 2D baseada no acervo canônico; Zappy oficial reutilizado."""
from pathlib import Path
from html import escape
import importlib.util,json,hashlib,re

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
DEST=HERE/'prototipos';DEST.mkdir(exist_ok=True)
spec=importlib.util.spec_from_file_location('desenho',HERE/'desenho-personagens.py')
desenho=importlib.util.module_from_spec(spec);spec.loader.exec_module(desenho)
CAST=[
 ('helena','Helena','docente','f',.79,'#203954'),
 ('julio','Júlio','docente','m',.79,'#203954'),
 ('dede-crianca','Dedé','criança','m',1,'#203954'),
 ('debinha-crianca','Debinha','criança','f',1.04,'#efb0ba'),
 ('dede-inventor','Dedé · Inventor','11–12','m',.94,'#203954'),
 ('debinha-inventor','Debinha · Inventor','11–12','f',.94,'#e6a2b0'),
 ('dede-arquiteto','Dedé · Arquiteto','13–14','m',.87,'#203954'),
 ('debinha-arquiteto','Debinha · Arquiteto','13–14','f',.87,'#e6a2b0'),
 ('dede-visionario','Dedé · Visionário','15–17','m',.82,'#203954'),
 ('debinha-visionario','Debinha · Visionário','15–17','f',.82,'#dc97a7'),
 ('andre','André','adulto','m',.79,'#253f60'),
 ('debora','Débora','adulto','f',.79,'#dc97a7'),
 ('vivi','Vivi','docente','f',.79,'#31252f'),
 ('zappy','Zappy · arte oficial','todas','mascote',1,'#ffc02e'),
]
REFERENCES={
 'vivi':'art/aulas/flat-2d/referencias/vivi.avif',
 'helena':'packages/funnel/public/img/desafio-primeiro-jogo/familia-helena-julio-kids.webp',
 'julio':'packages/funnel/public/img/desafio-primeiro-jogo/familia-helena-julio-kids.webp',
 'dede-crianca':'packages/funnel/public/img/desafio-primeiro-jogo/dede-fala.webp',
 'debinha-crianca':'packages/funnel/public/img/desafio-primeiro-jogo/debinha-fala.webp',
 'adolescente':'docs/aulas-interativas-tecnico/educacao-financeira/ilustracoes/personagens-adolescentes.png',
 'adulto':'docs/aulas-interativas-tecnico/educacao-financeira/ilustracoes/personagens-adultos.png',
 'zappy':'art/edisvg/derived/zappy-falando.edisvg'
}

def espelhar_braco_zappy(svg):
 # No arquivo do EdiSVG o traço avulso da direita tem duas pinturas extras
 # de ponta a ponta. Use as três peças da esquerda no mesmo plano, atrás
 # do corpo, refletindo em x=250 antes de aplicar a escala do personagem.
 def grupo(node):
  matches=re.findall(fr'<g data-edi-object="node-{node}[^"]*" [^>]*>((?:<path [^>]*></path>)+)</g>',svg)
  if len(matches)!=1:raise ValueError(f'Confira o braço do Zappy no EdiSVG ({node})')
  return matches[0]
 pecas=''.join(grupo(node) for node in ('29056f62','1dec174c','2a267142'))
 antigo=grupo('5f729476')
 if antigo.count('<path ')!=3 or pecas.count('<path ')!=3 or 'viewBox="0 0 500 500"' not in svg:
  raise ValueError('A arte oficial do Zappy mudou. Confira traços e eixo de simetria.')
 direito=f'<g id="zappy-braco-direito" transform="translate(500 0) scale(-1 1)">{pecas}</g>'
 inicio=svg.index('<g data-edi-object="node-29056f62')
 fim=svg.index('<g data-edi-object="node-5f729476')
 return svg[:inicio]+direito+svg[inicio:fim]+svg[svg.index('</g>',fim)+4:]

def source(row):
 cid,label,age,gender,hs,shirt=row
 if cid=='zappy':
  original=(HERE/'zappy-oficial.svg').read_text(encoding='utf-8').strip()
  inner=re.sub(r'^<svg\b[^>]*>|</svg>$','',espelhar_braco_zappy(original))
  body=f'<g data-character="zappy" data-official="true" data-label="Zappy oficial" data-canonical-source="art/edisvg/derived/zappy-falando.edisvg"><g transform="translate(0 110) scale(.96)">{inner}</g></g>'
  desc='Zappy oficial do EdiSVG com o braço direito espelhado a partir do esquerdo.'
 else:
  body=desenho.body(row)
  desc='Rosto, cabelo e óculos do acervo canônico; roupa por idade, sexo e função; geometria vetorial articulável.'
 if cid=='vivi':desc='Vivianne Lima, a Vivi, psicóloga convidada. Avatar vetorial articulado.'
 return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 760" width="480" height="760" role="img" aria-labelledby="{cid}-titulo"><title id="{cid}-titulo">{escape(label)} — flat 2D</title><desc>{desc}</desc>{body}</svg>'

if __name__=='__main__':
 if not (HERE/'zappy-oficial.svg').exists():raise SystemExit('Exporte a fonte oficial: bun art/aulas/flat-2d/exportar-zappy.ts')
 import runpy
 pieces=runpy.run_path(str(HERE/'pecas.py')) if (HERE/'prototipos.json').exists() else None
 records=[]
 for row in CAST:
  cid,label,age,*_=row
  svg=source(row)
  target=DEST/f'{cid}.svg'
  if cid!='zappy' and pieces:
   svg=pieces['resolve'](cid,svg)
   if target.exists() and target.read_text(encoding='utf8')!=svg+'\n':
    pieces['store'](cid,target.read_text(encoding='utf8'))
  target.write_text(svg+'\n',encoding='utf-8',newline='\n')
  ref=REFERENCES.get(cid,REFERENCES['adulto' if age=='adulto' else 'adolescente'])
  record={'id':cid,'nome':label,'idade':age,'path':f'art/aulas/flat-2d/prototipos/{cid}.svg','estado':'arte-oficial-reutilizada; exportacao-estatica' if cid=='zappy' else 'desenho-flat; figurino-por-idade-e-funcao; importado-no-edisvg','kind':'official-existing' if cid=='zappy' else 'family-redraw','view':'frontal','raster':False,'reference':ref,'source':'acervo-canonico','sha256':hashlib.sha256((svg+'\n').encode()).hexdigest()}
  if cid!='zappy':record['wardrobe']=desenho.WARDROBE[cid]
  if cid=='vivi':
   record.update(kind='guest',nomeCompleto='Vivianne Lima',papel='Psicóloga convidada',source='referencia-fornecida')
  records.append(record)
 (HERE/'prototipos.json').write_text(json.dumps({'schemaVersion':2,'direction':'flat-2d-vector-only','source':'acervo-canonico','status':'art-review; official-zappy-preserved','assets':records},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
 print('12 desenhos da família; Vivi convidada; 1 Zappy oficial preservado.')
