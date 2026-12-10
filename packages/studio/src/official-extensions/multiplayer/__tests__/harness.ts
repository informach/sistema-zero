import {
  canonicalRulesBytes,
  type EngineDescriptor,
  type EngineId,
  validateRules,
} from '@sistemazero/core/multiplayer'
import * as Blockly from 'blockly/core'
import 'blockly/blocks'
import { behaviorStatements, type JSStatement, type SZIRV2 } from '#ir'
import { registerExtensionBlocks } from '../../../blockly/blocks'
import { buildIRFromWorkspace } from '../../../blockly/buildIR'
import { ensureBlocklyInitialized } from '../../../blockly/setup'
import { buildWorkspaceStateFromIR } from '../../../blockly/workspaceState'
import { generateProjectFiles } from '../../../generators/project'
import { hasBlockingParseDiagnostics, parseProjectFilesFromParts } from '../../../parsers/project'
import { multiplayerBlocks } from '../blocks'
import { type CompileResult, compileMultiplayerProject } from '../compiler'
import { flatWorld3dMap } from './world3dMap'

/**
 * Infraestrutura dos testes da MP-29. Usa as peças REAIS: blocos do Blockly, `buildIR`,
 * gerador, parser da Ponte, `workspaceState` e o compilador de servidor da MP-08. Nenhum
 * helper normaliza perda: se um passo inventar ou sumir conteúdo, a comparação falha.
 */

export type JavaScriptEngine = Extract<
  EngineId,
  'game-2d' | 'game-2d-advanced' | 'game-3d' | 'game-3d-advanced' | 'world-3d'
>

let initialized = false
export function setupBlockly(): void {
  if (initialized) return
  ensureBlocklyInitialized()
  registerExtensionBlocks(multiplayerBlocks)
  initialized = true
}

export function withWorkspace<T>(build: (workspace: Blockly.Workspace) => T): T {
  setupBlockly()
  const workspace = new Blockly.Workspace()
  try {
    return build(workspace)
  } finally {
    workspace.dispose()
  }
}

/** Igual a {@link withWorkspace}, mas espera o corpo assíncrono antes de descartar. */
export async function withWorkspaceAsync<T>(
  build: (workspace: Blockly.Workspace) => Promise<T>,
): Promise<T> {
  setupBlockly()
  const workspace = new Blockly.Workspace()
  try {
    return await build(workspace)
  } finally {
    workspace.dispose()
  }
}

export function connectStatement(
  parent: Blockly.Block,
  input: string,
  child: Blockly.Block,
): Blockly.Block {
  const connection = parent.getInput(input)?.connection
  if (!connection || !child.previousConnection || !connection.connect(child.previousConnection)) {
    throw new Error(`${child.type} não encaixou em ${parent.type}.${input}`)
  }
  return child
}

export function appendStatement(previous: Blockly.Block, child: Blockly.Block): Blockly.Block {
  if (!previous.nextConnection || !child.previousConnection) {
    throw new Error(`${child.type} não encaixou depois de ${previous.type}`)
  }
  if (!previous.nextConnection.connect(child.previousConnection)) {
    throw new Error(`${child.type} recusado depois de ${previous.type}`)
  }
  return child
}

export function connectValue(
  parent: Blockly.Block,
  input: string,
  child: Blockly.Block,
): Blockly.Block {
  const connection = parent.getInput(input)?.connection
  if (!connection || !child.outputConnection || !connection.connect(child.outputConnection)) {
    throw new Error(`${child.type} não encaixou em ${parent.type}.${input}`)
  }
  return child
}

export function frame(
  workspace: Blockly.Workspace,
  area: 'molds' | 'start' | 'events' | 'loops',
): Blockly.Block {
  return workspace.newBlock(`sz_frame_${area}`)
}

/** IR dos blocos com a composição declarada pelo projeto (motor + complemento). */
export function irFromWorkspace(workspace: Blockly.Workspace, engine: JavaScriptEngine): SZIRV2 {
  const ir = buildIRFromWorkspace(workspace)
  return withComposition(ir, engine)
}

export function withComposition(ir: SZIRV2, engine: JavaScriptEngine): SZIRV2 {
  return { ...ir, extensions: [{ extensionId: engine }, { extensionId: 'multiplayer' }] }
}

export function generateScript(ir: SZIRV2): string {
  return generateProjectFiles({ ir, projectName: 'Partida' })['script.js']
}

export function parseScript(source: string): SZIRV2 {
  const result = parseProjectFilesFromParts({ html: [], cssSource: '', jsSource: source })
  if (hasBlockingParseDiagnostics(result.diagnostics)) {
    throw new Error(`A Ponte não leu o código: ${JSON.stringify(result.diagnostics)}`)
  }
  return result.ir
}

