import 'server-only'
import { createHash } from 'node:crypto'
import {
  canonicalJson,
  PINTA_PALETTE_LIBRARY_ITEM_ID,
  PINTA_PALETTE_LIBRARY_KIND,
} from '@sistemazero/core/creations'
import { canonicalCreationObjectKey } from '@sistemazero/core/creations/canonical-object-retirement'
import {
  FreeToolAccessReadReceiptSchema,
  type FreeToolSelection,
} from '@sistemazero/core/creations/free-tool-access'
import { NumberedCreationRequestSchema } from '@sistemazero/core/creations/numbered-intent'
import {
  PINTA_PALETTE_WRITE_PROTOCOL,
  PintaPaletteBaseSchema,
  PintaPaletteCommitCapabilitySchema,
  PintaPaletteTicketSchema,
  pintaPaletteBlobKey,
} from '@sistemazero/core/creations/pinta-palette-writer'
import {
  STUDIO_SEALED_LEGACY_READER,
  STUDIO_SEALED_STORAGE_READER,
} from '@sistemazero/core/creations/studio-sealed-storage'
import {
  StudioSealedBaseCommandSchema,
  StudioSealedCommitResultSchema,
  StudioSealedReserveSchema,
  StudioSealedTicketRequestSchema,
} from '@sistemazero/core/creations/studio-sealed-writer'
import { awaitWithSignal } from '@sistemazero/core/http'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import type { PedagogicalVerifiedContent } from '@sistemazero/core/pedagogical-events'
import { STUDIO_PROJECT_SUPPORTED_FORMAT_VERSION } from '@sistemazero/core/studio'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import type { SessionUser } from '../lib/types'
import { CREATION_BLOB_CONTENT_TYPE, signCreationDownload } from '../server/creation-download'
import { captureFreeToolAccessRead } from '../server/free-tool-access-read'
import type { GatewayModule } from '../server/gateway'
import { readLearningDeliverySession } from '../server/learning-delivery-session'
import { signNativeCreationDownload } from '../server/native-creation-download'
import {
  createNativeFreeCreationsClient,
  NativeFreeClientError,
  type NativeFreeResponse,
} from '../server/native-free-creations-client'
import {
  captureNativeNumberedIntent,
  captureNativeNumberedReservation,
  readNativeNumberedConfirmation,
  signNativeNumberedUpload,
  verifyNativeNumberedUpload,
} from '../server/native-numbered-creation-files'
import { signNativeStudioUpload } from '../server/native-studio-upload'
import { proveNativeStudioWrite } from '../server/native-studio-write-proof'
import { PintaCausalUnverifiedContent, readVerifiedPintaGzip } from '../server/pinta-causal-content'
import { r2CreateObjectUgc, r2GetObjectUgc, r2PresignGetUgc, r2PresignPutUgc } from '../server/r2'
import { RequestBodyTooLargeError, readJsonBodyWithLimit } from '../server/read-json-body'
import type { SchoolLessonStorage } from '../server/school-lesson-creation-files'
import type { SessionModule } from '../server/session'
import { StudioSealedContentError } from '../server/studio-sealed-proof'
import { isPaletteDownloadKey, parsePalette } from './pinta-palette-writes'
import { createCanonicalLessonCreationRoutes } from './school-lesson-creations'

const NO_STORE = { 'cache-control': 'private, no-store' }
const Tool = z.enum(['studio', 'pinta', 'molda', 'sonora'])
const NumberedTool = z.enum(['pinta', 'molda', 'sonora'])
const ItemId = z.string().regex(/^[A-Za-z0-9_-]{1,64}$/)
const Cursor = z.string().min(1).max(512)
const RemoveBody = z.strictObject({
  baseRevision: z.number().int().nonnegative(),
  maxFormatVersion: z.number().int().min(1).max(65_535),
})
const ConfirmBody = z.strictObject({ operationId: z.uuid() })
type ToolCtx = { params: Promise<{ tool: string }> }
type ItemCtx = { params: Promise<{ tool: string; itemId: string }> }
const StudioReader = z.enum([STUDIO_SEALED_STORAGE_READER, STUDIO_SEALED_LEGACY_READER])
/**
 * Virada, lote V6: o envio numerado leva a miniatura junto (o pedido guarda só o hash dela). O pedido
 * sem o envelope (o da V5) segue valendo, sem miniatura.
 */
