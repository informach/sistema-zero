import { PINTA_LESSON_STORAGE_PROTOCOL } from '@sistemazero/core/creations/pinta-lesson-storage'
import type { createPintaLessonDraftCommit } from './pinta-lesson-draft'
import 'server-only'
import {
  CONTENT_FINGERPRINT_PATTERN,
  CREATION_UPLOAD_URL_TTL_SECONDS,
  creationPartStorageKey,
  creationStorageKey,
  PINTA_INVENTORY_READER_VERSION,
  PINTA_PALETTE_LIBRARY_ITEM_ID,
  PINTA_PALETTE_LIBRARY_KIND,
  pintaInventoryFloorConfirmed,
} from '@sistemazero/core/creations'
import type { CurrentOwnedLessonRequest } from '@sistemazero/core/creations/current-owned-lesson'
import {
  PINTA_PALETTE_WRITE_PROTOCOL,
  PintaPaletteBaseSchema,
  PintaPaletteCommitCapabilitySchema,
} from '@sistemazero/core/creations/pinta-palette-writer'
import { isStudioSealedStorageReader } from '@sistemazero/core/creations/studio-sealed-storage'
import { awaitWithSignal } from '@sistemazero/core/http'
import { MOLDA_MAX_READ_VERSION } from '@sistemazero/molda/assets'
import { readSceneDocument } from '@sistemazero/molda/scene-document'
import { isDocumentRecord, ProjectDocumentError } from '@sistemazero/studio/project-document'
import { validateEditableStudioCreationSnapshot } from '@sistemazero/studio/project-validation'
import { after, NextResponse } from 'next/server'
import { z } from 'zod'
import { isReadonlyImpersonation } from '../lib/act'
import type { MembersClient } from '../server/clients'
import {
  CREATION_BLOB_CONTENT_TYPE,
  StudioStorageDownloadError,
  signCreationDownload,
} from '../server/creation-download'
import { creationSourceRetryHeaders, upstreamRetryAfter } from '../server/creation-source-migrating'
import {
  CurrentOwnedLessonClientError,
  CurrentOwnedLessonUnavailableError,
} from '../server/current-owned-lesson-creations-client'
import { mediaErrorResponse } from '../server/media'
import {
  r2DeleteObjectsUgc,
  r2DeleteObjectUgc,
  r2HeadObjectUgc,
  r2PresignGetUgc,
  r2PresignPutUgc,
  r2ReadCreationJson,
} from '../server/r2'
import type { SessionModule } from '../server/session'
import type { CurrentOwnedLessonAccess } from './current-owned-lesson-creations'
import { type createPintaPaletteWrites, isPaletteDownloadKey } from './pinta-palette-writes'

export type CreationsRoutes = ReturnType<typeof createCreationsRoutes>

interface CreationsStorage {
  readJson: typeof r2ReadCreationJson
  presignPut: typeof r2PresignPutUgc
  presignGet: typeof r2PresignGetUgc
  deleteObject: typeof r2DeleteObjectUgc
  /** Opcionais (PARTES): apagar em lote e conferir existência antes do commit. */
  deleteObjects?: typeof r2DeleteObjectsUgc
  headObject?: typeof r2HeadObjectUgc
}

/** O tipo do blob e os TTLs do GET moram em `server/creation-download.ts`, compartilhado com o Pensa. */
export { CREATION_BLOB_CONTENT_TYPE }

/** TTL curto do PUT (o upload de 40 MB numa conexão ruim cabe em 10 min). */
const PUT_TTL_SECONDS = CREATION_UPLOAD_URL_TTL_SECONDS
/**
 * Tetos do members (`CREATION_LIMITS`). Nome e kind são CORTADOS aqui, não recusados: o
 * Estúdio aceita nomes de até 200 caracteres, e recusar com 400 deixava o jogo sem
 * subir para sempre (o 4xx sai da fila do cliente). A miniatura grande é descartada.
 */
const MAX_NAME_CHARS = 120
const MAX_KIND_CHARS = 40
const MAX_THUMB_CHARS = 12_000
const MAX_ITEM_BYTES = 40 * 1024 * 1024
/** Partes por item (= assets por projeto do Estúdio). */
const MAX_PARTS = 128
/** HEADs em paralelo no commit (conferência best-effort das partes enviadas). */
const HEAD_CONCURRENCY = 8
const PartHash = z.string().regex(/^[a-f0-9]{64}$/)

/**
 * Espelho de `CREATION_TOOLS` do members (`molda` = a oficina 3D, 04/09/2026; `lesson-*` = o
 * rascunho do Estúdio/Pinta dentro da aula, um item por bloco, 10/10/2026).
 */
const Tool = z.enum([
  'studio',
  'pinta',
  'molda',
  'sonora',
  'lesson-studio',
  'lesson-pinta',
  'lesson-molda',
])
type ToolName = z.infer<typeof Tool>
type OwnedLessonTool = CurrentOwnedLessonRequest<'download'>['input']['tool']
const isOwnedLessonTool = (tool: string): tool is OwnedLessonTool =>
  tool === 'lesson-studio' || tool === 'lesson-pinta' || tool === 'lesson-molda'
