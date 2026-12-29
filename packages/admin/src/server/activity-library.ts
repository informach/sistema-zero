import 'server-only'
import {
  ACTIVITY_MATERIAL_MAX_BYTES,
  ActivityAuthoringActivitiesPageSchema,
  type ActivityAuthoringCursor,
  ActivityAuthoringLibrariesPageSchema,
  ActivityAuthoringMaterialsPageSchema,
  ActivityAuthoringQuerySchema,
  ActivityLibraryActivitySummarySchema,
  ActivityMaterialRecordSchema,
  ActivityPublicationIssueSchema,
  activityAuthoringCursor,
  ChangeActivityLibraryStateCommandSchema,
  CreateActivityDraftCommandSchema,
  CreateActivityLibraryCommandSchema,
  PreviewActivityDraftCommandSchema,
  PublishActivityDraftCommandSchema,
  RecordEditorialReviewCommandSchema,
  ReserveActivityMaterialCommandSchema,
  SaveActivityDraftCommandSchema,
  UpdateActivityLibraryCommandSchema,
  WithdrawActivityRevisionCommandSchema,
} from '@sistemazero/core/activity-library'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { normalizeUpstreamError } from '@/lib/upstream'
import { ObjectTooLargeError } from './activity-material-digest'
import { adminSignedFetch } from './admin-hmac'
import { forwardUpstream } from './forward'
import { type GatewayResponse, gatewayFetch } from './gateway'
import { requireLocalAdminSession } from './local-admin-session'
import {
  MediaNotConfiguredError,
  r2DigestPrivateObject,
  r2PresignPrivatePut,
  SHA256_CHECKSUM_HEADER,
  sha256HexToBase64,
} from './r2'

/**
 * Bibliotecas de atividades no Admin (P1-10). O BFF só confere o formato pelo Core (campo a mais
 * = 400), o id do caminho contra o do corpo e repassa à borda com a sessão de quem está na tela:
 * papel, sessão própria e cada regra de autoria são do Members. O arquivo de material sobe
 * direto ao bucket privado; só este servidor afirma que chegou, depois de reler o objeto.
 */
const BASE = '/members/admin'
type Result = GatewayResponse<unknown>

const invalid = (message: string): Result => ({
  status: 400,
  body: { error: { code: 'VALIDATION_ERROR', message } },
})
const notFound = (message: string): Result => ({
  status: 404,
  body: { error: { code: 'NOT_FOUND', message } },
})
const refused = (status: number, code: string, message: string): Result => ({
  status,
  body: { error: { code, message } },
})

const IssuesSchema = z.array(ActivityPublicationIssueSchema).max(200)

/**
 * Os motivos da recusa da publicação (`details.issues` do Members), conferidos pelo Core. Só eles
 * atravessam o envelope normalizado: o resto do corpo de erro continua fora da borda.
 */
function refusalIssues(body: unknown) {
  const details = (body as { details?: { issues?: unknown } } | null)?.details
  const parsed = IssuesSchema.safeParse(details?.issues)
  return parsed.success && parsed.data.length > 0 ? parsed.data : null
}

/** Resposta privada da autoria: nada de cache, também nos erros. */
export function privateResponse(result: Result): NextResponse {
  const issues = result.status >= 400 ? refusalIssues(result.body) : null
  const response = issues
    ? NextResponse.json(
        { ...normalizeUpstreamError(result.body), details: { issues } },
        { status: result.status },
      )
    : forwardUpstream(result)
  response.headers.set('cache-control', 'private, no-store')
  return response
}

function uuid(value: string): string | null {
  const parsed = IdentityUuidSchema.safeParse(value)
  return parsed.success ? parsed.data : null
}

function command<T>(schema: z.ZodType<T>, body: unknown): T | null {
  const parsed = schema.safeParse(body)
  return parsed.success ? parsed.data : null
}

/** Comando cujo id do caminho precisa ser o mesmo do corpo (o Members confere de novo). */
async function withPathId<T extends Record<string, unknown>>(
  rawId: string,
  missing: string,
  schema: z.ZodType<T>,
  key: keyof T,
  body: unknown,
  send: (id: string, value: T) => Promise<Result>,
): Promise<Result> {
  const id = uuid(rawId)
  if (!id) return notFound(missing)
  const value = command(schema, body)
  if (!value) return invalid('Pedido inválido. Confira os campos e tente de novo.')
  if (String(value[key]).toLowerCase() !== id.toLowerCase())
    return invalid('O identificador do caminho não confere com o do pedido.')
  return send(id, value)
}