const NumberedReserveBody = z.union([
  NumberedCreationRequestSchema,
  z.strictObject({
    request: NumberedCreationRequestSchema,
    thumb: z.string().max(12_000).nullable(),
  }),
])
/** Lote V6: a reserva da paleta do Pinta, no mesmo corpo da reserva V1 dela. */
const PaletteReserveBody = z.strictObject({
  name: z.string().trim().min(1).max(120),
  kind: z.literal(PINTA_PALETTE_LIBRARY_KIND),
  itemUpdatedAt: z.iso.datetime(),
  bytes: z.number().int().positive(),
  thumb: z.string().nullable().optional(),
  baseRevision: z.number().int().min(0),
  formatVersion: z.literal(1).optional(),
  paletteWrite: PintaPaletteBaseSchema,
})
const PaletteConfirmBody = z.strictObject({
  revision: z.number().int().positive(),
  paletteWrite: PintaPaletteCommitCapabilitySchema,
})
const PaletteRemoveBody = z.strictObject({
  baseRevision: z.number().int().nonnegative(),
  maxFormatVersion: z.number().int().min(1).max(65_535).optional(),
  paletteWrite: PintaPaletteBaseSchema,
})
const StudioSealOperation = z.enum(['head', 'reserve', 'commit', 'delete'])
type SealCtx = { params: Promise<{ itemId: string; operation: string }> }
const isPalette = (tool: string, itemId: string) =>
  tool === 'pinta' && itemId === PINTA_PALETTE_LIBRARY_ITEM_ID
const objectHash = (value: unknown) =>
  createHash('sha256').update(canonicalJson(value)).digest('hex')

/**
 * Lote V6: o sujeito que o Members atestou numa resposta do NativeFree (o recibo privado), para
 * derivar os endereços canônicos. Nunca sai do pedido; a janela curta da fonte segue valendo.
 */
function subjectOf(
  response: NativeFreeResponse<unknown>,
  tool: 'studio' | 'pinta' | 'molda' | 'sonora',
  operation: FreeToolSelection['operation'],
  catalogAudience: 'kids' | 'adult',
) {
  const read = response.privateRead(),
    raw = z.object({ readReceipt: FreeToolAccessReadReceiptSchema }).parse(read.raw),
    capture = captureFreeToolAccessRead(
      raw.readReceipt,
      read.user,
      { resource: { kind: 'free_tool', tool }, operation, catalogAudience },
      read.started,
      read.clock,
    ),
    identity = capture.receipt.identity,
    prefix = `subject-creations/v1/${identity.kind}/`
  return {
    identity,
    coordinates: {
      userId: identity.kind === 'adult_account' ? identity.accountId : identity.profileId,
      audience: identity.kind === 'adult_account' ? ('adult' as const) : ('kids' as const),
    },
    project: (key: string) => canonicalCreationObjectKey(identity, key),
    /** O endereço V1 dentro do canônico deste sujeito; outro sujeito ou outro formato recusa. */
    logical(key: string) {
      const logical = key.startsWith(prefix) ? key.slice(prefix.length) : null
      if (!logical || canonicalCreationObjectKey(identity, logical) !== key)
        throw new Error('O endereço não pertence a este sujeito.')
      return logical
    },
    assertCurrent: () => capture.assertCurrent(),
  }
}

function error(
  status: number,
  code: string,
  details?: Record<string, unknown>,
  headers: Record<string, string> = {},
) {
  return NextResponse.json(
    { error: { code }, ...(details && Object.keys(details).length ? { details } : {}) },
    { status, headers: { ...NO_STORE, ...headers } },
  )
}
function ok(body: unknown) {
  return NextResponse.json(body, { headers: NO_STORE })
}
type Denied = { denied: ReturnType<typeof error> }

/**
 * Virada, lote V5: os transportes canônicos de todo sujeito no BFF, escuros antes da V7 (o Members
 * recusa fora de `canonical` com a semântica do V1). V6 porta os clientes para eles.
 *
 * - Os rascunhos da aula: `createCanonicalLessonCreationRoutes` (a mesma família do C1 e do C3b).
 * - As ferramentas livres (NativeFree): listar, baixar, apagar e o envio numerado (Pinta e Molda,
 *   documento único), sobre os assinadores e conferidores preparados (`native-*`).
 *
 * Toda chamada exige a sessão de agora (o perfil do Kids ou a conta adulta, sem suporte nem crachá),
 * com a prova da página (`x-sz-session` e `x-sz-viewer`). O catálogo é o do sujeito (`kids` para o
 * perfil, `adult` para a conta). As recusas do Members passam com o código (o 503 da pausa com o
 * `retry-after`); os bytes nunca são apagados pelo BFF (a retirada canônica cuida, com a carência).
 */
