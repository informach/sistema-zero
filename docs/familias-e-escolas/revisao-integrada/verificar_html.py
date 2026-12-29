from pathlib import Path
from playwright.sync_api import sync_playwright
import json,re,hashlib,zipfile

ROOT=Path(__file__).resolve().parents[3]
QA=ROOT/'.tmp/proposta-tecnica-qa'
QA.mkdir(parents=True,exist_ok=True)
COMM=ROOT/'output/proposta-familias-escolas-2026-11-29'
TECH=ROOT/'output/proposta-tecnica-familias-escolas-2026-11-29'
SOURCE=ROOT/'docs/familias-e-escolas/proposta-tecnica'

req=(SOURCE/'07-rastreabilidade.md').read_text(encoding='utf-8')
plan=(SOURCE/'06-entrega-qualidade.md').read_text(encoding='utf-8')
assert re.findall(r'^\| (R\d+) \|',req,re.M)==[f'R{i:02}' for i in range(1,97)]
assert set(re.findall(r'^\| (E\d+) \|',plan,re.M))=={f'E{i:02}' for i in range(22)}
assert set(re.findall(r'^\| (T\d+) \|',plan,re.M))=={f'T{i:02}' for i in range(1,38)}
for x in re.findall(r'\b[ET]\d{2}\b',req):
    assert x in plan,x

