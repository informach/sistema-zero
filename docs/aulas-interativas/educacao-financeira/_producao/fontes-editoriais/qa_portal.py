from pathlib import Path
import json,sys
from playwright.sync_api import sync_playwright
from projeto import BASE
OUT=BASE/'autoria/qa-portal';OUT.mkdir(exist_ok=True)
sys.stdout.reconfigure(encoding='utf-8')
checks=[];errors=[]
def check(name,ok,detail=None):
    checks.append(dict(name=name,passed=bool(ok),detail=detail))
    if not ok:errors.append(name)
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,executable_path=__import__('os').environ.get('SZ_CHROMIUM') or ('C:/Program Files/Google/Chrome/Application/chrome.exe' if __import__('os').name=='nt' else None))
    page=browser.new_page(viewport={'width':1440,'height':1050},device_scale_factor=1)
    page.on('pageerror',lambda error:errors.append(str(error)))
    for width,label in [(1440,'desktop'),(390,'mobile')]:
        page.set_viewport_size({'width':width,'height':1050});page.goto((BASE/'COMECE-AQUI.html').as_uri());page.evaluate('()=>document.fonts.ready')
        check('Home sem rolagem horizontal '+label,page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
        check('Nove percursos '+label,page.locator('.course-card').count()==9)
        page.screenshot(path=str(OUT/f'home-{label}.png'),full_page=True)
    for folder in (BASE/'treinamento').iterdir():
        if folder.is_dir() and (folder/'percurso.html').exists():
            page.goto((folder/'percurso.html').as_uri());check('Percurso móvel '+folder.name,page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    page.set_viewport_size({'width':1440,'height':1050});page.goto((BASE/'experiencias/laboratorio.html').as_uri());page.evaluate('()=>document.fonts.ready')
    check('Protótipo carrega',page.locator('#labTitle').inner_text()=='O dinheiro tem um lugar')
    # O mouse, o teclado e os botões atuam sobre o mesmo estado conservado.
    page.locator('.piece').first.focus();page.keyboard.press('Enter');page.get_by_role('button',name='Mover para usado',exact=True).click()
    check('Operação por teclado conserva peças',page.evaluate('state.spent===1&&c().blocks-state.spent-state.saved===c().blocks-1'))
    page.locator('#prediction').fill('Quero comparar os destinos.');page.locator('#explanation').fill('Cada peça saiu do disponível.')
    page.evaluate('newCase();newCase()')
    check('Dois casos preservam montagem e notas',page.evaluate("state.spent===1&&document.getElementById('prediction').value==='Quero comparar os destinos.'"))
    page.locator('#profile').select_option('realizador');page.locator('#tier').select_option('avancado')
    page.screenshot(path=str(OUT/'experiencia-orcamento-desktop.png'),full_page=True)
    rows=page.evaluate('data.map(x=>({p:x.ageBand,t:x.difficultyWithinBand,f:x.family,key:x.key}))')
    for row in rows:
        page.evaluate('r=>{$("profile").value=r.p;$("tier").value=r.t;selectConfig();$("family").value=r.f;load()}',row)
        check('Configuração disponível '+row['key'],page.evaluate('active.key')==row['key'])
        if row['f']=='orcamento':
            page.evaluate("()=>{dragSource='available';for(let i=0;i<c().spend;i++)move('spent');for(let i=0;i<c().save;i++)move('saved');check()}")
            check('Orçamento válido '+row['key'],'atende ao compromisso' in page.locator('#feedback').inner_text())
        elif row['f']=='juros':
            page.evaluate('step();step();check()');check('Mudança de base '+row['key'],page.locator('tbody tr').count()==3)
            if row['p']=='explorador':
                check('Explorador conta grupos em vez de porcentagem '+row['key'],'%' not in page.locator('#scene').inner_text() and 'Capital' not in page.locator('#scene').inner_text())
                check('Explorador vê os seis grupos concretos '+row['key'],page.locator('#scene [aria-label$="fichas"]').evaluate_all('(xs)=>xs.map(x=>x.children.length)')==[2,2,4,4,6,8])
        elif row['f']=='cesta':page.evaluate('state.period=1;render();check()')
        elif row['f']=='liquidez':page.evaluate('choose(0);check()')
        elif row['f']=='ofertas':page.evaluate('state.period=1;render();choose(0);check()')
        elif row['f']=='contratos':page.evaluate('choose(1);state.period=1;render();check()')
        check('Alternativas adequadas ao perfil '+row['key'],page.locator('#examOptions input').count()==(3 if row['p']=='faisca' else 5))
        page.evaluate('()=>{document.querySelectorAll("#examOptions input")[c().exam.correct].checked=true;checkExam()}')
        check('Conferência de transferência '+row['key'],'Resposta compatível' in page.locator('#transferResult').inner_text())
        page.evaluate('newCase()');check('Novo caso '+row['key'],page.evaluate('variant')==1)
    for family in ['juros','cesta','liquidez','ofertas','contratos']:
        page.evaluate('f=>{$("profile").value="visionario";$("tier").value="avancado";selectConfig();$("family").value=f;load()}',family)
        if family=='juros':page.evaluate('step();step();check()')
        if family=='cesta':page.evaluate('state.period=1;render();check()')
        page.screenshot(path=str(OUT/f'experiencia-{family}-desktop.png'),full_page=True)
    page.set_viewport_size({'width':390,'height':1000});page.screenshot(path=str(OUT/'experiencia-mobile.png'),full_page=True)
    check('Protótipo móvel sem corte horizontal',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    page.goto((BASE/'treinamento/explorador/basico-atividades.html').as_uri());page.screenshot(path=str(OUT/'biblioteca-mobile.png'),full_page=True)
    check('Biblioteca móvel',page.evaluate('document.documentElement.scrollWidth<=innerWidth'))
    check('Soluções fora da página de tentativa','feedbackByChoice' not in page.content() and 'correctAnswer' not in page.content())
    browser.close()
report=dict(checks=checks,errors=errors,scope='Navegação local, estados dos seis protótipos, teclado, responsividade e configurações; não valida importação nativa nem eficácia pedagógica.')
(OUT/'relatorio.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(len(checks),'verificações;',len(errors),'falhas');print(errors[:10])
if errors:raise SystemExit(1)