export function createNativeCreationRoutes(deps: {
  session: Pick<SessionModule, 'getSession' | 'verifyAccessToken'>
  refresh: Pick<GatewayModule, 'refreshSession'>
  gateway: Pick<GatewayModule, 'gatewayFetchHmac'>
  storage?: SchoolLessonStorage
  clock?: () => number
}) {
  const storage: SchoolLessonStorage = deps.storage ?? {
    open: r2GetObjectUgc,
    create: r2CreateObjectUgc,
    presignPut: r2PresignPutUgc,
    presignGet: r2PresignGetUgc,
  }
  const lessons = createCanonicalLessonCreationRoutes({
    session: deps.session,
    refresh: deps.refresh,
    gateway: deps.gateway,
    storage,
    ...(deps.clock ? { clock: deps.clock } : {}),
  })

  /** A sessão de agora com a prova da página; o sujeito e o catálogo saem dela, nunca do pedido. */
  async function principal(
    req: Request,
  ): Promise<
    { user: SessionUser; actor: LearningDeliveryActor; catalogAudience: 'kids' | 'adult' } | Denied
  > {
    let current: Awaited<ReturnType<typeof readLearningDeliverySession>>
    try {
      current = await awaitWithSignal(
        () => readLearningDeliverySession(deps.session, deps.refresh),
        req.signal,
      )
    } catch {
      if (req.signal.aborted) return { denied: error(499, 'REQUEST_CANCELLED') }
      return { denied: error(503, 'SESSION_UNAVAILABLE') }
    }
    if (current.state === 'denied') return { denied: error(current.status, current.code) }
    const actor = current.actor,
      sessionId = actor.kind === 'learner_profile' ? actor.actor.sessionId : actor.sessionId,
      subjectId = actor.kind === 'learner_profile' ? actor.actor.profileId : actor.accountId
    if (req.headers.get('x-sz-session') !== sessionId)
      return { denied: error(409, 'SESSION_CHANGED') }
    if (req.headers.get('x-sz-viewer') !== subjectId)
      return { denied: error(409, 'VIEWER_CHANGED') }
    return {
      user: current.user,
      actor,
      catalogAudience: actor.kind === 'learner_profile' ? 'kids' : 'adult',
    }
  }
  function failure(req: Request, cause: unknown) {
    if (req.signal.aborted) return error(499, 'REQUEST_CANCELLED')
    if (cause instanceof NativeFreeClientError) {
      // Lote V6: o conflito do Estúdio selado vira o código que a fila conhece, como no V1 (o
      // projeto do plano restaurado pede para reabrir; a cabeça que andou é a base vencida).
      if (cause.code === 'STUDIO_SEALED_WRITE_CONFLICT') {
        const head = cause.details?.studioHead
        if (cause.details?.reason === 'head-changed' && head)
          return head.adopted && !head.exists
            ? error(409, 'CREATION_REOPEN_REQUIRED')
            : error(409, 'CREATION_STALE_BASE', { currentRevision: head.revision })
        if (cause.details?.reason === 'ticket-invalid')
          return error(409, 'STUDIO_SEALED_TICKET_INVALID')
      }
      // O motivo causal vai como no V1 (`message`): o seletor da galeria lê `protocol-required`.
      if (cause.code === 'PINTA_CAUSAL_CONFLICT')
        return NextResponse.json(
          { error: { code: cause.code, message: cause.details?.reason ?? 'conflict' } },
          { status: 409, headers: NO_STORE },
        )
      const { retryAfter, studioHead: _head, reason: _reason, ...details } = cause.details ?? {}
      return error(
        cause.status,
        cause.code,
        details,
        retryAfter && cause.code === 'CREATION_SOURCE_MIGRATING'
          ? { 'retry-after': retryAfter }
          : {},
      )
    }
    const code =
      cause && typeof cause === 'object' && 'code' in cause && typeof cause.code === 'string'
        ? cause.code
        : null
    if (code?.startsWith('NATIVE_')) return error(409, code)
    if (cause instanceof StudioSealedContentError)
      return error(409, 'STUDIO_SEALED_CONTENT_INVALID')
    if (cause instanceof PintaCausalUnverifiedContent)
      return error(409, 'PINTA_PALETTE_CONTENT_INVALID')
    return error(503, 'NATIVE_CREATION_UNAVAILABLE')
  }
  async function readBody(req: Request, limit: number): Promise<{ value: unknown } | Denied> {
    try {
      return { value: await readJsonBodyWithLimit(req, limit, req.signal) }
    } catch (cause) {
      return {
        denied: error(cause instanceof RequestBodyTooLargeError ? 413 : 400, 'VALIDATION_ERROR'),
      }
    }
  }
  const client = (req: Request, user: SessionUser) =>
    createNativeFreeCreationsClient(deps.gateway, user, {
      signal: req.signal,
      ...(deps.clock ? { clock: deps.clock } : {}),
    })
  const now = () => (deps.clock ?? Date.now)()
  type Who = { user: SessionUser; catalogAudience: 'kids' | 'adult' }
  // Declaração de função (não `const`): o TypeScript só estreita o fluxo depois de uma chamada
  // `never` declarada assim.
  function mismatch(): never {
    throw new Error('A resposta do Members não corresponde ao pedido.')
  }

  /**
   * Lote V6: a paleta do Pinta no canônico, com as respostas da paleta V1 (a fila do navegador é a
   * mesma). O cabeçote e o recibo vêm do NativeFree; os endereços, do sujeito atestado.
   */
  async function paletteHead(req: Request, who: Who) {
    try {
      const read = await client(req, who.user).paletteHead({
          catalogAudience: who.catalogAudience,
        }),
        subject = subjectOf(read, 'pinta', 'read_own', who.catalogAudience),
        { paletteHead: head, download } = read.value
      if (!head.exists && !download)
        return NextResponse.json({ paletteHead: head }, { status: 404, headers: NO_STORE })
      if (
        !head.exists ||
        !download ||
        download.revision !== head.revision ||
        download.summary.revision !== head.revision ||
        download.bytes !== download.summary.bytes ||
        download.parts.length ||
        !isPaletteDownloadKey(
          subject.logical(download.storageKey),
          subject.coordinates,
          download.revision,
          head.adopted,
        )
      )
        mismatch()
      subject.assertCurrent()
      const signed = await signCreationDownload(
        storage.presignGet,
        { ...download, parts: [] },
        undefined,
        subject.identity,
      )
      subject.assertCurrent()
      return ok({ ...signed, paletteHead: head })
    } catch (cause) {
      return failure(req, cause)
    }
  }
  async function paletteReserve(req: Request, who: Who, raw: unknown) {
    const body = PaletteReserveBody.safeParse(raw)
    if (!body.success) return error(400, 'VALIDATION_ERROR')
    const command = body.data
    try {
      const reserved = await client(req, who.user).reserve({
          tool: 'pinta',
          itemId: PINTA_PALETTE_LIBRARY_ITEM_ID,
          catalogAudience: who.catalogAudience,
          name: command.name,
          kind: command.kind,
          itemUpdatedAt: command.itemUpdatedAt,
          bytes: command.bytes,
          baseRevision: command.baseRevision,
          formatVersion: 1,
          paletteWrite: command.paletteWrite,
        }),
        subject = subjectOf(reserved, 'pinta', 'reserve', who.catalogAudience),
        ticket = PintaPaletteTicketSchema.parse(reserved.value.paletteTicket)
      if (
        ticket.bytes !== command.bytes ||
        ticket.baseRevision !== command.baseRevision ||
        ticket.baseGeneration !== command.paletteWrite.baseGeneration ||
        Date.parse(ticket.itemUpdatedAt) !== Date.parse(command.itemUpdatedAt)
      )
        mismatch()
      const signingDate = new Date(now()),
        expires = Math.floor((Date.parse(ticket.expiresAt) - signingDate.getTime()) / 1000)
      if (expires < 1) return error(409, 'CREATION_REVISION_MISMATCH')
      const uploadUrl = await storage.presignPut({
        key: subject.project(pintaPaletteBlobKey(subject.coordinates, ticket, 'upload')),
        contentType: CREATION_BLOB_CONTENT_TYPE,
        contentLength: ticket.bytes,
        expiresInSeconds: Math.min(expires, 600),
        signingDate,
        criarUmaVez: true,
      })
      subject.assertCurrent()
      return ok({
        revision: ticket.revision,
        formatVersion: 1,
        bytes: ticket.bytes,
        uploadUrl,
        method: 'PUT',
        headers: { 'content-type': CREATION_BLOB_CONTENT_TYPE, 'if-none-match': '*' },
        parts: [],
        paletteWrite: {
          protocol: PINTA_PALETTE_WRITE_PROTOCOL,
          nonce: ticket.nonce,
          baseGeneration: ticket.baseGeneration,
          expiresAt: ticket.expiresAt,
        },
      })
    } catch (cause) {
      return failure(req, cause)
    }
  }
  function paletteReceipt(
    receipt: {
      item: { itemId: string; kind: string; revision: number }
      paletteHead?: { adopted: boolean; exists: boolean; revision: number } | undefined
    },
    revision: number,
    nonce: string,
  ) {
    const head = receipt.paletteHead
    if (
      !head?.adopted ||
      !head.exists ||
      head.revision !== revision ||
      receipt.item.revision !== revision ||
      receipt.item.itemId !== PINTA_PALETTE_LIBRARY_ITEM_ID ||
      receipt.item.kind !== PINTA_PALETTE_LIBRARY_KIND
    )
      mismatch()
    return ok({
      item: receipt.item,
      paletteHead: head,
      paletteWrite: { protocol: PINTA_PALETTE_WRITE_PROTOCOL, nonce },
    })
  }
  async function paletteConfirm(req: Request, who: Who, raw: unknown) {
    const body = PaletteConfirmBody.safeParse(raw)
    if (!body.success) return error(400, 'VALIDATION_ERROR')
    const { revision } = body.data,
      { nonce } = body.data.paletteWrite
    try {
      const native = client(req, who.user),
        lookup = await native.paletteTicket({
          catalogAudience: who.catalogAudience,
          nonce,
          revision,
        }),
        subject = subjectOf(lookup, 'pinta', 'read_own', who.catalogAudience),
        found = lookup.value
      if (found.committed) return paletteReceipt(found, revision, nonce)
      const ticket = found.ticket
      if (ticket.revision !== revision || ticket.nonce !== nonce) mismatch()
      const remaining = Date.parse(ticket.expiresAt) - now()
      if (remaining <= 0) return error(409, 'CREATION_REVISION_MISMATCH')
      const signal = AbortSignal.any([req.signal, AbortSignal.timeout(remaining)]),
        sealedKey = subject.project(pintaPaletteBlobKey(subject.coordinates, ticket, 'sealed')),
        sealed = await storage.open(sealedKey, signal),
        staged =
          sealed ??
          (await storage.open(
            subject.project(pintaPaletteBlobKey(subject.coordinates, ticket, 'upload')),
            signal,
          ))
      if (!staged) return error(409, 'PINTA_PALETTE_UPLOAD_MISSING')
      const { gzip, text, sha256 } = await readVerifiedPintaGzip(staged, ticket, signal)
      parsePalette(text, ticket.itemUpdatedAt)
      if (!sealed) {
        const created = await storage.create(
          { key: sealedKey, body: gzip, contentType: CREATION_BLOB_CONTENT_TYPE },
          signal,
        )
        if (!created) {
          const existing = await storage.open(sealedKey, signal)
          if (!existing) mismatch()
          await readVerifiedPintaGzip(existing!, { bytes: ticket.bytes, sha256 }, signal)
        }
      }
      signal.throwIfAborted()
      const confirmed = await native.confirm({
        tool: 'pinta',
        itemId: PINTA_PALETTE_LIBRARY_ITEM_ID,
        catalogAudience: who.catalogAudience,
        revision,
        paletteProof: { ticket, sha256 },
      })
      return paletteReceipt(confirmed.value, revision, nonce)
    } catch (cause) {
      return failure(req, cause)
    }
  }
  async function paletteRemove(req: Request, who: Who, raw: unknown) {
    const body = PaletteRemoveBody.safeParse(raw)
    if (!body.success) return error(400, 'VALIDATION_ERROR')
    try {
      const removed = await client(req, who.user).remove({
          tool: 'pinta',
          itemId: PINTA_PALETTE_LIBRARY_ITEM_ID,
          catalogAudience: who.catalogAudience,
          baseRevision: body.data.baseRevision,
          maxFormatVersion: body.data.maxFormatVersion ?? 1,
          paletteWrite: body.data.paletteWrite,
        }),
        result = removed.value
      if (!result.paletteHead || result.paletteHead.exists) mismatch()
      return ok({
        deleted: result.deleted,
        revision: result.revision,
        paletteHead: result.paletteHead,
      })
    } catch (cause) {
      return failure(req, cause)
    }
  }

  /**
   * Lote V6: o Estúdio selado no canônico, com as respostas do V1 (`studio-sealed-writes`): a
   * cabeça, a reserva assinada (`signNativeStudioUpload`), a confirmação depois da prova dos
   * arquivos (`proveNativeStudioWrite`, com uma fonte nova para promover) e a lixeira.
   */
  async function studioSeal(req: Request, ctx: SealCtx) {
    const params = await ctx.params,
      itemId = ItemId.safeParse(params.itemId),
      operation = StudioSealOperation.safeParse(params.operation)
    if (!itemId.success || !operation.success) return error(404, 'NOT_FOUND')
    const who = await principal(req)
    if ('denied' in who) return who.denied
    const native = client(req, who.user),
      selection = { catalogAudience: who.catalogAudience, itemId: itemId.data }
    try {
      if (operation.data === 'head') {
        const read = await native.studioHead(selection)
        return ok({ studioHead: read.value.studioHead })
      }
      const input = await readBody(req, 64 * 1024)
      if ('denied' in input) return input.denied
      if (operation.data === 'reserve') {
        const command = StudioSealedReserveSchema.safeParse(input.value)
        if (!command.success || command.data.itemId !== itemId.data)
          return error(400, 'VALIDATION_ERROR')
        const c = command.data
        const reserved = await native.reserve({
          tool: 'studio',
          itemId: c.itemId,
          catalogAudience: who.catalogAudience,
          name: c.name,
          kind: c.kind,
          itemUpdatedAt: c.itemUpdatedAt,
          bytes: c.bytes,
          thumb: c.thumb,
          baseRevision: c.baseRevision,
          formatVersion: c.requirements.projectFormat,
          parts: c.parts,
          studioSeal: {
            protocol: c.protocol,
            baseGeneration: c.baseGeneration,
            requirements: c.requirements,
          },
        })
        return ok(
          await signNativeStudioUpload({
            ...reserved.privateRead(),
            expected: c,
            catalogAudience: who.catalogAudience,
            presignPut: storage.presignPut,
          }),
        )
      }
      if (operation.data === 'commit') {
        const command = StudioSealedTicketRequestSchema.safeParse(input.value)
        if (!command.success || command.data.itemId !== itemId.data)
          return error(400, 'VALIDATION_ERROR')
        const { nonce, revision } = command.data
        const confirmed = (raw: unknown) => {
          const result = StudioSealedCommitResultSchema.parse(raw)
          if (
            result.item.itemId !== itemId.data ||
            result.item.revision !== revision ||
            result.studioSealReceipt.nonce !== nonce
          )
            mismatch()
          return ok(result)
        }
        const lookup = await native.studioTicket({ ...selection, nonce, revision })
        const found = lookup.value
        if (found.committed) return confirmed(found)
        let pedagogicalContent: PedagogicalVerifiedContent | undefined
        const proof = await proveNativeStudioWrite({
          onVerifiedContent: (content) => {
            pedagogicalContent = content
          },
          ...lookup.privateRead(),
          expected: { ...selection, nonce, revision },
          storage,
          signal: req.signal,
        })
        const done = await native.confirm({
          tool: 'studio',
          itemId: itemId.data,
          catalogAudience: who.catalogAudience,
          revision,
          studioProof: proof,
          ...(pedagogicalContent ? { pedagogicalContent } : {}),
        })
        return confirmed(done.value.studioSeal)
      }
      const command = StudioSealedBaseCommandSchema.safeParse(input.value)
      if (!command.success || command.data.itemId !== itemId.data)
        return error(400, 'VALIDATION_ERROR')
      const removed = await native.remove({
        tool: 'studio',
        itemId: itemId.data,
        catalogAudience: who.catalogAudience,
        baseRevision: command.data.baseRevision,
        maxFormatVersion: STUDIO_PROJECT_SUPPORTED_FORMAT_VERSION,
        studioSeal: {
          protocol: command.data.protocol,
          baseGeneration: command.data.baseGeneration,
        },
      })
      const result = removed.value,
        head = result.studioHead
      if (
        !head ||
        head.exists ||
        result.revision !== 0 ||
        (result.deleted && (!head.adopted || head.generation === command.data.baseGeneration))
      )
        mismatch()
      return ok({ deleted: result.deleted, revision: result.revision, studioHead: head })
    } catch (cause) {
      return failure(req, cause)
    }
  }

  return {
    /** Lote V6: o Estúdio selado canônico (`/api/criacoes/livres/studio/:id/seal/:op`). */
    nativeFreeStudioSeal: { POST: studioSeal },
    ...lessons,
    /** A lista das criações livres da ferramenta (vivas confirmadas e lápides), por cursor. */
    nativeFreeList: {
      GET: async (req: Request, ctx: ToolCtx) => {
        const tool = Tool.safeParse((await ctx.params).tool),
          query = new URL(req.url).searchParams,
          cursor = Cursor.safeParse(query.get('cursor') ?? undefined),
          limit = z.coerce
            .number()
            .int()
            .min(1)
            .max(500)
            .safeParse(query.get('limit') ?? 200)
        if (!tool.success || (query.has('cursor') && !cursor.success) || !limit.success)
          return error(400, 'VALIDATION_ERROR')
        const who = await principal(req)
        if ('denied' in who) return who.denied
        try {
          const listed = await client(req, who.user).list({
            tool: tool.data,
            catalogAudience: who.catalogAudience,
            limit: limit.data,
            ...(cursor.success ? { cursor: cursor.data } : {}),
          })
          return ok(listed.value)
        } catch (cause) {
          return failure(req, cause)
        }
      },
    },
    /** As URLs de leitura da revisão de agora, só nos endereços que a fonte permite. */
    nativeFreeDownload: {
      GET: async (req: Request, ctx: ItemCtx) => {
        const raw = await ctx.params,
          tool = Tool.safeParse(raw.tool),
          itemId = ItemId.safeParse(raw.itemId),
          rawReader = new URL(req.url).searchParams.get('studioReader'),
          reader = StudioReader.safeParse(rawReader ?? undefined)
        if (!tool.success || !itemId.success || (rawReader !== null && !reader.success))
          return error(400, 'VALIDATION_ERROR')
        const paletteWrite = new URL(req.url).searchParams.getAll('paletteWrite')
        if (
          paletteWrite.length &&
          (!isPalette(tool.data, itemId.data) ||
            paletteWrite.length !== 1 ||
            paletteWrite[0] !== PINTA_PALETTE_WRITE_PROTOCOL)
        )
          return error(400, 'VALIDATION_ERROR')
        const who = await principal(req)
        if ('denied' in who) return who.denied
        if (paletteWrite.length) return paletteHead(req, who)
        const expected = {
          tool: tool.data,
          itemId: itemId.data,
          catalogAudience: who.catalogAudience,
          ...(reader.success ? { studioReader: reader.data } : {}),
        }
        try {
          const downloaded = await client(req, who.user).download(expected)
          return ok(
            await signNativeCreationDownload({
              ...downloaded.privateRead(),
              expected,
              presignGet: storage.presignGet,
            }),
          )
        } catch (cause) {
          return failure(req, cause)
        }
      },
    },
    /** A lixeira lógica condicionada à revisão-base (a retirada canônica solta os bytes depois). */
    nativeFreeRemove: {
      DELETE: async (req: Request, ctx: ItemCtx) => {
        const raw = await ctx.params,
          tool = Tool.safeParse(raw.tool),
          itemId = ItemId.safeParse(raw.itemId)
        if (!tool.success || !itemId.success) return error(400, 'VALIDATION_ERROR')
        const who = await principal(req)
        if ('denied' in who) return who.denied
        const input = await readBody(req, 1024)
        if ('denied' in input) return input.denied
        if (isPalette(tool.data, itemId.data)) return paletteRemove(req, who, input.value)
        const body = RemoveBody.safeParse(input.value)
        if (!body.success) return error(400, 'VALIDATION_ERROR')
        try {
          const removed = await client(req, who.user).remove({
            tool: tool.data,
            itemId: itemId.data,
            catalogAudience: who.catalogAudience,
            ...body.data,
          })
          return ok({ deleted: removed.value.deleted, revision: removed.value.revision })
        } catch (cause) {
          return failure(req, cause)
        }
      },
    },
    /**
     * O envio numerado (Pinta e Molda, documento único): o pedido que o navegador hasheou vira a
     * reserva e o PUT assinado, uma vez, no endereço que o tíquete aceito deriva.
     */
    nativeFreeNumberedReserve: {
      POST: async (req: Request, ctx: ItemCtx) => {
        const raw = await ctx.params,
          tool = NumberedTool.safeParse(raw.tool),
          itemId = ItemId.safeParse(raw.itemId)
        if (!tool.success || !itemId.success) return error(400, 'VALIDATION_ERROR')
        const who = await principal(req)
        if ('denied' in who) return who.denied
        const input = await readBody(req, 64 * 1024)
        if ('denied' in input) return input.denied
        if (isPalette(tool.data, itemId.data)) return paletteReserve(req, who, input.value)
        const envelope = NumberedReserveBody.safeParse(input.value)
        const request = envelope.success
          ? 'request' in envelope.data
            ? { success: true as const, data: envelope.data.request }
            : { success: true as const, data: envelope.data }
          : { success: false as const }
        // Lote V6: a miniatura que vai junto é a que o pedido declarou (o hash dela).
        const thumb =
          envelope.success && 'request' in envelope.data ? envelope.data.thumb : undefined
        if (
          !request.success ||
          request.data.tool !== tool.data ||
          request.data.itemId !== itemId.data ||
          (thumb !== undefined && objectHash(thumb) !== request.data.thumbSha256)
        )
          return error(400, 'VALIDATION_ERROR')
        try {
          const reserved = await client(req, who.user).reserve({
            ...(thumb !== undefined ? { thumb } : {}),
            tool: tool.data,
            itemId: itemId.data,
            catalogAudience: who.catalogAudience,
            name: request.data.name,
            kind: request.data.kind,
            itemUpdatedAt: request.data.itemUpdatedAt,
            bytes: request.data.bytes,
            formatVersion: request.data.formatVersion,
            baseRevision: request.data.baseRevision,
            ...(request.data.maxReadFormatVersion !== null
              ? { maxReadFormatVersion: request.data.maxReadFormatVersion }
              : {}),
            numberedIntent: request.data.acceptance,
          })
          const intent = captureNativeNumberedReservation({
            ...reserved.privateRead(),
            expected: request.data,
            catalogAudience: who.catalogAudience,
          })
          return ok(await signNativeNumberedUpload({ intent, presignPut: storage.presignPut }))
        } catch (cause) {
          return failure(req, cause)
        }
      },
    },
    /** Confirma pela intenção aceita relida, com a prova dos bytes e uma fonte atual nova. */
    nativeFreeNumberedConfirm: {
      POST: async (req: Request, ctx: ItemCtx) => {
        const raw = await ctx.params,
          tool = NumberedTool.safeParse(raw.tool),
          itemId = ItemId.safeParse(raw.itemId)
        if (!tool.success || !itemId.success) return error(400, 'VALIDATION_ERROR')
        const who = await principal(req)
        if ('denied' in who) return who.denied
        const input = await readBody(req, 1024)
        if ('denied' in input) return input.denied
        if (isPalette(tool.data, itemId.data)) return paletteConfirm(req, who, input.value)
        const body = ConfirmBody.safeParse(input.value)
        if (!body.success) return error(400, 'VALIDATION_ERROR')
        try {
          const native = client(req, who.user),
            selection = {
              tool: tool.data,
              itemId: itemId.data,
              catalogAudience: who.catalogAudience,
            }
          const lookup = await native.numberedIntent({
            ...selection,
            operationId: body.data.operationId,
          })
          // A primeira confirmação pode ter sido gravada sem a resposta chegar.
          // O cliente nativo já conferiu sujeito, operação, ferramenta e item.
          const found = lookup.value
          if (found.state === 'committed') return ok({ item: found.ack.item })
          const intent = captureNativeNumberedIntent({
            ...lookup.privateRead(),
            expected: { ...selection, operationId: body.data.operationId },
          })
          let pedagogicalContent: PedagogicalVerifiedContent | undefined
          const proof = await verifyNativeNumberedUpload({
            onVerifiedContent: (content) => {
              pedagogicalContent = content
            },
            intent,
            open: storage.open,
            signal: req.signal,
          })
          const confirmed = await native.confirm({
            ...selection,
            revision: intent.ticket.revision,
            numberedProof: proof,
            ...(pedagogicalContent ? { pedagogicalContent } : {}),
          })
          return ok(
            readNativeNumberedConfirmation({
              ...confirmed.privateRead(),
              intent,
              proof,
              catalogAudience: who.catalogAudience,
            }),
          )
        } catch (cause) {
          return failure(req, cause)
        }
      },
    },
  }
}
