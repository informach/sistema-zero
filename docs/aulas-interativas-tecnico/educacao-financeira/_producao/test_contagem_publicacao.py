import json
import unittest
from pathlib import Path
from urllib.parse import parse_qs, urlparse

from contagem_publicacao import conferir_ativas, conferir_contagem


class ContagemPublicacao(unittest.TestCase):
    def setUp(self):
        root = Path(__file__).resolve().parents[4]
        catalog = json.loads(Path(__file__).with_name('catalogo-nativo.json').read_text())
        slug = 'educacao-financeira-faisca-basico'
        self.library = next(l for l in catalog['libraries'] if l['slug'] == slug)
        self.manifest = json.loads((root / self.library['files'][0]).read_text())
        self.current = dict(id='a', slug=slug, state='published', activityCount=25, publishedActivityCount=9)
        self.receipt = dict(libraryId='a', items=[])
        self.rows = [dict(activityId=str(i), libraryId='a', currentRevisionId=None) for i in range(16)]
        for i, entry in enumerate(self.manifest['activities'], 16):
            self.receipt['items'].append(dict(activityId=str(i), key=entry['key']))
            self.rows.append(dict(activityId=str(i), libraryId='a', title=entry['content']['title'], currentRevisionId='b'))

    def page(self, path):
        if path.endswith('/revisions'):
            identity = path.split('/')[-2]
            row = self.rows[int(identity)]
            return [dict(activityId=identity, libraryId='a', current=True, withdrawal=None,
                         id=row['currentRevisionId'], title=row['title'])]
        params = parse_qs(urlparse(path).query)
        if 'after' in params:
            self.assertEqual(json.loads(params['after'][0]), {'id': 19})
            return dict(items=self.rows[20:], nextCursor=None)
        return dict(items=self.rows[:20], nextCursor={'id': 19})

    def test_com_e_sem_historico(self):
        conferir_contagem(self.library, self.current)
        conferir_ativas(self.page, self.current, self.receipt, self.manifest)
        conferir_contagem(self.library, self.current | dict(activityCount=9))

    def test_rejeita_contagens_inesperadas(self):
        for change in [dict(activityCount=26), dict(publishedActivityCount=8), dict(publishedActivityCount=10)]:
            with self.assertRaises(AssertionError):
                conferir_contagem(self.library, self.current | change)
        with self.assertRaises(AssertionError):
            conferir_contagem(dict(slug='outra', activities=9), self.current | dict(slug='outra'))

    def test_rejeita_troca_mesmo_com_nove_publicadas(self):
        self.rows[0].update(currentRevisionId='c', title='Antiga')
        self.rows[-1]['currentRevisionId'] = None
        with self.assertRaises(AssertionError):
            conferir_ativas(self.page, self.current, self.receipt, self.manifest)

    def test_rejeita_titulo_anterior_na_mesma_identidade(self):
        self.rows[-1]['title'] = 'Anterior'
        with self.assertRaises(AssertionError):
            conferir_ativas(self.page, self.current, self.receipt, self.manifest)
