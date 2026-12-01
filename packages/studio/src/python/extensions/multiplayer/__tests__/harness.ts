import { execFileSync, spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import {
  canonicalRulesBytes,
  type EngineDescriptor,
  type EngineId,
  validateRules,
} from '@sistemazero/core/multiplayer'
import * as Blockly from 'blockly/core'
import { compileMultiplayerProject } from '../../../../official-extensions/multiplayer/compiler'
import { PYTHON_VERSION } from '../../../../runtime/python/versions'
import { orderPythonAuthoringCodecs } from '../../../blocks/authoring'
import {
  pythonVisualToWorkspace,
  pythonWorkspaceToVisual,
  registerPythonBlocks,
} from '../../../blocks/blockly'
import type { PythonBlockCodec } from '../../../blocks/contract'
import { pythonSemanticTree } from '../../../blocks/nodes'
import {
  type PythonBlockProjection,
  type PythonVisualNode,
  pythonASTToVisual,
  pythonVisualToAST,
} from '../../../blocks/projection'
import { attachPythonResolverOptions } from '../../../blocks/resolverOptions'
import type { PythonResolverOptions } from '../../../blocks/scope'
import { createServerPythonParser } from '../../../language/server'
import type { PythonNode } from '../../../language/types'
import { pythonOfficialModulesFor } from '../../../officialModules'
import { PGZERO_RESOLVER_OPTIONS, PYTHON_PGZERO_CODECS } from '../../pgzero/catalog'
import { PYTHON_PYGAME_CODECS } from '../../pygame/catalog'
import { PYTHON_RAYLIB_2D_CODECS, RAYLIB_RESOLVER_OPTIONS } from '../../raylib2d/catalog'
import { PYTHON_RAYLIB_3D_CODECS } from '../../raylib3d/catalog'
import { PYTHON_TURTLE_CODECS, TURTLE_STAR_EXPORTS } from '../../turtle/catalog'
import { withPythonMultiplayer } from '../catalog'

/**
 * Infraestrutura dos testes da MP-30 com as peças REAIS: o analisador Python do Estúdio em
 * CPython 3.14.2 (parse e render), a projeção nos blocos, o Blockly salvo e recarregado e o
 * compilador de servidor da MP-08. Nenhum passo normaliza perda.
 */

export type PythonEngine = Extract<
  EngineId,
  'python-turtle' | 'python-pgzero' | 'python-pygame' | 'python-raylib-2d' | 'python-raylib-3d'
>

function compilerPython(): string {
  const configured = process.env.STUDIO_MULTIPLAYER_PYTHON
  if (configured) return configured
  for (const candidate of ['python3', 'python']) {
    try {
      return execFileSync(
        candidate,
        ['-I', '-c', 'import sys; assert sys.version_info[:3] == (3,14,2); print(sys.executable)'],
        { encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] },
      ).trim()
    } catch {
      // tenta o próximo
    }
  }
  return execFileSync('uv', ['python', 'find', '3.14.2'], {
    encoding: 'utf8',
    windowsHide: true,
  }).trim()
}

export const PYTHON_EXECUTABLE = compilerPython()
export const pythonParser = createServerPythonParser({ executable: PYTHON_EXECUTABLE })

const ANALYZER = fileURLToPath(new URL('../../../language/analyzer.py', import.meta.url))
const LIMITS = fileURLToPath(new URL('../../../language/limits.json', import.meta.url))
// O mesmo carregador de `language/server.ts`.
const TRUSTED = `import sys,json,pathlib
assert '.'.join(map(str,sys.version_info[:3])) == sys.argv[3], 'Python toolchain mismatch'
namespace={}
exec(compile(pathlib.Path(sys.argv[1]).read_text(encoding='utf-8'),sys.argv[1],'exec'),namespace)
service=namespace['PythonLanguageService'](pathlib.Path(sys.argv[2]).read_text(encoding='utf-8'))
print(service.request(sys.stdin.read()))`

