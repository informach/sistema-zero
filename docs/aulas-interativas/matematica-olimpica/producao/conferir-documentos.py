"""Mede PDF e renderizações reais do Word e produz amostras para inspeção visual."""
import json
from pathlib import Path
import pymupdf
from PIL import Image, ImageDraw
from gerar_conteudo import ROOT, COMMON, dump


def inspect(path):
    errors = []
    minimum = float('inf')
    with pymupdf.open(path) as doc:
        for index, page in enumerate(doc):
            if index == 0:
                continue  # A capa é uma composição ilustrada de página inteira.
            blocks = page.get_text('dict', flags=pymupdf.TEXTFLAGS_DICT & ~pymupdf.TEXT_PRESERVE_IMAGES)['blocks']
            blocks = [b for b in blocks if any(s['text'].strip() for l in b['lines'] for s in l['spans'])]
            footer = [b for b in blocks if b['bbox'][1] > page.rect.height - 80 and '|' in ''.join(s['text'] for l in b['lines'] for s in l['spans'])]
            if not footer:
                errors.append(dict(pagina=index + 1, motivo='Rodapé não identificado.'))
                continue
            body = [b for b in blocks if b not in footer]
            images = page.get_image_info()
            if not body:
                errors.append(dict(pagina=index + 1, motivo='Página sem conteúdo além do rodapé.'))
            if '\ufffd' in page.get_text():
                errors.append(dict(pagina=index + 1, motivo='Caractere de substituição no texto.'))
            rects = [b['bbox'] for b in body] + [im['bbox'] for im in images]
            if rects:
                gap = min(b['bbox'][1] for b in footer) - max(r[3] for r in rects)
                minimum = min(minimum, gap)
                if gap < 8:
                    errors.append(dict(pagina=index + 1, motivo='Conteúdo próximo ou sobreposto ao rodapé.', intervaloPt=round(gap, 2)))
            for rect in rects:
                if rect[0] < -1 or rect[1] < -1 or rect[2] > page.rect.width + 1 or rect[3] > page.rect.height + 1:
                    errors.append(dict(pagina=index + 1, motivo='Elemento fora da página.', limites=list(rect)))
        return dict(paginas=len(doc),menorIntervaloRodapePt=round(minimum, 2),errors=errors)


def contact(items, target):
    width, height = 460, 690
    canvas = Image.new('RGB', (width * 3, height * ((len(items) + 2) // 3)), '#dfe5e7')
    draw = ImageDraw.Draw(canvas)
    for index, (path, number, label) in enumerate(items):
        with pymupdf.open(path) as doc:
            pix = doc[number - 1].get_pixmap(matrix=pymupdf.Matrix(.85, .85), alpha=False)
        img = Image.frombytes('RGB', (pix.width, pix.height), pix.samples)
        img.thumbnail((width - 16, height - 34))
        x = index % 3 * width
        y = index // 3 * height
        canvas.paste(img, (x + (width - img.width) // 2, y + 28))
        draw.text((x + 8, y + 7), label, fill='#20334b')
    canvas.save(target)


def main():
    catalog = json.loads((COMMON / 'pesquisa/html-gerados.json').read_text(encoding='utf8'))
    word = json.loads((COMMON / 'pesquisa/renderizacao-word.json').read_text(encoding='utf-8-sig'))
    wordmap = {str(Path(r['arquivo']).with_suffix('.pdf')).replace('\\', '/'):r for r in word}
    results = []
    samples = {}
    for book in catalog:
        pdf = ROOT / book['output']
        key = str(pdf.relative_to(ROOT)).replace('\\', '/')
        rendered = ROOT / wordmap[key]['render']
        result = dict(arquivo=key,pdf=inspect(pdf),word=inspect(rendered))
        if result['pdf']['paginas'] != result['word']['paginas']:
            result['divergenciaPaginacao'] = True
        results.append(result)
        if book['stem'] == 'apostila':
            group = 'infancia' if book['band'] in ['faisca','explorador','construtor'] else 'adolescencia' if book['band'] in ['inventor','arquiteto','visionario'] else 'adultos'
            samples.setdefault(group, []).append((pdf,1,book['band']+' - capa'))
            samples[group].append((pdf,min(5,result['pdf']['paginas']),book['band']+' - apoio'))
        print(book['band'],book['stem'],result['pdf']['paginas'],result['word']['paginas'],len(result['pdf']['errors'])+len(result['word']['errors']),flush=True)
    out = ROOT / 'tmp/matematica-olimpica/inspecao-documentos'
    out.mkdir(parents=True,exist_ok=True)
    for group, items in samples.items():
        contact(items,out/(group+'.png'))
    faisca = ROOT/'docs/aulas-interativas/faisca/matematica-olimpica/materiais'
    fw = ROOT / next(r['render'] for r in word if 'faisca' in r['arquivo'] and r['arquivo'].endswith('resolucoes.docx'))
    ew = ROOT / next(r['render'] for r in word if 'explorador' in r['arquivo'] and r['arquivo'].endswith('apostila.docx'))
    contact([(faisca/'atividades.pdf',5,'5 pecas - proposta'),(faisca/'resolucoes.pdf',5,'5 pecas - solucao PDF'),(fw,5,'5 pecas - solucao Word'),(faisca/'resolucoes.pdf',6,'6 pecas - solucao'),(ew,3,'Word - mapa parte 1'),(ew,4,'Word - mapa parte 2')],out/'funcao-e-word.png')
    errors = sum(len(r[k]['errors']) for r in results for k in ['pdf','word'])
    report = dict(documentos=len(results),paginasPDF=sum(r['pdf']['paginas'] for r in results),paginasWord=sum(r['word']['paginas'] for r in results),errors=errors,resultados=results,amostrasVisuais=str(out.relative_to(ROOT)),limite='Medição de conteúdo e imagens em todas as páginas e amostras renderizadas para inspeção humana; não é leitura humana integral das páginas nem teste pedagógico com alunos.')
    dump(COMMON/'pesquisa/verificacao-documentos.json',report)
    print(json.dumps({k:v for k,v in report.items() if k not in ['resultados','limite']},ensure_ascii=False))
    if errors:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
