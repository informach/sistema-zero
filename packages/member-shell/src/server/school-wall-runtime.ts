import 'server-only'
import { canonicalJson, sha256Hex } from '@sistemazero/core/creations'
import type { StudioProArtifact } from '@sistemazero/core/studio/pro-artifact'
import {
  type StudioSchoolWallRuntimeDecision,
  StudioSchoolWallRuntimeDecisionSchema,
} from '@sistemazero/core/studio/runtime-authorization'
import {
  type StudioRuntimeSubject,
  studioRuntimeSubject,
} from '@sistemazero/core/studio/runtime-subject'
import type { EditableStudioProject } from '@sistemazero/studio'
import { preparePythonExecutionSnapshot } from '@sistemazero/studio/python-snapshot'
import {
  SCHOOL_WALL_RUNTIME_DEADLINES,
  SCHOOL_WALL_TIMEOUT_CODE,
} from '../lib/school-wall-runtime-limits'
import type { CallOpts, GatewayResponse } from './gateway'
import {
  type SchoolWallProject,
  SchoolWallRecordedVoiceError,
  SchoolWallUnreleasedExtensionError,
} from './school-wall-files'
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
 *
 * Revisão do D2:
 * - um prazo só para a cadeia inteira do BFF (`withSchoolWallDeadline`), contado da chegada do
 *   pedido e abaixo do prazo da página; no fim dele, o 504 tipado `SCHOOL_WALL_TIMEOUT`;
 * - reiniciar o Python não repete o serviço das escolas nem a leitura dos bytes: a primeira leitura
 *   conferida fica guardada por pouco tempo (por quem joga e pelo envio, com a revisão e a impressão
 *   lidas), e cada início só pede ao Members, que confere a fonte de agora (editar invalida);
 * - o artefato do Pro fica guardado por envio, impressão e origem da página, e quem abre junto
 *   espera a mesma compilação;
 * - a extensão em construção que o Members achou no bloco volta como a recusa dela, nunca como
 *   "indisponível".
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

/** Revisão do D2: quem joga, como chave dos caches (o crachá pela sessão, a equipe pela pessoa). */
export function schoolWallViewerKey(viewer: SchoolWallRuntimeViewer): string {
  return viewer.kind === 'school_student'
    ? `school_student:${viewer.profileId}:${viewer.sessionId}`
    : `school_staff:${viewer.userId}`
}

/**
 * Revisão do D2: um prazo só para a cadeia inteira do pedido, contado de agora (a chegada). `work`
 * recebe o sinal que junta o do pedido e o do prazo; quando o prazo acaba, a resposta é
 * `timedOut()` na hora, mesmo que alguma chamada do caminho não olhe o sinal.
 */