function readById(rawId: string, missing: string, path: (id: string) => string) {
  const id = uuid(rawId)
  return id ? gatewayFetch(path(id)) : Promise.resolve(notFound(missing))
}

const LIBRARY_MISSING = 'Não encontramos esta biblioteca.'
const DRAFT_MISSING = 'Não encontramos este rascunho.'
const PREVIEW_MISSING = 'Não encontramos esta prévia.'
const ACTIVITY_MISSING = 'Não encontramos esta atividade.'
const REVISION_MISSING = 'Não encontramos esta revisão.'

// ── Bibliotecas ─────────────────────────────────────────────────────────────────────────────

async function readAuthoringPage<T>(
  request: Request,
  path: string,
  schema: z.ZodType<T>,
  kind: ActivityAuthoringCursor['kind'],
  libraryId: string | null = null,
): Promise<Result> {
  const parsed = ActivityAuthoringQuerySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  )
  if (!parsed.success) return invalid('Página inválida. Abra a lista novamente.')
  try {
    activityAuthoringCursor(parsed.data, kind, libraryId)
  } catch {
    return invalid('Página inválida. Abra a lista novamente.')
  }
  const result = await gatewayFetch(path, { query: parsed.data, signal: request.signal })
  if (result.status >= 400) return result
  const page = schema.safeParse(result.body)
  if (!page.success) return refused(502, 'UPSTREAM_ERROR', 'A lista voltou num formato inesperado.')
  return { status: result.status, body: page.data }
}
export const listActivityLibraries = (request: Request) =>
  readAuthoringPage(
    request,
    `${BASE}/activity-libraries`,
    ActivityAuthoringLibrariesPageSchema,
    'libraries',
  )

export function createActivityLibrary(body: unknown): Promise<Result> {
  const value = command(CreateActivityLibraryCommandSchema, body)
  if (!value) return Promise.resolve(invalid('Confira o nome, o identificador e a descrição.'))
  return gatewayFetch(`${BASE}/activity-libraries`, { method: 'POST', body: value })
}

export const getActivityLibrary = (libraryId: string) =>
  readById(libraryId, LIBRARY_MISSING, (id) => `${BASE}/activity-libraries/${id}`)

export const updateActivityLibrary = (libraryId: string, body: unknown) =>
  withPathId(
    libraryId,
    LIBRARY_MISSING,
    UpdateActivityLibraryCommandSchema,
    'libraryId',
    body,
    (id, value) =>
      gatewayFetch(`${BASE}/activity-libraries/${id}`, { method: 'PATCH', body: value }),
  )

export const changeActivityLibraryState = (libraryId: string, body: unknown) =>
  withPathId(
    libraryId,
    LIBRARY_MISSING,
    ChangeActivityLibraryStateCommandSchema,
    'libraryId',
    body,
    (id, value) =>
      gatewayFetch(`${BASE}/activity-libraries/${id}/state`, { method: 'POST', body: value }),
  )

export async function listLibraryActivities(libraryId: string, request: Request): Promise<Result> {
  const id = uuid(libraryId)
  if (!id) return notFound(LIBRARY_MISSING)
  const result = await readAuthoringPage(
    request,
    `${BASE}/activity-libraries/${id}/activities`,
    ActivityAuthoringActivitiesPageSchema,
    'activities',
    id,
  )
  if (result.status >= 400) return result
  const page = ActivityAuthoringActivitiesPageSchema.parse(result.body)
  if (
    page.items.some((item) => item.libraryId.toLowerCase() !== id.toLowerCase()) ||
    (page.nextCursor && page.nextCursor.libraryId?.toLowerCase() !== id.toLowerCase())
  )
    return refused(502, 'UPSTREAM_ERROR', 'A lista voltou para outra biblioteca.')
  return result
}
export async function getLibraryActivity(libraryId: string, activityId: string): Promise<Result> {
  const library = uuid(libraryId),
    activity = uuid(activityId)
  if (!library || !activity) return notFound(ACTIVITY_MISSING)
  const result = await gatewayFetch(`${BASE}/activity-libraries/${library}/activities/${activity}`)
  if (result.status >= 400) return result
  const parsed = ActivityLibraryActivitySummarySchema.safeParse(result.body)
  if (
    !parsed.success ||
    parsed.data.libraryId.toLowerCase() !== library.toLowerCase() ||
    parsed.data.activityId.toLowerCase() !== activity.toLowerCase()
  )
    return refused(502, 'UPSTREAM_ERROR', 'A atividade voltou num formato inesperado.')
  return { status: result.status, body: parsed.data }
}

