/**
 * O ambiente do harness comum para os cinco motores Python (MP-33, MP-39 a MP-43). Só no Bun.
 *
 * O kernel qualificado, as regras da família compiladas pelo compilador real (analisador em CPython
 * 3.14.2) e os hashes dos artefatos: o kernel, o renderizador do motor (a camada da partida) e as
 * fontes do adaptador e da ponte. As telas vêm de `pythonPresentation.ts`.
 *
 * O alvo é `browser`: a ponte e a camada são as do quadro protegido do navegador. O pacote local
 * (alvo `native-python`) tem o runner da MP-49.
 */
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { EngineId, PlayerSlot } from '@sistemazero/core/multiplayer'
import { installPgzeroCanvas } from '../../src/official-extensions/multiplayer/adapters/__fixtures__/pgzero/canvas'
import { qualifiedKernel } from '../../src/official-extensions/multiplayer/simulator/__tests__/kernel'
import { installRecordingCanvas } from '../../src/runtime/python/turtle/__fixtures__/recordingCanvas'
import type { HarnessEnvironment, RulesVariant } from './harness-core'
import { compilePythonFamilyRules } from './pythonFamily'
import {
  createPythonCanvasPresentation,
  createPythonTurtlePresentation,
  PYTHON_DESCRIPTORS,
  type PythonFamilyEngine,
} from './pythonPresentation'

export const PYTHON_FAMILY_ENGINES: readonly PythonFamilyEngine[] = [
  'python-turtle',
  'python-pgzero',
  'python-pygame',
  'python-raylib-2d',
  'python-raylib-3d',
]

export function isPythonFamilyEngine(engineId: EngineId): engineId is PythonFamilyEngine {
  return (PYTHON_FAMILY_ENGINES as readonly string[]).includes(engineId)
}

const VARIANTS: readonly RulesVariant[] = [
  'cooperative',
  'turn-based',
  'competitive-action',
  'hybrid',
]

const studio = resolve(import.meta.dir, '../..')
const ADAPTER = 'src/official-extensions/multiplayer/adapters'
const COMMON_ADAPTER = [
  'src/official-extensions/multiplayer/adapter-runtime-contract.ts',
  `${ADAPTER}/replicaAdapter.ts`,
  '../multiplayer-client/src/prediction/effects.ts',
  '../multiplayer-client/src/prediction/error.ts',
]
const ADAPTER_MODULES: Readonly<Record<PythonFamilyEngine, readonly string[]>> = {
  'python-turtle': ['pythonTurtle', 'pythonTurtleRuntimeBridge', 'pythonTurtlePresentation'],
  'python-pgzero': ['pythonPgzero', 'pythonCanvasRuntimeBridge', 'pythonPgzeroPresentation'],
  'python-pygame': ['pythonPygame', 'pythonCanvasRuntimeBridge', 'pythonPygamePresentation'],
  'python-raylib-2d': ['pythonRaylib2d', 'pythonCanvasRuntimeBridge', 'pythonRaylibPresentation'],
  'python-raylib-3d': ['pythonRaylib3d', 'pythonCanvasRuntimeBridge', 'pythonRaylibPresentation'],
}
/** A camada da partida de cada motor (o que a tela mostra). */
const RUNTIME_MODULES: Readonly<Record<PythonFamilyEngine, readonly string[]>> = {
  'python-turtle': [
    'src/runtime/python/turtle/renderer.ts',
    'src/runtime/python/turtle/hostPresentation.ts',
    'src/runtime/python/turtle/presentationProtocol.ts',
  ],
  'python-pgzero': PGZERO_LAYER(),
  'python-pygame': PGZERO_LAYER(),
  'python-raylib-2d': PGZERO_LAYER(),
  'python-raylib-3d': PGZERO_LAYER(),
}
function PGZERO_LAYER() {
  return [
    'src/runtime/python/pgzero/renderer.ts',
    'src/runtime/python/pgzero/hostPresentation.ts',
    'src/runtime/python/pgzero/presentationProtocol.ts',
  ]
}

const sha256 = (value: string | Uint8Array) => createHash('sha256').update(value).digest('hex')
/** Fim de linha normalizado: o mesmo hash no Windows (CRLF na cópia de trabalho) e no CI. */
const sourcesHash = async (paths: readonly string[]) =>
  sha256(
    (await Promise.all(paths.map((path) => readFile(resolve(studio, path), 'utf8'))))
      .join('\n')
      .replace(/\r\n/g, '\n'),
  )

/**
 * O canvas de prova de cada renderizador (o happy-dom não desenha): o do Pygame Zero (que hospeda
 * também o pygame-ce e o Raylib) ou o do Turtle. Os dois trocam o `getContext` e o quadro de
 * animação da janela, então só um fica instalado: a tela de um motor instala o dela antes de abrir.
 */
type CanvasKind = 'pgzero' | 'turtle'
let installed: { kind: CanvasKind; frames(): number; restore(): void } | null = null
async function installCanvas(kind: CanvasKind) {
  if (!globalThis.document) {
    const { GlobalRegistrator } = await import('@happy-dom/global-registrator')
    GlobalRegistrator.register({ settings: { disableIframePageLoading: true } })
  }
  if (installed?.kind === kind) return installed
  installed?.restore()
  const port = kind === 'pgzero' ? installPgzeroCanvas() : installRecordingCanvas()
  installed = { kind, frames: () => port.frames(), restore: () => port.restore() }
  return installed
}

/** Devolve o canvas e o quadro de animação do happy-dom (o `afterAll` dos testes). */
export function restorePythonCanvas() {
  installed?.restore()
  installed = null
}

const environments = new Map<PythonFamilyEngine, Promise<HarnessEnvironment>>()

export function pythonEnvironment(engine: PythonFamilyEngine): Promise<HarnessEnvironment> {
  const existing = environments.get(engine)
  if (existing) return existing
  const environment = (async (): Promise<HarnessEnvironment> => {
    const kernel = await qualifiedKernel()
    const rules = {} as Record<RulesVariant, unknown>
    const hashes: Record<string, string> = {
      kernel: kernel.hash,
      [`${engine}-runtime`]: await sourcesHash(RUNTIME_MODULES[engine]),
      [`${engine}-adapter`]: await sourcesHash([
        ...COMMON_ADAPTER,
        ...ADAPTER_MODULES[engine].map((module) => `${ADAPTER}/${module}.ts`),
      ]),
    }
    for (const variant of VARIANTS) {
      const compiled = await compilePythonFamilyRules(variant, kernel.hash, engine)
      rules[variant] = compiled.rules
      hashes[`rules:${variant}`] = compiled.manifest.rulesHash
    }
    return {
      engineId: engine,
      target: 'browser',
      descriptor: PYTHON_DESCRIPTORS[engine],
      // O Turtle mostra o rumo do caminho e a camada do Raylib 3D, um marcador de frente para a
      // câmera: nos dois, o giro na tela é do jogo, não do kernel.
      rotationPresented: engine !== 'python-turtle' && engine !== 'python-raylib-3d',
      async createPresentation(slot: PlayerSlot, compiled: unknown) {
        if (engine === 'python-turtle') {
          await installCanvas('turtle')
          return createPythonTurtlePresentation(compiled, slot)
        }
        return createPythonCanvasPresentation(engine, compiled, slot, await installCanvas('pgzero'))
      },
      name: 'bun-window-falsa',
      kernel,
      rules,
      createWindow() {
        throw new Error('Os motores Python usam a tela do próprio renderizador, não a do Jogo 2D.')
      },
      artifactHashes: hashes,
    }
  })()
  environments.set(engine, environment)
  return environment
}