export async function withSchoolWallDeadline(
  parent: AbortSignal,
  ms: number,
  work: (signal: AbortSignal) => Promise<Response>,
  timedOut: () => Response,
): Promise<Response> {
  const deadline = new AbortController()
  let reached: () => void = () => {}
  const end = new Promise<null>((resolve) => {
    reached = () => resolve(null)
  })
  const timer = setTimeout(() => {
    deadline.abort(new SchoolWallRuntimeError(504, SCHOOL_WALL_TIMEOUT_CODE))
    reached()
  }, ms)
  try {
    const answer = await Promise.race([work(AbortSignal.any([parent, deadline.signal])), end])
    return answer ?? timedOut()
  } catch (cause) {
    if (deadline.signal.aborted && !parent.aborted) return timedOut()
    throw cause
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Revisão do D2: um cache pequeno na memória do processo, com prazo curto e teto de entradas (sai a
 * mais antiga). `shared` junta quem pede a mesma chave ao mesmo tempo numa execução só e guarda só
 * o que deu certo.
 */
export class SchoolWallMemo<V> {
  private readonly entries = new Map<string, { value: V; expiresAt: number }>()
  private readonly flights = new Map<string, Promise<V>>()

  constructor(
    private readonly options: { maxEntries: number; ttlMs: number; now?: () => number },
  ) {}

  private now(): number {
    return (this.options.now ?? Date.now)()
  }

  get(key: string): V | undefined {
    const entry = this.entries.get(key)
    if (!entry) return undefined
    if (entry.expiresAt <= this.now()) {
      this.entries.delete(key)
      return undefined
    }
    return entry.value
  }

  /** Guarda por `ttlMs` (nunca mais que o prazo do cache); o prazo vencido nem entra. */
  set(key: string, value: V, ttlMs: number = this.options.ttlMs): void {
    this.entries.delete(key)
    const lifetime = Math.min(ttlMs, this.options.ttlMs)
    if (!(lifetime > 0)) return
    while (this.entries.size >= this.options.maxEntries) {
      const oldest = this.entries.keys().next()
      if (oldest.done) break
      this.entries.delete(oldest.value)
    }
    this.entries.set(key, { value, expiresAt: this.now() + lifetime })
  }

  delete(key: string): void {
    this.entries.delete(key)
  }

  shared(key: string, work: () => Promise<V>, ttlFor?: (value: V) => number): Promise<V> {
    const hit = this.get(key)
    if (hit !== undefined) return Promise.resolve(hit)
    const flying = this.flights.get(key)
    if (flying) return flying
    const flight = work()
      .then((value) => {
        this.set(key, value, ttlFor ? ttlFor(value) : this.options.ttlMs)
        return value
      })
      .finally(() => {
        this.flights.delete(key)
      })
    // Quem esperava pode ter desistido: a falha da execução dividida nunca fica sem dono.
    flight.catch(() => {})
    this.flights.set(key, flight)
    return flight
  }
}

/** A espera de quem pediu acaba com o sinal dele, sem cancelar o trabalho dividido com os outros. */
function untilAborted<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const stop = () => reject(signal.reason)
    if (signal.aborted) stop()
    else signal.addEventListener('abort', stop, { once: true })
    work.then(
      (value) => {
        signal.removeEventListener('abort', stop)
        resolve(value)
      },
      (error: unknown) => {
        signal.removeEventListener('abort', stop)
        reject(error)
      },
    )
  })
}

/**
 * O que a decisão do Python precisa do jogo lido e conferido: o envio e a versão, de onde ele veio,
 * o sujeito e a revisão do projeto. É o que fica guardado para os reinícios (nunca os bytes).
 */
export interface SchoolWallPythonInputs {
  postId: string
  revision: number
  contentFingerprint: string
  source: { profileId: string; lessonId: string; blockId: string }
  projectId: string
  runtime: unknown
  subject: StudioRuntimeSubject
  snapshotRevision: string
  subjectSha256: string
  /** O tamanho do sujeito (o JSON canônico): o sujeito grande não fica no cache. */
  subjectBytes: number
}

/** Revisão do D2: o cache das leituras conferidas do Python (por quem joga e pelo envio). */
export const SCHOOL_WALL_PYTHON_CACHE = {
  ttlMs: 5 * 60_000,
  maxEntries: 200,
  maxSubjectBytes: 256 * 1024,
} as const

/** Revisão do D2: o cache dos artefatos do Pro (por envio, impressão e origem da página). */
export const SCHOOL_WALL_PRO_CACHE = {
  ttlMs: 10 * 60_000,
  maxEntries: 200,
  /** O artefato guardado sai do cache um minuto antes de vencer no compilador. */
  expiryMarginMs: 60_000,
} as const

export function createSchoolWallPythonCache(
  now?: () => number,
): SchoolWallMemo<SchoolWallPythonInputs> {
  return new SchoolWallMemo<SchoolWallPythonInputs>({
    maxEntries: SCHOOL_WALL_PYTHON_CACHE.maxEntries,
    ttlMs: SCHOOL_WALL_PYTHON_CACHE.ttlMs,
    now,
  })
}

export function createSchoolWallProCache(now?: () => number): SchoolWallMemo<StudioProArtifact> {
  return new SchoolWallMemo<StudioProArtifact>({
    maxEntries: SCHOOL_WALL_PRO_CACHE.maxEntries,
    ttlMs: SCHOOL_WALL_PRO_CACHE.ttlMs,
    now,
  })
}

