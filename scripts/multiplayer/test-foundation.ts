import { resolve } from 'node:path'
import { buildKernel } from '../../packages/multiplayer-sim/scripts/build'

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
