import 'server-only'
import { NumberedCreationRequestSchema } from '@sistemazero/core/creations/numbered-intent'
import {
  STUDIO_SEALED_LEGACY_READER,
  STUDIO_SEALED_STORAGE_READER,
} from '@sistemazero/core/creations/studio-sealed-storage'
import { awaitWithSignal } from '@sistemazero/core/http'
import type { LearningDeliveryActor } from '@sistemazero/core/learning-identity'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import type { SessionUser } from '../lib/types'
import type { GatewayModule } from '../server/gateway'
import { readLearningDeliverySession } from '../server/learning-delivery-session'
import { signNativeCreationDownload } from '../server/native-creation-download'
import {
  createNativeFreeCreationsClient,
  NativeFreeClientError,
} from '../server/native-free-creations-client'
import {
  captureNativeNumberedIntent,
  captureNativeNumberedReservation,
  readNativeNumberedConfirmation,
  signNativeNumberedUpload,
  verifyNativeNumberedUpload,
} from '../server/native-numbered-creation-files'
import { r2CreateObjectUgc, r2GetObjectUgc, r2PresignGetUgc, r2PresignPutUgc } from '../server/r2'
import { RequestBodyTooLargeError, readJsonBodyWithLimit } from '../server/read-json-body'
import type { SchoolLessonStorage } from '../server/school-lesson-creation-files'
import type { SessionModule } from '../server/session'
import { createCanonicalLessonCreationRoutes } from './school-lesson-creations'

const NO_STORE = { 'cache-control': 'private, no-store' }
const Tool = z.enum(['studio', 'pinta', 'molda'])
const NumberedTool = z.enum(['pinta', 'molda'])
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
      const { retryAfter, ...details } = cause.details ?? {}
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

  return {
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
        const who = await principal(req)
        if ('denied' in who) return who.denied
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
        const request = NumberedCreationRequestSchema.safeParse(input.value)
        if (
          !request.success ||
          request.data.tool !== tool.data ||
          request.data.itemId !== itemId.data
        )
          return error(400, 'VALIDATION_ERROR')
        try {
          const reserved = await client(req, who.user).reserve({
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
          const intent = captureNativeNumberedIntent({
            ...lookup.privateRead(),
            expected: { ...selection, operationId: body.data.operationId },
          })
          const proof = await verifyNativeNumberedUpload({
            intent,
            open: storage.open,
            signal: req.signal,
          })
          const confirmed = await native.confirm({
            ...selection,
            revision: intent.ticket.revision,
            numberedProof: proof,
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
