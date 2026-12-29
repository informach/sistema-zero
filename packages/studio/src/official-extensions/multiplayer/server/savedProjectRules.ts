/**
 * As regras da sala online a partir do projeto SALVO, compiladas no servidor (Etapa 6.4, decisão
 * de 08/12/2026): o serviço de salas lê a cópia selada da conta do autor, confere os hashes e
 * chama esta entrada. Mesmo compilador, mesmo descritor do motor e mesmo kernel do laboratório do
 * editor (`editorHost/labCompile.ts`), então a sala online e a local rodam as mesmas regras.
 *
 * O jogo JavaScript do formato 2 (o que o Estúdio grava) compila como o do formato 3, sem conversão
 * (`compiler/document.ts`): a sala leva o documento como foi guardado.
 *
 * Motores JavaScript e, com o analisador Python confiável do serviço (MP-22), o Turtle e o Pygame
 * Zero: o `analyzer.py` roda no CPython 3.14.2 que a configuração do serviço aponta e só devolve a
 * árvore, sem executar o programa da criança (plano, `00-contratos-e-decisoes.md`). O descritor do
 * motor Python é o mesmo do laboratório (`labPythonDescriptor`, o hash da distribuição Python do
 * projeto); a tela confere de novo a release pelo catálogo antes de rodar. Sem o analisador, o Python é
 * recusado como antes. Sem DOM (`savedProjectRules.test.ts` confere num processo sem `document`).
 *
 * Mundo 3D (23/12/2026): as regras só saem com o mapa de colisões do mundo, e montar o mapa roda o
 * código da criança, o que NUNCA acontece no servidor das partidas. Quem chama passa a porta
 * `captureWorld3dCollisionMap` (no serviço de salas, o studio-runtime com o mapa assinado e
 * conferido); sem ela, o Mundo 3D é recusado pelo compilador. A porta que não tem o mapa lança
 * `SavedWorldMapUnavailable`, e a falha é fechada: nenhuma regra sai.
 *
 * MP-58: a recusa na publicação do jogo que manda demais às telas. As regras compiladas passam pela
 * projeção de saída da sala com deltas (`projectRoomOutput`, Core): o jogo que projeta passar de
 * 256 KiB/s (`roomOutputBytesPerSecond`) não abre sala (`reason: 'output'`, que o serviço de salas
 * devolve como `ROOM_OUTPUT_EXCEEDED`). O laboratório de quatro telas avisa antes, com a mesma conta.
 */
import type {
  EngineDescriptor,
  MultiplayerManifest,
  RulesArtifact,
} from '@sistemazero/core/multiplayer'
import {
  projectRoomOutput,
  type RoomOutputProjection,
} from '@sistemazero/core/multiplayer/output-projection'
import { ZodError } from 'zod'
import { ProjectDocumentError } from '../../../core/projectDocumentGuards'
import { resolveProMultiplayerDescriptor } from '../../../modes/pro/multiplayerDescriptor'
import type { ServerPythonParser } from '../../../python/language/serverSyntaxError'
import { prepareEditableStudioProject } from '../../../state/editableProjectValidation'
import type { World3dPublishedMap } from '../../world-3d/multiplayerMap'
import type { World3dCollisionMapExport } from '../../world-3d/runtimeContract'
import {
  compileMultiplayerProject,
  isWorldBudgetRefusal,
  MultiplayerWorldCaptureFailure,
} from '../compiler'
import {
  isLabPythonEngine,
  LabProblem,
  labJavaScriptDescriptor,
  labSupport,
} from '../editorHost/labInputs'
import { labPythonDescriptor } from '../editorHost/labPython'
import { roomOutputDetail } from '../roomOutput'

export {
  buildWorld3dCaptureDocument,
  World3dCapturePageRefused,
  World3dCaptureProHosted,
  world3dCaptureProjectHash,
} from './world3dCaptureDocument'

import { readMoldaSceneCollision } from '../moldaSceneReader'

/**
 * A porta do mapa do Mundo 3D não tem o mapa: `preparing` (a foto está sendo montada; quem pediu
 * tenta de novo em `retryAfterMs`), `unavailable` (o ambiente da foto falhou, está fora do ar ou
 * a resposta não foi conferida) ou `world` (o mundo da criança não se montou para a foto).
 */
export class SavedWorldMapUnavailable extends Error {
  readonly retryAfterMs?: number
  readonly hint?: SavedWorldMapHint
  constructor(
    readonly state: 'preparing' | 'unavailable' | 'world',
    options: {
      readonly retryAfterMs?: number
      readonly hint?: SavedWorldMapHint
      readonly detail?: string
    } = {},
  ) {
    super(options.detail ?? `Mapa do Mundo 3D: ${state}`)
    this.name = 'SavedWorldMapUnavailable'
    if (options.retryAfterMs !== undefined) this.retryAfterMs = options.retryAfterMs
    if (options.hint !== undefined) this.hint = options.hint
  }
}

/** O motivo do mundo recusado, para a tela escolher a frase. */
/**
 * Por que o mundo não virou mapa: o mundo não ficou pronto, não abriu, o código da página, ou
 * (MP-44) o Mundo 3D do Pro que a foto do servidor ainda não monta (`pro-host`).
 */
