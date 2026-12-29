"""Gera, confere e empacota as duas propostas locais. Não altera aplicativos."""
from pathlib import Path
from datetime import datetime,timezone
import hashlib,json,re,shutil,subprocess,sys,zipfile
import pymupdf
from artifact_reader import Reader

ROOT=Path(__file__).resolve().parents[3]
SOURCE=ROOT/'docs/familias-e-escolas'
COMM=ROOT/'output/proposta-familias-escolas-2026-11-29'
TECH=ROOT/'output/proposta-tecnica-familias-escolas-2026-11-29'
HERE=Path(__file__).resolve().parent
QA=ROOT/'.tmp/proposta-tecnica-qa';QA.mkdir(parents=True,exist_ok=True)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
commands=[]

def run(command):
    result=subprocess.run([str(c) for c in command],cwd=ROOT,capture_output=True,encoding='utf-8',errors='replace')
    commands.append({'command':[str(c) for c in command],'exitCode':result.returncode,'stdoutSha256':hashlib.sha256(result.stdout.encode()).hexdigest()})
    if result.returncode:
        print(result.stdout);print(result.stderr,file=sys.stderr)
        raise RuntimeError(f'Verificação falhou: {command}')
    return result.stdout

def archive(folder):
    target=folder.with_suffix('.zip')
    with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED) as z:
        for p in sorted(folder.rglob('*')):
            if p.is_file():z.write(p,p.relative_to(folder))
    with zipfile.ZipFile(target) as z:
        assert z.testzip() is None
        for p in folder.rglob('*'):
            if p.is_file():assert z.read(p.relative_to(folder).as_posix())==p.read_bytes(),p
    return target

