"""Reconcilia o catálogo vigente com o histórico que o Admin preserva."""
import json
from urllib.parse import urlencode


def conferir_contagem(library, current):
    slug = library['slug']
    assert current['slug'] == slug and current['state'] in ('draft', 'published'), slug
    expected = library['activities']
    published = current['publishedActivityCount']
    total = current['activityCount']
    # Na troca do Básico v2 para v3, as 16 chaves anteriores continuam na tabela.
    totals = (expected, expected + 16) if slug == 'educacao-financeira-faisca-basico' else (expected,)
    assert total in totals and 0 <= published <= expected, (slug, published, total)
    if current['state'] == 'published':
        assert published == expected, (slug, published, expected)


def conferir_ativas(call, current, receipt, manifest):
    """Contagem igual não basta se uma atividade antiga tomou o lugar de uma nova."""
    assert current['id'] == receipt['libraryId']
    titles = {entry['key']: entry['content']['title'] for entry in manifest['activities']}
    expected = {item['activityId']: titles[item['key']] for item in receipt['items']}
    assert {item['key'] for item in receipt['items']} == set(titles)
    assert len(expected) == len(receipt['items']) == len(titles) == current['publishedActivityCount']
    path = '/api/activity-library/libraries/' + current['id'] + '/activities?'
    query = {'limit': 20}
    seen, active = set(), {}
    while True:
        page = call(path + urlencode(query))
        assert page['items']
        for row in page['items']:
            identity = row['activityId']
            assert row['libraryId'] == current['id'] and identity not in seen
            seen.add(identity)
            if row['currentRevisionId']:
                # O resumo da atividade traz o título do rascunho.
                revisions = call('/api/activity-library/activities/' + identity + '/revisions')
                live = [revision for revision in revisions if revision['current']]
                assert len(live) == 1 and live[0]['id'] == row['currentRevisionId']
                assert live[0]['activityId'] == identity and live[0]['libraryId'] == current['id']
                assert not live[0]['withdrawal']
                active[identity] = live[0]['title']
        assert len(seen) <= current['activityCount']
        if not page.get('nextCursor'):
            break
        query['after'] = json.dumps(page['nextCursor'], separators=(',', ':'))
    assert len(seen) == current['activityCount'] and active == expected, current['slug']
