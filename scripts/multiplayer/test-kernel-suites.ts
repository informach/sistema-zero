import { resolve } from 'node:path'
import { buildKernel } from '../../packages/multiplayer-sim/scripts/build'
import { readQualifiedKernel } from './qualified-kernel'

/**
 * Kernel, regras e cliente do Multiplayer: as suítes que não dependem do serviço de salas, de
 * banco ou de Redis. A fundação do serviço (`test-foundation.ts`) roda à parte, depois desta.
 */
const root = resolve(import.meta.dir, '../..')
const requiredQualified = process.env.MULTIPLAYER_REQUIRE_QUALIFIED_KERNEL
if (requiredQualified !== undefined && requiredQualified !== '1')
  throw new Error('A exigência de kernel qualificado deve usar o valor explícito 1.')

if (process.env.MULTIPLAYER_TEST_ARTIFACT)
  throw new Error('A qualificação exige o artefato reproduzível padrão.')

async function run(command: string[], failure: string) {
  const child = Bun.spawn(command, { cwd: root, stdout: 'inherit', stderr: 'inherit' })
  if ((await child.exited) !== 0) throw new Error(failure)
}

await run(
  [process.execPath, 'run', '--cwd', 'packages/multiplayer-sim', 'test:contracts'],
  'Contratos de regras divergentes.',
)
// The CI producer already built twice. Its consumer must fail closed if that exact
// artifact is missing or invalid, rather than hiding a broken handoff with a rebuild.
// Local use still builds reproducibly by default and passes the same qualification.
if (requiredQualified !== '1') await buildKernel(true)
await readQualifiedKernel()
await run(
  [
    process.execPath,
    '--no-env-file',
    'test',
    'scripts/multiplayer/qualified-kernel.test.ts',
    'packages/multiplayer-sim/tests',
    'packages/multiplayer-client/tests',
  ],
  'As suítes do kernel e do cliente Multiplayer não passaram.',
)
for (const dimension of ['2d', '3d'])
  await run(
    [
      process.execPath,
      'run',
      '--cwd',
      'packages/multiplayer-sim',
      'test:parity',
      '--',
      `--dimension=${dimension}`,
    ],
    `Paridade ${dimension} reprovada.`,
  )
