"""Provas simuladas: páginas compostas e conferência de limites.

O Caderno de desafios e as Resoluções saem de `caderno-de-desafios/`; o do Faísca e do Explorador, de `caderno-da-familia/`.
As apostilas saem de `apostilas/`.
"""
from pathlib import Path
import json
from gerar_conteudo import ROOT,COMMON,BANDS,folder,dump
from ilustracoes import question_figure,save_png

def para(text,**kw):return dict(type='text',text=text,**kw)
def pic(path,height=270,alt=''):return dict(type='image',path=Path(path).relative_to(ROOT).as_posix(),height=height,alt=alt)

def compose(out,stem,title,subtitle,pages,band,booktype):
    """A receita canônica faz a renderização; este estágio exporta conteúdo, sem desenhar layout."""
    out.mkdir(parents=True,exist_ok=True)
    for i,p in enumerate(pages,1):p['id']=f'{stem}-p{i:04d}'
    dump(out/(stem+'.conteudo.json'),dict(version=1,stem=stem,title=title,subtitle=subtitle,band=band,booktype=booktype,pages=pages))
    return len(pages)+1

def exams(b):
    """As provas em papel são as da primeira versão. As de `versao` 2 em diante só existem na plataforma."""
    todas=[json.loads(p.read_text(encoding='utf-8')) for p in sorted((folder(b)/'simulados').glob('*.privado.json'))]
    return [e for e in todas if 'versao' not in e]

def exam_pages(b,solutions=False):
    pages=[]
    for e in exams(b):
        pages.append(dict(title=e['titulo'],blocks=[para(e['nota'],size=12),para(f'{e["questoes"]} questões · duração de referência: {e["minutos"]} minutos.'),para(e['regra']),para('Nome: __________________________________\nData: ___________________\n\nReserve esta tentativa para depois da prática. Ajuda na solução e correção somente após o encerramento. A escola deve conferir as condições de acessibilidade e regras da edição oficial.')] ))
        per=1 if e['discursivo'] else 2
        for start in range(0,len(e['items']),per):
            blocks=[]
            for q in e['items'][start:start+per]:
                blocks.append(para(f'{q["number"]}. '+q['prompt'],size=10.7,role='unit-start'))
                fig=question_figure(q)
                if fig:
                    path=folder(b)/'simulados/ilustracoes'/(q['id']+'.png');save_png(fig,path)
                    blocks.append(pic(path,135,fig['description']))
                if not e['discursivo']:blocks.append(para('    '.join(c['id']+') '+c['label'] for c in q['choices']),size=11))
                if solutions:
                    if q.get('correctChoice'):blocks.append(para('Alternativa '+q['correctChoice'],size=11))
                    blocks.append(para(q['solution'],size=10.7))
                elif e['discursivo']:blocks.append(para('\nSua justificativa:\n\n__________________________________________________\n\n__________________________________________________\n\n__________________________________________________',size=10))
            pages.append(dict(title='Correção comentada' if solutions else 'Sua tentativa',kicker=e['titulo'],blocks=blocks))
    return pages

def main():
    catalog=json.loads((COMMON/'catalogo-cursos.json').read_text(encoding='utf-8'));counts=[]
    for meta in catalog:
        out=ROOT/meta['pasta'];c=json.loads((out/'curso-editorial.json').read_text(encoding='utf-8'));b=c['band']
        if b in BANDS and exams(b):
            for sol,stem in [(False,'cadernos-de-prova'),(True,'correcao-comentada')]:
                n=compose(out/'simulados',stem,'Simulados de matemática' if not sol else 'Correção dos simulados',c['nome'],exam_pages(b,sol),'realizador' if sol else b,'Avaliação reservada');counts.append(dict(course=b,book=stem,pages=n));print(b,stem,n,flush=True)
    dump(COMMON/'pesquisa/documentos-gerados.json',counts)
    print('Documentos',len(counts),'páginas',sum(x['pages'] for x in counts),flush=True)

if __name__=='__main__':main()
