import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

// This is a partition of the canonical project, never an alternative Playwright config.
const group = process.env.TEST_GROUP
const extra = process.argv.slice(2)
if (
  !['native', 'general'].includes(group) ||
  (extra.length && (extra.length !== 1 || extra[0] !== '--list'))
)
  throw new Error('Use TEST_GROUP=native ou general; a única opção é --list.')
const studio = new URL('../../packages/studio/', import.meta.url)
const cli = fileURLToPath(new URL('node_modules/@playwright/test/cli.js', studio))
const result = spawnSync(
  process.execPath,
  [
    cli,
    'test',
    '--project=webkit',
    group === 'native' ? '--grep' : '--grep-invert',
    'multiplayer-editor-four.spec.ts',
    ...extra,
  ],
  { cwd: fileURLToPath(studio), stdio: 'inherit', windowsHide: true },
)
if (result.error) throw result.error
process.exitCode = result.status === 0 ? 0 : 1
