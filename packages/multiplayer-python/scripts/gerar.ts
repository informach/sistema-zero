/**
 * Gera as partes do pacote local que vêm de outros pacotes e o módulo que o Estúdio põe no zip.
 *
 * - `pacote/sistemazero_multiplayer/limites.py`: os limites do contrato (Core) e os da autoria
 *   Python do navegador;
 * - `contratos.py` e `wire.py`: cópias exatas do validador gerado do kernel
 *   (`packages/multiplayer-sim/python`);
 * - `autoria.py`: cópia exata do `sz` do navegador
 *   (`packages/studio/src/runtime/python/multiplayer/authoring.py`);
 * - `pacote/requisitos-multiplayer.txt`: o wasmtime com os hashes qualificados da paridade;
 * - `versao.json`, `DEPENDENCIAS.json` e `LICENCAS.txt` (MP-53): a identidade do lançamento atual
 *   (`packages/multiplayer-sim/releases/`), a lista de dependências e as licenças do que vai no
 *   kernel, do mesmo lock dos artefatos do lançamento (`scripts/multiplayer/sdk-release-deps.ts`);
 * - `packages/studio/src/export/multiplayerPythonPackage.generated.ts`: os arquivos do pacote,
 *   em texto LF, para o "Baixar fonte";
 * - `testes/deltas-do-core.generated.json` (MP-58): casos do delta do estado escritos pelo Core
 *   (`snapshot-delta.ts`), que o `delta.py` do pacote tem de aplicar e refazer igual
 *   (`testes/test_deltas.py`).
 *
 * `--check` só confere e reprova quando alguém esqueceu de gerar.
 */
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { MULTIPLAYER_LIMITS_V1 } from '@sistemazero/core/multiplayer/limits'
import { AUTHORING_HANDLER_LIMIT } from '@sistemazero/multiplayer-client/authoring'
import {
  currentRelease,
  dependencyList,
  licensesText,
  localPackageVersion,
  readLock,
} from '../../../scripts/multiplayer/sdk-release-deps'
import { casosDeDelta } from './deltas-do-core'

const root = fileURLToPath(new URL('../../../', import.meta.url))
const pacote = join(root, 'packages/multiplayer-python/pacote')
const check = process.argv.includes('--check')
const stale: string[] = []

function lf(text: string) {
  return text.replace(/\r\n/g, '\n')
}

async function write(path: string, content: string) {
  const current = (await Bun.file(path).exists()) ? await Bun.file(path).text() : null
  if (current === content) return
  if (check) stale.push(relative(root, path))
  else await Bun.write(path, content)
}

const limits = MULTIPLAYER_LIMITS_V1
/** Só os limites que o pacote usa (o resto é da sala online e não tem por que ir no zip). */
const USED = [
  'actionEntityReferenceWords',
  'actionReferenceWordBits',
  'authoritativeHz',
  'competitiveRewindMs',
  'controlActionBurst',
  'controlActionsPerSecond',
  'inputBurst',
  'inputsPerPlayerPerSecond',
  'kernelSetupFuel',
  'kernelTickFuel',
  'maxActionIdChars',
  'maxActionValues',
  'maxConnectionSendQueueBytes',
  'maxControlEnvelopeBytes',
  'maxEffectsPerTick',
  'maxEntities',
  'maxKernelStepBytes',
  'maxNumericMagnitude',
  'maxPendingCommandsPerRoom',
  'maxQueuedInputsPerPlayer',
  'maxUint32',
  'playersPerRoom',
  'reconnectMs',
  'referenceSnapshotHz',
] as const satisfies readonly (keyof typeof MULTIPLAYER_LIMITS_V1)[]
// Os mesmos números de PYTHON_MULTIPLAYER_LIMITS (studio/src/runtime/python/multiplayer/backend.ts);
// o teste do Estúdio confere os dois.
const authoring = {
  json_nodes: limits.maxRulesJsonNodes,
  text_chars: limits.maxRulesBytes,
  depth: limits.maxRulesJsonDepth,
  handlers: AUTHORING_HANDLER_LIMIT,
  events: limits.maxEffectsPerTick,
  wire_chars: limits.maxRulesBytes * 6,
  players: limits.playersPerRoom,
}
const pythonDict = (value: Record<string, number>) =>
  `{\n${Object.entries(value)
    .map(([key, item]) => `    '${key}': ${item},`)
    .join('\n')}\n}`
