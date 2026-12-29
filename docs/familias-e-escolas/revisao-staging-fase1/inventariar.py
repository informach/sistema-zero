"""Inventário reproduzível dos commits identificados explicitamente como lotes1–19."""
import json
import re
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT, encoding='utf-8').strip()


lots = {n: {'lote': n, 'commits': [], 'arquivos': set()} for n in range(1, 20)}
for line in git('log', 'origin/staging', '--format=%H\t%s', '--grep=lote ').splitlines():
    sha, subject = line.split('\t', 1)
    if 'familias-escolas' not in subject:
        continue
    found = re.search(r'\blote (\d+)\b', subject)
    if not found or int(found[1]) not in lots:
        continue
    lot = lots[int(found[1])]
    lot['commits'].append({'sha': sha, 'titulo': subject})
    lot['arquivos'].update(git('diff-tree', '--no-commit-id', '--name-only', '-r', sha).splitlines())
for lot in lots.values():
    assert lot['commits'], lot['lote']
    lot['arquivos'] = sorted(lot['arquivos'])
inventory = {
    'referencia': git('rev-parse', 'origin/staging'),
    'metodo': 'Commits cujo título identifica lote1–19; inclui documentação e ajustes assim nomeados. Dependências e correções herdadas são revisadas adicionalmente, sem atribuição falsa ao lote.',
    'arquivosUnicos': len({path for lot in lots.values() for path in lot['arquivos']}),
    'lotes': list(lots.values()),
}
(HERE / 'inventario-lotes.json').write_text(json.dumps(inventory, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
subprocess.run(['bun', str(ROOT / 'node_modules/@biomejs/biome/bin/biome'), 'format', '--write', str(HERE / 'inventario-lotes.json')], check=True, cwd=ROOT)
print(f"19 lotes; {inventory['arquivosUnicos']} caminhos únicos; referência {inventory['referencia']}")