export function workspaceStateOf(ir: SZIRV2): Record<string, unknown> {
  return buildWorkspaceStateFromIR(ir) as unknown as Record<string, unknown>
}

/** IR → blocos de verdade (carregados no Blockly) → IR. */
export function irThroughBlocks(ir: SZIRV2, engine: JavaScriptEngine): SZIRV2 {
  const state = workspaceStateOf(ir)
  return withWorkspace((workspace) => {
    Blockly.serialization.workspaces.load(state, workspace)
    return irFromWorkspace(workspace, engine)
  })
}

export function stripIds<T>(value: T): T {
  if (Array.isArray(value)) return value.map(stripIds) as unknown as T
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
      if (key === '__id') continue
      out[key] = stripIds(child)
    }
    return out as T
  }
  return value
}

export function statementsOf(ir: SZIRV2): JSStatement[] {
  return stripIds(behaviorStatements(ir))
}

export function blockTypesIn(state: unknown): string[] {
  const types: string[] = []
  const visit = (value: unknown) => {
    if (Array.isArray(value)) {
      for (const item of value) visit(item)
      return
    }
    if (!value || typeof value !== 'object') return
    const record = value as Record<string, unknown>
    if (typeof record.type === 'string') types.push(record.type)
    for (const [key, child] of Object.entries(record)) if (key !== 'fields') visit(child)
  }
  visit((state as { blocks?: unknown }).blocks)
  return types
}

// ---------------------------------------------------------------- compilador da MP-08

const JS_ONLY_PARSER = {
  parse: () => Promise.reject(new Error('Projeto JavaScript não usa o analisador Python.')),
}

export function descriptor(engine: JavaScriptEngine): EngineDescriptor {
  return {
    engineId: engine,
    language: 'javascript',
    engineVersion: '1.0.0',
    adapterVersion: '1.0.0',
    engineHash: 'b'.repeat(64),
    protocolVersion: 1,
  }
}

/** Documento v3 clássico, no mesmo formato da fixture do compilador (MP-08). */
export function classicDocument(
  source: string,
  engine: JavaScriptEngine,
  mode: 'blocks' | 'bridge',
) {
  return {
    formatVersion: 3,
    id: 'multiplayer-editor',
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
    programmingLanguage: 'javascript',
    kind: 'classic',
    mode,
    runtime: {
      profileId: 'javascript-web',
      releaseId: 'editor-test-1',
      manifestSha256: 'a'.repeat(64),
    },
    files: { 'index.html': '<canvas></canvas>', 'style.css': '', 'script.js': source },
  }
}

export async function compileScript(
  source: string,
  engine: JavaScriptEngine,
  mode: 'blocks' | 'bridge' = 'bridge',
): Promise<CompileResult> {
  return compileMultiplayerProject(
    {
      project: classicDocument(source, engine, mode),
      descriptor: descriptor(engine),
      kernelHash: 'c'.repeat(64),
      minimumPlayers: 2,
    },
    {
      pythonParser: JS_ONLY_PARSER,
      ...(engine === 'world-3d'
        ? { captureWorld3dCollisionMap: async () => flatWorld3dMap() }
        : {}),
    },
  )
}

/** Bytes canônicos das regras; recusa qualquer diagnóstico inesperado. */
export async function rulesBytesOf(
  source: string,
  engine: JavaScriptEngine,
  mode: 'blocks' | 'bridge' = 'bridge',
): Promise<Uint8Array> {
  const result = await compileScript(source, engine, mode)
  if (!result.ok) {
    throw new Error(`O compilador recusou o código gerado: ${JSON.stringify(result.diagnostics)}`)
  }
  return canonicalRulesBytes(result.rules)
}

/** Código de Código (escrito à mão) a partir de uma fixture de regras da simulação. */
export function fixtureSource(input: unknown): string {
  const checked = validateRules(input)
  if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
  const { actions, ...configuration } = checked.value
  return [
    `mp.rules.configure(${JSON.stringify(configuration, null, 2)});`,
    ...actions.map(
      ({ condition, ...action }) =>
        `mp.rules.action(${JSON.stringify({ ...action, when: condition }, null, 2)});`,
    ),
  ].join('\n')
}

/** A configuração de uma fixture, sem as ações (para o bloco "Configuração da partida"). */
export function fixtureConfiguration(input: unknown): Record<string, unknown> {
  const checked = validateRules(input)
  if (!checked.ok) throw new Error(JSON.stringify(checked.diagnostics))
  const { actions: _actions, ...configuration } = checked.value
  return configuration as unknown as Record<string, unknown>
}