/** O documento é um projeto do Estúdio (conferido no commit): o livre e o da aula. */
const isStudioFormat = (tool: ToolName) => tool === 'studio' || tool === 'lesson-studio'
/** Charset seguro: vira segmento da chave no R2 (nunca `/`, `:`, `..`). */
const ItemId = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/)
const LessonBlockId = z
  .string()
  .regex(/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i)
const UploadBody = z.strictObject({
  maxReadFormatVersion: z.number().int().min(1).max(PINTA_INVENTORY_READER_VERSION).optional(),
  formatVersion: z.number().int().min(1).max(65_535).optional(),
  paletteWrite: PintaPaletteBaseSchema.optional(),
  // Corte por CARACTERE (não por UTF-16): um emoji na borda não vira meio par substituto.
  name: z
    .string()
    .trim()
    .min(1)
    .transform((s) => Array.from(s).slice(0, MAX_NAME_CHARS).join('')),
  kind: z
    .string()
    .trim()
    .min(1)
    .transform((s) => Array.from(s).slice(0, MAX_KIND_CHARS).join('')),
  itemUpdatedAt: z.iso.datetime(),
  bytes: z.number().int().min(1),
  thumb: z
    .string()
    .nullable()
    .optional()
    .transform((t) =>
      typeof t === 'string' && t.length > 0 && t.length <= MAX_THUMB_CHARS ? t : null,
    ),
  /** A revisão que o aparelho conhece (0 = nova); o members recusa base vencida com 409. */
  baseRevision: z.number().int().min(0).optional(),
  /**
   * PARTES (assets do Estúdio por conteúdo): `bytes` só para as que o item ainda não tem; o
   * members responde quais faltam (o BFF assina um PUT para cada uma).
   */
  parts: z
    .array(
      z.strictObject({
        hash: PartHash,
        bytes: z.number().int().min(1).max(MAX_ITEM_BYTES).optional(),
      }),
    )
    .max(MAX_PARTS)
    .optional(),
  /**
   * Impressão digital versionada do conteúdo (régua de `@sistemazero/core/creations`). Vai
   * opaca ao members: é o que o "envio em dia" compara entre o rascunho guardado e o envio.
   */
  fingerprint: z.string().regex(CONTENT_FINGERPRINT_PATTERN).optional(),
})
/**
 * Só a revisão: bytes e metadados são os da RESERVA (o que foi conferido e assinado).
 * `uploadedParts` = hashes das partes que o cliente PUTou (as faltantes da reserva).
 */
const CommitBody = z.strictObject({
  revision: z.number().int().min(1),
  uploadedParts: z.array(PartHash).max(MAX_PARTS).optional(),
  paletteWrite: PintaPaletteCommitCapabilitySchema.optional(),
  pintaLessonWrite: z.literal(PINTA_LESSON_STORAGE_PROTOCOL).optional(),
})
const DeleteBody = z.strictObject({
  baseRevision: z.number().int().min(0),
  maxFormatVersion: z.number().int().min(1).max(65_535).optional(),
  paletteWrite: PintaPaletteBaseSchema.optional(),
})
const ListQuery = z.strictObject({
  cursor: z.string().min(1).max(512).optional(),
  limit: z.coerce.number().int().min(1).max(500).optional(),
})

const invalid = () =>
  NextResponse.json(
    { error: { code: 'VALIDATION_ERROR', message: 'Entrada inválida' } },
    { status: 400 },
  )
/**
 * Repassa a resposta do members. Um 200 SEM corpo (não deveria acontecer) vira 502 em vez
 * de `{ok:true}`: o cliente lê campos desse corpo, e um `{ok:true}` no lugar de um ticket
 * virava `fetch(undefined)` → "sem internet" eterno no selo. O 503 da fonte pausada (virada, lote
 * V1) leva o `retry-after` do members, para o cliente esperar com o trabalho na fila.
 */
const response = (status: number, body: unknown, retryAfter?: string) =>
  body === undefined || body === null
    ? NextResponse.json(
        { error: { code: 'UPSTREAM_EMPTY', message: 'Resposta vazia do serviço' } },
        { status: status === 200 ? 502 : status },
      )
    : NextResponse.json(body, {
        status,
        headers: creationSourceRetryHeaders({ status, body, retryAfter }),
      })

function responseErrorCode(body: unknown): string | null {
  if (!body || typeof body !== 'object' || !('error' in body)) return null
  const error = body.error
  if (!error || typeof error !== 'object' || !('code' in error)) return null
  return typeof error.code === 'string' ? error.code : null
}

type ItemCtx = { params: Promise<{ tool: string; itemId: string }> }
type ToolCtx = { params: Promise<{ tool: string }> }
const paletteItem = (item: { tool: ToolName; itemId: string }) =>
  item.tool === 'pinta' && item.itemId === PINTA_PALETTE_LIBRARY_ITEM_ID

