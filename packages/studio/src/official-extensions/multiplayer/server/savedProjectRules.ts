/**
 * As regras da sala online a partir do projeto SALVO, compiladas no servidor (Etapa 6.4, decisão
 * de 08/12/2026): o serviço de salas lê a cópia selada da conta do autor, confere os hashes e
 * chama esta entrada. Mesmo compilador, mesmo descritor do motor e mesmo kernel do laboratório do
 * editor (`editorHost/labCompile.ts`), então a sala online e a local rodam as mesmas regras.
 *
 * Motores JavaScript e, com o analisador Python confiável do serviço (MP-22), o Turtle e o Pygame
 * Zero: o `analyzer.py` roda no CPython 3.14.2 que a configuração do serviço aponta e só devolve a
 * árvore, sem executar o programa da criança (plano, `00-contratos-e-decisoes.md`). O descritor do
 * motor Python é o mesmo do laboratório (`labPythonDescriptor`, o hash da distribuição Python do
 * projeto); a tela confere de novo a release pelo catálogo antes de rodar. Sem o analisador, o Python é
 * recusado como antes. Sem DOM (`savedProjectRules.test.ts` confere num processo sem `document`).
 */
import type {
  EngineDescriptor,
  MultiplayerManifest,
  RulesArtifact,
} from '@sistemazero/core/multiplayer'
import { ZodError } from 'zod'
import { ProjectDocumentError } from '../../../core/projectDocumentGuards'
import type { ServerPythonParser } from '../../../python/language/serverSyntaxError'
import { prepareEditableStudioProject } from '../../../state/editableProjectValidation'
import { compileMultiplayerProject } from '../compiler'
import {
  isLabPythonEngine,
  LabProblem,
  labEngineDescriptor,
  labSupport,
} from '../editorHost/labInputs'
import { labPythonDescriptor } from '../editorHost/labPython'

export type SavedProjectRules =
  | {
      readonly ok: true
      /** O documento conferido pelo saneamento do Estúdio (o que os jogadores abrem). */
      readonly project: { readonly id: string } & Record<string, unknown>
      readonly rules: RulesArtifact
      readonly declarationRules: unknown
      readonly manifest: MultiplayerManifest
    }
  | {
      readonly ok: false
      readonly reason: 'document' | 'engine' | 'python' | 'rules'
      readonly detail?: string
    }

const NO_PYTHON: ServerPythonParser = {
  parse: async () => {
    throw new Error('O servidor não analisa Python nesta etapa.')
  },
}

export async function compileSavedMultiplayerProject(
  raw: unknown,
  kernelHash: string,
  signal: AbortSignal,
  options: {
    /** O analisador Python do serviço (`createServerPythonParser`); sem ele, Python é recusado. */
    readonly pythonParser?: ServerPythonParser
  } = {},
): Promise<SavedProjectRules> {
  let project: Awaited<ReturnType<typeof prepareEditableStudioProject>>
  try {
    project = await prepareEditableStudioProject(raw)
  } catch (error) {
    // O documento que o saneamento do Estúdio recusa não abre sala; o motivo segue no detalhe.
    if (error instanceof ProjectDocumentError || error instanceof ZodError)
      return { ok: false, reason: 'document', detail: error.message }
    throw error
  }
  signal.throwIfAborted()
  if (!project) return { ok: false, reason: 'document' }
  const support = labSupport(project)
  if (!support.ok)
    return {
      ok: false,
      reason: support.code === 'python' || support.code === 'python-pro' ? 'python' : 'engine',
    }
  const engineId = support.engineId
  const python = isLabPythonEngine(engineId)
  if (python && !options.pythonParser) return { ok: false, reason: 'python' }
  const installed = project.installedExtensions?.find((item) => item.id === support.engineId)
  if (!installed?.version) return { ok: false, reason: 'engine', detail: 'Motor sem versão.' }
  let descriptor: EngineDescriptor
  if (isLabPythonEngine(engineId)) {
    const runtime = (project as { readonly runtime?: { readonly manifestSha256?: string } }).runtime
    try {
      descriptor = labPythonDescriptor(engineId, installed.version, runtime?.manifestSha256 ?? '')
    } catch (error) {
      if (error instanceof LabProblem) return { ok: false, reason: 'engine', detail: error.message }
      throw error
    }
  } else descriptor = await labEngineDescriptor(engineId, installed.version)
  signal.throwIfAborted()
  const result = await compileMultiplayerProject(
    { project, descriptor, kernelHash, minimumPlayers: 2 },
    { signal, pythonParser: (python && options.pythonParser) || NO_PYTHON },
  )
  if (!result.ok)
    return {
      ok: false,
      reason: 'rules',
      detail: result.diagnostics.map((item) => item.message).join(' '),
    }
  return {
    ok: true,
    project: JSON.parse(JSON.stringify(project)),
    rules: result.rules,
    declarationRules: result.declarationRules,
    manifest: result.manifest,
  }
}
