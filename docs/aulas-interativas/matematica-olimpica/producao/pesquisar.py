"""Captura reproduzível de fontes públicas; PDFs integrais ficam somente em tmp/."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urljoin
import hashlib, json, re
import requests
import pymupdf
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[4]
OUT = ROOT / 'tmp/matematica-olimpica/fontes'
OUT.mkdir(parents=True, exist_ok=True)
INDEX = Path(__file__).resolve().parents[1] / 'pesquisa/fontes.json'
jobs = []

def add(key, url, kind, note=''):
    jobs.append(dict(id=key, url=url, tipo=kind, nota=note))

add('canguru-programa', 'https://static.wixstatic.com/ugd/7aad12_e4850730edb3462799273e3dcfb75447.pdf', 'programa')
for i, level in enumerate('PEBCJS', 1):
    add(f'canguru-2025-{level}', f'https://alunoprovas.s3.us-east-1.amazonaws.com/arquivosescola/prova/2025/PDFs/{i:02d}_Nivel_{level}_CANGURU2025_PROVA_PORT.pdf', 'prova', f'Canguru {level}; conferir visualmente figuras não extraídas.')
add('mirim-banco-2025','https://cdnportaldaobmep.impa.br/portaldaobmep/uploads/material/d0pm2f8xtdcs4.pdf','banco')
add('mirim-banco-nivel-a','https://cdnportaldaobmep.impa.br/portaldaobmep/uploads/material/romi7ieqa5vs.pdf','banco')
add('obmep-pic-aritmetica','https://www.obmep.org.br/docs/apostila1.pdf','teoria')
add('obmep-pic-contagem','https://www.obmep.org.br/docs/apostila2.pdf','teoria')
add('obmep-pic-pitagoras','https://www.obmep.org.br/docs/apostila3.pdf','teoria')

def discover():
    for year in [2024, 2025]:
        url=f'https://20a.obmep.org.br/provas-{year}.htm'
        soup=BeautifulSoup(requests.get(url,timeout=20).content,'html.parser')
        for i,title in enumerate(soup.select('.line-title')):
            container=title.parent
            links=[a['href'] for a in container.find_all('a',href=True) if 'drive.google.com/file/d/' in a['href']][:2]
            for j,link in enumerate(links):
                fid=re.search('/d/([^/]+)',link).group(1)
                add(f'obmep-{year}-bloco-{i+1}-{j+1}',f'https://drive.google.com/uc?export=download&id={fid}','prova' if j==0 else 'solucao',f'{title.get_text(strip=True)}; bloco {i+1}; fonte {url}; link {link}; conferir fase no PDF.')
    script = requests.get('https://olimpiadamirim.obmep.org.br/static/js/main.0aa9413a.chunk.js', timeout=20).text
    for marker, year in [('Qs=', 2025), ('Gs=',2024),('_s=',2026)]:
        start=script.index(marker)
        stop=script.find('var ',start+len(marker))
        chunk=script[start:stop if stop>0 else start+5500]
        pairs=re.findall(r'link:"([^"]+)"[^}]*\},"([^"]+)"',chunk)[:8 if year!=2026 else 4]
        for i,(url,label) in enumerate(pairs):
            fid=re.search('/d/([^/]+)',url).group(1)
            add(f'mirim-{year}-{i+1}',f'https://drive.google.com/uc?export=download&id={fid}','prova-solucao',f'Link oficial: {url}; posição {i+1} no painel da edição: prova M1, prova M2, solução M1, solução M2 por fase.')
    # Materiais teóricos oficiais por tema, com os links publicados pelo Portal.
    for mid in [33,2,5,14,19,20,27,28,29,44,45,46,47]:
        url=f'https://portaldaobmep.impa.br/index.php/modulo/ver?modulo={mid}&tipo=7'
        try:
            soup=BeautifulSoup(requests.get(url,timeout=15).text,'html.parser')
            title=soup.title.get_text() if soup.title else f'Módulo {mid}'
            links=list(dict.fromkeys(a['href'] for a in soup.find_all('a',href=True) if '.pdf' in a['href']))
            for n,link in enumerate(links[:3],1): add(f'portal-{mid}-{n}',urljoin(url,link),'teoria',title)
        except Exception as e: print('Descoberta',mid,type(e).__name__,flush=True)

def fetch(job):
    try:
        r=requests.get(job['url'],timeout=25)
        if r.status_code!=200 or not r.content.startswith(b'%PDF'):
            return dict(job,status='nao-capturado',http=r.status_code)
        b=r.content;pdf=OUT/(job['id']+'.pdf');pdf.write_bytes(b)
        doc=pymupdf.open(stream=b,filetype='pdf')
        text='\n\n'.join(f'PÁGINA {i+1}\n'+p.get_text() for i,p in enumerate(doc))
        (OUT/(job['id']+'.txt')).write_text(text,encoding='utf-8')
        return dict(job,status='capturado',paginas=len(doc),caracteres=len(text),sha256=hashlib.sha256(b).hexdigest(),arquivoLocal=str(pdf.relative_to(ROOT)).replace('\\','/'))
    except Exception as e:return dict(job,status='nao-capturado',erro=type(e).__name__+': '+str(e)[:160])

if __name__=='__main__':
    discover()
    with ThreadPoolExecutor(max_workers=7) as pool:
        result=list(pool.map(fetch,jobs))
    INDEX.parent.mkdir(parents=True,exist_ok=True)
    INDEX.write_text(json.dumps({'consulta':'2026-12-12','criterio':'Captura não equivale a leitura; análise editorial em estudo-do-acervo.md.','fontes':result},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'capturados':sum(r['status']=='capturado' for r in result),'tentados':len(result),'paginas':sum(r.get('paginas',0) for r in result)},ensure_ascii=False),flush=True)
