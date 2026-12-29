from pathlib import Path
import json
from playwright.sync_api import sync_playwright

ROOT=Path(__file__).resolve().parents[4]
OUT=ROOT/'tmp/matematica-olimpica/inspecao';OUT.mkdir(exist_ok=True)
url='http://127.0.0.1:8771/docs/aulas-interativas-tecnico/matematica-olimpica/experiencias/index.html'
errors=[];checks=[]
with sync_playwright() as p:
    browser=p.chromium.launch(channel='chrome',headless=True)
    page=browser.new_page(viewport={'width':1440,'height':1100},device_scale_factor=1)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url+'?faixa=faisca');page.wait_for_function('window.szMath !== undefined')
    page.screenshot(path=str(OUT/'laboratorio-desktop.png'),full_page=True)
    tests=page.evaluate('''() => {
      let f=window.szMath.fold;
      return [f([[1,0],[0,1],[1,1],[2,1],[1,2],[1,3]]).valid,
      f([[0,0],[1,0],[2,0],[0,1],[1,1],[2,1]]).valid,
      f([[0,0],[1,0],[2,0],[3,0],[4,0],[5,0]]).valid,
      f([[0,0],[1,0],[2,0],[0,2],[1,2],[2,2]]).valid];
    }''')
    assert tests==[True,False,False,False],tests
    checks.append('planificação válida, retângulo, faixa e componentes separados')
    for lab in ['towers','nets','paths','invariants']:
        page.locator(f'nav button[data-lab="{lab}"]').click()
        assert page.locator('#workspace svg, #path-grid').count()>=1
        page.locator('#hint').click();assert page.locator('#hint-text').inner_text()
        page.locator('#newcase').click()
        assert page.locator('#feedback').inner_text()
    page.locator('nav button[data-lab="paths"]').click()
    page.locator('#path-predict').fill('6');page.locator('#path-check').click()
    assert 'combina' in page.locator('#feedback').inner_text()
    checks.append('contagem de seis caminhos em grade 3×3 sem bloqueio')
    page.locator('nav button[data-lab="nets"]').click();page.locator('#flat').click();page.locator('#fold').click();page.locator('#rotate').click()
    page.screenshot(path=str(OUT/'laboratorio-faces.png'),full_page=True)
    page.locator('#band').select_option('realizador');assert 'adult' in page.locator('body').get_attribute('class')
    checks.append('apresentação adulta por seleção de percurso')
    page.set_viewport_size({'width':390,'height':844});page.locator('#band').select_option('faisca')
    for lab in ['towers','nets','paths','invariants']:
        page.locator(f'nav button[data-lab="{lab}"]').click()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),lab
    page.screenshot(path=str(OUT/'laboratorio-mobile.png'),full_page=True)
    checks.append('quatro experiências sem rolagem horizontal em 390 px')
    assert page.locator('#listen').get_attribute('type')=='button'
    assert not errors,errors
    browser.close()
result=dict(checks=checks,errors=errors,nota='Áudio de prévia usa síntese do navegador; voz ElevenLabs ainda não gerada.')
(ROOT/'docs/aulas-interativas-tecnico/matematica-olimpica/pesquisa/verificacao-experiencias.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
print(json.dumps(result,ensure_ascii=False))
