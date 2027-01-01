import 'server-only'
import { createHash } from 'node:crypto'
import { setTimeout as delay } from 'node:timers/promises'
import {
  ActivityAttemptCardSchema,
  ActivityCataloguePageSchema,
  ActivityCatalogueQuerySchema,
  ActivityLibraryItemsQuerySchema,
  ActivityMeasurementsCommandSchema,
  ActivityMeasurementsReceiptSchema,
  ActivityPlayerViewSchema,
  ATTEMPT_PROJECT_MAX_BYTES,
  type AttemptObjectPermit,
  AttemptObjectPermitSchema,
  AttemptProjectSourceSchema,
  GuardianCataloguePageSchema,
  GuardianCatalogueQuerySchema,
  LearnerLibraryAccessSchema,
  LearnerLibraryPageSchema,
  RecordActivityInteractionCommandSchema,
  SharedLearningSessionListSchema,
  SharedLearningSessionViewSchema,
  StartActivityAttemptCommandSchema,
  SubmitActivityInteractionsCommandSchema,
} from '@sistemazero/core/activity-attempts'
import { ACTIVITY_LIBRARY_ITEMS_PAGE_LIMIT } from '@sistemazero/core/activity-attempts/catalogue-page'
import { DemoPrivatePermitSchema } from '@sistemazero/core/activity-demo-private'
import {
  OwnedActivityDemoCursorSchema,
  OwnedActivityDemoPageQuerySchema,
  OwnedActivityDemoPageSchema,
} from '@sistemazero/core/activity-demos-list'
import {
  ActivityMediationGuideSchema,
  GuardianActivityDemoSchema,
  GuardianActivitySuggestionListSchema,
  GuardianActivitySuggestionSchema,
  LearnerActivitySuggestionListSchema,
  OpenGuardianActivityDemoCommandSchema,
  ResumeGuardianDemoQuerySchema,
  ResumeGuardianDemoResultSchema,
} from '@sistemazero/core/activity-guidance'
import { ACTIVITY_INTERACTION_REQUEST_MAX_BYTES } from '@sistemazero/core/activity-interactions'
import {
  ActivityAssessmentPlanInputSchema,
  ActivityAssessmentPlanSchema,
  AssessmentShareLinkCreatedSchema,
  AssessmentShareLinkCreateSchema,
  AssessmentShareLinksSchema,
  RealizadorOwnSummarySchema,
  RealizadorPlacementInputSchema,
  RealizadorPlacementSchema,
} from '@sistemazero/core/activity-learning'
import { LearnerActivityContentSchema } from '@sistemazero/core/activity-library'
import { relatedLearnerLibraries } from '@sistemazero/core/activity-library/learner-names'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { createLogger } from '@sistemazero/core/logging'
import {
  STUDIO_RECORDED_VOICE,
  STUDIO_RECORDED_VOICE_VIEWER_REFUSAL,
  studioProjectHasRecordedVoice,
} from '@sistemazero/core/studio/recorded-voice'
import {
  STUDIO_UNRELEASED_EXTENSION_REFUSAL,
  studioProjectUsesUnreleasedExtension,
} from '@sistemazero/core/studio/unreleased-extensions'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { documentMatchesParentSession, readParentSession } from '../lib/parent-session'
import type { SessionUser } from '../lib/types'

import { MAP_READ_MS, readMap } from './activity-map-read'

const logger = createLogger({ level: 'error' })
type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'
export type ActivityGateway = (
  path: string,
  options: {
    method: Method
    signal: AbortSignal
    timeoutMs: number
    body?: unknown
    query?: Record<string, string | undefined>
  },
) => Promise<{ status: number; body: unknown; retryAfter?: string }>
export type ActivitySession = { getSession(): Promise<SessionUser | null> }
/** Bucket privado (servidor): os bytes nunca passam pelo Members. */
export type ActivityStorage = {
  read(key: string, maxBytes: number): Promise<{ bytes: Uint8Array; contentType: string | null }>
  create(key: string, bytes: Uint8Array, contentType: string): Promise<void>
}
type Params<T> = { params: Promise<T> }

const sheetSchema = z.object({
  activityId: IdentityUuidSchema,
  libraryId: IdentityUuidSchema,
  libraryAccess: LearnerLibraryAccessSchema.nullable().optional(),
  revisionId: IdentityUuidSchema,
  number: z.number(),
  current: z.boolean(),
  withdrawn: z.boolean(),
  variants: z.array(z.object({ id: IdentityUuidSchema, title: z.string() })),
  content: LearnerActivityContentSchema,
})

const MATERIAL_MAX_BYTES = 20 * 1024 * 1024
const PROJECT_CONTENT_TYPE = 'application/json'
const sha256 = (bytes: Uint8Array | string) => createHash('sha256').update(bytes).digest('hex')
const materialKey = (sha: string) => `activity-materials/${sha}`

function reply(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'cache-control': 'private, no-store' } })
}
const failure = (code: string, message: string, status: number) =>
  reply({ error: { code, message } }, status)
const UNAVAILABLE = () =>
  failure('ACTIVITY_UNAVAILABLE', 'Não deu para abrir a atividade agora. Tente de novo.', 503)

/** Erros do Members que a tela mostra como estão (mensagens em português, sem dado alheio). */
function upstreamError(result: { status: number; body: unknown }) {
  const parsed = z
    .object({ error: z.object({ code: z.string().max(100), message: z.string().max(400) }) })
    .safeParse(result.body)
  if (result.status === 401) return failure('UNAUTHORIZED', 'Entre novamente para continuar.', 401)
  if (parsed.success && [400, 403, 404, 409, 410, 422, 423, 429].includes(result.status))
    return failure(parsed.data.error.code, parsed.data.error.message, result.status)
  return UNAVAILABLE()
}

async function guarded(request: Request, work: () => Promise<Response>, label: string) {
  try {
    return await work()
  } catch (cause) {
    request.signal.throwIfAborted()
    logger.error(label, { error: cause instanceof Error ? cause.name : 'unknown' })
    return UNAVAILABLE()
  }
}

async function bodyOf(request: Request, maxBytes = 16 * 1024): Promise<unknown | Response> {
  const text = await request.text()
  if (text.length > maxBytes) return failure('PAYLOAD_TOO_LARGE', 'Pedido grande demais.', 413)
  try {
    return text ? JSON.parse(text) : {}
  } catch {
    return failure('INVALID_BODY', 'Pedido inválido.', 400)
  }
}

const uuid = (value: string) => IdentityUuidSchema.safeParse(value).success
const ATTEMPT_ACTIONS = new Set([
  'pause',
  'resume',
  'restarts',
  'variant-successors',
  'verifications',
  'participation-records',
  'interactions',
  'complete',
  'measurements',
])
const SaveBodySchema = z.strictObject({
  operationId: IdentityUuidSchema,
  expectedRevision: z.number().int().min(0).max(100_000),
  /** Ausente não é projeto vazio: sem isto o corpo sem `project` virava 413. */
  project: z.unknown().refine((value) => value !== undefined),
})
const MaterialSchema = z.object({
  materialId: z.string().min(1).max(200),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
  mime: z.string().min(1).max(100),
  bytes: z.number().int().min(1),
  title: z.string(),
})
const KeySchema = z.object({ storageKey: z.string().min(1).max(300) })
const CommitSchema = z.object({
  stepId: IdentityUuidSchema,
  revision: z.number().int().min(1),
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
})

