"""E2E real, sem publicar: requer Chrome autenticado no Admin, CDP local 9229."""
from pathlib import Path
from datetime import datetime, timezone
import json
import time
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[4]
COMMON = ROOT / 'docs/aulas-interativas-tecnico/matematica-olimpica'
CACHE = ROOT / '.cache/matematica-staging'
OUT = CACHE / 'ui'
BASE = 'https://admin-staging-f8fe.up.railway.app'
OUT.mkdir(parents=True, exist_ok=True)

def read(path):
    return json.loads(path.read_text(encoding='utf-8'))

def cases():
    result = {}
    catalog = read(COMMON / 'producao/catalogo-staging.json')
    for library in catalog['libraries']:
        for file in library['files']:
            imported = read(CACHE / 'imports' / (hashlib.sha256(file.encode()).hexdigest()[:20] + '.json'))
            by_key = {a['key']: a for a in imported['items']}
            for activity in read(ROOT / file)['activities']:
                steps = activity['content']['variants'][0]['steps']
                for index, step in enumerate(steps):
                    interaction = step.get('workspace', {}).get('interaction')
                    if not interaction:
                        continue
                    kind = interaction['kind']
                    if kind in ('numeric', 'choice', 'justification', 'lab') and kind not in result:
                        result[kind] = {'draftId': by_key[activity['key']]['draftId'], 'step': index, 'interaction': interaction}
                    if interaction.get('representationTools') == 'math-board' and 'board' not in result:
                        result['board'] = {'draftId': by_key[activity['key']]['draftId'], 'step': index, 'interaction': interaction}
                if library['kind'] == 'simulados' and 'assessment' not in result:
                    result['assessment'] = {'draftId': by_key[activity['key']]['draftId'], 'steps': len(steps)}
    return result

import hashlib

