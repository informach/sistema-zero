import { isStudioProjectId } from '@sistemazero/core/studio/project-format'
import type {
  StudioPythonActivity,
  StudioPythonActivityFeedback,
} from '@sistemazero/core/studio/python-activity'
import type {
  StudioPythonMissionFrameObservation,
  StudioPythonMissionProbe,
} from '@sistemazero/core/studio/python-mission-observation'
import type {
  StudioExecutionIdentity,
  StudioRuntimeEvent,
  StudioRuntimeImage,
  StudioRuntimeInput,
} from '../types'
import type { PythonTurtleFrameData } from './multiplayer/frameBootstrap'
import type {
  PgzeroPresentationBatch,
  PgzeroPresentationInput,
} from './pgzero/presentationProtocol'
import type { PythonExecutionSnapshot } from './protocol'
import type { TurtlePresentationBatch } from './turtle/presentationProtocol'

export type PythonRuntimePayload = StudioRuntimeEvent extends infer Event
  ? Event extends StudioRuntimeEvent
    ? Omit<Event, 'identity' | 'sequence'>
    : never
  : never
export const PYTHON_FRAME_PROTOCOL = 1
export const isPythonChallenge = (value: unknown): value is string =>
  typeof value === 'string' && /^[a-f0-9]{64}$/.test(value)
const identifier = (value: unknown): value is string =>
  typeof value === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(value)

export function readPythonExecutionIdentity(raw: unknown): StudioExecutionIdentity | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return
  const value = raw as Record<string, unknown>
  if (
    !isStudioProjectId(value.projectId) ||
    !isPythonChallenge(value.revision) ||
    !isPythonChallenge(value.runtimeManifestSha256) ||
    !identifier(value.instanceId) ||
    !identifier(value.runId) ||
    (value.writerEpoch !== null &&
      (typeof value.writerEpoch !== 'number' ||
        !Number.isSafeInteger(value.writerEpoch) ||
        value.writerEpoch < 0))
  )
    return
  return {
    projectId: value.projectId,
    revision: value.revision,
    runtimeManifestSha256: value.runtimeManifestSha256,
    instanceId: value.instanceId,
    runId: value.runId,
    writerEpoch: value.writerEpoch,
  }
}
export function samePythonExecutionIdentity(
  a: StudioExecutionIdentity,
  b: StudioExecutionIdentity,
) {
  return (
    a.projectId === b.projectId &&
    a.revision === b.revision &&
    a.runtimeManifestSha256 === b.runtimeManifestSha256 &&
    a.instanceId === b.instanceId &&
    a.runId === b.runId &&
    a.writerEpoch === b.writerEpoch
  )
}

export interface PythonFrameInitialization {
  type: 'python-frame-init'
  protocol: 1
  challenge: string
  identity: StudioExecutionIdentity
  snapshot: PythonExecutionSnapshot
  activity?: StudioPythonActivity
  mission?: true
  background?: true
  bootResources: 1
  /** Transient data; its third physical room port is transferred separately. */
  multiplayer?: PythonTurtleFrameData
}
export type PythonFrameCommand = {
  protocol: 1
  challenge: string
  commandId: number
  identity: StudioExecutionIdentity
} & (
  | { type: 'run' | 'stop' | 'capture' | 'activity-controls' }
  | { type: 'evaluate'; requestId: string; source: string }
  | { type: 'activity-check'; requestId: string }
  | { type: 'mission-observe'; requestId: string; probe: StudioPythonMissionProbe }
  | { type: 'input'; requestId: string; response: StudioRuntimeInput }
  | { type: 'audio-response'; requestId: string; response: string }
  /** A aba Desempenho liga e desliga a medida (o quadro conta os quadros pintados). */
  | { type: 'perf'; on: boolean }
  /**
   * A aba Meus testes aperta (`down`) ou solta uma tecla do contrato dos objetivos no programa,
   * como o teclado faria: o quadro despacha o KeyboardEvent no desenho (que sobe até a janela).
   */
  | { type: 'key'; key: string; down: boolean }
  /**
   * A aba Investigar pausa (`on`) ou continua o programa na troca de quadro, e avança 1 quadro
   * (`step`), pelo `framePause.ts` do quadro. O programa sem tela recusa (não tem quadros).
   */
  | { type: 'pause'; on: boolean }
  | { type: 'step' }
  /**
   * A camada da partida compartilhada no Turtle (MP-39): um lote validado nas duas pontas
   * (`turtle/presentationProtocol.ts`). Só o renderizador Turtle aceita; o Python não o vê.
   */
  | { type: 'turtle-presentation'; batch: TurtlePresentationBatch }
  /**
   * A camada da partida compartilhada no Pygame Zero (MP-40): um lote validado nas duas pontas
   * (`pgzero/presentationProtocol.ts`). Só o renderizador Pygame Zero aceita; o Python não o vê.
   */
  | { type: 'pgzero-presentation'; batch: PgzeroPresentationBatch }
)
export type PythonFrameMessage = {
  protocol: 1
  challenge: string
  sequence: number
  identity: StudioExecutionIdentity
} & (
  | { type: 'prepared' }
  | { type: 'event'; event: PythonRuntimePayload }
  | { type: 'activity-result'; requestId: string; feedback: StudioPythonActivityFeedback }
  | { type: 'mission-result'; requestId: string; result: StudioPythonMissionFrameObservation }
  | { type: 'audio-request'; requestId: string; request: string }
  | { type: 'saved-file'; path: string; bytes: Uint8Array<ArrayBuffer> | null }
  | {
      type: 'perf'
      slice: { fps: number; frameMsAvg: number; frameMsMax: number; canvas: boolean }
    }
  /** O programa parou no quadro `frame` (os quadros pintados desde o começo). */
  | { type: 'pause'; held: boolean; frame: number }
  /** Uma tecla do canvas para a partida Turtle (só com a camada viva, sem repetição). */
  | { type: 'turtle-presentation-key'; key: string; down: boolean }
  /** Tecla ou toque na tela do Pygame Zero para a partida (só com a camada viva). */
  | { type: 'pgzero-presentation-input'; input: PgzeroPresentationInput }
  | {
      type: 'ack'
      commandId: number
      ok: boolean
      error?: string
      snapshot?: StudioRuntimeImage | null
    }
)
