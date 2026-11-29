"""Verifica o adendo documental; não é prova das funcionalidades futuras."""
import hashlib
import json
import re
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
matrix = json.loads((HERE / 'matriz-fase1.json').read_text(encoding='utf-8'))
source_file = ROOT / 'docs/familias-e-escolas/planos-implementacao/matriz.json'
source = json.loads(source_file.read_text(encoding='utf-8'))
original = {task['id']: task for task in source['tasks'] if task['id'].startswith('P1-')}
assert matrix['sourcePlanSha256'] == hashlib.sha256(source_file.read_bytes()).hexdigest()
comparison = json.loads((HERE / matrix['productionComparison']).read_text(encoding='utf-8'))
assert comparison['historicalPlanMain'] == source['codeBaseline']['commit']
assert len(comparison['observedMain']) == 40
assert len({item['path'] for item in comparison['changedPaths']}) == 27
assert len(matrix['tasks']) == 21
assert {task['id'] for task in matrix['tasks']} == set(original)
for task in matrix['tasks']:
    for field in ['deps', 'requirements', 'deliveries', 'acceptance', 'files', 'interface', 'cases']:
        assert task[field] == original[task['id']][field], (task['id'], field)
    for path in task['evidencias']:
        assert (ROOT / path).exists(), path
    assert all(task[field] for field in ['existe', 'alterar', 'substituir', 'migracao', 'prova'])
html = (HERE / 'index.html').read_text(encoding='utf-8')
issues = {path.stem.removeprefix('issue_') for path in (ROOT / '.compozy/tasks/familias-escolas-staging-fase1/reviews-001').glob('issue_*.md')}
report_issues = set(re.findall(r'^\|\s*(\d{3})\s*\|', (HERE / 'relatorio.md').read_text(encoding='utf-8'), re.MULTILINE))
assert report_issues == issues, 'Tabela de achados diverge dos registros da revisão'
for link in re.findall(r'href="([^"]+)"', html):
    assert (HERE / link).exists(), link
assert len(re.findall(r'<details id="P1-', html)) == 21
for document in ['relatorio.md', 'levantamento-fase1.md', 'atualizacao-main.md']:
    text = (HERE / document).read_text(encoding='utf-8')
    for link in re.findall(r'\]\(([^\)]+)\)', text):
        if link.startswith(('https://', '#')):
            continue
        assert (HERE / link).exists(), (document, link)
for package in ['auth', 'institutions', 'hub', 'payments']:
    migrations = ROOT / f'packages/{package}/src/infrastructure/persistence/drizzle/migrations'
    entries = json.loads((migrations / 'meta/_journal.json').read_text(encoding='utf-8'))['entries']
    assert all(a['when'] < b['when'] for a, b in zip(entries, entries[1:])), package
    assert all((migrations / f"{entry['tag']}.sql").exists() for entry in entries), package
subprocess.run([
    'bun', str(ROOT / 'node_modules/@biomejs/biome/bin/biome'), 'check',
    *[str(HERE / name) for name in ['index.html', 'matriz-fase1.json', 'inventario-lotes.json', 'evidencias.json', 'comparacao-main.json']],
], check=True, cwd=ROOT)
print('Adendo válido:21 tarefas, contratos/rastreabilidade preservados,89 caminhos, links e sintaxe HTML/JSON conferidos.')
