from pathlib import Path, PurePosixPath
import hashlib
import json
import subprocess
import tarfile

workspace = Path('C:/Users/tocha/projects/sistema-zero-review-continuity-20261210').resolve()
source = 'd104148d8ec673a2bbd00c0c502b13144816a5f2'
run = json.loads(subprocess.check_output(['gh', 'run', 'view', '49064842387', '--json', 'status,conclusion,headSha'], cwd=workspace))
assert run == {'status': 'completed', 'conclusion': 'success', 'headSha': source}
artifact = Path(__file__).with_name('course-notes-generation-49064842387')
assert artifact.joinpath('source-sha.txt').read_text().strip() == source
subprocess.run(['git', 'merge-base', '--is-ancestor', source, 'HEAD'], cwd=workspace, check=True)
assert not subprocess.check_output(['git', 'diff', source, '--', 'packages/members/src/infrastructure/persistence/drizzle/schema.ts'], cwd=workspace)
root = 'packages/members/src/infrastructure/persistence/drizzle/migrations/'
expected = dict(line.split('  ', 1)[::-1] for line in artifact.joinpath('SHA256SUMS').read_text().splitlines())
assert set(expected) == {root + name for name in ['0333_course_next_step_subject_expand.sql', 'meta/0333_snapshot.json', 'meta/_journal.json']}
assert set(expected) == set(artifact.joinpath('files.txt').read_text().splitlines())
outputs = {}
with tarfile.open(artifact / 'generated.tgz', 'r:gz') as archive:
    assert {entry.name for entry in archive.getmembers()} == set(expected)
    for entry in archive.getmembers():
        assert entry.isfile() and not PurePosixPath(entry.name).is_absolute()
        path = workspace.joinpath(*PurePosixPath(entry.name).parts).resolve()
        assert path.is_relative_to(workspace)
        data = archive.extractfile(entry).read()
        assert hashlib.sha256(data).hexdigest() == expected[entry.name]
        outputs[entry.name] = (path, data)
previous = json.loads(workspace.joinpath(root + 'meta/_journal.json').read_text())
journal = json.loads(outputs[root + 'meta/_journal.json'][1])
assert journal['entries'][:-1] == previous['entries']
assert journal['entries'][-1]['tag'] == '0333_course_next_step_subject_expand'
assert previous['entries'][-1]['when'] < journal['entries'][-1]['when']
before = json.loads(workspace.joinpath(root + 'meta/0332_snapshot.json').read_text())
after = json.loads(outputs[root + 'meta/0333_snapshot.json'][1])
assert after['prevId'] == before['id']
assert before['tables'].keys() == after['tables'].keys()
assert [name for name in before['tables'] if before['tables'][name] != after['tables'][name]] == ['members.adult_course_next_steps']
old_table = before['tables']['members.adult_course_next_steps']
new_table = after['tables']['members.adult_course_next_steps']
assert old_table['compositePrimaryKeys'] == new_table['compositePrimaryKeys']
assert all(new_table['columns'][name] == column for name, column in old_table['columns'].items())
assert new_table['columns']['subject_kind']['generated']['type'] == 'stored'
assert new_table['columns']['subject_id']['generated']['type'] == 'stored'
ddl = outputs[root + '0333_course_next_step_subject_expand.sql'][1].decode()
assert 'GENERATED ALWAYS AS' in ddl and 'adult_course_next_steps_account_only_expand_ck' in ddl
assert 'DROP ' not in ddl and 'UPDATE ' not in ddl and 'DELETE ' not in ddl
for path, data in outputs.values():
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
receipt = {'run': '49064842387', 'source': source, 'files': expected,
           'migrationPrefixPreserved': True, 'legacyPrimaryKeyPreserved': True, 'appliedToDatabase': False}
Path(__file__).with_name('course-notes-generated-49064842387-applied.json').write_text(json.dumps(receipt, indent=2) + '\n')
print(json.dumps(receipt))
