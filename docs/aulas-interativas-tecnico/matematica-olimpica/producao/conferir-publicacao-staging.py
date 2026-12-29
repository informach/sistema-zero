"""Relê os estados publicados no BFF e na interface reais, sem gravar progresso de aluno."""
from pathlib import Path
from datetime import datetime, timezone
import json
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[4]
COMMON = ROOT / 'docs/aulas-interativas-tecnico/matematica-olimpica'
CACHE = ROOT / '.cache/matematica-staging'
BASE = 'https://admin-staging-f8fe.up.railway.app'


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def main():
    receipt = read(COMMON / 'pesquisa/cadastro-staging.json')
    audit = read(CACHE / 'operations/audit.json')
    assert all(c['status'] == 'published' for c in audit['courses'])
    errors = []
    checks = []
    with sync_playwright() as p:
        browser = p.chromium.connect_over_cdp('http://localhost:9229')
        context = browser.contexts[0]
        page = context.new_page()
        page.on('pageerror', lambda error: errors.append(str(error)))
        try:
            page.goto(BASE + '/admin/faixas/matriz')
            row = page.get_by_role('row').filter(has=page.get_by_role('rowheader', name='Matemática', exact=True))
            row.get_by_role('link').first.wait_for(timeout=60000)
            assert row.get_by_role('link').count() == 7
            checks.append(dict(flow='matrix', studentTracks=7))
            for course in receipt['courses']:
                page.set_viewport_size({'width': 1440, 'height': 1000})
                page.goto(course['courseUrl'])
                page.get_by_role('link', name='Abrir aula', exact=True).first.wait_for(timeout=60000)
                assert 'Publicado' in page.locator('main').inner_text()
                page.set_viewport_size({'width': 390, 'height': 844})
                assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
                checks.append(dict(flow='published-course', profile=course['profile'], mobileHorizontalOverflow=False))
                page.goto(course['trackUrl'])
                page.get_by_label('Nome da trilha', exact=True).wait_for(timeout=60000)
                assert 'No ar' in page.locator('main').inner_text()
                checks.append(dict(flow='published-track', profile=course['profile']))
            for library in audit['libraries']:
                response = context.request.get(BASE + '/api/activity-library/libraries/' + library['id'])
                assert response.status == 200, (library['slug'], response.status)
                actual = response.json()
                assert actual['id'] == library['id'] and actual['state'] == 'published'
                assert actual['publishedActivityCount'] == actual['activityCount'] == library['activityCount']
            checks.append(dict(flow='published-libraries', libraries=len(audit['libraries']), activities=sum(l['publishedActivityCount'] for l in audit['libraries'])))
            assert not errors, errors
            result = dict(checkedAt=datetime.now(timezone.utc).isoformat(), environment='staging', checks=checks, pageErrors=errors, scope='Conferência autenticada no Admin de cursos, trilhas e bibliotecas publicados. Sem matrícula ou progresso de aluno. O navegador do aluno exige seu próprio código de acesso, não disponível nesta sessão.')
            (COMMON / 'pesquisa/publicacao-testada-staging.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
            print(json.dumps(dict(checks=len(checks), libraries=len(audit['libraries']), pageErrors=errors)))
        finally:
            page.close()


if __name__ == '__main__':
    main()