/** AST → texto pelo `ast.unparse` do analisador (o mesmo caminho do editor). */
export function renderPython(tree: PythonNode): string {
  const result = spawnSync(
    PYTHON_EXECUTABLE,
    ['-I', '-B', '-X', 'utf8', '-c', TRUSTED, ANALYZER, LIMITS, PYTHON_VERSION],
    {
      input: JSON.stringify({ operation: 'render', node: tree }),
      encoding: 'utf8',
      windowsHide: true,
    },
  )
  if (result.status !== 0) throw new Error(`render falhou: ${result.stderr}`)
  const parsed = JSON.parse(result.stdout) as { ok: boolean; source?: string; message?: string }
  if (!parsed.ok || typeof parsed.source !== 'string') throw new Error(parsed.message)
  return parsed.source
}

const ENGINES: Record<
  PythonEngine,
  { codecs: readonly PythonBlockCodec[]; options: PythonResolverOptions }
> = {
  'python-turtle': {
    codecs: PYTHON_TURTLE_CODECS,
    options: { starExports: new Map([['turtle', TURTLE_STAR_EXPORTS]]) },
  },
  'python-pgzero': { codecs: PYTHON_PGZERO_CODECS, options: PGZERO_RESOLVER_OPTIONS },
  'python-pygame': { codecs: PYTHON_PYGAME_CODECS, options: {} },
  'python-raylib-2d': { codecs: PYTHON_RAYLIB_2D_CODECS, options: RAYLIB_RESOLVER_OPTIONS },
  'python-raylib-3d': { codecs: PYTHON_RAYLIB_3D_CODECS, options: RAYLIB_RESOLVER_OPTIONS },
}

const codecCache = new Map<string, readonly PythonBlockCodec[]>()
/** Os codecs do editor para o motor, com ou sem o complemento (a mesma ordem da autoria). */
export function codecsFor(engine: PythonEngine, multiplayer = true): readonly PythonBlockCodec[] {
  const key = `${engine}:${multiplayer}`
  const known = codecCache.get(key)
  if (known) return known
  const base = ENGINES[engine]
  const composed = multiplayer ? withPythonMultiplayer(base) : base
  const ordered = attachPythonResolverOptions(
    orderPythonAuthoringCodecs(composed.codecs, []),
    composed.options,
  )
  codecCache.set(key, ordered)
  return ordered
}

export function officialModulesFor(engine: PythonEngine, multiplayer = true) {
  return pythonOfficialModulesFor({
    paths: ['main.py'],
    entrypoint: 'main.py',
    extensionIds: multiplayer ? [engine, 'multiplayer'] : [engine],
  })
}

export function project(tree: PythonNode, engine: PythonEngine, multiplayer = true) {
  return pythonASTToVisual(tree, {
    codecs: codecsFor(engine, multiplayer),
    officialModules: officialModulesFor(engine, multiplayer),
  })
}

/** Os blocos (ids de codec) e os trechos opacos de uma projeção. */
export function visualSummary(projection: PythonBlockProjection) {
  const codecIds: string[] = []
  const opaque: PythonNode[] = []
  const visit = (value: PythonVisualNode) => {
    if (value.kind === 'source') {
      opaque.push(value.node)
      return
    }
    codecIds.push(value.codecId)
    for (const input of value.inputs) for (const child of input.nodes) visit(child)
  }
  for (const value of projection.body) visit(value)
  return { codecIds, opaque }
}

/**
 * Código → blocos de verdade (Blockly salvo e recarregado) → AST. Confere que a AST volta
 * idêntica e devolve o texto renderizado e a projeção.
 */
