import 'server-only'
import {
  ACTIVITY_MATERIAL_MAX_BYTES,
  type ActivityMaterialRecord,
  ActivityMaterialRecordSchema,
  ActivityPublicationIssueSchema,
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
import { canWriteRole } from '@/lib/types'
import { normalizeUpstreamError } from '@/lib/upstream'
import { ObjectTooLargeError } from './activity-material-digest'
import { adminSignedFetch } from './admin-hmac'
import { forwardUpstream } from './forward'
import { type GatewayResponse, gatewayFetch } from './gateway'
import { MediaNotConfiguredError, r2DigestPrivateObject, r2PresignPrivatePut } from './r2'
import { getSession } from './session'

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

export const listActivityLibraries = () => gatewayFetch(`${BASE}/activity-libraries`)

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

export const listLibraryActivities = (libraryId: string) =>
  readById(libraryId, LIBRARY_MISSING, (id) => `${BASE}/activity-libraries/${id}/activities`)

// ── Materiais ───────────────────────────────────────────────────────────────────────────────

/** Chave do arquivo no bucket privado: pelo conteúdo, nunca escolhida pelo navegador. */
export const activityMaterialKey = (sha256: string) => `activity-materials/${sha256}`
const UPLOAD_SECONDS = 3_600

export const listActivityMaterials = () => gatewayFetch(`${BASE}/activity-materials`)

/**
 * Reserva o material (com a licença) e devolve o PUT assinado com tipo e tamanho presos na
 * assinatura. Material já confirmado com o mesmo conteúdo não precisa subir de novo.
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
      expiresInSeconds: UPLOAD_SECONDS,
    })
    return {
      status: reserved.status,
      body: {
        material: material.data,
        upload: { url: uploadUrl, method: 'PUT', headers: { 'content-type': material.data.mime } },
      },
    }
  } catch (error) {
    if (error instanceof MediaNotConfiguredError)
      return refused(503, 'MEDIA_NOT_CONFIGURED', 'O armazenamento de arquivos não está ligado.')
    return refused(503, 'SERVICE_UNAVAILABLE', 'Não consegui preparar o envio agora.')
  }
}

const ConfirmBodySchema = z.strictObject({ materialId: IdentityUuidSchema })

/**
 * Confirma o material só depois de reler o objeto do bucket e conferir SHA-256, tamanho e tipo
 * contra a reserva. A sessão precisa ser da administração (a leitura da reserva passa pela
 * borda com o JWT); a confirmação segue assinada como `admin-bff`.
 */
export async function confirmActivityMaterial(body: unknown): Promise<Result> {
  const value = command(ConfirmBodySchema, body)
  if (!value) return invalid('Pedido de confirmação inválido.')
  const session = await getSession()
  if (session?.status !== 'active' || !canWriteRole(session.role))
    return refused(403, 'FORBIDDEN', 'Só a administração envia materiais.')
  const listed = await listActivityMaterials()
  if (listed.status >= 400) return listed
  const records = z.array(ActivityMaterialRecordSchema).safeParse(listed.body)
  if (!records.success)
    return refused(502, 'UPSTREAM_ERROR', 'A lista de materiais voltou num formato inesperado.')
  const record = records.data.find(
    (item) => item.id.toLowerCase() === value.materialId.toLowerCase(),
  )
  if (!record) return notFound('Não encontramos este material.')
  if (record.state === 'confirmed') return { status: 200, body: record }
  const checked = await readUploaded(record)
  if (checked) return checked
  return adminSignedFetch('/members/internal/activity-libraries/materials/confirm', {
    body: { materialId: record.id, sha256: record.sha256, mime: record.mime, bytes: record.bytes },
  })
}

/** `null` quando o objeto confere com a reserva; senão, a recusa. */
async function readUploaded(record: ActivityMaterialRecord): Promise<Result | null> {
  try {
    const digest = await r2DigestPrivateObject(
      activityMaterialKey(record.sha256),
      ACTIVITY_MATERIAL_MAX_BYTES,
    )
    if (!digest)
      return refused(409, 'MATERIAL_NOT_UPLOADED', 'O arquivo ainda não chegou. Envie de novo.')
    const type = digest.contentType?.split(';')[0]?.trim().toLowerCase() ?? null
    if (digest.sha256 !== record.sha256 || digest.bytes !== record.bytes || type !== record.mime)
      return refused(
        422,
        'MATERIAL_UNVERIFIED',
        'O arquivo enviado não confere com o reservado. Envie de novo.',
      )
    return null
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