function pageQuery(
  request: Request,
  schema:
    | typeof ActivityCatalogueQuerySchema
    | typeof ActivityLibraryItemsQuerySchema = ActivityCatalogueQuerySchema,
): Record<string, string> | Response {
  const params = new URL(request.url).searchParams
  let repeated = false
  params.forEach((_value, key) => {
    if (params.getAll(key).length > 1) repeated = true
  })
  const parsed = schema.safeParse(Object.fromEntries(params))
  if (repeated || !parsed.success) return failure('INVALID_PAGE', 'Página inválida.', 400)
  const data: z.infer<typeof ActivityLibraryItemsQuerySchema> = parsed.data
  if (data.withProgress === 'true') {
    return {
      limit: String(data.limit),
      withProgress: 'true',
      ...(data.withAssessmentHint ? { withAssessmentHint: 'true' } : {}),
    }
  }
  return { limit: String(data.limit), ...(data.after === undefined ? {} : { after: data.after }) }
}

function parentPageQuery(request: Request): Record<string, string> | Response {
  const values = Object.fromEntries(new URL(request.url).searchParams)
  delete values.profileIds
  const parsed = GuardianCatalogueQuerySchema.safeParse(values)
  if (!parsed.success) return failure('INVALID_PAGE', 'Página inválida.', 400)
  const data = parsed.data
  return {
    limit: String(data.limit),
    ...(data.after === undefined ? {} : { after: data.after }),
    ...(data.libraryId === undefined ? {} : { libraryId: data.libraryId }),
    ...(data.band === undefined || data.bandMode === undefined
      ? {}
      : { band: data.band, bandMode: data.bandMode }),
  }
}

/** Chamada ao Members já presa ao pedido (sinal e prazo de quem a monta). */
type Send = (
  path: string,
  method: Method,
  body?: unknown,
) => Promise<{ status: number; body: unknown }>
type ProjectSave = {
  operationId: string
  expectedRevision: number
  text: string
  bytes: Uint8Array
  sha: string
}
const validMaterialId = (value: string) => /^\S{1,200}$/.test(value)

/** O corpo do salvar, conferido antes de qualquer rede: o projeto vira os bytes e o hash. */
async function projectSaveOf(request: Request): Promise<ProjectSave | Response> {
  const raw = await bodyOf(request, ATTEMPT_PROJECT_MAX_BYTES + 16 * 1024)
  if (raw instanceof Response) return raw
  const body = SaveBodySchema.safeParse(raw)
  if (!body.success) return failure('INVALID_BODY', 'Projeto inválido.', 400)
  const text = JSON.stringify(body.data.project)
  const bytes = new TextEncoder().encode(text)
  if (bytes.byteLength < 2 || bytes.byteLength > ATTEMPT_PROJECT_MAX_BYTES)
    return failure('PAYLOAD_TOO_LARGE', 'O projeto passou do tamanho que dá para salvar.', 413)
  return {
    operationId: body.data.operationId,
    expectedRevision: body.data.expectedRevision,
    text,
    bytes,
    sha: sha256(bytes),
  }
}

/**
 * Projeto e materiais de quem é dono do projeto no Members (a tentativa da criança ou a
 * demonstração do responsável; `base` é o caminho dele). O Members autoriza e diz a chave; o BFF
 * lê ou grava no bucket privado e confere o SHA-256. Regra única dos dois donos.
 */

const storedProject = {
  /** A revisão salva mais recente ou o ponto de partida publicado, com o hash conferido. */
  async read(send: Send, storage: ActivityStorage, base: string, stepId: string) {
    const result = await send(`${base}/projects/${stepId}`, 'GET')
    if (result.status >= 400) return upstreamError(result)
    const source = AttemptProjectSourceSchema.safeParse(result.body)
    if (!source.success) return UNAVAILABLE()
    const key =
      source.data.kind === 'saved' ? source.data.storageKey : materialKey(source.data.sha256)
    const object = await storage.read(key, ATTEMPT_PROJECT_MAX_BYTES)
    if (sha256(object.bytes) !== source.data.sha256) return UNAVAILABLE()
    const text = new TextDecoder().decode(object.bytes)
    const project: unknown = JSON.parse(text)
    // O ponto de partida publicado com extensão ainda em construção (Multiplayer, 06/12/2026) não
    // chega à criança; o que ela mesma salvou continua abrindo.
    if (source.data.kind !== 'saved' && studioProjectUsesUnreleasedExtension(project))
      return failure('STUDIO_UNRELEASED_EXTENSION', STUDIO_UNRELEASED_EXTENSION_REFUSAL, 409)
    // Nem com a voz gravada de outra criança (proteção do menor, C7b-a): o ponto de partida
    // publicado chega a todas as crianças da biblioteca. Quem abre só vê o jogo: a frase neutra.
    if (source.data.kind !== 'saved' && studioProjectHasRecordedVoice(project))
      return failure(STUDIO_RECORDED_VOICE, STUDIO_RECORDED_VOICE_VIEWER_REFUSAL, 409)
    return reply({ revision: source.data.revision, project, text })
  },
  /** Salva: o Members deriva a chave; o BFF grava os bytes e só então confirma. */
  async save(
    send: Send,
    storage: ActivityStorage,
    base: string,
    stepId: string,
    save: ProjectSave,
    demoPrivateId?: string,
  ) {
    const keyResult = await send(`${base}/projects/${stepId}/key/${save.sha}`, 'GET')
    if (keyResult.status >= 400) return upstreamError(keyResult)
    let storageKey: string
    let permit: z.infer<typeof DemoPrivatePermitSchema> | AttemptObjectPermit | undefined
    if (demoPrivateId) {
      const key = DemoPrivatePermitSchema.safeParse(keyResult.body)
      if (
        !key.success ||
        key.data.demoId !== demoPrivateId ||
        key.data.stepId !== stepId ||
        key.data.sha256 !== save.sha
      )
        return UNAVAILABLE()
      permit = key.data
      storageKey = key.data.storageKey
    } else {
      // P1-11 F2: a licença do arquivo (endereço novo, ligado ao dono, à etapa e ao conteúdo).
      // Sem licença (Members anterior à F2), a chave antiga pelo conteúdo.
      const licensed = AttemptObjectPermitSchema.safeParse(keyResult.body)
      if (licensed.success) {
        if (licensed.data.stepId !== stepId || licensed.data.sha256 !== save.sha)
          return UNAVAILABLE()
        permit = licensed.data
        storageKey = licensed.data.storageKey
      } else {
        const key = KeySchema.safeParse(keyResult.body)
        if (!key.success) return UNAVAILABLE()
        storageKey = key.data.storageKey
      }
    }
    await storage.create(storageKey, save.bytes, PROJECT_CONTENT_TYPE)
    const commit = await send(`${base}/projects/${stepId}`, 'POST', {
      operationId: save.operationId,
      expectedRevision: save.expectedRevision,
      sha256: save.sha,
      bytes: save.bytes.byteLength,
      ...(permit ? { permit } : {}),
    })
    if (commit.status >= 400) return upstreamError(commit)
    const parsed = CommitSchema.safeParse(commit.body)
    return parsed.success && parsed.data.stepId === stepId
      ? reply({ ...parsed.data, text: save.text })
      : UNAVAILABLE()
  },
  /** Documento da etapa ou recurso da criança (nunca solução nem guia), com o hash conferido. */
  async material(send: Send, storage: ActivityStorage, base: string, materialId: string) {
    const result = await send(`${base}/materials/${encodeURIComponent(materialId)}`, 'GET')
    if (result.status >= 400) return upstreamError(result)
    const material = MaterialSchema.safeParse(result.body)
    if (!material.success || material.data.bytes > MATERIAL_MAX_BYTES) return UNAVAILABLE()
    const object = await storage.read(materialKey(material.data.sha256), MATERIAL_MAX_BYTES)
    if (sha256(object.bytes) !== material.data.sha256) return UNAVAILABLE()
    return new NextResponse(object.bytes as unknown as BodyInit, {
      status: 200,
      headers: {
        'content-type': material.data.mime,
        'cache-control': 'private, no-store',
        'content-disposition': 'inline',
        'x-content-type-options': 'nosniff',
        'content-security-policy':
          "default-src 'none'; img-src 'self' data:; style-src 'unsafe-inline'; sandbox",
      },
    })
  },
}