report={'requirements':96,'deliveries':22,'testGroups':37,'pages':[],'interactions':[]}
with sync_playwright() as p:
    browser=p.chromium.launch(channel='chrome',headless=True)
    page=browser.new_page()
    errors=[];external=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r: external.append(r.url) if r.url.startswith(('https://','http://')) else None)
    files=[TECH/'index.html']+sorted(COMM.glob('*.html'))
    for f in files:
        for width in (1440,768,390):
            page.set_viewport_size({'width':width,'height':1000})
            page.goto(f.as_uri(),wait_until='load')
            page.evaluate('document.fonts.ready')
            state=page.evaluate('''() => {
                const ids=[...document.querySelectorAll('[id]')].map(e=>e.id);
                return {overflow:document.documentElement.scrollWidth>innerWidth+1,
                 duplicateIds:ids.filter((x,i)=>ids.indexOf(x)!==i),
                 brokenAnchors:[...document.querySelectorAll('a[href^="#"]')].map(e=>e.getAttribute('href')).filter(h=>h.length>1&&!document.getElementById(h.slice(1))),
                 brokenLabels:[...document.querySelectorAll('label[for]')].map(l=>l.htmlFor).filter(id=>!document.getElementById(id)),
                 images:[...document.images].filter(i=>!i.complete||!i.naturalWidth).length,
                 fonts:document.fonts.check('18px Atkinson')&&document.fonts.check('18px Bricolage')};
            }''')
            assert not state['overflow'],(f.name,width,'overflow')
            assert not state['duplicateIds'],(f.name,state['duplicateIds'])
            assert not state['brokenAnchors'],(f.name,state['brokenAnchors'])
            assert not state['brokenLabels'],(f.name,state['brokenLabels'])
            assert state['images']==0 and state['fonts'],(f.name,'assets')
            if width in (1440,390):
                page.screenshot(path=str(QA/(('tecnica' if f.parent==TECH else f.stem)+f'.{width}.png')))
            if f.parent==COMM and f.name in ('02-para-familias.html','03-para-instituicoes.html','04-para-escolas.html'):
                text=page.locator('body').inner_text()
                for banned in ('75 minutos','Essencial Parceiro','encontro sugerido','R$ 13,55'):
                    assert banned not in text,(f.name,banned)
                assert 'Arquipélago Vagalume' in text and 'separad' in text,(f.name,'marca e adicionais')
            if width==1440:
                if f.parent==COMM and f.stem in ('02-para-familias','03-para-instituicoes','04-para-escolas'):
                    if f.stem=='04-para-escolas':
                        options=page.locator('#brief-students').inner_text()
                        assert 'Até 9' in options and '10 a 20' in options
                        page.locator('#brief-students').select_option(label='10 a 20')
                        assert '10 a 20' in page.locator('#brief-output').inner_text()
                    # Exercitar o fallback local, preservando a área de transferência real.
                    page.evaluate("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('test permission denied')}}})")
                    page.locator('#copy-brief').click()
                    assert 'Resumo selecionado' in page.locator('#copy-feedback').inner_text()
                    assert page.evaluate('getSelection().toString()')==page.locator('#brief-output').text_content()
                    report['interactions'].append(f.stem+'_brief_copy_fallback')
                report['pages'].append({'file':str(f.relative_to(ROOT)),'widths':[1440,768,390],**state})
    page.set_viewport_size({'width':1440,'height':1000})
    page.goto((TECH/'index.html').as_uri())
    assert page.locator('.chapter').count()==10
    # Conferir preservação de colunas e linhas entre Markdown e HTML de cada capítulo.
    table_records=[]
    for number,source in enumerate(sorted(SOURCE.glob('[0-9][0-9]-*.md')),1):
        expected=[];current=None;fence=False
        for line in source.read_text(encoding='utf-8').splitlines():
            if line.startswith('```'):fence=not fence;continue
            if fence:continue
            if not line.startswith('|'):
                current=None;continue
            cells=re.split(r'(?<!\\)\|',line)[1:-1]
            if current is None:
                current={'width':len(cells),'rows':-1};expected.append(current)
            else:
                assert len(cells)==current['width'],(source.name,'columns')
                current['rows']+=1
        tables=page.locator(f'#capitulo-{number} table')
        assert tables.count()==len(expected),(source.name,'tables merged or missing',tables.count(),len(expected))
        for index,dimensions in enumerate(expected):
            table=tables.nth(index)
            assert table.locator('thead th').count()==dimensions['width'],(source.name,index,'header columns')
            assert table.locator('tbody tr').count()==dimensions['rows'],(source.name,index,'body rows')
            for row in table.locator('tbody tr').all():assert row.locator('td').count()==dimensions['width']
        table_records.append({'chapter':source.name,'tables':len(expected),'columnsAndRowsPreserved':True})
    report['markdownTables']=table_records
    economic=page.locator('#capitulo-9 table').filter(has=page.locator('th',has_text='Custo alocado'))
    assert economic.count()==1 and economic.locator('thead th').count()==5
    assert '456,40' in economic.inner_text() and '396,32' in economic.inner_text()
    assert page.locator('#capitulo-7 tbody tr').count()==96
    page.locator('#req-filter').fill('T24')
    n=page.locator('#capitulo-7 tbody tr:visible').count()
    assert n>=2,n
    assert 'de 96 requisitos.' in page.locator('#req-count').inner_text()
    page.locator('#req-filter').fill('')
    page.locator('#search').fill('vagalume')
    assert 0<page.locator('.chapter:visible').count()<10
    page.locator('#search').fill('')
    page.locator('[data-service="auth"]').click()
    assert 'Auth' in page.locator('#service-detail').inner_text()
    page.locator('summary').click()
    assert page.locator('details').get_attribute('open') is not None
    page.set_viewport_size({'width':390,'height':844})
    page.locator('#menu').click()
    assert page.locator('#menu').get_attribute('aria-expanded')=='true'
    page.keyboard.press('Escape')
    assert page.locator('#menu').get_attribute('aria-expanded')=='false'
    report['interactions'].extend(['technical_search','matrix_filter','domain_diagram','contracts_expand','mobile_menu_escape'])
    page.set_viewport_size({'width':1440,'height':1000})
    page.goto((COMM/'02-para-familias.html').as_uri())
    page.locator('#family-plan').select_option('partner')
    assert '89,90' in page.locator('#family-result').inner_text()
    for tier,price in [('1','89,90'),('10','79,90'),('30','69,90'),('100','59,90')]:
        page.locator('#family-tier').select_option(tier)
        assert price in page.locator('#family-result').inner_text(),(tier,price)
    page.locator('#family-period').select_option('long')
    assert '349,00' in page.locator('#family-result').inner_text()
    page.locator('#family-plan').select_option('community')
    assert 'Arquipélago Vagalume incluído' in page.locator('#family-result').inner_text()
    page.locator('.present-button').click()
    page.keyboard.press('ArrowRight')
    page.keyboard.press('Escape')
    report['interactions'].extend(['family_partner_calculator','presentation_navigation_escape'])
    page.goto((COMM/'04-para-escolas.html').as_uri())
    for quantity,total in [('50','1.995,00'),('100','3.740,00'),('250','8.225,00')]:
        page.locator('#school-students').fill(quantity)
        assert total in page.locator('#school-result').inner_text(),(quantity,total)
    page.locator('#school-model').select_option('flex')
    page.locator('#school-students').fill('1')
    assert '499,00' in page.locator('#school-result').inner_text()
    report['interactions'].extend(['family_volume_tiers','family_prepaid','arquipelago_included_in_complete','graduated_reservation_calculator','flex_minimum_ten'])
    # A impressão é verificada separadamente do aplicativo; detalhes abrem no beforeprint.
    page.goto((TECH/'index.html').as_uri())
    page.pdf(path=str(QA/'especificacao-impressao.pdf'),format='A4',print_background=True)
    browser.close()
assert not errors,errors
assert not external,external
for folder in (COMM,TECH):
    for f in folder.glob('*.html'):
        for link in re.findall(r'(?:href|src)="([^"]+)"',f.read_text(encoding='utf-8')):
            if not link.startswith(('#','data:','https:','http:','mailto:')):
                assert (f.parent/link.split('#')[0]).exists(),(f.name,link)
report['jsErrors']=errors;report['networkRequests']=external
(QA/'verificacao.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps({'status':'passed','pages':len(report['pages']),'responsiveChecks':len(report['pages'])*3,'requirements':96,'deliveries':22,'testGroups':37,'interactions':report['interactions']},ensure_ascii=False))