// ── Materiais ───────────────────────────────────────────────────────────────────────────────

/** Chave do arquivo no bucket privado: pelo conteúdo, nunca escolhida pelo navegador. */
export const activityMaterialKey = (sha256: string) => `activity-materials/${sha256}`
const UPLOAD_SECONDS = 3_600

export const listActivityMaterials = (request: Request) =>
  readAuthoringPage(
    request,
    `${BASE}/activity-materials`,
    ActivityAuthoringMaterialsPageSchema,
    'materials',
  )

/**
 * Reserva o material (com a licença) e devolve o PUT assinado com tipo, tamanho e SHA-256 presos
 * na assinatura: a mesma URL não troca os bytes depois da confirmação. Material já confirmado com
 * o mesmo conteúdo não precisa subir de novo.
 */
export async function reserveActivityMaterial(body: unknown): Promise<Result> {
  const value = command(ReserveActivityMaterialCommandSchema, body)
  if (!value) return invalid('Confira o arquivo, o título e a licença.')
  const reserved = await gatewayFetch(`${BASE}/activity-materials/reserve`, {
    method: 'POST',
    body: value,
  })
  if (reserved.status >= 400) return reserved
  const material = ActivityMaterialRecordSchema.safeParse(reserved.body)
  if (!material.success)
    return refused(502, 'UPSTREAM_ERROR', 'A reserva voltou num formato inesperado.')
  if (material.data.state === 'confirmed')
    return { status: reserved.status, body: { material: material.data, upload: null } }
  try {
    const { uploadUrl } = await r2PresignPrivatePut({
      key: activityMaterialKey(material.data.sha256),
      contentType: material.data.mime,
      contentLength: material.data.bytes,
      checksumSha256: material.data.sha256,
      expiresInSeconds: UPLOAD_SECONDS,
    })
    return {
      status: reserved.status,
      body: {
        material: material.data,
        upload: {
          url: uploadUrl,
          method: 'PUT',
          headers: {
            'content-type': material.data.mime,
            [SHA256_CHECKSUM_HEADER]: sha256HexToBase64(material.data.sha256),
          },
        },
      },
    }
  } catch (error) {
    if (error instanceof MediaNotConfiguredError)
      return refused(503, 'MEDIA_NOT_CONFIGURED', 'O armazenamento de arquivos não está ligado.')
    return refused(503, 'SERVICE_UNAVAILABLE', 'Não consegui preparar o envio agora.')
  }
}

const ConfirmBodySchema = z.strictObject({
  materialId: IdentityUuidSchema,
  sha256: z.string().regex(/^[0-9a-f]{64}$/),
})

/**
 * Confirma o material depois de reler o objeto `activity-materials/<sha256>` do bucket e mandar
 * ao Members os fatos MEDIDOS (SHA-256, tamanho e tipo): o Members confere contra a reserva e
 * recusa o que não bate. Exige a sessão estrita da administração (token conferido, uma renovação,
 * mesma origem), porque a assinatura `admin-bff` não passa pelas regras de escrita da borda.
 */
export async function confirmActivityMaterial(body: unknown): Promise<Result> {
  const value = command(ConfirmBodySchema, body)
  if (!value) return invalid('Pedido de confirmação inválido.')
  const session = await requireLocalAdminSession('Só a administração envia materiais.')
  if (session instanceof NextResponse) return { status: session.status, body: await session.json() }
  const measured = await readUploaded(value.sha256)
  if ('status' in measured) return measured
  return adminSignedFetch('/members/internal/activity-libraries/materials/confirm', {
    body: { materialId: value.materialId, ...measured },
  })
}

type Measured = { sha256: string; mime: string; bytes: number }