/**
 * BFF do "Guardado na sua conta" (18/08/2026): as criações do Estúdio Completo e do
 * Pinta que o navegador sobe sozinho. O members guarda o ÍNDICE; aqui só se assina o
 * R2 UGC (privado) para o blob ir/vir DIRETO navegador↔R2 — o mesmo desenho dos
 * anexos do hub, e o que deixa um jogo de 40 MB fora do teto de 2 MB da borda.
 *
 * `reserve` → members (posse + quota + revisão) → `r2PresignPutUgc` na chave da
 * revisão, com Content-Length e Content-Type ASSINADOS (o navegador não sobe mais
 * bytes nem outro tipo do que foi autorizado) → o cliente PUTa → `commit` (o members
 * promove a reserva e devolve a chave da revisão ANTERIOR, que este BFF apaga do R2
 * best-effort — o bucket não cresce a cada autosave).
 */
/**
 * Limpeza de blob FORA do caminho crítico da resposta (revisão de desempenho, 19/08/2026):
 * o `DELETE` no R2 da revisão anterior somava 30–100 ms a CADA salvamento da criança, só
 * para liberar espaço. Com `after()` do Next a resposta sai primeiro e a ida ao R2 roda
 * depois, na mesma instância; fora de um request do Next (testes, outro host) vira
 * fire-and-forget. Best-effort como sempre: falha vira `console.warn`, nunca erro.
 */
/**
 * DEPOIS da resposta: dentro de uma request do Next, `after()`; fora dele (testes, scripts) o
 * `after` lança e o fallback roda em seguida sem segurar a resposta. Injetável (`deps.defer`)
 * para os testes provarem a ordem "responde, depois apaga".
 */
function deferWithNextAfter(task: () => Promise<void>): void {
  const run = () => task().catch(() => undefined)
  try {
    after(run)
  } catch {
    void run()
  }
}

