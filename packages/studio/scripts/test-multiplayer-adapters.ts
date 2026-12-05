/**
 * Runner `test:multiplayer-adapters` (MP-33): roda o harness com o adaptador OFICIAL de um motor e
 * imprime as evidências em JSON. Sai com código 1 se qualquer checagem reprovar, e com 2 para
 * argumento inválido.
 *
 *   bun run --cwd packages/studio test:multiplayer-adapters -- --engine=game-2d --all-modes --target=browser
 *
 * Não aceita adaptador de fixture (nem importa os defeituosos): evidência daqui é sempre do
 * adaptador oficial. As evidências são LOCAIS (`scope: 'local'`): não liberam combinação no
 * catálogo nem geram `adapter-support.json`; a homologação online depende das MP-18/21/22.
 */
import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import {
  type EngineId,
  MULTIPLAYER_ENGINE_LANGUAGES,
  type MultiplayerMode,
} from '@sistemazero/core/multiplayer'
import {
  type AdapterEvidence,
  type AdapterTarget,
  MODES,
  verifyAdapter,
} from '../tests/multiplayer/adapter-harness'

const TARGETS: readonly AdapterTarget[] = ['browser', 'native-python', 'web-export', 'pro']

export interface RunnerOptions {
  engine: EngineId
  modes: readonly MultiplayerMode[]
  target: AdapterTarget
  out: string | null
}

export class RunnerUsageError extends Error {}

export function parseRunnerArguments(argv: readonly string[]): RunnerOptions {
  let engine: string | null = null
  let modes: MultiplayerMode[] | null = null
  let target: string = 'browser'
  let out: string | null = null
  for (const argument of argv) {
    const separator = argument.indexOf('=')
    const flag = separator < 0 ? argument : argument.slice(0, separator)
    const value = separator < 0 ? undefined : argument.slice(separator + 1)
    if (flag === '--engine' && value) engine = value
    else if (flag === '--mode' && value) modes = [...(modes ?? []), value as MultiplayerMode]
    else if (flag === '--all-modes' && value === undefined) modes = [...MODES]
    else if (flag === '--target' && value) target = value
    else if (flag === '--out' && value) out = value
    else if (flag === '--adapter' || flag === '--fixture')
      throw new RunnerUsageError(
        'O runner só verifica o adaptador oficial; fixtures ficam nos testes do harness.',
      )
    else throw new RunnerUsageError(`Argumento desconhecido: ${argument}`)
  }
  if (!engine || !Object.hasOwn(MULTIPLAYER_ENGINE_LANGUAGES, engine))
    throw new RunnerUsageError(`Informe --engine=<id> de um motor conhecido (recebi ${engine}).`)
  if (!modes?.length) throw new RunnerUsageError('Informe --mode=<modo> ou --all-modes.')
  for (const mode of modes)
    if (!MODES.includes(mode)) throw new RunnerUsageError(`Modo desconhecido: ${mode}`)
  if (!TARGETS.includes(target as AdapterTarget))
    throw new RunnerUsageError(`Alvo desconhecido: ${target}`)
  return { engine: engine as EngineId, modes, target: target as AdapterTarget, out }
}

export async function runAdapterRunner(options: RunnerOptions) {
  const evidences: AdapterEvidence[] = []
  for (const mode of options.modes)
    evidences.push(await verifyAdapter(options.engine, mode, options.target))
  return {
    runner: 'test:multiplayer-adapters',
    scope: 'local' as const,
    passed: evidences.length > 0 && evidences.every((evidence) => evidence.passed),
    evidences,
  }
}

if (import.meta.main) {
  let options: RunnerOptions
  try {
    options = parseRunnerArguments(process.argv.slice(2))
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exit(2)
  }
  const report = await runAdapterRunner(options)
  const text = `${JSON.stringify(report, null, 2)}\n`
  if (options.out) await writeFile(resolve(process.cwd(), options.out), text)
  process.stdout.write(text)
  if (!report.passed) process.exitCode = 1
}
