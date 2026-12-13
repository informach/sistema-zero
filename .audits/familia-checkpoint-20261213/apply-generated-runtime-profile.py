"""Apply an official runtime profile only when all other generated outputs are unchanged."""
from pathlib import Path
import argparse
import hashlib
import json
import re
import shutil
import subprocess

args = argparse.ArgumentParser()
args.add_argument('--run', required=True)
args.add_argument('--source', required=True)
args.add_argument('--artifact', required=True)
options = args.parse_args()
assert re.fullmatch(r'[0-9]+', options.run) and re.fullmatch(r'[a-f0-9]{40}', options.source)
repo = Path('C:/Users/tocha/projects/sistema-zero-review-continuity-20261210').resolve()
artifact = Path(options.artifact).resolve()
assert artifact.is_relative_to(Path(__file__).resolve().parent)
proof = json.loads(subprocess.check_output(['gh', 'run', 'view', options.run, '--json', 'headSha,status,conclusion'], cwd=repo))
assert proof == {'headSha': options.source, 'status': 'completed', 'conclusion': 'success'}
subprocess.run(['git', 'merge-base', '--is-ancestor', options.source, 'HEAD'], cwd=repo, check=True)
# Allow later audit-only commits, never a different code or generator source.
assert not subprocess.check_output(['git', 'diff', options.source, '--', 'packages', 'scripts', 'patches', 'bun.lock', 'package.json'], cwd=repo)
roots = {
    'objectives-generated-pinta-region': ('packages/pinta/src/export/phaser', 1),
    'objectives-generated-scene-contracts': ('packages/studio/src/three', 2),
    'objectives-generated-runtime-contracts': ('packages/studio-runtime/runtime', 8),
}
receipt = []
for name, (destination, count) in roots.items():
    files = sorted((artifact / name).glob('*'))
    assert len(files) == count
    for generated in files:
        current = repo / destination / generated.name
        assert generated.is_file() and current.is_file()
        actual, expected = current.read_bytes(), generated.read_bytes()
        receipt.append({'path': current.relative_to(repo).as_posix(),
                        'sameNormalized': actual.replace(b'\r\n', b'\n') == expected.replace(b'\r\n', b'\n'),
                        'generatedSha256': hashlib.sha256(expected).hexdigest()})
changed = [row['path'] for row in receipt if not row['sameNormalized']]
assert changed == ['packages/studio-runtime/runtime/validation-profile.json'], changed
target = repo / changed[0]
shutil.copyfile(artifact / 'objectives-generated-runtime-contracts/validation-profile.json', target)
assert hashlib.sha256(target.read_bytes()).hexdigest() == next(row['generatedSha256'] for row in receipt if row['path'] == changed[0])
(artifact / 'comparison.json').write_text(json.dumps({'generatorRun': options.run,
    'generatorSource': options.source, 'outputs': receipt, 'applied': changed}, indent=2)+'\n')
print(json.dumps({'outputsCompared': len(receipt), 'applied': changed,
                  'sha256': hashlib.sha256(target.read_bytes()).hexdigest(), 'profile': json.loads(target.read_text())}))