export type SavedWorldMapHint = 'world-pending' | 'world' | 'page' | 'pro-host'

/** O mapa de colisões do mundo, montado por um ambiente aprovado (nunca no servidor das partidas). */
export type SavedWorldMapCapture = (
  project: unknown,
  signal: AbortSignal,
) => Promise<World3dCollisionMapExport>

export type SavedProjectRules =
  | {
      readonly ok: true
      /** O documento conferido pelo saneamento do Estúdio (o que os jogadores abrem). */
      readonly project: { readonly id: string } & Record<string, unknown>
      readonly rules: RulesArtifact
      readonly declarationRules: unknown
      readonly manifest: MultiplayerManifest
      /** Só no Mundo 3D: o mapa publicado que vai às telas (os dados do motor). */
      readonly world3dMap?: World3dPublishedMap
    }
  | {
      readonly ok: false
      readonly reason: 'document' | 'engine' | 'python'
      readonly detail?: string
    }
  | {
      readonly ok: false
      readonly reason: 'rules'
      /** MP-38: o mundo passou do orçamento da partida; a tela mostra a frase com a sugestão. */
      readonly hint?: 'world-budget'
      readonly detail?: string
    }
  | {
      readonly ok: false
      /** MP-58: a saída projetada da sala (com deltas) passa do teto: a sala não abre. */
      readonly reason: 'output'
      readonly projection: RoomOutputProjection
      readonly detail: string
    }
  | {
      readonly ok: false
      readonly reason: 'world-map'
      readonly state: SavedWorldMapUnavailable['state']
      readonly retryAfterMs?: number
      readonly hint?: SavedWorldMapHint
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
    /** O mapa do Mundo 3D por um ambiente aprovado; sem ele, o Mundo 3D é recusado. */
    readonly captureWorld3dCollisionMap?: SavedWorldMapCapture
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
  if (support.ok === false && support.code === 'pro') {
    // MP-44: as cópias do Pro JavaScript não deram o descritor (alteradas, de outro motor, com o
    // cenário). O motivo vai no detalhe; nenhuma regra sai.
    const pro = resolveProMultiplayerDescriptor(
      'tree' in project ? project.tree : undefined,
      project,
    )
    return {
      ok: false,
      reason: 'engine',
      ...(pro.ok ? {} : { detail: pro.diagnostics.map((item) => item.message).join(' ') }),
    }
  }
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
      if (error instanceof LabProblem)
        return { ok: false, reason: 'engine', detail: error.detail ?? error.message }
      throw error
    }
  } else {
    try {
      // MP-50: no Pro, o descritor das cópias da árvore (o compilador exige o mesmo).
      descriptor = await labJavaScriptDescriptor(project, engineId, installed.version)
    } catch (error) {
      if (error instanceof LabProblem)
        return { ok: false, reason: 'engine', detail: error.detail ?? error.message }
      throw error
    }
  }
  signal.throwIfAborted()
  const capture = options.captureWorld3dCollisionMap
  let result: Awaited<ReturnType<typeof compileMultiplayerProject>>
  try {
    result = await compileMultiplayerProject(
      { project, descriptor, kernelHash, minimumPlayers: 2 },
      {
        signal,
        pythonParser: (python && options.pythonParser) || NO_PYTHON,
        ...(capture ? { captureWorld3dCollisionMap: capture } : {}),
        // MP-36: o serviço de salas lê o cenário do Molda direto (sem DOM, `moldaSceneReader.ts`).
        readMoldaSceneCollision,
      },
    )
  } catch (error) {
    if (!(error instanceof MultiplayerWorldCaptureFailure)) throw error
    // Falha fechada: a porta que não trouxe o mapa nunca publica regras. O que não é a recusa
    // tipada da porta conta como o ambiente da foto indisponível.
    const reason =
      error.reason instanceof SavedWorldMapUnavailable
        ? error.reason
        : new SavedWorldMapUnavailable('unavailable', { detail: error.message })
    return {
      ok: false,
      reason: 'world-map',
      state: reason.state,
      ...(reason.retryAfterMs === undefined ? {} : { retryAfterMs: reason.retryAfterMs }),
      ...(reason.hint === undefined ? {} : { hint: reason.hint }),
      detail: reason.message,
    }
  }
  if (!result.ok)
    return {
      ok: false,
      reason: 'rules',
      ...(isWorldBudgetRefusal(result.diagnostics) ? { hint: 'world-budget' as const } : {}),
      detail: result.diagnostics.map((item) => item.message).join(' '),
    }
  const projection = projectRoomOutput(result.rules)
  if (!projection.fits)
    return {
      ok: false,
      reason: 'output',
      projection,
      detail: roomOutputDetail(projection),
    }
  return {
    ok: true,
    project: JSON.parse(JSON.stringify(project)),
    rules: result.rules,
    declarationRules: result.declarationRules,
    manifest: result.manifest,
    ...(result.world3dMap ? { world3dMap: result.world3dMap } : {}),
  }
}
