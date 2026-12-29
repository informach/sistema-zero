/**
 * MP-49: monta, num diretório, a exportação REAL ("Baixar fonte") de um projeto Python com
 * Multiplayer para os ensaios do pacote local.
 *
 * - As regras são as das fixtures dos motores (MP-39 a MP-43), escritas em `sz.rules.*` e
 *   compiladas pelo compilador da plataforma com o analisador CPython 3.14.2 (o mesmo do servidor).
 * - A exportação é o `buildPythonSourceFiles` do Estúdio, com a porta de teste no lugar do editor:
 *   ela compila pelo parser de servidor (em vez do quadro de análise do navegador) e lê o kernel
 *   versionado em `packages/multiplayer-sim/kernel/` (o mesmo arquivo que o app serve).
 * - O programa de cada ensaio vem depois das regras, como o jogo da criança.
 */
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import {
  COMMITTED_KERNEL_FILE,
  COMMITTED_KERNEL_HASH,
} from '../../packages/multiplayer-sim/src/committedKernel'
import type { PythonMultiplayerEngineId } from '../../packages/studio/src/export/pythonMultiplayerLocal'
import { buildPythonSourceFiles } from '../../packages/studio/src/export/pythonSource'
import {
  type Game3dRulesVariant,
  game3dRules,
} from '../../packages/studio/src/official-extensions/multiplayer/adapters/__fixtures__/game3d/rules'
import { pgzeroRules } from '../../packages/studio/src/official-extensions/multiplayer/adapters/__fixtures__/pgzero/rules'
import { turtleRules } from '../../packages/studio/src/official-extensions/multiplayer/adapters/__fixtures__/turtle/rules'
import { compileMultiplayerProject } from '../../packages/studio/src/official-extensions/multiplayer/compiler'
import {
  descriptor,
  pythonDocument,
  pythonFixtureSource,
  pythonParser,
} from '../../packages/studio/src/python/extensions/multiplayer/__tests__/harness'

export type Modo = Game3dRulesVariant
export const MOTORES: readonly PythonMultiplayerEngineId[] = [
  'python-turtle',
  'python-pgzero',
  'python-pygame',
  'python-raylib-2d',
  'python-raylib-3d',
]
export const MODOS: readonly Modo[] = ['cooperative', 'turn-based', 'competitive-action']

const raiz = resolve(import.meta.dir, '../..')
export const ARQUIVO_DO_KERNEL = join(
  raiz,
  'packages/multiplayer-sim/kernel',
  COMMITTED_KERNEL_FILE,
)

/** As regras da fixture do motor (Turtle, naves do Pygame Zero/pygame-ce/Raylib 2D, parque 3D). */
export function regrasDaFixture(motor: PythonMultiplayerEngineId, modo: Modo): unknown {
  if (motor === 'python-turtle') return turtleRules(modo)
  if (motor === 'python-raylib-3d') return game3dRules(modo)
  return pgzeroRules(modo)
}

export async function montarEnsaio(opcoes: {
  motor: PythonMultiplayerEngineId
  modo: Modo
  programa: string
  destino: string
}): Promise<{ pasta: string; regrasHash: string; avisos: string[] }> {
  const fonte = `${pythonFixtureSource(regrasDaFixture(opcoes.motor, opcoes.modo))}\n${opcoes.programa}`
  const documento = pythonDocument(fonte, opcoes.motor, 'bridge')
  const kernel = new Uint8Array(await readFile(ARQUIVO_DO_KERNEL))
  let regrasHash = ''
  const { files, warnings } = await buildPythonSourceFiles(documento, null, {
    multiplayer: async () => ({
      async compile(project) {
        const result = await compileMultiplayerProject(
          {
            project,
            descriptor: descriptor(opcoes.motor),
            kernelHash: COMMITTED_KERNEL_HASH,
            minimumPlayers: 2,
          },
          { pythonParser },
        )
        if (!result.ok) throw new Error(`Compilação falhou: ${JSON.stringify(result.diagnostics)}`)
        regrasHash = result.manifest.rulesHash
        return { engineId: opcoes.motor, rules: result.rules, rulesHash: result.manifest.rulesHash }
      },
      async kernel() {
        return { bytes: kernel, hash: COMMITTED_KERNEL_HASH }
      },
    }),
  })
  if (!files['sistemazero_multiplayer/partida.json'])
    throw new Error(`O pacote local não entrou na exportação: ${warnings.join(' | ')}`)
  await rm(opcoes.destino, { recursive: true, force: true })
  for (const [caminho, conteudo] of Object.entries(files)) {
    const alvo = join(opcoes.destino, caminho)
    if (caminho.endsWith('/')) {
      await mkdir(alvo, { recursive: true })
      continue
    }
    await mkdir(dirname(alvo), { recursive: true })
    await writeFile(alvo, conteudo)
  }
  return { pasta: opcoes.destino, regrasHash, avisos: warnings }
}

// Uso direto: bun scripts/multiplayer/pacote-local.ts <motor> <modo> <destino> [programa.py]
if (import.meta.main) {
  const [motor, modo, destino, programa] = process.argv.slice(2)
  if (
    !MOTORES.includes(motor as PythonMultiplayerEngineId) ||
    !MODOS.includes(modo as Modo) ||
    !destino
  )
    throw new Error(
      'Uso: bun scripts/multiplayer/pacote-local.ts <motor> <modo> <destino> [programa.py]',
    )
  const resultado = await montarEnsaio({
    motor: motor as PythonMultiplayerEngineId,
    modo: modo as Modo,
    programa: programa ? await readFile(programa, 'utf8') : '',
    destino: resolve(destino),
  })
  console.log(JSON.stringify(resultado))
}