export async function throughBlocks(source: string, engine: PythonEngine, multiplayer = true) {
  const tree = await pythonParser.parse(source, 'main.py')
  const codecs = codecsFor(engine, multiplayer)
  const projection = project(tree, engine, multiplayer)
  registerPythonBlocks(codecs)
  const first = new Blockly.Workspace()
  const second = new Blockly.Workspace()
  try {
    const roots = pythonVisualToWorkspace(projection, first, codecs)
    const saved = Blockly.serialization.workspaces.save(first)
    Blockly.serialization.workspaces.load(saved, second)
    const back = pythonVisualToAST(
      pythonWorkspaceToVisual(second, roots, projection.typeIgnores, codecs),
      codecs,
    )
    const same =
      JSON.stringify(pythonSemanticTree(back)) === JSON.stringify(pythonSemanticTree(tree))
    return { tree, back, same, projection, text: renderPython(back), workspace: saved }
  } finally {
    first.dispose()
    second.dispose()
  }
}

// ---------------------------------------------------------------- compilador da MP-08

export function descriptor(engine: PythonEngine): EngineDescriptor {
  return {
    engineId: engine,
    language: 'python',
    engineVersion: '1.0.0',
    adapterVersion: '1.0.0',
    engineHash: 'b'.repeat(64),
    protocolVersion: 1,
  }
}

/** Documento v3 clássico Python, no formato da fixture do compilador (MP-08). */
export function pythonDocument(source: string, engine: PythonEngine, mode: 'blocks' | 'bridge') {
  return {
    formatVersion: 3,
    id: 'multiplayer-python',
    name: 'Partida da família',
    createdAt: 1,
    updatedAt: 2,
    assets: [],
    ir: null,
    blocksState: null,
    installedExtensions: [
      { id: engine, version: '1.0.0', installedAt: 1 },
      { id: 'multiplayer', version: '1.0.0', installedAt: 1 },
    ],
    programmingLanguage: 'python',
    kind: 'classic',
    mode,
    runtime: {
      profileId: 'python-browser',
      releaseId: 'editor-test-1',
      manifestSha256: 'a'.repeat(64),
    },
    files: { 'main.py': source },
    python: {
      entrypoint: 'main.py',
      dependencyLock: {
        lockVersion: 1,
        target: 'browser',
        pythonVersion: '3.14.2',
        runtimeManifestSha256: 'a'.repeat(64),
        requirementsSha256: 'a'.repeat(64),
        packages: [],
      },
    },
  }
}

export async function compilePython(
  source: string,
  engine: PythonEngine,
  mode: 'blocks' | 'bridge' = 'bridge',
) {
  return compileMultiplayerProject(
    {
      project: pythonDocument(source, engine, mode),
      descriptor: descriptor(engine),
      kernelHash: 'c'.repeat(64),
      minimumPlayers: 2,
    },
    { pythonParser },
  )
}

export async function pythonRulesBytes(
  source: string,
  engine: PythonEngine,
  mode: 'blocks' | 'bridge' = 'bridge',
): Promise<Uint8Array> {
  const result = await compilePython(source, engine, mode)
  if (!result.ok)
    throw new Error(`O compilador recusou o Python: ${JSON.stringify(result.diagnostics)}`)
  return canonicalRulesBytes(result.rules)
}

export function pythonLiteral(value: unknown): string {
  if (value === null) return 'None'
  if (value === true) return 'True'
  if (value === false) return 'False'
  if (Array.isArray(value)) return `[${value.map(pythonLiteral).join(', ')}]`
  if (typeof value === 'object')
    return `{${Object.entries(value as Record<string, unknown>)
      .map(([key, item]) => `${JSON.stringify(key)}: ${pythonLiteral(item)}`)
      .join(', ')}}`
  return JSON.stringify(value)
}

/** O mesmo programa da fixture em Python, escrito à mão (modo Código). */
export function pythonFixtureSource(input: unknown): string {
  const checked = validateRules(input)
  if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
  const { actions, ...configuration } = checked.value
  return [
    `sz.rules.configure(${pythonLiteral(configuration)})`,
    ...actions.map(({ condition, ...action }) => {
      const fields = Object.entries({ ...action, when: condition })
        .map(([key, item]) => `${key}=${pythonLiteral(item)}`)
        .join(', ')
      return `sz.rules.action(${fields})`
    }),
  ].join('\n')
}
