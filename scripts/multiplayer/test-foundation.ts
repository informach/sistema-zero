import { resolve } from 'node:path'
import { buildKernel } from '../../packages/multiplayer-sim/scripts/build'

if (process.env.MULTIPLAYER_TEST_ARTIFACT)
  throw new Error('A qualificação exige o artefato reproduzível padrão.')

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
    'packages/multiplayer-client/tests',
  ],
  {
    cwd: resolve(import.meta.dir, '../..'),
    stdout: 'inherit',
    stderr: 'inherit',
  },
)
if ((await child.exited) !== 0) throw new Error('A fundação Multiplayer não passou nos testes.')
for (const dimension of ['2d', '3d']) {
  const parity = Bun.spawn(
    [
      process.execPath,
      'run',
      '--cwd',
      'packages/multiplayer-sim',
      'test:parity',
      '--',
      `--dimension=${dimension}`,
    ],
    { cwd: resolve(import.meta.dir, '../..'), stdout: 'inherit', stderr: 'inherit' },
  )
  if ((await parity.exited) !== 0) throw new Error(`Paridade ${dimension} reprovada.`)
}
