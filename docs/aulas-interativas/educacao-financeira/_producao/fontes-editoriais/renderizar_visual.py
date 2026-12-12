from pathlib import Path
import json,sys
from playwright.sync_api import sync_playwright
from projeto import BASE
sys.stdout.reconfigure(encoding='utf-8')
manifest=json.loads((BASE/'autoria/manifesto-visual.json').read_text(encoding='utf-8'))
if len(sys.argv)>1:manifest=[x for x in manifest if x['profile'] in sys.argv[1:]]
from paginacao_apostila import PAGINATE,AUDIT
reports=[]
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,executable_path=__import__('os').environ.get('SZ_CHROMIUM') or ('C:/Program Files/Google/Chrome/Application/chrome.exe' if __import__('os').name=='nt' else None))
    for entry in manifest:
        folder=Path(entry['screenshots']);folder.mkdir(parents=True,exist_ok=True)
        page=browser.new_page(viewport={'width':1000,'height':1200},device_scale_factor=1.25)
        page.goto(Path(entry['html']).as_uri());page.emulate_media(media='print')
        page.wait_for_function('window.bookReady || window.bookError', timeout=60000)
        if page.evaluate('window.bookError || null'):raise RuntimeError(page.evaluate('window.bookError'))
        count=page.locator('.page').count()
        audit=page.evaluate(AUDIT);audit['profile']=entry['profile']
        (folder/'layout.json').write_text(json.dumps(audit,ensure_ascii=False,indent=2),encoding='utf-8')
        page.locator('.capa-arte').screenshot(path=str(folder/'capa-arte.png'))
        diagrams=page.locator('.diagrama,.cena-didatica')
        for i in range(diagrams.count()):
            el=diagrams.nth(i);part=el.evaluate('(e)=>e.closest(".page").dataset.id');topic=next((a['part']['topic'] for a in json.loads((BASE/'apostilas'/f'{entry["profile"]}-conteudo.json').read_text(encoding='utf-8')) if a['part']['key']==part),None)
            if topic:el.screenshot(path=str(folder/f'diagrama-{topic}.png'))
        examples=page.locator('.case-diagram')
        for i in range(examples.count()):
            el=examples.nth(i);part=el.evaluate('(e)=>e.closest(".page").dataset.id').split('-continua-')[0]
            topic=next((a['part']['topic'] for a in json.loads((BASE/'apostilas'/f'{entry["profile"]}-conteudo.json').read_text(encoding='utf-8')) if a['part']['key']==part),None)
            if topic:el.screenshot(path=str(folder/f'caso-{topic}.png'))
        sheets=page.locator('.page')
        for i in range(count):sheets.nth(i).screenshot(path=str(folder/f'pagina-{i+1:03d}.png'))
        if audit['errors']:
            print(json.dumps(audit,ensure_ascii=False));raise RuntimeError('Limites de layout: '+entry['profile'])
        page.pdf(path=entry['pdf'],format='A4',print_background=True,prefer_css_page_size=True)
        Path(entry['html']).write_text(page.content(),encoding='utf-8')
        reports.append(audit);print(entry['profile'],count,'páginas; fontes e limites conferidos.',flush=True);page.close()
    browser.close()
report_path=BASE/'autoria/visual-final/relatorio.json'
if len(sys.argv)>1 and report_path.exists():
    previous=json.loads(report_path.read_text(encoding='utf-8'));reports=[r for r in previous if r['profile'] not in [x['profile'] for x in reports]]+reports
report_path.write_text(json.dumps(reports,ensure_ascii=False,indent=2),encoding='utf-8')
