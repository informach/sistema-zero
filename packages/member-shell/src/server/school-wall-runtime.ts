import 'server-only'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import type { StudioProArtifact } from '@sistemazero/core/studio/pro-artifact'
import {
  type StudioSchoolWallRuntimeDecision,
  StudioSchoolWallRuntimeDecisionSchema,
} from '@sistemazero/core/studio/runtime-authorization'
import { studioRuntimeSubject } from '@sistemazero/core/studio/runtime-subject'
import type { EditableStudioProject } from '@sistemazero/studio'
import { preparePythonExecutionSnapshot } from '@sistemazero/studio/python-snapshot'
import type { CallOpts, GatewayResponse } from './gateway'
import type { SchoolTabletClaims } from './session'
import {
  buildStudioProProject,
  isProStudioProject,
  opaqueStudioRuntimeExecutionId,
  proProjectTemplateId,
  StudioProRuntimeInputError,
  StudioProRuntimeUpstreamError,
  studioProRuntimePublicStatus,
} from './studio-pro-runtime'

/**
 * D2 (Sistema Zero Escola): jogar no mural da escola os jogos de Python e do Estúdio Pro, sempre no
 * quadro isolado que a aula usa. Os dois caminhos começam do mesmo jeito: o serviço das escolas
 * acabou de confirmar, para quem joga e agora, que o envio abre (\`/play\`), e o BFF leu e conferiu
 * os bytes da versão do envio (\`readSchoolWallProject\`). Nenhum endereço assinado do jogo vai ao
 * navegador, e o projeto do navegador nunca é usado.
 *
 * - Python: o sujeito e a revisão saem do projeto conferido aqui. O Members confere de novo a fonte
 *   (a mesma revisão e impressão do envio) e dá a decisão só de executar, presa ao envio, à versão e
 *   a quem joga. A decisão é conferida inteira antes de ir à página.
 * - Pro: o compilador remoto do Pro (o mesmo da aula), a partir do projeto conferido aqui; a página
 *   recebe só o artefato isolado.
 */

export type SchoolWallRuntimeViewer =
  | { kind: 'school_student'; profileId: string; institutionId: string; sessionId: string }
  | { kind: 'school_staff'; userId: string }

/** Uma recusa com o status e o código que o BFF responde (a frase é da tela). */
export class SchoolWallRuntimeError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message = 'Não deu para abrir este jogo agora.',
  ) {
    super(message)
  }
}

const ERROR_CODE = /^[A-Z][A-Z0-9_]{0,63}$/

/** O crachá de agora como quem joga (o perfil fica no servidor; a página recebe só a sessão). */
export function schoolWallStudentViewer(session: SchoolTabletClaims): SchoolWallRuntimeViewer {
  return {
    kind: 'school_student',
    profileId: session.profileId.toLowerCase(),
    institutionId: session.institutionId.toLowerCase(),
    sessionId: session.sessionId.toLowerCase(),
  }
}

function sameActor(
  actor: StudioSchoolWallRuntimeDecision['actor'],
  viewer: SchoolWallRuntimeViewer,
): boolean {
  if (viewer.kind === 'school_staff')
    return (
      actor.accountId === viewer.userId && actor.userId === viewer.userId && !('school' in actor)
    )
  if (actor.accountId !== null || !('school' in actor)) return false
  const school = actor.school
  return (
    school.purpose === 'school_learning_scope_v1' &&
    actor.userId === viewer.profileId &&
    school.profileId === viewer.profileId &&
    school.institutionId === viewer.institutionId &&
    school.sessionId === viewer.sessionId
  )
}

