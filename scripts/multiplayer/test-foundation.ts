import { resolve } from 'node:path'
import { buildKernel } from '../../packages/multiplayer-sim/scripts/build'

const contracts = Bun.spawn(
  [process.execPath, 'run', '--cwd', 'packages/multiplayer-sim', 'test:contracts'],
  {
    cwd: resolve(import.meta.dir, '../..'),
    stdout: 'inherit',
    stderr: 'inherit',
  },
)
if ((await contracts.exited) !== 0) throw new Error('Contratos de regras divergentes.')
await buildKernel(true)
const child = Bun.spawn(
  [
    process.execPath,
    '--no-env-file',
    'test',
    'scripts/multiplayer',
    'packages/multiplayer/tests',
    'packages/multiplayer-sim/tests',
  ],
  {
    cwd: resolve(import.meta.dir, '../..'),
    stdout: 'inherit',
    stderr: 'inherit',
  },
)
process.exitCode = await child.exited
