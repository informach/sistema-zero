"""Confere a publicação real no Admin, sem matricular alunos ou alterar progresso."""
import json
from datetime import datetime, timezone
from pathlib import Path
from playwright.sync_api import sync_playwright
from contagem_publicacao import conferir_contagem

ROOT = Path(__file__).resolve().parents[4]
CACHE = ROOT / '.cache/olitef'
BASE = 'https://admin-staging-f8fe.up.railway.app'

def read(path):
    return json.loads(path.read_text(encoding='utf-8'))

def run(context):
    audit = read(CACHE / 'audit.json')
    catalogue = read(CACHE / 'catalogue-audit.json')
    assert len(audit['courses']) == 9 and all(c['status'] == 'published' for c in audit['courses'])
    assert len(catalogue['libraries']) == 34
    by_slug = {l['slug']: l for l in catalogue['libraries']}
    catalog = read(ROOT / 'docs/aulas-interativas/educacao-financeira/_producao/catalogo-nativo.json')
    for library in catalog['libraries']:
        current = by_slug[library['slug']]
        assert current['state'] == 'published'
        conferir_contagem(library, current)
    expected = sum(l['activities'] for l in catalog['libraries'])
    published = sum(l['publishedActivityCount'] for l in catalogue['libraries'])
    assert published == expected, (published, expected)
    assert sum(t['status'] == 'published' for t in catalogue['tracks']) == 7
    errors = []
    page = context.new_page()
    page.on('pageerror', lambda error: errors.append(str(error)))
    courses = []
    for course in audit['courses']:
        page.set_viewport_size({'width': 1440, 'height': 1000})
        page.goto(BASE + '/admin/membros/cursos/' + course['id'])
        page.get_by_role('link', name='Abrir aula', exact=True).first.wait_for(timeout=60000)
        assert not any(chr(code) in page.get_by_role('heading', level=1).inner_text() for code in [0x2014,0x2013])
        assert 'Publicado' in page.locator('main').inner_text()
        assert page.get_by_role('link', name='Abrir aula', exact=True).count() == len(course['lessons'])
        page.set_viewport_size({'width': 390, 'height': 844})
        page.wait_for_timeout(150)
        assert not page.evaluate('document.documentElement.scrollWidth > innerWidth + 1')
        courses.append(dict(id=course['id'],status='published',mobileHorizontalOverflow=False))
    page.set_viewport_size({'width': 1440, 'height': 1000})
    page.goto(BASE + '/admin/bibliotecas')
    page.get_by_role('heading', name='Bibliotecas de atividades', exact=True).wait_for(timeout=60000)
    for library in catalog['libraries']:
        title = read(ROOT / library['files'][0])['library']['title']
        button = page.get_by_role('button', name=title, exact=True)
        for attempt in range(20):
            if button.count(): break
            more = page.get_by_role('button', name='Ver mais bibliotecas', exact=True)
            more.wait_for(timeout=15000)
            more.click()
            page.wait_for_timeout(250)
        button.wait_for(timeout=15000)
        row = button.locator('xpath=ancestor::tr')
        total = by_slug[library['slug']]['activityCount']
        assert 'Publicada' in row.inner_text()
        assert row.get_by_role('cell', name=f"{library['activities']} de {total}", exact=True).count() == 1
    tracks = []
    for track in catalogue['tracks']:
        page.goto(BASE + '/admin/faixas/trilhas/' + track['id'])
        page.get_by_label('Nome da trilha', exact=True).wait_for(timeout=30000)
        assert not any(chr(code) in page.get_by_label('Nome da trilha', exact=True).input_value() for code in [0x2014,0x2013])
        text = page.locator('main').inner_text()
        assert ('No ar' if track['status'] == 'published' else 'Rascunho') in text
        tracks.append(dict(id=track['id'],status=track['status']))
    page.close()
    assert not errors, errors
    result = dict(checkedAt=datetime.now(timezone.utc).isoformat(),environment='staging',courses=courses,libraries=34,publishedActivities=published,tracks=tracks,pageErrors=errors,scope='Estados reais no Admin: nove catálogos publicados em desktop e celular, 34 bibliotecas com contagem publicada e nove trilhas. Não simula vídeo, matrícula nem progresso.')
    (CACHE / 'browser-publication.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(f'Publicação conferida na interface: 9 cursos, 34 bibliotecas, {published} atividades e 7 trilhas; 2 trilhas adultas pendentes.',flush=True)

if __name__ == '__main__':
    with sync_playwright() as p:
        browser = p.chromium.connect_over_cdp('http://localhost:9229')
        run(browser.contexts[0])