/** A decisão do ambiente Python de um jogo do mural, conferida contra o jogo lido e quem joga. */
export async function schoolWallPythonDecision(input: {
  project: EditableStudioProject
  post: { id: string; revision: number; contentFingerprint: string }
  source: { profileId: string; lessonId: string; blockId: string }
  viewer: SchoolWallRuntimeViewer
  gateway: { gatewayFetchHmac: (path: string, opts: CallOpts) => Promise<GatewayResponse> }
  signal: AbortSignal
  now?: () => number
}): Promise<StudioSchoolWallRuntimeDecision> {
  const { project } = input
  if (project.programmingLanguage !== 'python')
    throw new SchoolWallRuntimeError(409, 'SCHOOL_WALL_NOT_PYTHON')
  const subject = studioRuntimeSubject(project)
  const snapshot = await preparePythonExecutionSnapshot(project)
  input.signal.throwIfAborted()
  const context = {
    kind: 'school-wall' as const,
    postId: input.post.id,
    revision: input.post.revision,
    contentFingerprint: input.post.contentFingerprint,
  }
  const response = await input.gateway.gatewayFetchHmac('/members/internal/school-wall/runtime', {
    method: 'POST',
    signal: input.signal,
    timeoutMs: 10_000,
    body: {
      viewer: input.viewer,
      source: input.source,
      request: { operation: 'execute', subject, revision: snapshot.revision, context },
    },
  })
  if (response.status !== 200) {
    const raw = (response.body as { error?: { code?: unknown } } | null)?.error?.code
    const code = typeof raw === 'string' && ERROR_CODE.test(raw) ? raw : 'UPSTREAM_ERROR'
    // O jogo que mudou é o único motivo que a tela explica; o resto é indisponível.
    if (response.status === 409 && code === 'SCHOOL_WALL_SOURCE_CHANGED')
      throw new SchoolWallRuntimeError(409, code)
    throw new SchoolWallRuntimeError(
      response.status >= 500 ? 503 : 502,
      'SCHOOL_WALL_RUNTIME_UNAVAILABLE',
    )
  }
  const parsed = StudioSchoolWallRuntimeDecisionSchema.safeParse(response.body)
  if (!parsed.success) throw new SchoolWallRuntimeError(502, 'UPSTREAM_ERROR')
  const decision = parsed.data
  const now = (input.now ?? Date.now)()
  if (
    canonicalJson(decision.context) !== canonicalJson(context) ||
    decision.projectId !== project.id ||
    decision.revision !== snapshot.revision ||
    decision.subjectSha256 !== (await sha256Hex(canonicalJson(subject))) ||
    canonicalJson(decision.runtime) !== canonicalJson(project.runtime) ||
    !decision.capabilities.includes('execute') ||
    decision.releaseStatus === 'revoked' ||
    decision.expiresAt <= now ||
    decision.expiresAt - decision.issuedAt <= 0 ||
    decision.expiresAt - decision.issuedAt > 30_000 ||
    !sameActor(decision.actor, input.viewer)
  )
    throw new SchoolWallRuntimeError(502, 'UPSTREAM_ERROR')
  return decision
}

/**
 * A vista do tablet (o mesmo do C2b): a página recebe a decisão com só a sessão do crachá no ator,
 * nunca o perfil nem a escola. A decisão já foi conferida contra o crachá de agora.
 */
export function schoolWallTabletDecision(
  decision: StudioSchoolWallRuntimeDecision,
  session: SchoolTabletClaims,
): StudioSchoolWallRuntimeDecision {
  // A mesma identidade com que a página abriu (o C2b faz igual), sem mudar a forma.
  const sessionId = session.sessionId
  return StudioSchoolWallRuntimeDecisionSchema.parse({
    ...decision,
    actor: {
      userId: sessionId,
      accountId: null,
      school: { purpose: 'school_tablet_session_v1', sessionId },
    },
  })
}

export type SchoolWallProBuild = typeof buildStudioProProject

/**
 * O jogo do Pro (JavaScript): compila o projeto conferido aqui no compilador remoto do Pro, com o
 * modelo do próprio projeto (a régua da publicação), e devolve só o artefato isolado.
 */
export async function schoolWallProArtifact(input: {
  project: EditableStudioProject
  postId: string
  /** Quem joga (a sessão do crachá ou a pessoa da equipe): o limite do compilador é por pessoa. */
  viewerKey: string
  origin: string
  signal: AbortSignal
  env?: { url?: string; token?: string }
  build?: SchoolWallProBuild
}): Promise<{ artifact: StudioProArtifact }> {
  const { project } = input
  if (project.programmingLanguage === 'python' || !isProStudioProject(project))
    throw new SchoolWallRuntimeError(409, 'SCHOOL_WALL_NOT_PRO')
  const templateId = proProjectTemplateId(project)
  if (!templateId) throw new SchoolWallRuntimeError(409, 'SCHOOL_WALL_FILE_INVALID')
  const runtimeUrl = (input.env?.url ?? process.env.STUDIO_PRO_RUNTIME_URL)
    ?.trim()
    .replace(/\/$/, '')
  const runtimeToken = (input.env?.token ?? process.env.STUDIO_PRO_RUNTIME_TOKEN)?.trim()
  if (!runtimeUrl || !runtimeToken)
    throw new SchoolWallRuntimeError(503, 'SCHOOL_WALL_RUNTIME_UNAVAILABLE')
  try {
    const built = await (input.build ?? buildStudioProProject)({
      project,
      templateId,
      executionId: await opaqueStudioRuntimeExecutionId(
        'school-wall',
        input.viewerKey,
        input.postId,
      ),
      runtimeUrl,
      runtimeToken,
      parentOrigin: input.origin,
      signal: input.signal,
    })
    return { artifact: built.artifact }
  } catch (error) {
    input.signal.throwIfAborted()
    if (error instanceof StudioProRuntimeInputError)
      throw new SchoolWallRuntimeError(error.status, 'SCHOOL_WALL_PRO_BUILD_FAILED', error.message)
    if (error instanceof StudioProRuntimeUpstreamError)
      throw new SchoolWallRuntimeError(
        studioProRuntimePublicStatus(error.status),
        'SCHOOL_WALL_PRO_BUILD_FAILED',
        error.message,
      )
    throw new SchoolWallRuntimeError(504, 'SCHOOL_WALL_RUNTIME_UNAVAILABLE')
  }
}