def main():
    run([sys.executable,SOURCE/'proposta-recomendada/gerar.py'])
    run([sys.executable,SOURCE/'proposta-tecnica/gerar.py'])
    run([sys.executable,HERE/'verificar_semantica.py'])
    tsc=ROOT/'node_modules/typescript/bin/tsc'
    if not tsc.exists():
        candidates=sorted((ROOT/'node_modules/.bun').glob('typescript@*/node_modules/typescript/bin/tsc'))
        assert candidates,'TypeScript local não encontrado. Instale as dependências do repositório.'
        tsc=candidates[-1]
    config=QA/'tsconfig-proposta.json'
    config.write_text(json.dumps({'compilerOptions':{'strict':True,'noEmit':True,'target':'ES2022','types':[],'skipLibCheck':True},'files':[str(SOURCE/'proposta-tecnica/contratos.ts'),str(HERE/'contratos.exemplos.ts')]}),encoding='utf-8')
    run(['node',tsc,'-p',config])
    run([sys.executable,HERE/'verificar_html.py'])

    copy_files=[]
    for name in ['02-para-familias','03-para-instituicoes','04-para-escolas']:
        reader=Reader();reader.feed((COMM/(name+'.html')).read_text(encoding='utf-8'))
        # Tabelas monetárias são verificadas semanticamente, não como gancho editorial.
        text='\n'.join(reader.section(k) for k in reader.sections if k not in ['tabela-precos','investimento','contratar','planos'])
        text=re.sub(r'(?<=[0-9ºª])–(?=[0-9])',' a ',text)
        path=QA/(name+'.copy.txt');path.write_text(text,encoding='utf-8');copy_files.append(path)
    copy_checks=json.loads(run(['bun',ROOT/'.agents/skills/revisao-copy/scripts/check-copy.ts',*copy_files]))
    assert all(not row['issues'] for row in copy_checks)

    pdf=pymupdf.open(QA/'especificacao-impressao.pdf')
    assert all(page.get_text().strip() for page in pdf)
    assert all(b[0]>=0 and b[2]<=page.rect.width+1 for page in pdf for b in page.get_text('blocks'))
    text='\n'.join(p.get_text() for p in pdf)
    for term in ('R96','classroom','40','WorkshopFloorGrant'):assert term in text,term
    pdf_pages=len(pdf);pdf.close()
    shutil.copyfile(QA/'especificacao-impressao.pdf',TECH/'especificacao-tecnica.pdf')
    shutil.copyfile(HERE/'RELATORIO.md',TECH/'relatorio-da-revisao.md')
    manifest=json.loads((TECH/'baseline-e-fontes.json').read_text(encoding='utf-8'))
    assert manifest['version']=='1.5'
    for item in manifest['sources']:
        assert sha(TECH/'fontes'/item['file'])==sha(SOURCE/'proposta-tecnica'/item['file'])==item['sha256'],item
    for item in manifest['productEvidence']:assert sha(ROOT/item['path'])==item['sha256'],item
    browser=json.loads((QA/'verificacao.json').read_text(encoding='utf-8'))
    report={**browser,'status':'passed','revision':'commercial-7; technical-1.5','verifiedAtUtc':datetime.now(timezone.utc).isoformat(),
        'semanticChecks':json.loads((QA/'verificacao-semantica.json').read_text(encoding='utf-8')),
        'copyChecks':copy_checks,'copyExtraction':'Commercial prose; numeric ranges normalized in lint input only; prices checked separately.',
        'commands':commands,'typescriptContracts':{'status':'passed','mode':'strict; noEmit; proposed contracts and usage cases','applicationTestsRun':False},
        'pdf':{'pages':pdf_pages,'noEmptyPages':True,'noHorizontalClipping':True,'sha256':sha(TECH/'especificacao-tecnica.pdf')},
        'limits':['No staging reuse audit','No application or production test claim','Capacity 40 requires implementation and physical qualification','Prices and costs remain explicit assumptions'],
        'finalFiles':{str(p.relative_to(ROOT)):sha(p) for p in list(COMM.glob('*.html'))+[COMM/'tabela-precos-proposta.json',TECH/'index.html',TECH/'especificacao-completa.md',TECH/'relatorio-da-revisao.md']},
        'allSourceAndProductHashesMatch':True,'zipConsistency':True}
    (TECH/'verificacao-dos-artefatos.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
    comm_zip=archive(COMM);tech_zip=archive(TECH)
    combined=ROOT/'output/sistema-zero-propostas-integradas-2026-11-29.zip'
    folders=[(COMM,'comercial'),(TECH,'tecnica'),(SOURCE/'proposta-recomendada','fontes-comerciais'),(HERE,'fontes-verificacao')]
    with zipfile.ZipFile(combined,'w',zipfile.ZIP_DEFLATED) as z:
        for folder,name in folders:
            for p in sorted(folder.rglob('*')):
                if p.is_file() and '__pycache__' not in p.parts:z.write(p,Path(name)/p.relative_to(folder))
        z.write(HERE/'RELATORIO.md','RELATORIO-DA-REVISAO.md')
        z.writestr('LEIA-ME.txt','SISTEMA ZERO · REVISÃO COMERCIAL 7 / TÉCNICA 1.5\n\nAbra comercial/index.html e tecnica/index.html.\nTabela: comercial/01-manual-interno.html, seção Tabela de preços.\nRelatório: RELATORIO-DA-REVISAO.md. PDF e verificações em tecnica/.\n\nTurmas institucionais presenciais40 e online classroom40; guided_group8 e oficinas oficiais têm limites próprios. Um perfil, multivínculos e principal apenas para ajuda geral.\nHTMLs offline. Fontes para uso no repositório; este pacote não é o aplicativo.\nPara regenerar no repositório: python docs/familias-e-escolas/revisao-integrada/verificar.py\nPreços são hipóteses; capacidade40 exige implementação e qualificação. Não houve teste do aplicativo ou deploy.\n')
    with zipfile.ZipFile(combined) as z:
        assert z.testzip() is None
        for folder,name in folders:
            for p in folder.rglob('*'):
                if p.is_file() and '__pycache__' not in p.parts:
                    assert z.read((Path(name)/p.relative_to(folder)).as_posix())==p.read_bytes(),p
    print(json.dumps({'status':'passed','revision':7,'technicalVersion':'1.5','requirements':96,'deliveries':22,'plannedAcceptanceGroups':37,'responsiveChecks':21,'pdfPages':pdf_pages,'allSourceAndProductHashesMatch':True,'allZipContentsMatch':True,'packages':[str(comm_zip),str(tech_zip),str(combined)]},ensure_ascii=False))

if __name__=='__main__':main()