const mapSchema = (libraryId: string, withAssessmentHint = false) =>
  z.strictObject({
    hasAssessments: (withAssessmentHint ? z.boolean() : z.never()).optional(),
    page: ActivityCataloguePageSchema,
    progress: z
      .array(ActivityAttemptCardSchema)
      .refine((cards) => cards.every((card) => card.libraryId === libraryId.toLowerCase())),
  })

/**
 * Documento inicial da criança. Autorizar só a leitura do acervo e do progresso, com
 * os mesmos limites e esquemas do BFF. O início tem decisão própria no Members.
 */
export async function initialLibraryMap(
  gateway: ActivityGateway,
  libraryId: string,
  withAssessmentHint = false,
) {
  if (!uuid(libraryId)) return null
  const catalog = await gateway(`/members/activity-libraries/${libraryId}/activities`, {
    method: 'GET',
    signal: AbortSignal.timeout(8000),
    timeoutMs: MAP_READ_MS,
    query: {
      limit: String(ACTIVITY_LIBRARY_ITEMS_PAGE_LIMIT),
      withProgress: 'true',
      ...(withAssessmentHint ? { withAssessmentHint: 'true' } : {}),
    },
  })
  // A primeira leitura deve mostrar o mesmo aviso de acesso que a navegação pela trilha.
  if (catalog.status === 403) return { status: 403 as const }
  // O Gateway já tenta de novo. Só a aba pode recuperar uma falha transitória.
  if (catalog.status === 503 && !catalog.retryAfter) return { retryCatalog: true as const }
  // Na troca de versão, um Members anterior recusa o parâmetro novo. A aba
  // sabe fazer a leitura comum sem a pista, nunca uma nova tentativa de início.
  if (withAssessmentHint && catalog.status === 400 && !catalog.retryAfter)
    return { retryCatalog: true as const }
  if (catalog.status !== 200) return null
  const parsed = mapSchema(libraryId, withAssessmentHint).safeParse(catalog.body)
  return parsed.success ? parsed.data : null
}

/**
 * Player de atividades da criança (P1-11), com o JWT da própria sessão de estudo. Os corpos vão
 * como vieram (o Members valida pelos schemas estritos do Core) e as respostas são remontadas pelo
 * contrato. Projeto e materiais: o Members autoriza e diz a chave; o BFF lê ou grava no bucket
 * privado e confere o SHA-256. Resultado de conferência nunca sai do navegador.
 */