await write(
  join(pacote, 'sistemazero_multiplayer/limites.py'),
  `"""Os limites do contrato da partida, os mesmos da plataforma.

Gerado por packages/multiplayer-python/scripts/gerar.ts a partir do Core. Não edite à mão.
"""
LIMITES = ${pythonDict(Object.fromEntries(USED.map((key) => [key, limits[key]])))}

# Os limites do \`sz\` do navegador (PYTHON_MULTIPLAYER_LIMITS do Estúdio).
LIMITES_DA_AUTORIA = ${pythonDict(authoring)}
`,
)

const copies: [string, string][] = [
  ['packages/multiplayer-sim/python/wire.py', 'sistemazero_multiplayer/wire.py'],
  ['packages/multiplayer-sim/python/bindings_generated.py', 'sistemazero_multiplayer/contratos.py'],
  [
    'packages/studio/src/runtime/python/multiplayer/authoring.py',
    'sistemazero_multiplayer/autoria.py',
  ],
]
for (const [from, to] of copies)
  await write(join(pacote, to), lf(readFileSync(join(root, from), 'utf8')))

// O mesmo wasmtime (e os mesmos hashes) da qualificação de paridade do kernel.
const parity = lf(
  readFileSync(join(root, 'packages/multiplayer-sim/python/requirements-parity.txt'), 'utf8'),
)
if (!parity.startsWith('wasmtime==')) throw new Error('A qualificação do kernel mudou de formato.')
await write(
  join(pacote, 'requisitos-multiplayer.txt'),
  `# Para jogar em rede de casa: o kernel da partida roda pelo wasmtime.\n# Instale com: python -m pip install --require-hashes -r requisitos-multiplayer.txt\n${parity}`,
)

// O lançamento atual: a versão, o kernel, o Python mínimo testado, as dependências e as licenças.
const release = currentRelease().manifest
const lock = readLock()
if (lock.compatibility.wasmHash !== release.kernelHashes.current)
  throw new Error('O kernel do lançamento atual não é o do compatibility.lock.json.')
const json = (value: unknown) => `${JSON.stringify(value, null, 2)}\n`
await write(join(pacote, 'sistemazero_multiplayer/versao.json'), json(localPackageVersion(release)))
await write(
  join(pacote, 'sistemazero_multiplayer/DEPENDENCIAS.json'),
  json(dependencyList(release, lock, { python: true })),
)
await write(
  join(pacote, 'sistemazero_multiplayer/LICENCAS.txt'),
  licensesText(release, lock, { python: true }),
)

// MP-58: os casos do delta do Core para o `delta.py` (fora do zip: só os testes do pacote leem).
await write(
  join(root, 'packages/multiplayer-python/testes/deltas-do-core.generated.json'),
  `${JSON.stringify(casosDeDelta())}\n`,
)

function files(directory: string): string[] {
  return readdirSync(directory)
    .sort()
    .flatMap((name) => {
      const path = join(directory, name)
      if (name === '__pycache__') return []
      return statSync(path).isDirectory() ? files(path) : [path]
    })
}
const bundle: Record<string, string> = {}
for (const path of files(pacote)) {
  const name = relative(pacote, path).replace(/\\/g, '/')
  const text = readFileSync(path, 'utf8')
  if (text.includes('\r')) throw new Error(`${name} precisa estar em LF.`)
  bundle[name] = text
}
await write(
  join(root, 'packages/studio/src/export/multiplayerPythonPackage.generated.ts'),
  `// Gerado por packages/multiplayer-python/scripts/gerar.ts. Não edite à mão.
// Os arquivos do pacote local do Multiplayer Python que o "Baixar fonte" põe no zip.
export const MULTIPLAYER_PYTHON_PACKAGE_FILES: Readonly<Record<string, string>> = Object.freeze(${JSON.stringify(bundle, null, 2)})
`,
)

if (stale.length) {
  console.error(
    `Pacote local do Multiplayer desatualizado: ${stale.join(', ')}. Rode bun packages/multiplayer-python/scripts/gerar.ts.`,
  )
  process.exit(1)
}
console.log(check ? 'Pacote local do Multiplayer em dia.' : 'Pacote local do Multiplayer gerado.')
