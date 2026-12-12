"""Inspeção geométrica e pranchas de revisão dos PDF e Word renderizados."""
from pathlib import Path
import json,sys,math,re
import pymupdf as fitz
from PIL import Image,ImageOps,ImageDraw
from projeto import BASE
OUT=BASE/'autoria/qa-documentos';OUT.mkdir(exist_ok=True)
manifest=json.loads((BASE/'autoria/manifesto-visual.json').read_text(encoding='utf-8'))
manifest += [dict(profile=path.stem,pdf=str(path),team=True) for path in sorted((BASE/'autoria/word-render').glob('Equipe-*.pdf'))]
reports=[];errors=[]
for item in manifest:
    formats=[('equipe',Path(item['pdf']))] if item.get('team') else [('pdf',Path(item['pdf'])),('word',BASE/'autoria/word-render'/(Path(item['pdf']).stem+'.pdf'))]
    for kind,path in formats:
        doc=fitz.open(path);band=item['profile'];tiles=[];minimum=9999
        folder=OUT/(band+'-'+kind);folder.mkdir(exist_ok=True)
        for i,page in enumerate(doc):
            blocks=[b for b in page.get_text('blocks') if len(b)>4 and isinstance(b[4],str) and b[4].strip()]
            footer=[b for b in blocks if (bool(re.search(r'Sistema Zero\s*\|',b[4])) if kind=='equipe' else 'Apostila opcional' in b[4] if kind=='word' else 'Apostila do curso' in b[4])]
            header=[b for b in blocks if 'SISTEMA ZERO  /' in b[4]]
            body=[b for b in blocks if b not in footer and b not in header]
            if footer:
                top=min(b[1] for b in footer)
                for b in body:
                    if kind=='pdf' and b[1]>top and b[0]>page.rect.width-90:continue # contador
                    gap=top-b[3];minimum=min(minimum,gap)
                    if gap<12:errors.append(dict(profile=band,kind=kind,page=i+1,problem='texto junto ao rodape',bbox=b[:4],text=b[4][:80]))
                for image in page.get_image_info():
                    b=image['bbox'];gap=top-b[3];minimum=min(minimum,gap)
                    if gap<12:errors.append(dict(profile=band,kind=kind,page=i+1,problem='imagem junto ao rodape',bbox=b))
            if header and body and min(b[1] for b in body)<max(b[3] for b in header)+6:
                errors.append(dict(profile=band,kind=kind,page=i+1,problem='cabecalho junto ao corpo'))
            pix=page.get_pixmap(matrix=fitz.Matrix(1.1,1.1),alpha=False)
            png=folder/f'pagina-{i+1:03d}.png';pix.save(png)
            im=Image.open(png);im.thumbnail((200,283));tile=Image.new('RGB',(216,313),'#e2e8ef');tile.paste(im,((216-im.width)//2,6));ImageDraw.Draw(tile).text((8,292),f'{kind} {i+1}',fill='black');tiles.append(tile)
        for start in range(0,len(tiles),30):
            group=tiles[start:start+30];sheet=Image.new('RGB',(216*6,313*math.ceil(len(group)/6)),'white')
            for j,tile in enumerate(group):sheet.paste(tile,((j%6)*216,(j//6)*313))
            sheet.save(OUT/f'{band}-{kind}-prancha-{start//30+1}.png')
        reports.append(dict(profile=band,kind=kind,pages=len(doc),minimumFooterGapPt=round(minimum,1),renderedPages=len(tiles),source=str(path)))
report=dict(documents=reports,errors=errors,totalPages=sum(r['pages'] for r in reports))
(BASE/'autoria/qa-documentos.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(dict(documents=len(reports),pages=report['totalPages'],errors=errors),ensure_ascii=False))
if errors:raise SystemExit(1)