export function createActivityPlayerRoutes(deps: {
  session: ActivitySession
  gateway: ActivityGateway
  storage: ActivityStorage
}) {
  async function child(write: boolean) {
    const user = await deps.session.getSession()
    if (!user) return failure('UNAUTHORIZED', 'Entre novamente para continuar.', 401)
    if (user.status !== 'active' || user.kids?.kind !== 'student' || !user.activeProfile)
      return failure('STUDENT_SESSION_REQUIRED', 'A atividade é feita pela criança.', 403)
    if (write && user.act)
      return failure('READ_ONLY_SESSION', 'Esta sessão de suporte só consulta.', 403)
    return null
  }
  const call = (
    request: Request,
    path: string,
    method: Method,
    body?: unknown,
    query?: Record<string, string>,
  ) =>
    deps.gateway(path, {
      method,
      signal: request.signal,
      timeoutMs: method === 'GET' ? 8_000 : 20_000,
      ...(body === undefined ? {} : { body }),
      ...(query === undefined ? {} : { query }),
    })
  const sender =
    (request: Request): Send =>
    (path, method, body) =>
      call(request, path, method, body)
  const attempt = (attemptId: string) => `/members/activity-attempts/${attemptId}`
  /** Lê do Members e devolve pelo schema; fora do contrato, indisponível. */
  async function forward(
    request: Request,
    path: string,
    method: Method,
    schema: z.ZodType,
    body?: unknown,
    query?: Record<string, string>,
  ) {
    return validated(await call(request, path, method, body, query), schema)
  }

  function validated(result: Awaited<ReturnType<ActivityGateway>>, schema: z.ZodType) {
    if (result.status >= 400) return upstreamError(result)
    const parsed = schema.safeParse(result.body)
    if (!parsed.success) return UNAVAILABLE()
    return reply(parsed.data)
  }

  /** Na abertura e na retomada, um 503 transitório pode vir da auditoria de acesso.
   * Repetir uma vez dentro do prazo original. Cada chamada passa pela autorização do Members. */
  async function openPlayer(
    request: Request,
    input: { method: 'GET'; attemptId: string } | { method: 'POST'; body: unknown },
  ) {
    const path = input.method === 'GET' ? attempt(input.attemptId) : '/members/activity-attempts'
    const options =
      input.method === 'GET' ? { method: input.method } : { method: input.method, body: input.body }
    const timeoutMs = input.method === 'GET' ? 8_000 : 20_000
    const deadline = performance.now() + timeoutMs
    const { signal } = request
    const first = await deps.gateway(path, { ...options, signal, timeoutMs })
    if (first.status !== 503 || first.retryAfter) return validated(first, ActivityPlayerViewSchema)
    if (input.method === 'POST') {
      // Só repetir o início de biblioteca. Perfil + operationId identificam a mesma partida.
      const command = StartActivityAttemptCommandSchema.safeParse(input.body)
      if (
        !command.success ||
        !['family_library', 'current_library'].includes(command.data.origin.kind)
      )
        return upstreamError(first)
    }
    if (deadline - performance.now() < 1200) return upstreamError(first)
    await delay(150, undefined, { signal })
    const remaining = Math.floor(deadline - performance.now())
    if (remaining <= 0) return upstreamError(first)
    signal.throwIfAborted()
    const second = await deps.gateway(path, { ...options, signal, timeoutMs: remaining })
    return validated(second, ActivityPlayerViewSchema)
  }

  return {
    /** Bibliotecas da criança, tentativas para continuar e convites de dupla. */
    home: {
      async GET(request: Request) {
        const denied = await child(false)
        if (denied) return denied
        const query = pageQuery(request)
        if (query instanceof Response) return query
        return guarded(
          request,
          async () => {
            const [libraries, attempts] = await Promise.all([
              call(request, '/members/activity-libraries', 'GET', undefined, query),
              call(request, '/members/activity-attempts', 'GET'),
            ])
            for (const result of [libraries, attempts])
              if (result.status >= 400) return upstreamError(result)
            const parsed = z
              .object({
                libraries: LearnerLibraryPageSchema,
                attempts: z.array(ActivityAttemptCardSchema),
              })
              .safeParse({ libraries: libraries.body, attempts: attempts.body })
            return parsed.success ? reply(parsed.data) : UNAVAILABLE()
          },
          'activity.home_failed',
        )
      },
    },
    /** Convites atuais, com continuação independente do catálogo de bibliotecas. */
    pairs: {
      async GET(request: Request) {
        const denied = await child(false)
        if (denied) return denied
        const query = pageQuery(request)
        if (query instanceof Response) return query
        return guarded(
          request,
          () =>
            forward(
              request,
              '/members/shared-learning-sessions/mine',
              'GET',
              SharedLearningSessionListSchema,
              undefined,
              query,
            ),
          'activity.pairs_failed',
        )
      },
    },
    /** "Para fazer": o que os responsáveis sugeriram e a licença atual ainda cobre. */
    suggestions: {
      async GET(request: Request) {
        const denied = await child(false)
        if (denied) return denied
        const query = pageQuery(request)
        if (query instanceof Response) return query
        return guarded(
          request,
          () =>
            forward(
              request,
              '/members/activity-suggestions/mine',
              'GET',
              LearnerActivitySuggestionListSchema,
              undefined,
              query,
            ),
          'activity.suggestions_failed',
        )
      },
    },
    /** Para a troca de nível do mapa. O navegador não precisa receber o catálogo
     * inteiro nem ler de novo todas as tentativas para montar esses atalhos. */
    neighbors: {
      async GET(request: Request, { params }: Params<{ libraryId: string }>) {
        const denied = await child(false)
        if (denied) return denied
        const { libraryId } = await params
        if (!uuid(libraryId)) return failure('NOT_FOUND', 'Biblioteca não encontrada.', 404)
        return guarded(
          request,
          async () => {
            const disponiveis: { libraryId: string; slug?: string }[] = []
            const visitados = new Set<string>()
            let after: string | undefined
            // Só níveis e provas da mesma faixa e matéria. Uma página pode ficar
            // vazia após a conferência das licenças e ainda ter continuação.
            for (let i = 0; i < 10; i++) {
              const result = await readMap(
                deps.gateway,
                request.signal,
                '/members/activity-libraries',
                {
                  relatedTo: libraryId,
                  limit: '20',
                  ...(after ? { after } : {}),
                },
              )
              if (result.status >= 400) return upstreamError(result)
              const pagina = LearnerLibraryPageSchema.safeParse(result.body)
              if (!pagina.success) return UNAVAILABLE()
              for (const { libraryId, slug } of pagina.data.items)
                disponiveis.push({ libraryId, slug })
              const atalhos = relatedLearnerLibraries(disponiveis, libraryId.toLowerCase())
              if (!pagina.data.hasMore || (atalhos.niveis.length === 3 && atalhos.final))
                return reply(atalhos)
              const cursor = pagina.data.nextCursor
              if (cursor?.kind !== 'libraries' || cursor.libraryId !== null) return UNAVAILABLE()
              after = JSON.stringify(cursor)
              if (visitados.has(after)) return UNAVAILABLE()
              visitados.add(after)
            }
            return UNAVAILABLE()
          },
          'activity.neighbors_failed',
        )
      },
    },
    library: {
      async GET(request: Request, { params }: Params<{ libraryId: string }>) {
        const denied = await child(false)
        if (denied) return denied
        const { libraryId } = await params
        if (!uuid(libraryId)) return failure('NOT_FOUND', 'Biblioteca não encontrada.', 404)
        const query = pageQuery(request, ActivityLibraryItemsQuerySchema)
        if (query instanceof Response) return query
        return guarded(
          request,
          async () => {
            const result = await readMap(
              deps.gateway,
              request.signal,
              `/members/activity-libraries/${libraryId}/activities`,
              query,
            )
            if (result.status >= 400) return upstreamError(result)
            const schema = query.withProgress
              ? mapSchema(libraryId, query.withAssessmentHint === 'true')
              : ActivityCataloguePageSchema
            const parsed = schema.safeParse(result.body)
            return parsed.success ? reply(parsed.data) : UNAVAILABLE()
          },
          'activity.library_failed',
        )
      },
    },
    access: {
      async GET(request: Request, { params }: Params<{ libraryId: string }>) {
        const denied = await child(false)
        if (denied) return denied
        const { libraryId } = await params
        if (!uuid(libraryId)) return failure('NOT_FOUND', 'Biblioteca não encontrada.', 404)
        return guarded(
          request,
          async () => {
            const result = await readMap(
              deps.gateway,
              request.signal,
              `/members/activity-libraries/${libraryId}/access`,
            )
            if (result.status >= 400) return upstreamError(result)
            const parsed = LearnerLibraryAccessSchema.safeParse(result.body)
            if (!parsed.success || parsed.data.libraryId !== libraryId) return UNAVAILABLE()
            return reply(parsed.data)
          },
          'activity.access_failed',
        )
      },
    },
    sheet: {
      async GET(request: Request, { params }: Params<{ activityId: string; revisionId: string }>) {
        const denied = await child(false)
        if (denied) return denied
        const { activityId, revisionId } = await params
        const variantId = new URL(request.url).searchParams.get('variantId')
        if (!uuid(activityId) || !uuid(revisionId) || (variantId && !uuid(variantId)))
          return failure('NOT_FOUND', 'Atividade não encontrada.', 404)
        return guarded(
          request,
          async () => {
            const deadline = performance.now() + 8000
            // A leitura da revisão e a chave para iniciar têm decisões independentes.
            // Se a auditoria atrasar, refazer o par do zero uma única vez, dentro
            // do orçamento original. Nunca reaproveitar a autorização da tentativa anterior.
            for (let attempt = 0; attempt < 2; attempt++) {
              if (attempt) {
                if (deadline - performance.now() < 1200) break
                await delay(350, undefined, { signal: request.signal })
              }
              const remaining = () => Math.floor(deadline - performance.now())
              request.signal.throwIfAborted()
              const budget = remaining()
              if (budget <= 0) break
              const result = await deps.gateway(
                `/members/activities/${activityId}/revisions/${revisionId}`,
                {
                  method: 'GET',
                  signal: request.signal,
                  timeoutMs: Math.min(5500, budget),
                  query: { withAccess: 'true', ...(variantId ? { variantId } : {}) },
                },
              )
              if (result.status === 503 && !result.retryAfter && !attempt) continue
              if (result.status >= 400) return upstreamError(result)
              const parsed = sheetSchema.safeParse(result.body)
              if (
                !parsed.success ||
                parsed.data.activityId !== activityId.toLowerCase() ||
                parsed.data.revisionId !== revisionId.toLowerCase()
              )
                return UNAVAILABLE()
              request.signal.throwIfAborted()
              const { libraryAccess, libraryId } = parsed.data
              if (libraryAccess !== undefined) {
                if (libraryAccess && libraryAccess.libraryId !== libraryId) return UNAVAILABLE()
                return reply(parsed.data)
              }
              // Compatibilidade com versões do Members que ainda devolvem só a revisão.
              const accessBudget = remaining()
              if (accessBudget <= 0) break
              const access = await deps.gateway(
                `/members/activity-libraries/${parsed.data.libraryId}/access`,
                { method: 'GET', signal: request.signal, timeoutMs: Math.min(5500, accessBudget) },
              )
              if (access.status === 503 && !access.retryAfter && !attempt) continue
              if (access.status !== 200 && ![403, 404].includes(access.status))
                return upstreamError(access)
              const license =
                access.status === 200 ? LearnerLibraryAccessSchema.safeParse(access.body) : null
              if (license && (!license.success || license.data.libraryId !== parsed.data.libraryId))
                return UNAVAILABLE()
              return reply({
                ...parsed.data,
                libraryAccess: license?.success ? license.data : null,
              })
            }
            return UNAVAILABLE()
          },
          'activity.sheet_failed',
        )
      },
    },
    attempts: {
      async GET(request: Request) {
        const denied = await child(false)
        if (denied) return denied
        const query = z
          .strictObject({
            activityId: IdentityUuidSchema.optional(),
            libraryId: IdentityUuidSchema.optional(),
            // As entregas da atividade também, com a forma de cada uma.
            history: z.literal('true').optional(),
          })
          .refine(
            ({ activityId, libraryId, history }) =>
              !(activityId && libraryId) && (!history || !!activityId),
          )
          .safeParse(Object.fromEntries(new URL(request.url).searchParams))
        if (!query.success) return failure('INVALID_PAGE', 'Atividade inválida.', 400)
        return guarded(
          request,
          () =>
            forward(
              request,
              query.data.libraryId
                ? `/members/activity-libraries/${query.data.libraryId}/progress`
                : '/members/activity-attempts',
              'GET',
              z.array(ActivityAttemptCardSchema),
              undefined,
              query.data.libraryId ? undefined : query.data,
            ),
          'activity.attempts_failed',
        )
      },
      async POST(request: Request) {
        const denied = await child(true)
        if (denied) return denied
        const body = await bodyOf(request)
        if (body instanceof Response) return body
        return guarded(
          request,
          () => openPlayer(request, { method: 'POST', body }),
          'activity.start_failed',
        )
      },
    },
    attempt: {
      async GET(request: Request, { params }: Params<{ attemptId: string }>) {
        const denied = await child(false)
        if (denied) return denied
        const { attemptId } = await params
        if (!uuid(attemptId)) return failure('NOT_FOUND', 'Atividade não encontrada.', 404)
        return guarded(
          request,
          () => openPlayer(request, { method: 'GET', attemptId }),
          'activity.attempt_failed',
        )
      },
    },
    action: {
      async POST(request: Request, { params }: Params<{ attemptId: string; action: string }>) {
        const denied = await child(true)
        if (denied) return denied
        const { attemptId, action } = await params
        if (!uuid(attemptId) || !ATTEMPT_ACTIONS.has(action))
          return failure('NOT_FOUND', 'Ação não encontrada.', 404)
        const body = await bodyOf(
          request,
          action === 'verifications'
            ? ATTEMPT_PROJECT_MAX_BYTES + 16 * 1024
            : action === 'interactions'
              ? ACTIVITY_INTERACTION_REQUEST_MAX_BYTES
              : 16 * 1024,
        )
        if (body instanceof Response) return body
        if (action === 'interactions') {
          // A mesma rota recebe uma resposta ou a entrega da prova inteira (`items`).
          const command =
            body && typeof body === 'object' && 'items' in body
              ? SubmitActivityInteractionsCommandSchema.safeParse(body)
              : RecordActivityInteractionCommandSchema.safeParse(body)
          if (!command.success) return failure('INVALID_BODY', 'Resposta inválida.', 400)
          return guarded(
            request,
            () =>
              forward(
                request,
                `/members/activity-attempts/${attemptId}/interactions`,
                'POST',
                ActivityPlayerViewSchema,
                command.data,
              ),
            'activity.interaction_failed',
          )
        }
        if (action === 'measurements') {
          // Medição agregada do Jogo de Treino: corpo pelo contrato do Core, recibo próprio.
          const command = ActivityMeasurementsCommandSchema.safeParse(body)
          if (!command.success) return failure('INVALID_BODY', 'Medição inválida.', 400)
          return guarded(
            request,
            () =>
              forward(
                request,
                `/members/activity-attempts/${attemptId}/measurements`,
                'POST',
                ActivityMeasurementsReceiptSchema,
                command.data,
              ),
            'activity.measurements_failed',
          )
        }
        return guarded(
          request,
          () =>
            forward(
              request,
              `/members/activity-attempts/${attemptId}/${action}`,
              'POST',
              ActivityPlayerViewSchema,
              body,
            ),
          'activity.action_failed',
        )
      },
    },
    /**
     * O plano da prova do Arquiteto: a estratégia, a meta por trecho e a escolha de mostrar o
     * processo ao responsável. Ler vale também para o suporte; gravar só a própria criança.
     */
    plan: {
      async GET(request: Request, { params }: Params<{ attemptId: string }>) {
        const denied = await child(false)
        if (denied) return denied
        const { attemptId } = await params
        if (!uuid(attemptId)) return failure('NOT_FOUND', 'Prova não encontrada.', 404)
        return guarded(
          request,
          () =>
            forward(
              request,
              `/members/activity-attempts/${attemptId}/assessment-plan`,
              'GET',
              ActivityAssessmentPlanSchema,
            ),
          'activity.assessment_plan_failed',
        )
      },
      async PUT(request: Request, { params }: Params<{ attemptId: string }>) {
        const denied = await child(true)
        if (denied) return denied
        const { attemptId } = await params
        if (!uuid(attemptId)) return failure('NOT_FOUND', 'Prova não encontrada.', 404)
        const body = await bodyOf(request, 1024)
        if (body instanceof Response) return body
        const command = ActivityAssessmentPlanInputSchema.safeParse(body)
        if (!command.success) return failure('INVALID_BODY', 'Plano inválido.', 400)
        return guarded(
          request,
          () =>
            forward(
              request,
              `/members/activity-attempts/${attemptId}/assessment-plan`,
              'POST',
              ActivityAssessmentPlanSchema,
              command.data,
            ),
          'activity.assessment_plan_failed',
        )
      },
    },
    /**
     * O resumo do simulado do Realizador para a própria pessoa (a prova encerrada; 404 se não é
     * dela ou ainda não acabou). Ler vale também para o suporte.
     */
    summary: {
      async GET(request: Request, { params }: Params<{ attemptId: string }>) {
        const denied = await child(false)
        if (denied) return denied
        const { attemptId } = await params
        if (!uuid(attemptId)) return failure('NOT_FOUND', 'Resumo não encontrado.', 404)
        return guarded(
          request,
          () =>
            forward(
              request,
              `/members/activity-attempts/${attemptId}/summary`,
              'GET',
              RealizadorOwnSummarySchema,
            ),
          'activity.assessment_summary_failed',
        )
      },
    },
    /**
     * Os links do resumo para quem acompanha (Realizador): os vivos (sem o token) e gerar um novo
     * com o nível (o token só aparece aqui, uma vez; 409 `SHARE_LINKS_LIMIT` com 5 vivos).
     */
    shareLinks: {
      async GET(request: Request, { params }: Params<{ attemptId: string }>) {
        const denied = await child(false)
        if (denied) return denied
        const { attemptId } = await params
        if (!uuid(attemptId)) return failure('NOT_FOUND', 'Prova não encontrada.', 404)
        return guarded(
          request,
          () =>
            forward(
              request,
              `/members/activity-attempts/${attemptId}/share-links`,
              'GET',
              AssessmentShareLinksSchema,
            ),
          'activity.share_links_failed',
        )
      },
      async POST(request: Request, { params }: Params<{ attemptId: string }>) {
        const denied = await child(true)
        if (denied) return denied
        const { attemptId } = await params
        if (!uuid(attemptId)) return failure('NOT_FOUND', 'Prova não encontrada.', 404)
        const body = await bodyOf(request, 1024)
        if (body instanceof Response) return body
        const command = AssessmentShareLinkCreateSchema.safeParse(body)
        if (!command.success) return failure('INVALID_BODY', 'Pedido inválido.', 400)
        return guarded(
          request,
          async () => {
            const result = await call(
              request,
              `/members/activity-attempts/${attemptId}/share-links`,
              'POST',
              command.data,
            )
            if (result.status >= 400) return upstreamError(result)
            const parsed = AssessmentShareLinkCreatedSchema.safeParse(result.body)
            return parsed.success ? reply(parsed.data, 201) : UNAVAILABLE()
          },
          'activity.share_link_create_failed',
        )
      },
    },
    /** Desfazer um link do resumo (Realizador): 204. */
    shareLink: {
      async DELETE(request: Request, { params }: Params<{ attemptId: string; linkId: string }>) {
        const denied = await child(true)
        if (denied) return denied
        const { attemptId, linkId } = await params
        if (!uuid(attemptId) || !uuid(linkId))
          return failure('NOT_FOUND', 'Link não encontrado.', 404)
        return guarded(
          request,
          async () => {
            const result = await call(
              request,
              `/members/activity-attempts/${attemptId}/share-links/${linkId}`,
              'DELETE',
            )
            if (result.status >= 400) return upstreamError(result)
            return new NextResponse(null, {
              status: 204,
              headers: { 'cache-control': 'private, no-store' },
            })
          },
          'activity.share_link_revoke_failed',
        )
      },
    },
    /**
     * A sondagem do Realizador: o objetivo, a sugestão e a escolha (nunca as respostas). Sem
     * sondagem ainda, 404 `NOT_FOUND`.
     */
    placement: {
      async GET(request: Request) {
        const denied = await child(false)
        if (denied) return denied
        return guarded(
          request,
          async () => {
            const result = await call(request, '/members/realizador/placement', 'GET')
            if (result.status === 404) return failure('NOT_FOUND', 'Sem sondagem ainda.', 404)
            if (result.status >= 400) return upstreamError(result)
            const parsed = RealizadorPlacementSchema.safeParse(result.body)
            return parsed.success ? reply(parsed.data) : UNAVAILABLE()
          },
          'activity.placement_failed',
        )
      },
      async PUT(request: Request) {
        const denied = await child(true)
        if (denied) return denied
        const body = await bodyOf(request, 1024)
        if (body instanceof Response) return body
        const command = RealizadorPlacementInputSchema.safeParse(body)
        if (!command.success) return failure('INVALID_BODY', 'Sondagem inválida.', 400)
        return guarded(
          request,
          () =>
            forward(
              request,
              '/members/realizador/placement',
              'PUT',
              RealizadorPlacementSchema,
              command.data,
            ),
          'activity.placement_failed',
        )
      },
    },
    /**
     * Projeto da etapa: a revisão salva mais recente ou o ponto de partida publicado. O hash do
     * que veio do bucket é conferido com o que o Members fixou.
     */
    project: {
      async GET(request: Request, { params }: Params<{ attemptId: string; stepId: string }>) {
        const denied = await child(false)
        if (denied) return denied
        const { attemptId, stepId } = await params
        if (!uuid(attemptId) || !uuid(stepId))
          return failure('NOT_FOUND', 'Projeto não encontrado.', 404)
        return guarded(
          request,
          () => storedProject.read(sender(request), deps.storage, attempt(attemptId), stepId),
          'activity.project_read_failed',
        )
      },
      async POST(request: Request, { params }: Params<{ attemptId: string; stepId: string }>) {
        const denied = await child(true)
        if (denied) return denied
        const { attemptId, stepId } = await params
        if (!uuid(attemptId) || !uuid(stepId))
          return failure('NOT_FOUND', 'Projeto não encontrado.', 404)
        const save = await projectSaveOf(request)
        if (save instanceof Response) return save
        return guarded(
          request,
          () => storedProject.save(sender(request), deps.storage, attempt(attemptId), stepId, save),
          'activity.project_save_failed',
        )
      },
    },
    /** Documento da etapa ou recurso da criança (nunca solução nem guia). */
    material: {
      async GET(request: Request, { params }: Params<{ attemptId: string; materialId: string }>) {
        const denied = await child(false)
        if (denied) return denied
        const { attemptId, materialId } = await params
        if (!uuid(attemptId) || !validMaterialId(materialId))
          return failure('NOT_FOUND', 'Material não encontrado.', 404)
        return guarded(
          request,
          () =>
            storedProject.material(sender(request), deps.storage, attempt(attemptId), materialId),
          'activity.material_failed',
        )
      },
    },
    join: {
      async POST(request: Request, { params }: Params<{ sessionId: string }>) {
        const denied = await child(true)
        if (denied) return denied
        const { sessionId } = await params
        if (!uuid(sessionId)) return failure('NOT_FOUND', 'Dupla não encontrada.', 404)
        const body = await bodyOf(request)
        if (body instanceof Response) return body
        return guarded(
          request,
          () =>
            forward(
              request,
              `/members/shared-learning-sessions/${sessionId}/join`,
              'POST',
              ActivityPlayerViewSchema,
              body,
            ),
          'activity.join_failed',
        )
      },
    },
  }
}

