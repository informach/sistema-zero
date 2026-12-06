import 'server-only'
import { PINTA_LESSON_STORAGE_PROTOCOL } from '@sistemazero/core/creations/pinta-lesson-storage'
import { awaitWithSignal } from '@sistemazero/core/http'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import type { CallOpts, GatewayResponse } from '../server/gateway'
import { r2CreateObjectUgc, r2GetObjectUgc, r2PresignGetUgc, r2PresignPutUgc } from '../server/r2'
import { RequestBodyTooLargeError, readJsonBodyWithLimit } from '../server/read-json-body'
import {
  captureSchoolLessonIntent,
  readSchoolLessonAck,
  SchoolLessonFileInvalidError,
  type SchoolLessonStorage,
  schoolLessonActor,
  signSchoolLessonDownload,
  signSchoolLessonUpload,
  verifySchoolLessonUpload,
} from '../server/school-lesson-creation-files'
import type { SchoolTabletModule } from '../server/school-tablet'
import type { SchoolTabletClaims } from '../server/session'

const NO_STORE = { 'cache-control': 'private, no-store' }
const ERROR_CODE = /^[A-Z][A-Z0-9_]{0,63}$/
const Tool = z.enum(['lesson-studio', 'lesson-pinta', 'lesson-molda'])
const Id = z.uuid()
const RemoveBody = z.strictObject({
  baseRevision: z.number().int().nonnegative(),
  maxFormatVersion: z.number().int().min(1).max(65_535),
})
type Ctx = { params: Promise<{ lessonId: string; tool: string; blockId: string }> }
/** A intenção aceita relida no Members: o tíquete e o hash dele, conferidos um a um depois. */
const PendingIntent = z.object({
  state: z.literal('pending'),
  ticket: z.record(z.string(), z.unknown()),
  ticketHash: z.string(),
})
/**
 * Os 401/403 do Members que são a recusa do crachá de agora (a fonte negada no Auth) ou da vaga. Os
 * outros (HMAC da borda, token interno, consumidor) são defeito de configuração: viram 502.
 */
const SCHOOL_REFUSALS: ReadonlySet<string> = new Set(['ACCESS_DENIED', 'SCHOOL_SEAT_REQUIRED'])

function error(status: number, code: string, details?: Record<string, unknown>) {
  return NextResponse.json(
    { error: { code }, ...(details ? { details } : {}) },
    { status, headers: NO_STORE },
  )
}
function ok(body: unknown) {
  return NextResponse.json(body, { headers: NO_STORE })
}
/** A recusa do próprio BFF, devolvida como está (antes de qualquer chamada ao Members). */
type Denied = { denied: ReturnType<typeof error> }
/** O alvo conferido: a sessão do crachá de agora, a aula, o bloco e a ferramenta da aula. */
type SchoolLessonTarget = {
  session: SchoolTabletClaims
  lessonId: string
  blockId: string
  tool: z.infer<typeof Tool>
}
/**
 * A recusa do Members volta só com o status e o código: o corpo privado nunca chega à página. Um
 * 401/403 que não é a recusa do crachá ou da vaga nunca chega como "outro aluno no tablet".
 */
function upstream(response: GatewayResponse<unknown>) {
  if (response.status < 400 || response.status > 599) return error(502, 'UPSTREAM_ERROR')
  const raw = (response.body as { error?: { code?: unknown } } | null)?.error?.code,
    code = typeof raw === 'string' && ERROR_CODE.test(raw) ? raw : 'UPSTREAM_ERROR'
  if (
    (response.status === 401 || response.status === 403) &&
    !(response.status === 403 && SCHOOL_REFUSALS.has(code))
  )
    return error(502, 'UPSTREAM_ERROR')
  return error(response.status, code)
}
/** O que a reserva recusou, na língua do cliente das criações (os mesmos códigos de sempre). */
function refusedReservation(reservation: unknown) {
  const parsed = z
    .object({
      ok: z.literal(false),
      reason: z.string(),
      currentRevision: z.number().int().nonnegative().optional(),
      requiredVersion: z.number().int().positive().optional(),
    })
    .safeParse(reservation)
  if (!parsed.success) return error(502, 'UPSTREAM_ERROR')
  const { reason, currentRevision, requiredVersion } = parsed.data
  if (reason === 'stale-base')
    return error(409, 'CREATION_STALE_BASE', { currentRevision: currentRevision ?? 0 })
  if (reason === 'client-outdated')
    return error(409, 'CREATION_CLIENT_OUTDATED', { requiredVersion: requiredVersion ?? 0 })
  if (reason === 'item-bytes' || reason === 'total-bytes' || reason === 'items-per-tool')
    return error(409, 'CREATION_QUOTA_EXCEEDED')
  return error(409, 'CREATION_RESERVATION_REFUSED')
}