export function createCreationsRoutes(deps: {
  members: Pick<
    MembersClient,
    | 'listCreations'
    | 'reserveCreationUpload'
    | 'commitCreationUpload'
    | 'getCreationDownload'
    | 'deleteCreation'
  >
  session: Pick<SessionModule, 'getSession' | 'audience'>
  palette?: ReturnType<typeof createPintaPaletteWrites>
  pintaLessonDraftCommit?: ReturnType<typeof createPintaLessonDraftCommit>
  currentOwnedLesson?: CurrentOwnedLessonAccess
  storage?: CreationsStorage
  /** Só testes: onde o apagar no R2 é agendado (default: `after()` do Next, com fallback). */
  defer?: (task: () => Promise<void>) => void
}) {
  const deferCleanup = deps.defer ?? deferWithNextAfter
  const storage: CreationsStorage = deps.storage ?? {
    readJson: r2ReadCreationJson,
    presignPut: r2PresignPutUgc,
    presignGet: r2PresignGetUgc,
    deleteObject: r2DeleteObjectUgc,
    deleteObjects: r2DeleteObjectsUgc,
    headObject: r2HeadObjectUgc,
  }
  const { members, session } = deps
  const ownedLesson = async (request: Request, tool: ToolName) => {
    if (session.audience !== 'adult' || !isOwnedLessonTool(tool)) return null
    if (!deps.currentOwnedLesson) throw new CurrentOwnedLessonUnavailableError()
    return { ...(await deps.currentOwnedLesson(request)), tool }
  }
  const deleteQuietly = (key: string, what: string) =>
    deferCleanup(async () => {
      try {
        await storage.deleteObject(key)
      } catch (error) {
        console.warn(`[creations] não apagou ${what} no R2`, { key, error })
      }
    })
  /** Vários objetos soltos de uma vez (manifesto anterior + partes), best-effort e depois da resposta. */
  const deleteManyQuietly = (keys: readonly string[], what: string, privateLesson = false) => {
    if (keys.length === 0) return
    deferCleanup(async () => {
      try {
        if (storage.deleteObjects) await storage.deleteObjects(keys)
        else for (const key of keys) await storage.deleteObject(key)
      } catch (error) {
        if (privateLesson)
          console.warn('[creations] limpeza do rascunho indisponível', {
            code: 'LESSON_CLEANUP_UNAVAILABLE',
          })
        else console.warn(`[creations] não apagou ${what} no R2`, { keys, error })
      }
    })
  }

  /**
   * O cliente manda em `x-sz-viewer` o perfil que enfileirou a chamada. Se a sessão
   * já é de OUTRO perfil (irmão que entrou enquanto um upload/descida ainda estava
   * em voo), recusa: nem o jogo do irmão A entra no índice do B, nem a lista do B
   * desce para o IndexedDB do A. Sem o header (cliente antigo/outro), passa.
   */
  async function requireViewerMatch(req: Request): Promise<NextResponse | null> {
    const claimed = req.headers.get('x-sz-viewer')
    if (!claimed) return null
    const user = await session.getSession()
    // Sem sessão não é "trocou de perfil": deixa seguir e o gateway responde 401 (refresh).
    if (!user) return null
    if (user.id !== claimed) {
      return NextResponse.json(
        { error: { code: 'VIEWER_MISMATCH', message: 'A sessão trocou de perfil.' } },
        { status: 409 },
      )
    }
    return null
  }

  /** Sessão de suporte (impersonação) é só leitura: reservar/confirmar/apagar recusam. */
  async function requireWritableSession(req: Request): Promise<NextResponse | null> {
    const mismatch = await requireViewerMatch(req)
    if (mismatch) return mismatch
    const user = await session.getSession()
    if (isReadonlyImpersonation(user)) {
      return NextResponse.json(
        { error: { code: 'IMPERSONATION_READONLY', message: 'Sessão de suporte é só leitura.' } },
        { status: 403 },
      )
    }
    return null
  }

  /**
   * Confirma o protocolo antes de mutar: members antigo ignora `audience` na query. O eco
   * `audience` da listagem vem do repositório adulto e vale para qualquer ferramenta. A
   * paleta do Pinta fica fora da cerca causal de propósito, mas a listagem do Pinta não:
   * num perfil causal ela responde 409 `protocol-required` e a paleta nunca mais subiria
   * pelo caminho antigo. Para a paleta, a sonda lista o Estúdio, que a cerca não alcança.
   */
  async function requireAdultNamespace(item: {
    tool: ToolName
    itemId: string
  }): Promise<NextResponse | null> {
    if (session.audience !== 'adult') return null
    if (isOwnedLessonTool(item.tool)) return null
    const probe = await members.listCreations(paletteItem(item) ? 'studio' : item.tool, {
      limit: 1,
    })
    if (probe.status !== 200) return response(probe.status, probe.body)
    if (probe.body?.audience === 'adult') return null
    return NextResponse.json(
      {
        error: {
          code: 'UPSTREAM_INCOMPATIBLE',
          message: 'A biblioteca adulta ainda não está disponível. Tente novamente.',
        },
      },
      { status: 503 },
    )
  }

  async function parseItem(ctx: ItemCtx): Promise<{ tool: ToolName; itemId: string } | null> {
    const raw = await ctx.params
    const tool = Tool.safeParse(raw.tool)
    const itemId = ItemId.safeParse(raw.itemId)
    if (!tool.success || !itemId.success) return null
    if (
      (tool.data === 'lesson-studio' ||
        tool.data === 'lesson-pinta' ||
        tool.data === 'lesson-molda') &&
      !LessonBlockId.safeParse(itemId.data).success
    )
      return null
    return { tool: tool.data, itemId: itemId.data }
  }

  const creationsList = {
    GET: async (req: Request, ctx: ToolCtx) => {
      const mismatch = await requireViewerMatch(req)
      if (mismatch) return mismatch
      const tool = Tool.safeParse((await ctx.params).tool)
      if (!tool.success) return invalid()
      const parsed = ListQuery.safeParse(Object.fromEntries(new URL(req.url).searchParams))
      if (!parsed.success) return invalid()
      const native = await ownedLesson(req, tool.data)
      if (native) {
        const read = await native.client.list({ ...parsed.data, tool: native.tool })
        return response(200, read.value)
      }
      const { status, body } = await members.listCreations(tool.data, parsed.data)
      if (session.audience === 'adult' && status === 200 && body?.audience !== 'adult') {
        return NextResponse.json(
          { error: { code: 'UPSTREAM_INCOMPATIBLE', message: 'Biblioteca adulta indisponível.' } },
          { status: 503 },
        )
      }
      return response(status, body)
    },
  }

  const creationsUploadUrl = {
    POST: async (req: Request, ctx: ItemCtx) => {
      const item = await parseItem(ctx)
      if (!item) return invalid()
      const parsed = UploadBody.safeParse(await req.json().catch(() => null))
      if (parsed.success && parsed.data.paletteWrite) {
        const { paletteWrite, baseRevision, itemUpdatedAt, bytes, kind, formatVersion, parts } =
          parsed.data
        if (
          !paletteItem(item) ||
          kind !== PINTA_PALETTE_LIBRARY_KIND ||
          (formatVersion !== undefined && formatVersion !== 1) ||
          parts?.length ||
          !deps.palette
        )
          return invalid()
        return deps.palette.reserve(req, { ...paletteWrite, baseRevision, itemUpdatedAt, bytes })
      }
      const readonly = await requireWritableSession(req)
      if (readonly) return readonly
      const incompatible = await requireAdultNamespace(item)
      if (incompatible) return incompatible
      if (!parsed.success) return invalid()
      // Acima do teto por item (manifesto + partes declaradas): a MESMA resposta que o members
      // daria (409 de quota, com o "grande demais"), para o selo dizer a verdade — um 400
      // genérico virava "vou tentar de novo" para uma condição permanente, repetida a cada
      // autosave. (As partes JÁ conhecidas pelo servidor são conferidas lá, com os bytes dele.)
      const declaredParts = (parsed.data.parts ?? []).reduce((sum, p) => sum + (p.bytes ?? 0), 0)
      if (parsed.data.bytes + declaredParts > MAX_ITEM_BYTES) {
        return NextResponse.json(
          {
            error: {
              code: 'CREATION_QUOTA_EXCEEDED',
              message: 'Esse jogo ou desenho é grande demais para ser guardado na conta',
            },
          },
          { status: 409 },
        )
      }
      // An explicit receipt distinguishes a server that protected dependencies from one that only stamped the item.
      const requestedReader = parsed.data.maxReadFormatVersion
      const nativeLesson = item.tool === 'lesson-pinta' && parsed.data.formatVersion === 8
      if (
        requestedReader !== undefined &&
        ((item.tool !== 'pinta' && item.tool !== 'lesson-pinta') ||
          requestedReader > (item.tool === 'lesson-pinta' ? 8 : PINTA_INVENTORY_READER_VERSION))
      )
        return invalid()
      const native = await ownedLesson(req, item.tool)
      const currentReservation = native
        ? await native.client.reserve({ ...parsed.data, tool: native.tool, itemId: item.itemId })
        : null
      const reserved = currentReservation
        ? { status: 200, body: currentReservation.value }
        : await members.reserveCreationUpload(item.tool, item.itemId, parsed.data)
      if (reserved.status !== 200 || !reserved.body)
        return response(reserved.status, reserved.body, upstreamRetryAfter(reserved))
      if (session.audience === 'adult') {
        const user = native?.user ?? (await session.getSession())
        if (
          !user ||
          reserved.body.storageKey !==
            creationStorageKey(user.id, item.tool, item.itemId, reserved.body.revision, 'adult') ||
          reserved.body.parts?.some(
            (part) =>
              part.storageKey !==
              creationPartStorageKey(
                user.id,
                item.tool,
                item.itemId,
                part.hash,
                reserved.body?.revision ?? 0,
                'adult',
              ),
          )
        ) {
          return NextResponse.json(
            {
              error: {
                code: 'UPSTREAM_INCOMPATIBLE',
                message: 'O serviço não confirmou o armazenamento adulto.',
              },
            },
            { status: 503 },
          )
        }
      }
      // Old services may silently strip the request field. Confirm before signing ANY PUT.
      // Only absence means legacy 1; malformed values (including null/string) fail closed.
      const confirmedFormat =
        reserved.body.formatVersion === undefined ? 1 : reserved.body.formatVersion
      if (
        !pintaInventoryFloorConfirmed(
          item.tool,
          parsed.data.kind,
          parsed.data.formatVersion ?? 1,
          reserved.body.inventoryFloor,
          requestedReader,
        ) ||
        confirmedFormat !== (parsed.data.formatVersion ?? 1) ||
        (nativeLesson &&
          (!deps.pintaLessonDraftCommit ||
            reserved.body.pintaLessonStorage !== PINTA_LESSON_STORAGE_PROTOCOL)) ||
        (requestedReader !== undefined && reserved.body.maxReadFormatVersion !== requestedReader)
      ) {
        return NextResponse.json(
          {
            error: {
              code: 'UPSTREAM_INCOMPATIBLE',
              message: 'O serviço de criações não confirmou o formato solicitado',
            },
          },
          { status: 503 },
        )
      }
      // Partes declaradas mas o members não devolveu a lista das faltantes (members ANTERIOR ao
      // protocolo, numa janela de deploy/rollback — o DTO dele descarta campos desconhecidos em
      // silêncio): sem essa lista o cliente subiria só o manifesto e o índice apontaria para
      // partes inexistentes. Resposta RETENTÁVEL (5xx), nunca um ticket mentiroso.
      if ((parsed.data.parts?.length ?? 0) > 0 && !Array.isArray(reserved.body.parts)) {
        return NextResponse.json(
          {
            error: {
              code: 'UPSTREAM_INCOMPATIBLE',
              message: 'O serviço de criações ainda não aceita partes',
            },
          },
          { status: 503 },
        )
      }
      try {
        const presignPut: CreationsStorage['presignPut'] = async (options) => {
          currentReservation?.assertCurrent()
          const url = await storage.presignPut(options)
          currentReservation?.assertCurrent()
          return url
        }
        const uploadUrl = await presignPut({
          key: reserved.body.storageKey,
          contentType: CREATION_BLOB_CONTENT_TYPE,
          contentLength: reserved.body.bytes,
          expiresInSeconds: PUT_TTL_SECONDS,
        })
        // Um PUT assinado por PARTE faltante (Content-Length da parte): N+1 HMACs locais.
        const parts = await Promise.all(
          (reserved.body.parts ?? []).map(async (part) => ({
            hash: part.hash,
            bytes: part.bytes,
            uploadUrl: await presignPut({
              key: part.storageKey,
              contentType: CREATION_BLOB_CONTENT_TYPE,
              contentLength: part.bytes,
              expiresInSeconds: PUT_TTL_SECONDS,
            }),
          })),
        )
        currentReservation?.assertCurrent()
        const result = NextResponse.json({
          revision: reserved.body.revision,
          formatVersion: confirmedFormat,
          ...(nativeLesson ? { pintaLessonStorage: PINTA_LESSON_STORAGE_PROTOCOL } : {}),
          ...(reserved.body.inventoryFloor === undefined
            ? {}
            : { inventoryFloor: reserved.body.inventoryFloor }),
          ...(requestedReader === undefined ? {} : { maxReadFormatVersion: requestedReader }),
          bytes: reserved.body.bytes,
          uploadUrl,
          method: 'PUT',
          headers: { 'content-type': CREATION_BLOB_CONTENT_TYPE },
          parts,
        })
        currentReservation?.assertCurrent()
        return result
      } catch (error) {
        if (native) throw error
        return mediaErrorResponse(error)
      }
    },
  }

  const creationsCommit = {
    POST: async (req: Request, ctx: ItemCtx) => {
      const item = await parseItem(ctx)
      if (!item) return invalid()
      const parsed = CommitBody.safeParse(await req.json().catch(() => null))
      if (parsed.success && parsed.data.paletteWrite) {
        if (
          !paletteItem(item) ||
          parsed.data.pintaLessonWrite ||
          parsed.data.uploadedParts?.length ||
          !deps.palette
        )
          return invalid()
        return deps.palette.commit(req, {
          ...parsed.data.paletteWrite,
          revision: parsed.data.revision,
        })
      }
      const readonly = await requireWritableSession(req)
      if (readonly) return readonly
      const incompatible = await requireAdultNamespace(item)
      if (incompatible) return incompatible
      if (!parsed.success) return invalid()
      if (parsed.data.pintaLessonWrite) {
        if (
          item.tool !== 'lesson-pinta' ||
          parsed.data.uploadedParts?.length ||
          !deps.pintaLessonDraftCommit
        )
          return invalid()
        return deps.pintaLessonDraftCommit(req, item.itemId, parsed.data.revision, (keys) =>
          deleteManyQuietly(
            keys,
            'o temporário e a revisão anterior da aula',
            session.audience === 'adult',
          ),
        )
      }
      const native = await ownedLesson(req, item.tool)
      const preparation = native
        ? await native.client.confirmPrepare({
            tool: native.tool,
            itemId: item.itemId,
            revision: parsed.data.revision,
          })
        : null
      const prepared = preparation?.value
      if (native?.tool === 'lesson-pinta' && prepared?.formatVersion === 8)
        throw new CurrentOwnedLessonClientError(409, 'PINTA_LESSON_STORAGE_PROTOCOL_REQUIRED')
      // This short receipt admits reading the accepted pending files, not a later write.
      preparation?.assertCurrent()
      const byteSignal = AbortSignal.any([req.signal, AbortSignal.timeout(50_000)])
      // PARTES que o cliente diz ter enviado: HEAD best-effort no R2 ANTES do members — um 404
      // definitivo é bug de cliente (ou a corrida residual do GC) e vira 409 retriável, sem
      // promover uma revisão que aponta para partes inexistentes. Erro de HEAD ≠ 404 segue.
      const uploaded = parsed.data.uploadedParts ?? []
      const headObject = storage.headObject
      let verifiedPartHashes: string[] | undefined
      let verifiedFormatVersion: number | undefined
      if (native && uploaded.length > 0 && !headObject)
        throw new CurrentOwnedLessonUnavailableError()
      if (uploaded.length > 0 && headObject && !prepared?.accepted) {
        const user = native?.user ?? (await session.getSession())
        if (user) {
          const missing: string[] = []
          for (let i = 0; i < uploaded.length; i += HEAD_CONCURRENCY) {
            const slice = uploaded.slice(i, i + HEAD_CONCURRENCY)
            // A MESMA função do members (`@sistemazero/core/creations`): por item, por
            // conteúdo e pela revisão em que a parte subiu — as `uploadedParts` são as que
            // subiram NESTA reserva, logo com esta revisão.
            const results = await Promise.all(
              slice.map(async (hash) => {
                if (
                  prepared &&
                  !prepared.parts.some(
                    (part) => part.hash === hash && part.rev === parsed.data.revision,
                  )
                )
                  throw new CurrentOwnedLessonClientError(409, 'CREATION_PART_MISSING', {
                    hashes: [hash],
                  })
                const read = () =>
                  headObject(
                    creationPartStorageKey(
                      user.id,
                      item.tool,
                      item.itemId,
                      hash,
                      parsed.data.revision,
                      session.audience,
                    ),
                  )
                if (native) return awaitWithSignal(read, byteSignal)
                return read()?.catch(() => null)
              }),
            )
            results.forEach((found, index) => {
              if (found === false) missing.push(slice[index] as string)
            })
          }
          if (missing.length > 0) {
            if (!native)
              console.warn('[creations] commit com partes que não estão no R2', {
                itemId: item.itemId,
                missing,
              })
            return NextResponse.json(
              {
                error: {
                  code: 'CREATION_PART_MISSING',
                  message: 'Partes da revisão não foram enviadas; envie de novo',
                },
                details: { hashes: missing },
              },
              { status: 409 },
            )
          }
        }
      }
      if (isStudioFormat(item.tool) && !prepared?.accepted) {
        const user = native?.user ?? (await session.getSession())
        if (!user) return NextResponse.json({ error: { code: 'UNAUTHORIZED' } }, { status: 401 })
        try {
          const storageKey =
            prepared?.storageKey ??
            creationStorageKey(
              user.id,
              item.tool,
              item.itemId,
              parsed.data.revision,
              session.audience,
            )
          const document = native
            ? await awaitWithSignal(() => storage.readJson(storageKey), byteSignal)
            : await storage.readJson(storageKey)
          const project = await validateEditableStudioCreationSnapshot(document, item.itemId)
          verifiedFormatVersion = project.formatVersion
          verifiedPartHashes =
            isDocumentRecord(document) && 'format' in document && Array.isArray(document.assets)
              ? z.array(z.string()).parse(document.assets)
              : []
        } catch (error) {
          if (error instanceof ProjectDocumentError)
            return NextResponse.json(
              { error: { code: 'CREATION_DOCUMENT_INVALID', message: error.message } },
              { status: 409 },
            )
          if (native) throw error
          return mediaErrorResponse(error)
        }
      }
      if (native?.tool === 'lesson-molda' && prepared && !prepared.accepted) {
        const document = await awaitWithSignal(
          () => storage.readJson(prepared.storageKey),
          byteSignal,
        )
        const read = readSceneDocument(document)
        // 2 a 6 (17/12/2026, 6 desde o Visionário): a página declara a geração do documento com o piso do passo
        // publicado; o documento nunca é de uma geração acima da declarada.
        const lida = (document as { formatVersion?: unknown } | null)?.formatVersion
        if (
          read.status !== 'valid' ||
          !Number.isSafeInteger(prepared.formatVersion) ||
          prepared.formatVersion < 2 ||
          prepared.formatVersion > MOLDA_MAX_READ_VERSION ||
          typeof lida !== 'number' ||
          lida > prepared.formatVersion
        )
          throw new CurrentOwnedLessonClientError(409, 'CREATION_DOCUMENT_INVALID')
      }
      const confirmation = {
        ...parsed.data,
        ...(verifiedPartHashes ? { verifiedPartHashes } : {}),
        ...(verifiedFormatVersion !== undefined ? { verifiedFormatVersion } : {}),
      }
      const currentCommit = native
        ? await native.client.confirm({ ...confirmation, tool: native.tool, itemId: item.itemId })
        : null
      const committed = currentCommit
        ? { status: 200, body: currentCommit.value }
        : await members.commitCreationUpload(item.tool, item.itemId, confirmation)
      const { status, body } = committed
      const code = responseErrorCode(body)
      if (status === 200 && body) {
        // Best-effort e DEPOIS da resposta: o manifesto anterior e as partes que a revisão
        // nova não referencia mais já não são de ninguém. Se falhar, fica um objeto órfão no
        // bucket (custo), nunca um erro para a criança — e a criança não espera a ida ao R2.
        const released =
          body.releasedStorageKeys ?? (body.previousStorageKey ? [body.previousStorageKey] : [])
        deleteManyQuietly(released, 'a revisão anterior', Boolean(native))
      } else if (
        !native &&
        status === 409 &&
        (code === 'CREATION_QUOTA_EXCEEDED' ||
          code === 'CREATION_REVISION_MISMATCH' ||
          (item.tool === 'pinta' && code === 'CREATION_CLIENT_OUTDATED'))
      ) {
        // O PUT já aconteceu, mas o members confirmou que esta revisão não entrou
        // no índice. A chave é determinística e, portanto, pode ser removida sem
        // alcançar uma revisão corrente (retry de commit já devolve 200).
        const user = await session.getSession()
        if (user) {
          // Só o manifesto determinístico: as partes PUTadas nesta reserva podem estar
          // referenciadas por outra reserva em voo (o GC delas é do commit seguinte/purge).
          const rejectedStorageKey = creationStorageKey(
            user.id,
            item.tool,
            item.itemId,
            parsed.data.revision,
            session.audience,
          )
          deleteQuietly(rejectedStorageKey, 'a revisão recusada')
        }
      }
      // O navegador só precisa do resumo; a chave anterior é assunto do BFF.
      return response(
        status,
        status === 200 && body ? { item: body.item } : body,
        upstreamRetryAfter(committed),
      )
    },
  }

  const creationsDownloadUrl = {
    GET: async (req: Request, ctx: ItemCtx) => {
      const item = await parseItem(ctx)
      if (!item) return invalid()
      const palette = paletteItem(item)
      const query = new URL(req.url).searchParams
      const requestProtocol = query.getAll('paletteWrite')
      const reader = query.getAll('studioReader')
      const studioReader = reader[0]
      if (
        reader.length > 0 &&
        (item.tool !== 'studio' ||
          reader.length !== 1 ||
          !isStudioSealedStorageReader(studioReader))
      ) {
        return invalid()
      }
      if (requestProtocol.length > 0) {
        if (
          !palette ||
          !deps.palette ||
          requestProtocol.length !== 1 ||
          requestProtocol[0] !== PINTA_PALETTE_WRITE_PROTOCOL
        )
          return invalid()
        return deps.palette.head(req)
      }
      const mismatch = await requireViewerMatch(req)
      if (mismatch) return mismatch
      if (!palette) {
        const incompatible = await requireAdultNamespace(item)
        if (incompatible) return incompatible
      }
      const native = await ownedLesson(req, item.tool)
      const currentTicket = native
        ? await native.client.download({ tool: native.tool, itemId: item.itemId })
        : null
      const ticket = currentTicket
        ? { status: 200, body: currentTicket.value }
        : studioReader
          ? await members.getCreationDownload(item.tool, item.itemId, studioReader)
          : await members.getCreationDownload(item.tool, item.itemId)
      if (ticket.status !== 200 || !ticket.body) return response(ticket.status, ticket.body)
      if (palette && session.audience === 'adult') {
        const user = await session.getSession()
        if (
          !user ||
          !isPaletteDownloadKey(
            ticket.body.storageKey,
            { userId: user.id, audience: 'adult' },
            ticket.body.revision,
          ) ||
          ticket.body.parts?.length
        )
          return response(503, {
            error: {
              code: 'UPSTREAM_INCOMPATIBLE',
              message: 'A biblioteca adulta está indisponível.',
            },
          })
      }
      try {
        const sealReceipt =
          'studioSealReceipt' in ticket.body ? ticket.body.studioSealReceipt : undefined
        const actor = studioReader && sealReceipt ? await session.getSession() : null
        const sealedRead =
          studioReader && actor
            ? {
                reader: studioReader,
                locator: { userId: actor.id, audience: session.audience, itemId: item.itemId },
              }
            : undefined
        const signed = await signCreationDownload(
          async (key, options) => {
            currentTicket?.assertCurrent()
            const url = await storage.presignGet(key, options)
            currentTicket?.assertCurrent()
            return url
          },
          ticket.body,
          sealedRead,
        )
        currentTicket?.assertCurrent()
        // Virada, lote V6: a fonte do sujeito que o Members disse (só fora do `legacy`) segue para o
        // cliente, que troca para o transporte canônico antes de usar o que veio do V1.
        const creationSource = (ticket.body as { creationSource?: unknown }).creationSource
        const result = NextResponse.json(
          creationSource === 'canonical_subject' || creationSource === 'migrating'
            ? { ...signed, creationSource }
            : signed,
        )
        currentTicket?.assertCurrent()
        return result
      } catch (error) {
        if (native) throw error
        if (error instanceof StudioStorageDownloadError) {
          return response(409, {
            error: { code: 'STUDIO_STORAGE_PROTOCOL_REQUIRED', message: error.message },
          })
        }
        return mediaErrorResponse(error)
      }
    },
  }

  const creationsDelete = {
    DELETE: async (req: Request, ctx: ItemCtx) => {
      const item = await parseItem(ctx)
      if (!item) return invalid()
      const parsed = DeleteBody.safeParse(await req.json().catch(() => null))
      if (parsed.success && parsed.data.paletteWrite) {
        if (!paletteItem(item) || !deps.palette) return invalid()
        return deps.palette.remove(req, {
          ...parsed.data.paletteWrite,
          baseRevision: parsed.data.baseRevision,
        })
      }
      const readonly = await requireWritableSession(req)
      if (readonly) return readonly
      const incompatible = await requireAdultNamespace(item)
      if (incompatible) return incompatible
      if (!parsed.success) return invalid()
      const native = await ownedLesson(req, item.tool)
      const removed = native
        ? await native.client.remove({ ...parsed.data, tool: native.tool, itemId: item.itemId })
        : null
      const deletion = removed
        ? { status: 200, body: removed.value }
        : await members.deleteCreation(item.tool, item.itemId, parsed.data)
      const { status, body } = deletion
      if (status === 200 && body) {
        // A lixeira soltou o blob (e as partes): apaga do R2 (best-effort, depois da resposta).
        // Apagado não pode ficar fora da quota para sempre; a linha do índice fica para um
        // restauro futuro.
        const released = body.storageKeys ?? (body.storageKey ? [body.storageKey] : [])
        deleteManyQuietly(released, 'o blob da lixeira', Boolean(native))
      }
      return response(
        status,
        status === 200 && body ? { deleted: body.deleted, revision: body.revision } : body,
        upstreamRetryAfter(deletion),
      )
    },
  }

  function protect<C extends ToolCtx>(
    handler: (request: Request, ctx: C) => Promise<NextResponse>,
  ) {
    return async (request: Request, ctx: C) => {
      const native = session.audience === 'adult' && isOwnedLessonTool((await ctx.params).tool)
      try {
        const result = await handler(request, ctx)
        if (native) result.headers.set('cache-control', 'private, no-store')
        return result
      } catch (cause) {
        if (!native) throw cause
        const error =
          cause instanceof CurrentOwnedLessonClientError
            ? cause
            : new CurrentOwnedLessonUnavailableError()
        return NextResponse.json(
          {
            error: {
              code: request.signal.aborted ? 'REQUEST_CANCELLED' : error.code,
              message: error.message,
            },
            ...(error.details ? { details: error.details } : {}),
          },
          {
            status: request.signal.aborted ? 499 : error.status,
            headers: {
              'cache-control': 'private, no-store',
              ...creationSourceRetryHeaders({
                status: request.signal.aborted ? 499 : error.status,
                body: { error: { code: error.code } },
                retryAfter: error.retryAfter,
              }),
            },
          },
        )
      }
    }
  }
  return {
    creationsList: { GET: protect(creationsList.GET) },
    creationsUploadUrl: { POST: protect(creationsUploadUrl.POST) },
    creationsCommit: { POST: protect(creationsCommit.POST) },
    creationsDownloadUrl: { GET: protect(creationsDownloadUrl.GET) },
    creationsDelete: { DELETE: protect(creationsDelete.DELETE) },
  }
}
