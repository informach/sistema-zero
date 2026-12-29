import type { StudioProArtifact } from '@sistemazero/core/studio/pro-artifact'
import { prepareEditableStudioProject } from '@sistemazero/studio/editable-project-validation'
import type { GatewayResponse } from './gateway'
import {
  buildStudioProProject,
  isProStudioProject,
  proProjectTemplateId,
  type StudioProRemoteBuildResult,
} from './studio-pro-runtime'

/** Recusa com o status e o código que a página da sala lê (a recusa do lugar segue como veio). */
export class MultiplayerRoomProError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
  ) {
    super(code)
    this.name = 'MultiplayerRoomProError'
  }
}

/**
 * MP-50: o jogo Pro da sala, na página de quem joga (quem abriu a sala do jogo publicado e quem
 * entrou). O jogo é o DA SALA, lido pela borda com a identidade de quem pede (o serviço só o
 * entrega a quem tem lugar), na geração que a página conhece; outra geração é recusada. O BFF monta
 * a PROJEÇÃO da árvore (a cópia do motor vira o carregador da partida, a cópia do Multiplayer fica
 * vazia: `@sistemazero/studio/multiplayer-pro-build`), nunca a que o navegador propõe, e a compila
 * no studio-runtime, que aceita o carregador fora do orçamento do autor pelo sha256 do inventário
 * do Core. Devolve o artefato e a impressão da revisão projetada, que a página confere.
 */
export async function buildMultiplayerRoomProGame(options: {
  roomId: string
  generation: number
  /** `GET /multiplayer/v1/rooms/:id/artifact` pela borda, com a sessão de quem pede. */
  readArtifact(): Promise<GatewayResponse<unknown>>
  /** O compilador do studio-runtime com o projeto projetado (`buildStudioProProject`). */
  build(
    project: Parameters<typeof proProjectTemplateId>[0] & { kind: 'pro' },
    templateId: NonNullable<ReturnType<typeof proProjectTemplateId>>,
  ): Promise<StudioProRemoteBuildResult>
  signal: AbortSignal
}): Promise<{ artifact: StudioProArtifact; revision: string }> {
  const { generation, signal } = options
  signal.throwIfAborted()
  const artifact = await options.readArtifact()
  signal.throwIfAborted()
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
    throw new MultiplayerRoomProError(artifact.status >= 500 ? 503 : artifact.status, code)
  }
  const body = artifact.body as { project?: unknown; generation?: unknown } | null
  if (!body || body.generation !== generation)
    throw new MultiplayerRoomProError(409, 'STALE_GENERATION')
  // O projeto da sala já foi conferido pelo serviço; um documento que não abre aqui não compila.
  const project = await prepareEditableStudioProject(body.project).catch(() => null)
  if (!project || !isProStudioProject(project))
    throw new MultiplayerRoomProError(409, 'ROOM_GAME_NOT_PRO')
  const templateId = proProjectTemplateId(project)
  if (!templateId) throw new MultiplayerRoomProError(409, 'ROOM_GAME_NOT_PRO')
  const { ProMultiplayerRefusal, projectProMultiplayerTree } = await import(
    '@sistemazero/studio/multiplayer-pro-build'
  )
  let projection: Awaited<ReturnType<typeof projectProMultiplayerTree>>
  try {
    projection = await projectProMultiplayerTree(project)
  } catch (error) {
    if (error instanceof ProMultiplayerRefusal)
      throw new MultiplayerRoomProError(409, error.code === 'pro-page' ? 'PRO_PAGE' : 'PRO_COPIES')
    throw error
  }
  signal.throwIfAborted()
  const built = await options.build(projection.project as typeof project, templateId)
  signal.throwIfAborted()
  return { artifact: built.artifact, revision: projection.revision }
}

export type RoomProGameBuilder = (input: {
  readonly project: Parameters<typeof buildStudioProProject>[0]['project']
  readonly templateId: Parameters<typeof buildStudioProProject>[0]['templateId']
  readonly executionId: string
  readonly signal: AbortSignal
}) => ReturnType<typeof buildStudioProProject>

/** O studio-runtime do app, como na página do Estúdio Pro (o mesmo token e a mesma origem). */
export const configuredRoomProGame: RoomProGameBuilder = async (input) => {
  const runtimeUrl = process.env.STUDIO_PRO_RUNTIME_URL?.trim().replace(/\/$/, '')
  const runtimeToken = process.env.STUDIO_PRO_RUNTIME_TOKEN?.trim()
  let parentOrigin: string | null = null
  try {
    const url = new URL(process.env.APP_PUBLIC_URL?.trim() ?? '')
    if (['https:', 'http:'].includes(url.protocol) && !url.username && !url.password)
      parentOrigin = url.origin
  } catch {
    parentOrigin = null
  }
  if (!runtimeUrl || !runtimeToken || !parentOrigin)
    throw new MultiplayerRoomProError(503, 'PRO_RUNTIME_UNAVAILABLE')
  return buildStudioProProject({ ...input, runtimeUrl, runtimeToken, parentOrigin })
}