def main():
    catalog = read(COMMON / 'producao/catalogo-staging.json')
    receipt = read(COMMON / 'pesquisa/cadastro-staging.json')
    chosen = cases()
    checks = []
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.connect_over_cdp('http://localhost:9229')
        context = browser.contexts[0]
        page = context.new_page()
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.set_viewport_size({'width': 1440, 'height': 1000})
        # A nova rota fica indisponível até a implantação manual terminar.
        api = BASE + '/api/activity-library/drafts/' + chosen['numeric']['draftId'] + '/try'
        deadline = time.monotonic() + 40 * 60
        while True:
            response = context.request.get(api)
            if response.status == 200:
                break
            if response.status in (401, 403):
                raise AssertionError('Sessão Admin sem acesso ao teste')
            if time.monotonic() >= deadline:
                raise AssertionError('A implantação não disponibilizou a rota de teste')
            time.sleep(15)
        page.goto(BASE + '/admin/faixas/matriz', wait_until='domcontentloaded')
        row = page.get_by_role('row').filter(has=page.get_by_role('rowheader', name='Matemática', exact=True))
        row.get_by_role('link').first.wait_for(timeout=60000)
        assert row.get_by_role('link').count() == 7
        page.screenshot(path=str(OUT / 'matriz.png'), full_page=True)
        checks.append({'flow': 'matrix', 'studentTracks': 7, 'url': page.url})
        for c in receipt['courses']:
            expected = sum(len(m['lessons']) for m in next(x for x in catalog['courses'] if x['slug'] == c['courseSlug'])['modules'])
            page.goto(c['courseUrl'], wait_until='domcontentloaded')
            page.get_by_role('link', name='Abrir aula', exact=True).first.wait_for(timeout=60000)
            assert page.get_by_role('link', name='Abrir aula', exact=True).count() == expected
            page.screenshot(path=str(OUT / (c['profile'] + '-curso.png')))
            page.set_viewport_size({'width': 390, 'height': 844})
            assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
            page.screenshot(path=str(OUT / (c['profile'] + '-curso-mobile.png')))
            page.set_viewport_size({'width': 1440, 'height': 1000})
            checks.append({'flow': 'course', 'profile': c['profile'], 'lessons': expected, 'url': page.url})
        # O caminho parte da trilha e chega à biblioteca correta, sem busca manual.
        page.goto(receipt['courses'][0]['trackUrl'], wait_until='domcontentloaded')
        link = page.get_by_role('link', name='Testar atividades da biblioteca', exact=True).first
        link.wait_for(timeout=60000)
        link.click()
        page.get_by_role('link', name='Testar atividade', exact=True).first.wait_for(timeout=60000)
        assert '/biblioteca/' in page.url
        page.screenshot(path=str(OUT / 'biblioteca.png'))
        checks.append({'flow': 'track-to-library', 'url': page.url})

        def open_case(kind):
            c = chosen[kind]
            start = time.monotonic()
            page.goto(BASE + '/admin/bibliotecas/testar/' + c['draftId'], wait_until='domcontentloaded')
            page.get_by_label('Etapa do teste', exact=True).wait_for(timeout=60000)
            if c.get('step', 0):
                page.get_by_label('Etapa do teste', exact=True).select_option(str(c['step']))
            page.get_by_role('button', name='Conferir esta etapa', exact=True).wait_for(timeout=60000)
            return c, round((time.monotonic() - start) * 1000)

        c, elapsed = open_case('numeric')
        answer = page.get_by_role('region', name='Atividade em teste').get_by_role('textbox').first
        answer.fill('999')
        page.get_by_role('button', name='Conferir esta etapa', exact=True).click()
        page.get_by_text('Confira e tente novamente.', exact=True).wait_for(timeout=30000)
        answer.fill(str(c['interaction']['solution']['value']))
        page.get_by_role('button', name='Conferir esta etapa', exact=True).click()
        page.get_by_text('A resposta confere.', exact=True).wait_for(timeout=30000)
        page.screenshot(path=str(OUT / 'numero-conferido.png'))
        checks.append({'flow': 'numeric-wrong-and-correct', 'readyMs': elapsed, 'url': page.url})
        c, elapsed = open_case('choice')
        index = next(i for i, choice in enumerate(c['interaction']['config']['choices']) if choice['id'] == c['interaction']['solution']['answerId'])
        page.get_by_role('region', name='Atividade em teste').get_by_role('radio').nth(index).check()
        page.get_by_role('button', name='Conferir esta etapa', exact=True).click()
        page.get_by_text('A resposta confere.', exact=True).wait_for(timeout=30000)
        checks.append({'flow': 'choice', 'readyMs': elapsed, 'url': page.url})
        c, elapsed = open_case('justification')
        page.get_by_role('region', name='Atividade em teste').get_by_role('textbox').first.fill('Organizei os casos e conferi cada condição com outro exemplo.')
        page.get_by_role('button', name='Conferir esta etapa', exact=True).click()
        page.get_by_text('Explicação registrada no teste; a análise do raciocínio é humana.', exact=True).wait_for(timeout=30000)
        checks.append({'flow': 'justification-recorded', 'readyMs': elapsed, 'url': page.url})
        _, elapsed = open_case('board')
        page.get_by_role('button', name='Reiniciar teste', exact=True).click()
        page.get_by_text('Minha representação com peças', exact=True).click()
        for _ in range(5):
            page.get_by_role('button', name='Peça redonda', exact=True).click()
        board = page.locator('svg[role="group"]').last
        tokens = board.locator('g[role="button"]')
        assert tokens.count() == 5
        transforms = tokens.evaluate_all('(nodes) => nodes.map(n => n.getAttribute("transform"))')
        assert all(' 50)' in t for t in transforms), transforms
        page.reload(wait_until='domcontentloaded')
        page.get_by_role('button', name='Reiniciar teste', exact=True).wait_for(timeout=60000)
        page.get_by_role('button', name='Reiniciar teste', exact=True).click()
        page.get_by_text('Minha representação com peças', exact=True).click()
        board = page.locator('svg[role="group"]').last
        assert board.locator('g[role="button"]').count() == 0
        for _ in range(5):
            page.get_by_role('button', name='Peça redonda', exact=True).click()
        assert board.locator('g[role="button"]').count() == 5
        checks.append({'flow': 'reset-pieces-after-reload', 'url': page.url})
        page.set_viewport_size({'width': 390, 'height': 844})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
        board.scroll_into_view_if_needed()
        page.screenshot(path=str(OUT / 'pecas-mobile.png'))
        page.set_viewport_size({'width': 1440, 'height': 1000})
        checks.append({'flow': 'five-pieces-one-row', 'readyMs': elapsed, 'url': page.url})
        c, elapsed = open_case('lab')
        assert page.locator('section[aria-label="Atividade em teste"] svg, section[aria-label="Atividade em teste"] canvas').count() >= 1
        page.get_by_role('button', name='Reiniciar teste', exact=True).click()
        page.screenshot(path=str(OUT / 'laboratorio.png'))
        checks.append({'flow': 'lab-controls', 'readyMs': elapsed, 'url': page.url})
        c, elapsed = open_case('assessment')
        assert page.get_by_label('Etapa do teste', exact=True).locator('option').count() == c['steps']
        page.get_by_label('Etapa do teste', exact=True).select_option('1')
        assert page.get_by_role('radio').count() >= 5
        checks.append({'flow': 'assessment-all-steps', 'steps': c['steps'], 'readyMs': elapsed, 'url': page.url})
        anonymous = p.request.new_context()
        assert anonymous.get(api).status == 401
        anonymous.dispose()
        checks.append({'flow': 'anonymous-denied', 'status': 401})
        page.close()
    report = {'checkedAt': datetime.now(timezone.utc).isoformat(), 'environment': 'staging', 'checks': checks, 'pageErrors': errors, 'limits': 'Teste da equipe, sem publicar conteúdo ou gravar tentativa/progresso. Tempos são observações em navegador autenticado, sem limitação artificial de CPU/rede.'}
    (CACHE / 'browser-review.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    print(json.dumps({'checks': len(checks), 'pageErrors': errors}, ensure_ascii=True))
    assert not errors

if __name__ == '__main__':
    main()
