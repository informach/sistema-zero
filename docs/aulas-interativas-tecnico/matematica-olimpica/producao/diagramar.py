"""Apostilas e provas: páginas compostas e conferência de limites.

O Caderno de desafios e as Resoluções saem de `caderno-de-desafios/`; o do Faísca e do Explorador, de `caderno-da-familia/`.
As apostilas do Faísca, do Explorador, do Construtor, do Inventor, do Arquiteto, do Visionário, da família e de quem ensina saem de `apostilas/`.
"""
from pathlib import Path
import json
from gerar_conteudo import ROOT,COMMON,BANDS,folder,dump
from ilustracoes import concept,question_figure,save_png
from linguagem import short_caption

APOSTILAS_NOVAS=('faisca','explorador','construtor','inventor','arquiteto','visionario','pais','professores')

def para(text,**kw):return dict(type='text',text=text,**kw)
def pic(path,height=270,alt=''):return dict(type='image',path=Path(path).relative_to(ROOT).as_posix(),height=height,alt=alt)

def compose(out,stem,title,subtitle,pages,band,booktype='Apostila do curso'):
    """A receita canônica faz a renderização; este estágio exporta conteúdo, sem desenhar layout."""
    out.mkdir(parents=True,exist_ok=True)
    for i,p in enumerate(pages,1):p['id']=f'{stem}-p{i:04d}'
    dump(out/(stem+'.conteudo.json'),dict(version=1,stem=stem,title=title,subtitle=subtitle,band=band,booktype=booktype,pages=pages))
    return len(pages)+1

def course_pages(c):
    out=ROOT/c['pasta'];b=c['band'];pages=[]
    if b!='faisca':
        for start in range(0,len(c['aulas']),12):
            lines=[f'{a["numero"]:02d}. {a["titulo"]}' for a in c['aulas'][start:start+12]]
            pages.append(dict(title='Seu mapa de estudo' if b not in ['pais','professores'] else 'O percurso da formação',blocks=[para('\n'.join(lines),size=12),para(c['apoio'],size=10)]))
    for a in c['aulas']:
        image=out/a['ilustracao'];caption=short_caption(b,a)
        pages.append(dict(title=a['titulo'],kicker=f'Aula {a["numero"]} · Observe a ideia',blocks=[pic(image,365 if b=='faisca' else 290,a['descricaoIlustracao']),para(caption,size=19 if b=='faisca' else 14 if b=='explorador' else 12),para('Mostre com peças, desenho ou apontamento.' if b=='faisca' else 'Faça uma previsão. Compare. Explique o que descobriu.',size=15 if b=='faisca' else 11)]))
        if b=='faisca':
            q=a['verificacao'];fig=question_figure(q);p=out/'materiais/ilustracoes'/f'{a["numero"]:02d}-sua-vez.png'
            save_png(fig or concept(a['id'],b),p)
            pages.append(dict(title='Sua vez de descobrir',kicker=f'Aula {a["numero"]} · Experimente',blocks=[pic(p,360),para(q['prompt'],size=18),para('Como você sabe? Mostre sua ideia.',size=17)]))
        elif b in ['pais','professores']:
            parts=a['partes'];pages.append(dict(title='Um caso para analisar',kicker=f'Aula {a["numero"]} · Aplicação',blocks=[para(parts[1]['fala'],size=12),para('Para fazer: '+a['experiencia'],size=12),para('Critério para rever sua proposta: '+a['verificacao']['solution'],size=11),pic(image,200)]))
        else:
            units=a.get('unidades',[])
            for start in range(0,len(units),2):
                blocks=[]
                for u in units[start:start+2]:
                    blocks.append(para(u['titulo'],size=16,role='unit-start'))
                    if u.get('mediacao'):blocks.append(para(u['mediacao']['antes'],size=12 if b=='explorador' else 11))
                    elif b not in ['explorador']:blocks.append(para(u['explicacao'],size=11))
                    blocks.append(para(u['exemplo']['pergunta'],size=14 if b=='explorador' else 11.5));blocks.append(para('Confira o raciocínio: '+u['exemplo']['resolucao'],size=12 if b=='explorador' else 11))
                if start==0:blocks.append(pic(image,150))
                pages.append(dict(title='Veja o raciocínio',kicker=f'Aula {a["numero"]} · Exemplos comentados',blocks=blocks))
            if not units:pages.append(dict(title='Uma relação para aplicar',kicker=f'Aula {a["numero"]} · Confira',blocks=[para(a['teoria'],size=11.5),para(a['verificacao']['prompt'],size=12),para(a['verificacao']['solution'],size=11),pic(image,190)]))
    return pages

def exam_pages(b,solutions=False):
    pages=[]
    for p in sorted((folder(b)/'simulados').glob('*.privado.json')):
        e=json.loads(p.read_text(encoding='utf-8'));pages.append(dict(title=e['titulo'],blocks=[para(e['nota'],size=12),para(f'{e["questoes"]} questões · duração de referência: {e["minutos"]} minutos.'),para(e['regra']),para('Nome: __________________________________\nData: ___________________\n\nReserve esta tentativa para depois da prática. Ajuda na solução e correção somente após o encerramento. A escola deve conferir as condições de acessibilidade e regras da edição oficial.')] ))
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
        if b not in APOSTILAS_NOVAS:
            pages=course_pages(c);n=compose(out/'materiais','apostila',c['curso'],c['nome']+' · '+c['idade'],pages,b);counts.append(dict(course=b,book='apostila',pages=n));print(b,'apostila',n,flush=True)
        if b in BANDS:
            if list((out/'simulados').glob('*.privado.json')):
                for sol,stem in [(False,'cadernos-de-prova'),(True,'correcao-comentada')]:
                    n=compose(out/'simulados',stem,'Simulados de matemática' if not sol else 'Correção dos simulados',c['nome'],exam_pages(b,sol),'realizador' if sol else b,'Avaliação reservada');counts.append(dict(course=b,book=stem,pages=n));print(b,stem,n,flush=True)
    dump(COMMON/'pesquisa/documentos-gerados.json',counts)
    print('Documentos',len(counts),'páginas',sum(x['pages'] for x in counts),flush=True)

if __name__=='__main__':main()