/**
 * Acesso do responsável no BFF: a própria sessão do responsável (nunca a de um perfil; suporte só
 * lê) e a resposta do Members remontada pelo contrato. Comum à dupla e às bibliotecas.
 */
function guardianAccess(deps: { session: ActivitySession; gateway: ActivityGateway }) {
  async function parent(write: boolean, request: Request) {
    const user = await deps.session.getSession()
    if (!user) return failure('UNAUTHORIZED', 'Entre novamente na área dos responsáveis.', 401)
    if (request.headers.get('x-sz-viewer') !== user.id)
      return failure('VIEWER_CHANGED', 'A conta mudou. Atualize a página antes de continuar.', 403)
    const verdict = readParentSession(user, { allowSupport: true })
    if (!verdict.ok)
      return verdict.reason === 'unauthorized'
        ? failure('UNAUTHORIZED', 'Entre novamente na área dos responsáveis.', 401)
        : failure('PARENT_SESSION_REQUIRED', 'Use a própria sessão do responsável.', 403)
    if (!documentMatchesParentSession(request, verdict.parent))
      return failure('SESSION_CHANGED', 'A sessão mudou. Abra a página novamente.', 409)
    if (write && user.act)
      return failure('READ_ONLY_SESSION', 'Esta sessão de suporte só consulta.', 403)
    return null
  }

  const call = (
    request: Request,
    path: string,
    method: Method,
    options: { body?: unknown; query?: Record<string, string> } = {},
  ) =>
    deps.gateway(path, {
      method,
      signal: request.signal,
      timeoutMs: method === 'GET' ? 8_000 : 15_000,
      ...options,
    })
  async function forward<T>(
    request: Request,
    path: string,
    method: Method,
    schema: z.ZodType<T>,
    options: { body?: unknown; query?: Record<string, string> } = {},
  ) {
    const result = await call(request, path, method, options)
    if (result.status >= 400) return upstreamError(result)
    const parsed = schema.safeParse(result.body)
    return parsed.success ? reply(parsed.data) : UNAVAILABLE()
  }
  const sender =
    (request: Request): Send =>
    (path, method, body) =>
      call(request, path, method, body === undefined ? {} : { body })
  return { parent, call, forward, sender }
}