/**
 * C1 (Sistema Zero Escola): o BFF dos rascunhos da aula da sessão do crachá
 * (`/api/escola/aulas/:lessonId/rascunhos/:tool/:blockId`). Ler (GET), baixar (GET `/baixar`),
 * reservar (POST `/reservar`), confirmar (POST `/confirmar`) e apagar (DELETE).
 *
 * - Toda chamada exige a sessão do crachá de agora e a prova da página (`x-sz-session` igual):
 *   a página do colega anterior não lê nem escreve o trabalho de quem entrou depois.
 * - O Members recebe só as claims conferidas do crachá, pelo HMAC do member-shell; ele confere a
 *   fonte atual no Auth em cada operação e admite o perfil antes da primeira reserva.
 * - O BFF hasheia o pedido, confere o tíquete, assina só os endereços derivados da fonte, lê os
 *   bytes antes de confirmar e nunca apaga um arquivo incerto.
 */
export function createSchoolLessonCreationRoutes(deps: {
  tablet: Pick<SchoolTabletModule, 'readSession'>
  gateway: { gatewayFetchHmac: (path: string, opts: CallOpts) => Promise<GatewayResponse> }
  storage?: SchoolLessonStorage
  clock?: () => number
}) {
  const storage: SchoolLessonStorage = deps.storage ?? {
    open: r2GetObjectUgc,
    create: r2CreateObjectUgc,
    presignPut: r2PresignPutUgc,
    presignGet: r2PresignGetUgc,
  }
  const now = deps.clock ?? Date.now

  async function guard(req: Request, ctx: Ctx): Promise<SchoolLessonTarget | Denied> {
    const raw = await ctx.params
    const lessonId = Id.safeParse(raw.lessonId),
      blockId = Id.safeParse(raw.blockId),
      tool = Tool.safeParse(raw.tool)
    if (!lessonId.success || !blockId.success || !tool.success)
      return { denied: error(400, 'VALIDATION_ERROR') } as const
    const session = await deps.tablet.readSession()
    if (!session) return { denied: error(401, 'SCHOOL_SESSION_REQUIRED') } as const
    if (req.headers.get('x-sz-session') !== session.sessionId)
      return { denied: error(409, 'SESSION_CHANGED') } as const
    return {
      session,
      lessonId: lessonId.data.toLowerCase(),
      blockId: blockId.data.toLowerCase(),
      tool: tool.data,
    } as const
  }
  function call(
    target: { session: SchoolTabletClaims; lessonId: string; blockId: string; tool: string },
    operation: string,
    body: Record<string, unknown>,
    signal: AbortSignal,
  ) {
    return deps.gateway.gatewayFetchHmac(
      `/members/internal/school-student/lesson-creations/${target.tool}/${target.blockId}/${operation}`,
      {
        method: 'POST',
        signal,
        body: { actor: schoolLessonActor(target.session), lessonId: target.lessonId, ...body },
      },
    )
  }
  async function body(
    req: Request,
    limit: number,
    signal: AbortSignal,
  ): Promise<{ value: unknown } | Denied> {
    try {
      return { value: await readJsonBodyWithLimit(req, limit, signal) } as const
    } catch (cause) {
      return {
        denied: error(cause instanceof RequestBodyTooLargeError ? 413 : 400, 'VALIDATION_ERROR'),
      } as const
    }
  }
  function failure(req: Request, cause: unknown) {
    if (req.signal.aborted) return error(499, 'REQUEST_CANCELLED')
    if (cause instanceof SchoolLessonFileInvalidError) return error(409, cause.code)
    return error(503, 'SCHOOL_LESSON_FILE_UNAVAILABLE')
  }

  return {
    /** O resumo da revisão de agora (`{item: null}` quando nada foi guardado). Nunca admite. */
    schoolLessonDraft: {
      GET: async (req: Request, ctx: Ctx) => {
        const target = await guard(req, ctx)
        if ('denied' in target) return target.denied
        const signal = AbortSignal.any([req.signal, AbortSignal.timeout(20_000)])
        try {
          const response = await awaitWithSignal(() => call(target, 'read', {}, signal), signal)
          if (response.status !== 200) return upstream(response)
          const parsed = z
            .object({
              item: z.object({ revision: z.number() }).passthrough().nullable(),
              // Revisão do C2b: o selo do desenho da aula é o que o Members diz do objeto guardado.
              pintaLessonStorage: z.literal(PINTA_LESSON_STORAGE_PROTOCOL).optional(),
            })
            .safeParse(response.body)
          if (!parsed.success) return error(502, 'UPSTREAM_ERROR')
          const sealed =
            target.tool === 'lesson-pinta' && parsed.data.item && parsed.data.pintaLessonStorage
          return ok({
            item: parsed.data.item,
            ...(sealed ? { pintaLessonStorage: PINTA_LESSON_STORAGE_PROTOCOL } : {}),
          })
        } catch (cause) {
          return failure(req, cause)
        }
      },
      DELETE: async (req: Request, ctx: Ctx) => {
        const target = await guard(req, ctx)
        if ('denied' in target) return target.denied
        const signal = AbortSignal.any([req.signal, AbortSignal.timeout(20_000)])
        const input = await body(req, 1024, signal)
        if ('denied' in input) return input.denied
        const parsed = RemoveBody.safeParse(input.value)
        if (!parsed.success) return error(400, 'VALIDATION_ERROR')
        try {
          const response = await awaitWithSignal(
            () => call(target, 'remove', parsed.data, signal),
            signal,
          )
          if (response.status !== 200) return upstream(response)
          const result = z
            .object({
              result: z.union([
                z.object({ ok: z.literal(true), deleted: z.boolean(), revision: z.number() }),
                z.object({ ok: z.literal(false), reason: z.string() }).passthrough(),
              ]),
            })
            .safeParse(response.body)
          if (!result.success) return error(502, 'UPSTREAM_ERROR')
          if (!result.data.result.ok) return refusedReservation(result.data.result)
          return ok({ deleted: result.data.result.deleted, revision: result.data.result.revision })
        } catch (cause) {
          return failure(req, cause)
        }
      },
    },
    /** As URLs de leitura da revisão de agora, só nos endereços derivados da fonte. */
    schoolLessonDraftDownload: {
      GET: async (req: Request, ctx: Ctx) => {
        const target = await guard(req, ctx)
        if ('denied' in target) return target.denied
        const signal = AbortSignal.any([req.signal, AbortSignal.timeout(20_000)])
        try {
          const response = await awaitWithSignal(() => call(target, 'download', {}, signal), signal)
          if (response.status !== 200) return upstream(response)
          const signed = await signSchoolLessonDownload({
            raw: response.body,
            claims: target.session,
            tool: target.tool,
            blockId: target.blockId,
            presignGet: storage.presignGet,
          })
          return signed ? ok(signed) : error(404, 'CREATION_NOT_FOUND')
        } catch (cause) {
          return failure(req, cause)
        }
      },
    },
    /** Reserva (com a admissão explícita no Members) e os PUTs assinados do que falta subir. */
    schoolLessonDraftReserve: {
      POST: async (req: Request, ctx: Ctx) => {
        const target = await guard(req, ctx)
        if ('denied' in target) return target.denied
        const signal = AbortSignal.any([req.signal, AbortSignal.timeout(30_000)])
        const input = await body(req, 48 * 1024, signal)
        if ('denied' in input) return input.denied
        try {
          const response = await awaitWithSignal(
            () => call(target, 'reserve', { request: input.value }, signal),
            signal,
          )
          if (response.status !== 200) return upstream(response)
          const parsed = z
            .object({
              reservation: z.object({ ok: z.boolean() }).passthrough(),
              intent: z.unknown(),
            })
            .safeParse(response.body)
          if (!parsed.success) return error(502, 'UPSTREAM_ERROR')
          if (!parsed.data.reservation.ok) return refusedReservation(parsed.data.reservation)
          const pending = PendingIntent.safeParse(parsed.data.intent)
          if (!pending.success) return error(502, 'UPSTREAM_ERROR')
          const at = now(),
            intent = captureSchoolLessonIntent({
              ticket: pending.data.ticket,
              ticketHash: pending.data.ticketHash,
              request: input.value,
              claims: target.session,
              tool: target.tool,
              blockId: target.blockId,
              now: at,
            })
          if (
            (parsed.data.reservation as { revision?: unknown }).revision !== intent.ticket.revision
          )
            throw new SchoolLessonFileInvalidError()
          return ok(await signSchoolLessonUpload(intent, storage.presignPut, at))
        } catch (cause) {
          return failure(req, cause)
        }
      },
    },
    /**
     * Confirma: relê a intenção aceita (imutável), confere o pedido completo de novo, lê os bytes
     * e manda a prova ao Members, que confirma com uma fonte atual nova. A intenção já confirmada
     * (resposta perdida) devolve o mesmo ACK.
     */
    schoolLessonDraftConfirm: {
      POST: async (req: Request, ctx: Ctx) => {
        const target = await guard(req, ctx)
        if ('denied' in target) return target.denied
        const signal = AbortSignal.any([req.signal, AbortSignal.timeout(55_000)])
        const input = await body(req, 48 * 1024, signal)
        if ('denied' in input) return input.denied
        const request = z.object({ request: z.unknown() }).safeParse(input.value)
        const operationId = z
          .object({ operationId: z.uuid() })
          .safeParse((request.success ? request.data.request : null) ?? null)
        if (!request.success || !operationId.success) return error(400, 'VALIDATION_ERROR')
        try {
          const inspected = await awaitWithSignal(
            () => call(target, 'intent', { operationId: operationId.data.operationId }, signal),
            signal,
          )
          if (inspected.status !== 200) return upstream(inspected)
          const state = z
            .object({ state: z.enum(['pending', 'committed', 'expired', 'superseded']) })
            .passthrough()
            .safeParse(inspected.body)
          if (!state.success) return error(502, 'UPSTREAM_ERROR')
          if (state.data.state === 'expired' || state.data.state === 'superseded')
            return error(409, 'CREATION_INTENT_EXPIRED')
          // Resposta perdida: só o mesmo pedido, já aceito, recebe o ACK guardado.
          if (state.data.state === 'committed')
            return ok(readCommittedReplay(inspected.body, request.data.request, target))
          const pending = PendingIntent.safeParse(inspected.body)
          if (!pending.success) return error(502, 'UPSTREAM_ERROR')
          const intent = captureSchoolLessonIntent({
            ticket: pending.data.ticket,
            ticketHash: pending.data.ticketHash,
            request: request.data.request,
            claims: target.session,
            tool: target.tool,
            blockId: target.blockId,
            now: now(),
          })
          const proof = await verifySchoolLessonUpload({ intent, storage, signal, now })
          const confirmed = await awaitWithSignal(
            () => call(target, 'confirm', { proof }, signal),
            signal,
          )
          if (confirmed.status !== 200) return upstream(confirmed)
          const result = z
            .object({ result: z.object({ ok: z.boolean() }).passthrough(), intent: z.unknown() })
            .safeParse(confirmed.body)
          if (!result.success) return error(502, 'UPSTREAM_ERROR')
          if (!result.data.result.ok) return refusedReservation(result.data.result)
          return ok(readSchoolLessonAck(result.data.intent, intent, proof))
        } catch (cause) {
          return failure(req, cause)
        }
      },
    },
  }
}

