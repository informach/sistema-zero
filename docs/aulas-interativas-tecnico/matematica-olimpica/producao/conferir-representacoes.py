from pathlib import Path
import json
from playwright.sync_api import sync_playwright
from gerar_conteudo import ROOT,COMMON,dump

def main():
    out=ROOT/'tmp/matematica-olimpica/inspecao';errors=[];checks=[]
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='chrome',headless=True);page=browser.new_page(viewport={'width':1200,'height':1100})
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto('http://127.0.0.1:8771/docs/aulas-interativas-tecnico/matematica-olimpica/experiencias/representacao.html')
        page.get_by_text('Minha representação com peças',exact=True).click()
        for i in range(5):page.get_by_role('button',name='Peça redonda',exact=True).click()
        board=page.locator('svg[role="group"]');tokens=board.locator('g[role="button"]')
        assert tokens.count()==5
        assert all(' 50)' in t for t in tokens.evaluate_all('(nodes)=>nodes.map(n=>n.getAttribute("transform"))'))
        checks.append('cinco peças em uma fila única, sem quebra de linha')
        page.get_by_role('button',name='Esquerda',exact=True).click()
        assert '450 50' in tokens.last.get_attribute('transform')
        assert 'espaço vazio' in page.locator('[role="status"]').inner_text()
        checks.append('um movimento sobre outra peça é recusado sem esconder a coleção')
        page.get_by_role('button',name='Baixo',exact=True).click();assert '150)' in tokens.last.get_attribute('transform')
        page.get_by_role('button',name='Desfazer',exact=True).click();assert ' 50)' in tokens.last.get_attribute('transform')
        page.get_by_role('button',name='Girar',exact=True).click();assert 'rotate(45)' in tokens.last.get_attribute('transform')
        checks.append('mover, girar e desfazer preservam a coleção')
        board.scroll_into_view_if_needed();rect=board.bounding_box();page.mouse.move(rect['x']+rect['width']/24,rect['y']+rect['height']/10);page.mouse.down();page.mouse.move(rect['x']+rect['width']*4.5/12,rect['y']+rect['height']*3.5/5,steps=8);page.mouse.up()
        assert '450 350' in tokens.first.get_attribute('transform'),tokens.first.get_attribute('transform')
        tokens.first.focus();page.keyboard.press('ArrowLeft');assert '350 350' in tokens.first.get_attribute('transform')
        checks.append('arrasto e teclado funcionam como alternativas')
        page.get_by_role('button',name='Usar a representação no meu registro',exact=True).click();assert 'Minha representação:' in page.locator('#answer').input_value()
        page.screenshot(path=str(out/'representacao-desktop.png'),full_page=True)
        page.reload();page.get_by_text('Minha representação com peças',exact=True).click();assert page.locator('svg[role="group"] g[role="button"]').count()==5
        checks.append('rascunho retomado no mesmo aparelho e descrição incluída no registro')
        page.set_viewport_size({'width':390,'height':844});assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.get_by_role('button',name='Ampliar as peças',exact=True).click()
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.get_by_role('button',name='Ver a malha toda',exact=True).click()
        page.screenshot(path=str(out/'representacao-mobile.png'),full_page=True)
        page.add_init_script('Storage.prototype.setItem = function(){ throw new Error("Armazenamento indisponível neste teste"); };')
        page.reload();page.get_by_text('Minha representação com peças',exact=True).click()
        page.get_by_role('button',name='Peça redonda',exact=True).click()
        assert page.get_by_text('Este navegador não conseguiu guardar o rascunho.',exact=False).is_visible()
        checks.append('falha de armazenamento mantém a interação e informa que o rascunho não foi salvo')
        assert not errors,errors
        browser.close()
    dump(COMMON/'pesquisa/verificacao-representacoes.json',dict(checks=checks,errors=errors,limite='Teste funcional isolado do mesmo componente usado no player. A representação auxiliar fica no aparelho; a resposta e a montagem nativa seguem o fluxo da plataforma.'))
    print(json.dumps(dict(checks=len(checks),errors=errors)))

if __name__=='__main__':main()