/** Dupla na área dos pais: a própria sessão do responsável, nunca a de um perfil. */
export function createGuardianPairRoutes(deps: {
  session: ActivitySession
  gateway: ActivityGateway
}) {
  const { parent, forward } = guardianAccess(deps)
  return {
    options: {
      async GET(request: Request) {
        const denied = await parent(false, request)
        if (denied) return denied
        const ids = (new URL(request.url).searchParams.get('profileIds') ?? '').split(',')
        if (ids.length !== 2 || !ids.every(uuid))
          return failure('INVALID_BODY', 'Escolha duas crianças.', 400)
        const query = parentPageQuery(request)
        if (query instanceof Response) return query
        return guarded(
          request,
          () =>
            forward(
              request,
              '/members/parents/shared-learning-options',
              'GET',
              GuardianCataloguePageSchema,
              {
                query: { profileIds: ids.join(','), ...query },
              },
            ),
          'pair.options_failed',
        )
      },
    },
    create: {
      async POST(request: Request) {
        const denied = await parent(true, request)
        if (denied) return denied
        const body = await bodyOf(request)
        if (body instanceof Response) return body
        return guarded(
          request,
          () =>
            forward(
              request,
              '/members/parents/shared-learning-sessions',
              'POST',
              SharedLearningSessionViewSchema,
              { body },
            ),
          'pair.create_failed',
        )
      },
    },
    list: {
      async GET(request: Request, { params }: Params<{ profileId: string }>) {
        const denied = await parent(false, request)
        if (denied) return denied
        const { profileId } = await params
        if (!uuid(profileId)) return failure('NOT_FOUND', 'Perfil não encontrado.', 404)
        const query = pageQuery(request)
        if (query instanceof Response) return query
        return guarded(
          request,
          () =>
            forward(
              request,
              `/members/parents/children/${profileId}/shared-learning-sessions`,
              'GET',
              SharedLearningSessionListSchema,
              { query },
            ),
          'pair.list_failed',
        )
      },
    },
    withdraw: {
      async POST(request: Request, { params }: Params<{ sessionId: string; profileId: string }>) {
        const denied = await parent(true, request)
        if (denied) return denied
        const { sessionId, profileId } = await params
        if (!uuid(sessionId) || !uuid(profileId))
          return failure('NOT_FOUND', 'Dupla não encontrada.', 404)
        const body = await bodyOf(request)
        if (body instanceof Response) return body
        return guarded(
          request,
          () =>
            forward(
              request,
              `/members/parents/shared-learning-sessions/${sessionId}/participants/${profileId}/withdraw`,
              'POST',
              SharedLearningSessionViewSchema,
              { body },
            ),
          'pair.withdraw_failed',
        )
      },
    },
  }
}