/**
 * O ACK de uma intenção já confirmada: o tíquete não volta mais, então o pedido completo do
 * navegador é conferido contra o ACK (operação, ferramenta, bloco, formato e impressão digital).
 */
function readCommittedReplay(
  raw: unknown,
  request: unknown,
  target: { tool: string; blockId: string },
) {
  try {
    return committedReplay(raw, request, target)
  } catch {
    throw new SchoolLessonFileInvalidError()
  }
}
function committedReplay(
  raw: unknown,
  request: unknown,
  target: { tool: string; blockId: string },
) {
  const parsed = z
      .object({
        ack: z.object({
          operationId: z.uuid(),
          item: z
            .object({
              tool: z.string(),
              itemId: z.string(),
              revision: z.number().int().positive(),
              formatVersion: z.number().int().positive(),
              contentFingerprint: z.string(),
            })
            .passthrough(),
        }),
      })
      .parse(raw),
    asked = z
      .object({
        operationId: z.uuid(),
        tool: z.string(),
        blockId: z.uuid(),
        formatVersion: z.number(),
        contentFingerprint: z.string(),
      })
      .parse(request)
  if (
    parsed.ack.operationId !== asked.operationId ||
    parsed.ack.item.tool !== target.tool ||
    asked.tool !== target.tool ||
    parsed.ack.item.itemId !== target.blockId ||
    asked.blockId.toLowerCase() !== target.blockId ||
    parsed.ack.item.formatVersion !== asked.formatVersion ||
    parsed.ack.item.contentFingerprint !== asked.contentFingerprint
  )
    throw new SchoolLessonFileInvalidError()
  return { item: parsed.ack.item }
}