/** Os fatos do objeto guardado, ou a recusa quando ele falta ou não confere com o pedido. */
async function readUploaded(sha256: string): Promise<Measured | Result> {
  try {
    const digest = await r2DigestPrivateObject(
      activityMaterialKey(sha256),
      ACTIVITY_MATERIAL_MAX_BYTES,
    )
    if (!digest)
      return refused(409, 'MATERIAL_NOT_UPLOADED', 'O arquivo ainda não chegou. Envie de novo.')
    const mime = digest.contentType?.split(';')[0]?.trim().toLowerCase() ?? ''
    if (digest.sha256 !== sha256 || !mime)
      return refused(
        422,
        'MATERIAL_UNVERIFIED',
        'O arquivo enviado não confere com o reservado. Envie de novo.',
      )
    return { sha256: digest.sha256, mime, bytes: digest.bytes }
  } catch (error) {
    if (error instanceof ObjectTooLargeError)
      return refused(422, 'MATERIAL_UNVERIFIED', 'O arquivo passou do tamanho máximo.')
    if (error instanceof MediaNotConfiguredError)
      return refused(503, 'MEDIA_NOT_CONFIGURED', 'O armazenamento de arquivos não está ligado.')
    return refused(503, 'SERVICE_UNAVAILABLE', 'Não consegui ler o arquivo agora. Tente de novo.')
  }
}

// ── Rascunhos, prévias, revisões e revisões publicadas ─────────────────────────────────────

export function createActivityDraft(body: unknown): Promise<Result> {
  const value = command(CreateActivityDraftCommandSchema, body)
  if (!value) return Promise.resolve(invalid('Confira o título da atividade.'))
  return gatewayFetch(`${BASE}/activity-drafts`, { method: 'POST', body: value })
}

export const getActivityDraft = (draftId: string) =>
  readById(draftId, DRAFT_MISSING, (id) => `${BASE}/activity-drafts/${id}`)

export const saveActivityDraft = (draftId: string, body: unknown) =>
  withPathId(draftId, DRAFT_MISSING, SaveActivityDraftCommandSchema, 'draftId', body, (id, value) =>
    gatewayFetch(`${BASE}/activity-drafts/${id}`, { method: 'PUT', body: value }),
  )

export const listActivityPreviews = (draftId: string) =>
  readById(draftId, DRAFT_MISSING, (id) => `${BASE}/activity-drafts/${id}/previews`)

export const createActivityPreview = (draftId: string, body: unknown) =>
  withPathId(
    draftId,
    DRAFT_MISSING,
    PreviewActivityDraftCommandSchema,
    'draftId',
    body,
    (id, value) =>
      gatewayFetch(`${BASE}/activity-drafts/${id}/previews`, { method: 'POST', body: value }),
  )

export const publishActivityDraft = (draftId: string, body: unknown) =>
  withPathId(
    draftId,
    DRAFT_MISSING,
    PublishActivityDraftCommandSchema,
    'draftId',
    body,
    (id, value) =>
      gatewayFetch(`${BASE}/activity-drafts/${id}/publish`, { method: 'POST', body: value }),
  )

export const getActivityPreview = (previewId: string) =>
  readById(previewId, PREVIEW_MISSING, (id) => `${BASE}/activity-previews/${id}`)

export const listEditorialReviews = (previewId: string) =>
  readById(previewId, PREVIEW_MISSING, (id) => `${BASE}/activity-previews/${id}/reviews`)

export const recordEditorialReview = (previewId: string, body: unknown) =>
  withPathId(
    previewId,
    PREVIEW_MISSING,
    RecordEditorialReviewCommandSchema,
    'previewId',
    body,
    (id, value) =>
      gatewayFetch(`${BASE}/activity-previews/${id}/reviews`, { method: 'POST', body: value }),
  )

export const listActivityRevisions = (activityId: string) =>
  readById(activityId, ACTIVITY_MISSING, (id) => `${BASE}/library-activities/${id}/revisions`)

/** Medição agregada do Jogo de Treino (sem perfil): só leitura da equipe. */
export const getActivityMeasurements = (activityId: string) =>
  readById(activityId, ACTIVITY_MISSING, (id) => `${BASE}/library-activities/${id}/measurements`)

/** Resultado agregado do simulado (sem perfil nem tentativa): só leitura da equipe. */
export const getActivityAssessmentResults = (activityId: string) =>
  readById(
    activityId,
    ACTIVITY_MISSING,
    (id) => `${BASE}/library-activities/${id}/assessment-results`,
  )

export const withdrawActivityRevision = (revisionId: string, body: unknown) =>
  withPathId(
    revisionId,
    REVISION_MISSING,
    WithdrawActivityRevisionCommandSchema,
    'revisionId',
    body,
    (id, value) =>
      gatewayFetch(`${BASE}/activity-revisions/${id}/withdraw`, { method: 'POST', body: value }),
  )