/**
 * Bibliotecas de atividades no Família (Etapa 3): o catálogo de um filho, o guia de mediação, as
 * sugestões e o "Experimentar como adulto". O perfil vai na rota e o Members confere no Auth a
 * permissão atual do responsável. A demonstração usa o mesmo bucket e as mesmas conferências de
 * projeto e material do player da criança (`storedProject`), com o dono no Members trocado.
 */
export function createGuardianLibraryRoutes(deps: {
  session: ActivitySession
  gateway: ActivityGateway
  storage: ActivityStorage
}) {
  const { parent, call, forward, sender } = guardianAccess(deps)
  const child = (profileId: string) => `/members/parents/children/${profileId}`
  const demoOf = (profileId: string, demoId: string) =>
    `${child(profileId)}/activity-demos/${demoId}`
  const notFound = () => failure('NOT_FOUND', 'Não encontramos esta página.', 404)
  /** A demonstração remontada pelo contrato; outra demonstração que a pedida = indisponível. */
  async function demoReply(result: { status: number; body: unknown }, demoId?: string) {
    if (result.status >= 400) return upstreamError(result)
    const parsed = GuardianActivityDemoSchema.safeParse(result.body)
    if (!parsed.success || (demoId !== undefined && parsed.data.demoId !== demoId))
      return UNAVAILABLE()
    return reply(parsed.data)
  }
  return {
    catalogue: {
      async GET(request: Request, { params }: Params<{ profileId: string }>) {
        const denied = await parent(false, request)
        if (denied) return denied
        const { profileId } = await params
        if (!uuid(profileId)) return notFound()
        const query = parentPageQuery(request)
        if (query instanceof Response) return query
        return guarded(
          request,
          () =>
            forward(
              request,
              `${child(profileId)}/activity-libraries`,
              'GET',
              GuardianCataloguePageSchema,
              { query },
            ),
          'libraries.catalogue_failed',
        )
      },
    },
    guide: {
      async GET(
        request: Request,
        { params }: Params<{ profileId: string; libraryId: string; activityId: string }>,
      ) {
        const denied = await parent(false, request)
        if (denied) return denied
        const { profileId, libraryId, activityId } = await params
        if (![profileId, libraryId, activityId].every(uuid)) return notFound()
        return guarded(
          request,
          () =>
            forward(
              request,
              `${child(profileId)}/activity-libraries/${libraryId}/activities/${activityId}/guide`,
              'GET',
              ActivityMediationGuideSchema,
            ),
          'libraries.guide_failed',
        )
      },
    },
    suggestions: {
      async GET(request: Request, { params }: Params<{ profileId: string }>) {
        const denied = await parent(false, request)
        if (denied) return denied
        const { profileId } = await params
        if (!uuid(profileId)) return notFound()
        const query = pageQuery(request)
        if (query instanceof Response) return query
        return guarded(
          request,
          () =>
            forward(
              request,
              `${child(profileId)}/activity-suggestions`,
              'GET',
              GuardianActivitySuggestionListSchema,
              { query },
            ),
          'libraries.suggestions_failed',
        )
      },
      async POST(request: Request, { params }: Params<{ profileId: string }>) {
        const denied = await parent(true, request)
        if (denied) return denied
        const { profileId } = await params
        if (!uuid(profileId)) return notFound()
        const body = await bodyOf(request)
        if (body instanceof Response) return body
        return guarded(
          request,
          () =>
            forward(
              request,
              `${child(profileId)}/activity-suggestions`,
              'POST',
              GuardianActivitySuggestionSchema,
              { body },
            ),
          'libraries.suggest_failed',
        )
      },
    },
    withdraw: {
      async POST(
        request: Request,
        { params }: Params<{ profileId: string; suggestionId: string }>,
      ) {
        const denied = await parent(true, request)
        if (denied) return denied
        const { profileId, suggestionId } = await params
        if (!uuid(profileId) || !uuid(suggestionId)) return notFound()
        const body = await bodyOf(request)
        if (body instanceof Response) return body
        return guarded(
          request,
          () =>
            forward(
              request,
              `${child(profileId)}/activity-suggestions/${suggestionId}/withdraw`,
              'POST',
              GuardianActivitySuggestionSchema,
              { body },
            ),
          'libraries.withdraw_failed',
        )
      },
    },
    demoList: {
      async GET(request: Request, { params }: Params<{ profileId: string }>) {
        const search = new URL(request.url).searchParams
        const resume = search.has('resume')
        // A retomada tem as mesmas restrições de sessão da abertura, inclusive em suporte.
        const denied = await parent(resume, request)
        if (denied) return denied
        const { profileId } = await params
        if (!uuid(profileId)) return notFound()
        if ([...search.keys()].some((key) => search.getAll(key).length !== 1))
          return failure('INVALID_QUERY', 'Página de experimentos inválida.', 400)
        if (resume) {
          const input = ResumeGuardianDemoQuerySchema.safeParse(Object.fromEntries(search))
          if (!input.success) return failure('INVALID_QUERY', 'Retomada inválida.', 400)
          const { resume: revisionId, variantId } = input.data
          return guarded(
            request,
            async () => {
              const result = await call(request, `${child(profileId)}/activity-demos`, 'GET', {
                query: { resume: revisionId, ...(variantId ? { variantId } : {}) },
              })
              if (result.status >= 400) return upstreamError(result)
              const checked = ResumeGuardianDemoResultSchema.safeParse(result.body)
              if (!checked.success) return UNAVAILABLE()
              const { demo } = checked.data
              if (
                demo &&
                (demo.revisionId !== revisionId || (variantId && demo.variantId !== variantId))
              )
                return UNAVAILABLE()
              return reply(checked.data)
            },
            'libraries.demo_resume_failed',
          )
        }
        const parsed = OwnedActivityDemoPageQuerySchema.safeParse(Object.fromEntries(search))
        if (!parsed.success)
          return failure('INVALID_QUERY', 'Página de experimentos inválida.', 400)
        if (parsed.data.after) {
          let value: unknown
          try {
            value = JSON.parse(parsed.data.after)
          } catch {
            return failure('INVALID_QUERY', 'Página de experimentos inválida.', 400)
          }
          if (!OwnedActivityDemoCursorSchema.safeParse(value).success)
            return failure('INVALID_QUERY', 'Página de experimentos inválida.', 400)
        }
        const query = {
          limit: String(parsed.data.limit),
          ...(parsed.data.after ? { after: parsed.data.after } : {}),
        }
        return guarded(
          request,
          () =>
            forward(
              request,
              `${child(profileId)}/activity-demos`,
              'GET',
              OwnedActivityDemoPageSchema,
              { query },
            ),
          'libraries.demo_list_failed',
        )
      },
    },
    /** "Experimentar como adulto": abrir (ou reabrir) a demonstração da revisão e variante. */
    demoOpen: {
      async POST(request: Request, { params }: Params<{ profileId: string }>) {
        const denied = await parent(true, request)
        if (denied) return denied
        const { profileId } = await params
        if (!uuid(profileId)) return notFound()
        const raw = await bodyOf(request)
        if (raw instanceof Response) return raw
        const body = OpenGuardianActivityDemoCommandSchema.safeParse(raw)
        if (!body.success) return failure('INVALID_BODY', 'Pedido inválido.', 400)
        return guarded(
          request,
          async () => {
            // O recibo de abertura pertence à conta e à operação. Se a autorização
            // expirar no Members, consultar de novo com o mesmo comando, dentro
            // do prazo original. Não repetir recusas nem pausas indicadas na borda.
            const path = `${child(profileId)}/activity-demos`
            const { signal } = request
            const deadline = performance.now() + 15_000
            const send = (timeoutMs: number) =>
              deps.gateway(path, { method: 'POST', signal, timeoutMs, body: body.data })
            let result = await send(15_000)
            if (result.status === 503 && !result.retryAfter && deadline - performance.now() > 450) {
              await delay(450, undefined, { signal })
              const changed = await parent(true, request)
              if (changed) return changed
              signal.throwIfAborted()
              const remaining = Math.floor(deadline - performance.now())
              if (remaining > 0) result = await send(remaining)
            }
            const opened = await demoReply(result)
            if (opened.status !== 503) return opened
            // O cliente antigo só repete ACTIVITY_UNAVAILABLE. Não multiplicar
            // as tentativas na troca de versão ou após uma pausa do serviço.
            const response = failure(
              'ACTIVITY_DEMO_UNAVAILABLE',
              'Não deu para abrir a atividade agora. Tente de novo.',
              503,
            )
            if (result.retryAfter) response.headers.set('retry-after', result.retryAfter)
            return response
          },
          'libraries.demo_open_failed',
        )
      },
    },
    demo: {
      async GET(request: Request, { params }: Params<{ profileId: string; demoId: string }>) {
        const denied = await parent(false, request)
        if (denied) return denied
        const { profileId, demoId } = await params
        if (!uuid(profileId) || !uuid(demoId)) return notFound()
        return guarded(
          request,
          async () => demoReply(await call(request, demoOf(profileId, demoId), 'GET'), demoId),
          'libraries.demo_failed',
        )
      },
    },
    demoProject: {
      async GET(
        request: Request,
        { params }: Params<{ profileId: string; demoId: string; stepId: string }>,
      ) {
        const denied = await parent(false, request)
        if (denied) return denied
        const { profileId, demoId, stepId } = await params
        if (![profileId, demoId, stepId].every(uuid)) return notFound()
        return guarded(
          request,
          () =>
            storedProject.read(sender(request), deps.storage, demoOf(profileId, demoId), stepId),
          'libraries.demo_project_read_failed',
        )
      },
      async POST(
        request: Request,
        { params }: Params<{ profileId: string; demoId: string; stepId: string }>,
      ) {
        const denied = await parent(true, request)
        if (denied) return denied
        const { profileId, demoId, stepId } = await params
        if (![profileId, demoId, stepId].every(uuid)) return notFound()
        const save = await projectSaveOf(request)
        if (save instanceof Response) return save
        return guarded(
          request,
          () =>
            storedProject.save(
              sender(request),
              deps.storage,
              demoOf(profileId, demoId),
              stepId,
              save,
              demoId,
            ),
          'libraries.demo_project_save_failed',
        )
      },
    },
    demoMaterial: {
      async GET(
        request: Request,
        { params }: Params<{ profileId: string; demoId: string; materialId: string }>,
      ) {
        const denied = await parent(false, request)
        if (denied) return denied
        const { profileId, demoId, materialId } = await params
        if (!uuid(profileId) || !uuid(demoId) || !validMaterialId(materialId)) return notFound()
        return guarded(
          request,
          () =>
            storedProject.material(
              sender(request),
              deps.storage,
              demoOf(profileId, demoId),
              materialId,
            ),
          'libraries.demo_material_failed',
        )
      },
    },
  }
}
