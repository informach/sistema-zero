"""Abre os arquivos como o leitor, sem chamar o paginador por fora."""
from pathlib import Path
import json,sys
from playwright.sync_api import sync_playwright
from projeto import BASE
from projeto import REPO as REPOSITORY
REPO=REPOSITORY/'docs/aulas-interativas'
manifest=json.loads((BASE/'autoria/manifesto-visual.json').read_text(encoding='utf-8'))
report=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,executable_path=__import__('os').environ.get('SZ_CHROMIUM') or ('C:/Program Files/Google/Chrome/Application/chrome.exe' if __import__('os').name=='nt' else None))
    for item in manifest:
        band=item['profile'];target={'realizador-responsaveis':'pais','realizador-educadores':'professores'}.get(band,band)
        path=REPO/target/'educacao-financeira/apostila.html' if '--repo' in sys.argv else Path(item['html'])
        page=browser.new_page(viewport={'width':1100,'height':1000})
        errors=[];page.on('pageerror',lambda err:errors.append(str(err)))
        page.goto(path.as_uri());page.wait_for_function('window.bookReady || window.bookError',timeout=60000)
        error=page.evaluate('window.bookError || null')
        assert not error,(band,error)
        audit=page.evaluate('window.bookAudit');assert not audit['errors'],(band,audit)
        assert not errors,(band,errors)
        before=page.locator('.page').count();text=page.locator('body').inner_text()
        page.reload();page.wait_for_function('window.bookReady || window.bookError',timeout=60000)
        assert page.locator('.page').count()==before and page.locator('body').inner_text()==text
        assert page.evaluate('[...document.images].every(x=>x.complete&&x.naturalWidth>0)')
        report.append(dict(profile=band,path=str(path),openedDirectly=True,stableAfterReload=True,**audit));page.close()
    browser.close()
out=BASE/'autoria'/('qa-html-repositorio.json' if '--repo' in sys.argv else 'qa-html-direto.json')
out.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print('Nove HTMLs abertos diretamente, imagens carregadas, recarga estavel e nenhum conteudo na area do rodape.')
