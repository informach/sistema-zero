import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { chmodSync, mkdtempSync, rmSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve, sep } from 'node:path'

// Remote Linux fixture only: no learner data, no privileged container or chown.
const base = resolve(tmpdir())
const directory = mkdtempSync(join(base, 'sz-inspection-permission-'))
assert(resolve(directory).startsWith(base + sep))
try {
  chmodSync(directory, 0o755)
  const owner = statSync(directory)
  const uid = owner.uid === 1000 ? 1001 : 1000
  const run = (groups = []) =>
    spawnSync(
      'docker',
      [
        'run',
        '--rm',
        '--network',
        'none',
        '--read-only',
        '--user',
        `${uid}:1000`,
        ...groups,
        '--mount',
        `type=bind,source=${directory},target=/proof`,
        '--workdir',
        '/proof',
        'node:22.17.0-bookworm-slim',
        'node',
        '-e',
        "const fs=require('node:fs');try{fs.writeFileSync('result.json','{}');console.log('WRITABLE')}catch(error){console.error(error.code);process.exit(2)}",
      ],
      { encoding: 'utf8', timeout: 180000 },
    )
  const before = run()
  assert.equal(before.status, 2, before.stderr)
  assert.match(before.stderr, /EACCES/)
  chmodSync(directory, 0o775)
  const after = run(['--group-add', String(owner.gid)])
  assert.equal(after.status, 0, after.stderr)
  assert.match(after.stdout, /WRITABLE/)
  console.log(
    JSON.stringify({
      verified: true,
      foreignUid: uid,
      before: 'EACCES',
      after: 'writable',
      nonRoot: true,
    }),
  )
} finally {
  assert(resolve(directory).startsWith(base + sep))
  rmSync(directory, { recursive: true, force: true })
}
