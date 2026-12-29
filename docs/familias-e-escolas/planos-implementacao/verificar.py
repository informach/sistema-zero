"""Verificação documental dos planos; não executa código futuro do aplicativo."""
from __future__ import annotations
from datetime import datetime, timezone
from html.parser import HTMLParser
import hashlib
import json
import re
import shutil
import subprocess
import sys
import zipfile
from pathlib import Path
from urllib.parse import unquote, urlsplit

HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
sys.path.insert(0,str(HERE))
import gerar as g

QA=ROOT/'.tmp/planos-implementacao-qa'
QA.mkdir(parents=True,exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()


class Links(HTMLParser):
    def __init__(self):
        super().__init__();self.ids=[];self.links=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if 'id' in a:self.ids.append(a['id'])
        if tag in ('a','img','link','script'):
            for key in ('href','src'):
                if key in a:self.links.append(a[key])


def main():
    matrix=json.loads((HERE/'matriz.json').read_text(encoding='utf-8'))
    tasks=matrix['tasks']; byid={t['id']:t for t in tasks}
    assert len(tasks)==len(byid)==52
    reqs={r['id'] for r in matrix['requirements']}
    expected={f'R{i:02}' for i in range(1,97)}
    assert reqs==expected,(reqs^expected)
    assert {r for t in tasks for r in t['requirements']}==expected
    assert {x for t in tasks for x in t['deliveries']}=={f'E{i:02}' for i in range(22)}
    assert {x for t in tasks for x in t['acceptance']}=={f'T{i:02}' for i in range(1,38)}
    # Um gate final não pode ser a única tarefa declarando cobertura de um requisito.
    gates={'P1-21','P2-15','P3-09','P4-07'}
    assert {r for t in tasks if t['id'] not in gates for r in t['requirements']}==expected
    visiting=set();done=set()
    def visit(id):
        assert id in byid,id
        assert id not in visiting,('cycle',id)
        if id in done:return
        visiting.add(id)
        for d in byid[id]['deps']:
            assert int(d[1])<=int(id[1]),('future dependency',id,d)
            visit(d)
        visiting.remove(id);done.add(id)
    for id in byid:visit(id)
    assert len(done)==52
    assert matrix['codeBaseline']['stagingAnalyzed'] is False
    assert subprocess.check_output(['git','rev-parse','HEAD'],cwd=g.MAIN,text=True).strip()==g.BASE
    assert not subprocess.check_output(['git','status','--porcelain'],cwd=g.MAIN,text=True).strip()
    evidence=json.loads((g.OUT/'baseline-e-caminhos.json').read_text(encoding='utf-8'))
    for row in evidence['paths']:
        p=g.MAIN/row['path']
        assert p.exists()==row['mainExists'],row
        assert p.is_file()==row['mainIsFile'],row
        if p.is_file():assert sha(p)==row['sha256'],row['path']
    assert evidence['designReference']['screens']==41
    assert evidence['designReference']['sha256']==sha(g.OUT/'referencias/design/referencia-direcao.html')
    assert evidence['designReference']['visuallyReviewed']==['A1','B5','C2','D2','E2']

    md_files=[g.PLANS/'2026-11-29-implantacao-por-publico.md']+[g.PLANS/g.filename(n) for n in g.PHASES]
    placeholder=re.compile(r'\b(TODO|TBD|FIXME)\b|fill in details|implement later')
    for p in md_files:
        body=p.read_text(encoding='utf-8')
        assert not placeholder.search(body),p.name
        if '-fase-' in p.name:
            assert '**Goal:**' in body and '**Architecture:**' in body and '**Spec:**' in body
            assert '## Global Constraints' in body and 'V01–V12' in body
        for link in re.findall(r'\]\(([^)]+)\)',body):
            if link.startswith(('#','http:','https:')):continue
            assert (p.parent/unquote(link.split('#')[0])).resolve().exists(),(p.name,link)
    assert sum(p.read_text(encoding='utf-8').count('### P') for p in md_files)==52
    for n in g.PHASES:
        body=(g.PLANS/g.filename(n)).read_text(encoding='utf-8')
        for t in tasks:
            if t['id'].startswith(f'P{n}-'):
                assert f"### {t['id']} ·" in body,t['id']
                assert g.testpath(t) in body,t['id']
    # Compilar só os contratos de teste escritos no plano, não o aplicativo ou implementação inexistente.
    typed=QA/'probes';typed.mkdir(exist_ok=True)
    shim=typed/'bun-test.d.ts'
    shim.write_text('declare module "bun:test" { export function expect<T>(value:T): { toBe(expected:unknown):void; toEqual(expected:T):void; toBeNull():void; toBeLessThanOrEqual(expected:number):void; }; }\n',encoding='utf-8')
    typed_files=[shim]
    for t in tasks:
        p=typed/(t['id']+'.ts');p.write_text(g.contract_code(t),encoding='utf-8');typed_files.append(p)
    config=typed/'tsconfig.json'
    config.write_text(json.dumps({'compilerOptions':{'strict':True,'noEmit':True,'target':'ES2022','module':'ESNext','moduleResolution':'Bundler','types':[],'skipLibCheck':True},'files':[str(p) for p in typed_files]}),encoding='utf-8')
    candidates=[ROOT/'node_modules/typescript/bin/tsc']+sorted((ROOT/'node_modules/.bun').glob('typescript@*/node_modules/typescript/bin/tsc'))
    tsc=next(p for p in candidates if p.exists())
    result=subprocess.run(['node',str(tsc),'-p',str(config)],cwd=ROOT,capture_output=True,text=True)
    assert result.returncode==0,result.stdout+result.stderr

    reader=Links();reader.feed((g.OUT/'index.html').read_text(encoding='utf-8'))
    assert len(reader.ids)==len(set(reader.ids)), 'duplicate id'
    for link in reader.links:
        if link=='verificacao.json':continue  # Escrito ao final desta verificação.
        if link.startswith(('#','data:','http:','https:','mailto:')):
            if link.startswith('#'):assert link[1:] in reader.ids,link
            continue
        path=unquote(urlsplit(link).path)
        assert (g.OUT/path).exists(),link
    from playwright.sync_api import sync_playwright
    import pymupdf
    browser_checks=[]; errors=[]; external=[]; pdfs=[]
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='chrome',headless=True)
        page=browser.new_page()
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('request',lambda r:external.append(r.url) if r.url.startswith(('http:','https:')) else None)
        for width in (1440,768,390):
            page.set_viewport_size({'width':width,'height':1000})
            page.goto((g.OUT/'index.html').as_uri(),wait_until='load')
            assert page.locator('article').count()==6
            assert page.locator('h3').filter(has_text=re.compile(r'^P[1-4]-\d\d')).count()==52
            assert page.evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'),width
            page.locator('#query').fill('P2-13');page.locator('#find').click()
            assert 'encontrada' in page.locator('#status').inner_text()
            page.locator('nav a').filter(has_text='Design e UX').click()
            assert page.url.endswith('#documento-5')
            assert page.evaluate('document.documentElement.scrollWidth<=window.innerWidth+1'),('design',width)
            page.goto((g.OUT/'index.html').as_uri())
            page.screenshot(path=str(QA/f'leitor-{width}.png'))
            browser_checks.append({'width':width,'noPageOverflow':True,'search':True,'designNavigation':True})
        page.set_viewport_size({'width':1440,'height':1000})
        page.goto((g.OUT/'index.html').as_uri())
        for n in range(1,5):
            page.evaluate('(n)=>{document.querySelectorAll("article").forEach(a=>a.style.display=a.id==="documento-"+n?"block":"none");document.querySelector(".hero").style.display="none"}',n)
            target=g.OUT/f'fase-{n}-{g.PHASES[n][0]}.pdf'
            page.pdf(path=str(target),format='A4',print_background=True,margin={'top':'12mm','bottom':'12mm','left':'10mm','right':'10mm'})
            doc=pymupdf.open(target)
            assert len(doc)>0
            assert all(pg.get_text().strip() for pg in doc),('empty pdf page',n)
            clipped=[]
            for i,pg in enumerate(doc):
                for block in pg.get_text('blocks'):
                    if block[0]<-0.5 or block[2]>pg.rect.width+1:clipped.append((i,block[:4]))
            assert not clipped,('pdf clipped',n,clipped[:3])
            pdfs.append({'file':target.name,'pages':len(doc),'sha256':sha(target),'emptyPages':0,'horizontalClipping':False})
            doc.close()
        browser.close()
    assert not errors,errors
    assert not external,external
    # Fontes editáveis suficientes para regenerar no repositório, sem caches/segredos.
    sources=g.OUT/'fontes';sources.mkdir(exist_ok=True)
    for p in HERE.iterdir():
        if p.is_file() and p.suffix in ('.py','.md','.json'):shutil.copyfile(p,sources/p.name)
    report={'status':'passed','version':'1.0','verifiedAtUtc':datetime.now(timezone.utc).isoformat(),'codeBaseline':matrix['codeBaseline'],'tasks':52,'requirements':96,'deliveries':22,'plannedAcceptanceGroups':37,'visualAcceptanceChecks':12,'coverageComplete':True,'nonGateCoverageComplete':True,'dependencyDag':'passed','mainFileHashesMatch':True,'typedAcceptanceProbes':{'count':52,'strictTypecheck':'passed','scope':'test-contract sketches only; no application test executed'},'responsiveChecks':browser_checks,'pdfs':pdfs,'jsErrors':errors,'externalRequests':external,'applicationTestsRun':False,'deployPerformed':False,'sourceHashes':{str(p.relative_to(ROOT)):sha(p) for p in md_files+[HERE/'dados.py',HERE/'fases_institucionais.py',HERE/'fase_consolidacao.py',HERE/'gerar.py',HERE/'verificar.py',HERE/'diretrizes-visuais.md']},'productSha256':{'reader':sha(g.OUT/'index.html'),'matrix':sha(g.OUT/'matriz.json')},'limits':['Coverage is documentary; real execution evidence must be attached by implementers','Physical tablet and capacity40 qualification remain future work','Adult buyer count/access terms require authorized inventory; not assumed from the conversation']}
    (g.OUT/'verificacao.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    target=g.OUT.with_suffix('.zip')
    with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED) as z:
        for p in sorted(g.OUT.rglob('*')):
            if p.is_file():z.write(p,p.relative_to(g.OUT))
    with zipfile.ZipFile(target) as z:
        assert z.testzip() is None
        for p in g.OUT.rglob('*'):
            if p.is_file():assert z.read(p.relative_to(g.OUT).as_posix())==p.read_bytes(),p
    print(json.dumps({'status':'passed','tasks':52,'requirements':96,'plannedAcceptanceGroups':37,'typedProbes':52,'responsiveChecks':3,'pdfs':pdfs,'zip':str(target),'applicationTestsRun':False},ensure_ascii=False))

if __name__=='__main__':main()