/** O sujeito e a revisão do Python do jogo conferido aqui (o JavaScript não pede ambiente). */
export async function schoolWallPythonInputs(
  game: SchoolWallProject,
  postId: string,
): Promise<SchoolWallPythonInputs> {
  const { project } = game
  if (project.programmingLanguage !== 'python')
    throw new SchoolWallRuntimeError(409, 'SCHOOL_WALL_NOT_PYTHON')
  const subject = studioRuntimeSubject(project)
  const snapshot = await preparePythonExecutionSnapshot(project)
  const json = canonicalJson(subject)
  return {
    postId,
    revision: game.revision,
    contentFingerprint: game.contentFingerprint,
    source: { ...game.source },
    projectId: project.id,
    runtime: project.runtime,
    subject,
    snapshotRevision: snapshot.revision,
    subjectSha256: await sha256Hex(json),
    subjectBytes: json.length,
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

/**
 * A decisão do ambiente Python de um jogo do mural, conferida contra o jogo lido e quem joga.
 * Revisão do D2: o crachá e a equipe pedem cada um na sua rota (a borda limita pela sessão do
 * crachá ou pela pessoa da equipe), e a extensão em construção que o Members achou no bloco volta
 * como a recusa dela (409 com a frase da regra).
 */
export async function schoolWallPythonDecisionFor(input: {
  inputs: SchoolWallPythonInputs
  viewer: SchoolWallRuntimeViewer
  gateway: { gatewayFetchHmac: (path: string, opts: CallOpts) => Promise<GatewayResponse> }
  signal: AbortSignal
  now?: () => number
}): Promise<StudioSchoolWallRuntimeDecision> {
  const { inputs } = input
  input.signal.throwIfAborted()
  const context = {
    kind: 'school-wall' as const,
    postId: inputs.postId,
    revision: inputs.revision,
    contentFingerprint: inputs.contentFingerprint,
  }
  const route = input.viewer.kind === 'school_student' ? 'student' : 'staff'
  const response = await input.gateway.gatewayFetchHmac(
    `/members/internal/school-wall/runtime/${route}`,
    {
      method: 'POST',
      signal: input.signal,
      timeoutMs: 10_000,
      body: {
        viewer: input.viewer,
        source: inputs.source,
        request: {
          operation: 'execute',
          subject: inputs.subject,
          revision: inputs.snapshotRevision,
          context,
        },
      },
    },
  )
  if (response.status !== 200) {
    const raw = (response.body as { error?: { code?: unknown } } | null)?.error?.code
    const code = typeof raw === 'string' && ERROR_CODE.test(raw) ? raw : 'UPSTREAM_ERROR'
    // O jogo que mudou e a extensão em construção são os motivos que a tela explica.
    if (response.status === 409 && code === 'SCHOOL_WALL_SOURCE_CHANGED')
      throw new SchoolWallRuntimeError(409, code)
    if (response.status === 409 && code === 'SCHOOL_WALL_UNRELEASED_EXTENSION')
      throw new SchoolWallUnreleasedExtensionError()
    // Proteção do menor: o Members também recusa o jogo com a voz gravada (defesa em profundidade).
    if (response.status === 409 && code === 'SCHOOL_WALL_RECORDED_VOICE')
      throw new SchoolWallRecordedVoiceError()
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
    decision.projectId !== inputs.projectId ||
    decision.revision !== inputs.snapshotRevision ||
    decision.subjectSha256 !== inputs.subjectSha256 ||
    canonicalJson(decision.runtime) !== canonicalJson(inputs.runtime) ||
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
 * Revisão do D2: o ambiente Python de um início do jogo. O primeiro início faz o caminho inteiro
 * (`confirm`: o serviço das escolas e os bytes conferidos) e guarda o que a decisão precisa, por
 * quem joga e pelo envio. Os reinícios dentro do prazo curto só pedem ao Members, que confere a
 * fonte de agora contra a revisão e a impressão guardadas. Qualquer recusa tira a entrada: o
 * próximo início volta ao caminho inteiro. Jogar (`/jogar`) segue sempre o caminho inteiro.
 */
export async function schoolWallPythonRun(input: {
  cache: SchoolWallMemo<SchoolWallPythonInputs>
  viewer: SchoolWallRuntimeViewer
  postId: string
  signal: AbortSignal
  gateway: { gatewayFetchHmac: (path: string, opts: CallOpts) => Promise<GatewayResponse> }
  confirm(signal: AbortSignal): Promise<{ game: SchoolWallProject } | { denied: Response }>
}): Promise<{ decision: StudioSchoolWallRuntimeDecision } | { denied: Response }> {
  const key = `${schoolWallViewerKey(input.viewer)}|${input.postId}`
  const ask = (inputs: SchoolWallPythonInputs) =>
    schoolWallPythonDecisionFor({
      inputs,
      viewer: input.viewer,
      gateway: input.gateway,
      signal: input.signal,
    })
  const cached = input.cache.get(key)
  if (cached) {
    try {
      return { decision: await ask(cached) }
    } catch (cause) {
      input.cache.delete(key)
      throw cause
    }
  }
  const confirmed = await input.confirm(input.signal)
  if ('denied' in confirmed) return confirmed
  const inputs = await schoolWallPythonInputs(confirmed.game, input.postId)
  input.signal.throwIfAborted()
  const decision = await ask(inputs)
  if (inputs.subjectBytes <= SCHOOL_WALL_PYTHON_CACHE.maxSubjectBytes) input.cache.set(key, inputs)
  return { decision }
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
 *
 * Revisão do D2: o artefato fica guardado por envio, impressão e origem da página (os bytes estão
 * presos pela impressão; a origem entra no quadro do artefato). Quem abre o mesmo jogo junto espera
 * a mesma compilação, que corre com o próprio prazo e não para quando um dos pedidos desiste. O
 * envio é sempre confirmado antes (o serviço das escolas e os bytes), em todo pedido.
 */
export async function schoolWallProArtifact(input: {
  project: EditableStudioProject
  postId: string
  contentFingerprint: string
  /** Quem joga (a sessão do crachá ou a pessoa da equipe): o limite do compilador é por pessoa. */
  viewerKey: string
  origin: string
  signal: AbortSignal
  cache: SchoolWallMemo<StudioProArtifact>
  env?: { url?: string; token?: string }
  build?: SchoolWallProBuild
  now?: () => number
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
  const build = input.build ?? buildStudioProProject
  const compile = async (): Promise<StudioProArtifact> => {
    // O prazo próprio da compilação dividida (o do Pro inteiro): ela nunca fica pendurada.
    const own = new AbortController()
    const timer = setTimeout(
      () => own.abort(new SchoolWallRuntimeError(504, SCHOOL_WALL_TIMEOUT_CODE)),
      SCHOOL_WALL_RUNTIME_DEADLINES.pro.serverMs,
    )
    try {
      const built = await build({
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
        signal: own.signal,
      })
      return built.artifact
    } catch (error) {
      if (own.signal.aborted) throw new SchoolWallRuntimeError(504, SCHOOL_WALL_TIMEOUT_CODE)
      if (error instanceof StudioProRuntimeInputError)
        throw new SchoolWallRuntimeError(
          error.status,
          'SCHOOL_WALL_PRO_BUILD_FAILED',
          error.message,
        )
      if (error instanceof StudioProRuntimeUpstreamError)
        throw new SchoolWallRuntimeError(
          studioProRuntimePublicStatus(error.status),
          'SCHOOL_WALL_PRO_BUILD_FAILED',
          error.message,
        )
      throw new SchoolWallRuntimeError(504, 'SCHOOL_WALL_RUNTIME_UNAVAILABLE')
    } finally {
      clearTimeout(timer)
    }
  }
  const now = input.now ?? Date.now
  const flight = input.cache.shared(
    `${input.postId}|${input.contentFingerprint}|${input.origin}`,
    compile,
    (artifact) => artifact.expiresAt - now() - SCHOOL_WALL_PRO_CACHE.expiryMarginMs,
  )
  return { artifact: await untilAborted(flight, input.signal) }
}
