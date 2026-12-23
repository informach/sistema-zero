import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import {
  STUDIO_MULTIPLAYER_ROOM_RUNTIME_TTL_MS,
  type StudioMultiplayerRoomRuntimeDecision,
  StudioMultiplayerRoomRuntimeDecisionSchema,
  type StudioMultiplayerRoomRuntimeRequest,
} from '@sistemazero/core/studio/runtime-authorization'
import { studioRuntimeSubject } from '@sistemazero/core/studio/runtime-subject'
import { prepareEditableStudioProject } from '@sistemazero/studio/editable-project-validation'
import { preparePythonExecutionSnapshot } from '@sistemazero/studio/python-snapshot'
import type { GatewayResponse } from './gateway'

/** Recusa com o status e o código que a página da sala lê (a recusa do lugar segue como veio). */
export class MultiplayerRoomPythonError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code)
    this.name = 'MultiplayerRoomPythonError'
  }
}

/**
 * MP-45 (contexto do Core aprovado em 23/12/2026): o ambiente Python do jogo da sala, na página de
 * quem entra. O jogo é o DA SALA, lido pela borda com a identidade de quem pede (o serviço só o
 * entrega a quem tem lugar), na geração que a página conhece; outra geração é recusada. O BFF
 * atesta esse projeto ao Members e confere a decisão inteira: contexto, projeto, revisão, o
 * `subjectSha256`, o ambiente, só rodar e pausar, e a validade de no máximo 30 segundos.
 */
export async function authorizeMultiplayerRoomPython(options: {
  roomId: string
  generation: number
  /** `GET /multiplayer/v1/rooms/:id/artifact` pela borda, com a sessão de quem pede. */
  readArtifact(): Promise<GatewayResponse<unknown>>
  members: {
    authorizeMultiplayerRoomRuntime(
      input: StudioMultiplayerRoomRuntimeRequest,
    ): Promise<GatewayResponse<unknown>>
  }
  signal: AbortSignal
  now?: () => number
}): Promise<StudioMultiplayerRoomRuntimeDecision> {
  const { roomId, generation, signal } = options
  const now = options.now ?? Date.now
  signal.throwIfAborted()
  const artifact = await options.readArtifact()
  if (artifact.status !== 200) {
    const code =
      artifact.body &&
      typeof artifact.body === 'object' &&
      'error' in artifact.body &&
      artifact.body.error &&
      typeof artifact.body.error === 'object' &&
      'code' in artifact.body.error &&
      typeof artifact.body.error.code === 'string'
        ? artifact.body.error.code
        : 'SERVICE_UNAVAILABLE'
    throw new MultiplayerRoomPythonError(artifact.status >= 500 ? 503 : artifact.status, code)
  }
  const body = artifact.body as { project?: unknown; generation?: unknown } | null
  // A sala pode ter sido retomada (geração nova) ou ser outra: o jogo que a página conhece não vale.
  if (!body || body.generation !== generation)
    throw new MultiplayerRoomPythonError(409, 'STALE_GENERATION')
  // O projeto da sala já foi conferido pelo serviço; um documento que não abre aqui não ganha ambiente.
  const project = await prepareEditableStudioProject(body.project).catch(() => null)
  if (project?.programmingLanguage !== 'python')
    throw new MultiplayerRoomPythonError(409, 'ROOM_GAME_NOT_PYTHON')
  const snapshot = await preparePythonExecutionSnapshot(project)
  signal.throwIfAborted()
  const subject = studioRuntimeSubject(project)
  const context = { kind: 'multiplayer-room' as const, roomId, generation }
  const response = await options.members.authorizeMultiplayerRoomRuntime({
    context,
    subject,
    operation: 'execute',
    revision: snapshot.revision,
  })
  if (response.status !== 200)
    throw new MultiplayerRoomPythonError(
      response.status >= 500 ? 503 : 403,
      'ROOM_RUNTIME_UNAVAILABLE',
    )
  const parsed = StudioMultiplayerRoomRuntimeDecisionSchema.safeParse(response.body)
  if (!parsed.success) throw new MultiplayerRoomPythonError(502, 'ROOM_RUNTIME_INVALID')
  const decision = parsed.data
  const at = now()
  if (
    canonicalJson(decision.context) !== canonicalJson(context) ||
    decision.projectId !== project.id ||
    decision.revision !== snapshot.revision ||
    decision.subjectSha256 !== (await sha256Hex(canonicalJson(subject))) ||
    canonicalJson(decision.runtime) !== canonicalJson(project.runtime) ||
    !decision.capabilities.includes('execute') ||
    decision.capabilities.some(
      (capability) => capability !== 'execute' && capability !== 'pause',
    ) ||
    decision.releaseStatus === 'revoked' ||
    decision.expiresAt <= at ||
    decision.expiresAt - decision.issuedAt <= 0 ||
    decision.expiresAt - decision.issuedAt > STUDIO_MULTIPLAYER_ROOM_RUNTIME_TTL_MS
  )
    throw new MultiplayerRoomPythonError(502, 'ROOM_RUNTIME_INVALID')
  return decision
}
