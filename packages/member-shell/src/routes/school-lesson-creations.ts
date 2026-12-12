import 'server-only'
import { PINTA_LESSON_STORAGE_PROTOCOL } from '@sistemazero/core/creations/pinta-lesson-storage'
import { awaitWithSignal } from '@sistemazero/core/http'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { creationSourceRetryHeaders, upstreamRetryAfter } from '../server/creation-source-migrating'
import type { CallOpts, GatewayModule, GatewayResponse } from '../server/gateway'
import { readLearningDeliveryRequest } from '../server/learning-delivery-session'
import { r2CreateObjectUgc, r2GetObjectUgc, r2PresignGetUgc, r2PresignPutUgc } from '../server/r2'
import { RequestBodyTooLargeError, readJsonBodyWithLimit } from '../server/read-json-body'
import {
  captureSchoolLessonIntent,
  type LessonDraftSubject,
  readSchoolLessonAck,
  SchoolLessonFileInvalidError,
  type SchoolLessonStorage,
  schoolLessonActor,
  signSchoolLessonDownload,
  signSchoolLessonUpload,
  verifySchoolLessonUpload,
} from '../server/school-lesson-creation-files'
import type { SchoolTabletModule } from '../server/school-tablet'
import type { SessionModule } from '../server/session'

const NO_STORE = { 'cache-control': 'private, no-store' }
const ERROR_CODE = /^[A-Z][A-Z0-9_]{0,63}$/
const Tool = z.enum(['lesson-studio', 'lesson-pinta', 'lesson-molda', 'lesson-pensa'])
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
/** C3b: em casa, só a fonte do perfil negada no Auth passa com o código. */
const HOME_REFUSALS: ReadonlySet<string> = new Set(['ACCESS_DENIED'])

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
/**
 * Quem pede o rascunho, conferido pelo BFF: o sujeito que o tíquete e a fonte privada precisam
 * repetir e o ator que vai ao Members (as claims conferidas; o Members revalida no Auth).
 */
type LessonDraftPrincipal = { subject: LessonDraftSubject; actor: unknown }
/** O alvo conferido: quem pede, a aula, o bloco e a ferramenta da aula. */
type LessonDraftTarget = LessonDraftPrincipal & {
  lessonId: string
  blockId: string
  tool: z.infer<typeof Tool>
}
/**
 * A autoridade de cada BFF dos rascunhos da aula: a sessão de agora com a prova da página, o
 * transporte privado do Members e os 403 do Members que passam com o código.
 */
interface LessonDraftAuthority {
  principal(req: Request): Promise<LessonDraftPrincipal | Denied>
  path: string
  refusals: ReadonlySet<string>
  /** Virada, lote V5: campos a mais do corpo privado (o `subjectId` do transporte de todo sujeito). */
  body?: (subject: LessonDraftSubject) => Record<string, unknown>
}
/**
 * A recusa do Members volta só com o status e o código: o corpo privado nunca chega à página. Um
 * 401/403 que não é a recusa da sessão de agora nunca chega como "outro aluno" ou "outro perfil".
 */
function upstream(response: GatewayResponse<unknown>, refusals: ReadonlySet<string>) {
  if (response.status < 400 || response.status > 599) return error(502, 'UPSTREAM_ERROR')
  const raw = (response.body as { error?: { code?: unknown } } | null)?.error?.code,
    code = typeof raw === 'string' && ERROR_CODE.test(raw) ? raw : 'UPSTREAM_ERROR'
  if (
    (response.status === 401 || response.status === 403) &&
    !(response.status === 403 && refusals.has(code))
  )
    return error(502, 'UPSTREAM_ERROR')
  // Virada, lote V5: a pausa da fonte (503 `CREATION_SOURCE_MIGRATING`) leva o `retry-after` do
  // Members, como no BFF das criações. Só essa resposta leva o cabeçalho.
  const failed = error(response.status, code)
  for (const [name, value] of Object.entries(
    creationSourceRetryHeaders({
      status: response.status,
      body: response.body,
      retryAfter: upstreamRetryAfter(response),
    }),
  ))
    failed.headers.set(name, value)
  return failed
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

type LessonDraftDeps = {
  gateway: { gatewayFetchHmac: (path: string, opts: CallOpts) => Promise<GatewayResponse> }
  storage?: SchoolLessonStorage
  clock?: () => number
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
export function createSchoolLessonCreationRoutes(
  deps: LessonDraftDeps & { tablet: Pick<SchoolTabletModule, 'readSession'> },
) {
  const routes = createLessonDraftFileRoutes(deps, {
    path: '/members/internal/school-student/lesson-creations',
    refusals: SCHOOL_REFUSALS,
    async principal(req) {
      const session = await deps.tablet.readSession()
      if (!session) return { denied: error(401, 'SCHOOL_SESSION_REQUIRED') }
      if (req.headers.get('x-sz-session') !== session.sessionId)
        return { denied: error(409, 'SESSION_CHANGED') }
      return { subject: { profileId: session.profileId }, actor: schoolLessonActor(session) }
    },
  })
  return {
    /** O resumo da revisão de agora (`{item: null}` quando nada foi guardado). Nunca admite. */
    schoolLessonDraft: routes.draft,
    /** As URLs de leitura da revisão de agora, só nos endereços derivados da fonte. */
    schoolLessonDraftDownload: routes.download,
    /** Reserva (com a admissão explícita no Members) e os PUTs assinados do que falta subir. */
    schoolLessonDraftReserve: routes.reserve,
    /** Confirma com a prova dos bytes e uma fonte atual nova no Members. */
    schoolLessonDraftConfirm: routes.confirm,
  }
}

/**
 * C3b (Sistema Zero Escola): o BFF dos rascunhos da aula em casa do perfil que a família assumiu da
 * escola (`/api/aulas/:lessonId/rascunhos/:tool/:blockId` no Kids). O mesmo protocolo e as mesmas
 * conferências de bytes do tablet (C1), sobre o mesmo escritor canônico: são os mesmos objetos.
 *
 * - Só a sessão do perfil do Kids (nunca o responsável, o suporte ou o crachá), com a prova da
 *   página (`x-sz-session` igual à sessão do perfil) e o perfil da fila (`x-sz-viewer`) em toda
 *   chamada, inclusive nas leituras.
 * - O Members recebe só as claims conferidas da sessão do perfil, pelo HMAC do member-shell. Ele
 *   decide pela proveniência guardada (só a origem da escola, já admitida) e nunca admite.
 * - O tíquete e a fonte privada precisam repetir o perfil da sessão com a conta criadora nula.
 */
export function createSchoolOriginLessonCreationRoutes(
  deps: LessonDraftDeps & {
    session: Pick<SessionModule, 'getSession' | 'verifyAccessToken'>
    refresh: Pick<GatewayModule, 'refreshSession'>
  },
) {
  const routes = createLessonDraftFileRoutes(deps, {
    path: '/members/internal/school-origin/lesson-creations',
    refusals: HOME_REFUSALS,
    async principal(req) {
      const current = await readLearningDeliveryRequest(
        deps.session,
        deps.refresh,
        req,
        'learner_profile',
      )
      if (current.state === 'denied') return { denied: error(current.status, current.code) }
      const actor = current.actor
      if (actor.kind !== 'learner_profile')
        return { denied: error(403, 'KIDS_PROFILE_SESSION_REQUIRED') }
      if (req.headers.get('x-sz-session') !== actor.actor.sessionId)
        return { denied: error(409, 'SESSION_CHANGED') }
      // O perfil que enfileirou a chamada (a aba do irmão anterior não grava no perfil de agora).
      // Revisão do C3b: o mesmo código das rotas irmãs da entrega e da sessão renovada.
      if (req.headers.get('x-sz-viewer') !== actor.actor.profileId)
        return { denied: error(409, 'VIEWER_CHANGED') }
      return { subject: { profileId: actor.actor.profileId, schoolOrigin: true }, actor }
    },
  })
  return {
    /** O resumo da revisão confirmada (`{item: null}` quando nada foi guardado). */
    schoolOriginLessonDraft: routes.draft,
    /** As URLs de leitura da revisão de agora, só nos endereços derivados da fonte. */
    schoolOriginLessonDraftDownload: routes.download,
    /** Reserva (sem admissão: o perfil já foi admitido) e os PUTs assinados do que falta subir. */
    schoolOriginLessonDraftReserve: routes.reserve,
    /** Confirma com a prova dos bytes e uma fonte atual nova no Members. */
    schoolOriginLessonDraftConfirm: routes.confirm,
  }
}

/**
 * Virada, lote V5: o BFF dos rascunhos da aula no armazenamento canônico para todo sujeito
 * (`/api/criacoes/aulas/:lessonId/rascunhos/:tool/:blockId` no Kids, no Família e no Escola). O
 * mesmo protocolo e as mesmas conferências de bytes do tablet (C1) e da casa da escola (C3b).
 *
 * - A sessão de agora: o perfil do Kids ou a conta adulta (nunca o suporte, o responsável no lugar
 *   do perfil ou o crachá), com a prova da página (`x-sz-session` e `x-sz-viewer`) em toda chamada.
 * - O Members recebe só as claims conferidas e o `subjectId` (o sujeito da sessão, para a borda
 *   limitar por sujeito). Ele decide pela fonte: o perfil da escola segue a regra do C3b; a família e
 *   o adulto só com a fonte virada (`canonical`). Antes disso, 409 `CREATION_REOPEN_REQUIRED` (o V1
 *   serve) e, na pausa, 503 `CREATION_SOURCE_MIGRATING` com `retry-after`.
 * - O tíquete e a fonte privada precisam repetir o sujeito da sessão (o perfil ou a conta).
 */
export function createCanonicalLessonCreationRoutes(
  deps: LessonDraftDeps & {
    session: Pick<SessionModule, 'getSession' | 'verifyAccessToken'>
    refresh: Pick<GatewayModule, 'refreshSession'>
  },
) {
  const routes = createLessonDraftFileRoutes(deps, {
    path: '/members/internal/lesson-creations',
    refusals: HOME_REFUSALS,
    body: (subject) => ({
      subjectId: 'accountId' in subject ? subject.accountId : subject.profileId,
    }),
    async principal(req) {
      const current = await readLearningDeliveryRequest(deps.session, deps.refresh, req)
      if (current.state === 'denied') return { denied: error(current.status, current.code) }
      const actor = current.actor
      const sessionId = actor.kind === 'learner_profile' ? actor.actor.sessionId : actor.sessionId,
        subjectId =
          actor.kind === 'learner_profile'
            ? actor.actor.profileId
            : actor.kind === 'owned_learner_profile'
              ? actor.profileId
              : actor.accountId
      if (req.headers.get('x-sz-session') !== sessionId)
        return { denied: error(409, 'SESSION_CHANGED') }
      // O sujeito que enfileirou a chamada (a aba de outro perfil ou conta não grava neste).
      if (req.headers.get('x-sz-viewer') !== current.user.id)
        return { denied: error(409, 'VIEWER_CHANGED') }
      return {
        subject:
          actor.kind === 'adult_account' ? { accountId: subjectId } : { profileId: subjectId },
        actor,
      }
    },
  })
  return {
    /** O resumo da revisão confirmada (`{item: null}` quando nada foi guardado) e apagar. */
    canonicalLessonDraft: routes.draft,
    /** As URLs de leitura da revisão de agora, só nos endereços derivados da fonte. */
    canonicalLessonDraftDownload: routes.download,
    /** Reserva e os PUTs assinados do que falta subir. */
    canonicalLessonDraftReserve: routes.reserve,
    /** Confirma com a prova dos bytes e uma fonte atual nova no Members. */
    canonicalLessonDraftConfirm: routes.confirm,
  }
}

/** As quatro rotas de arquivo de um BFF dos rascunhos da aula, sobre uma autoridade. */
function createLessonDraftFileRoutes(deps: LessonDraftDeps, authority: LessonDraftAuthority) {
  const storage: SchoolLessonStorage = deps.storage ?? {
    open: r2GetObjectUgc,
    create: r2CreateObjectUgc,
    presignPut: r2PresignPutUgc,
    presignGet: r2PresignGetUgc,
  }
  const now = deps.clock ?? Date.now

  async function guard(req: Request, ctx: Ctx): Promise<LessonDraftTarget | Denied> {
    const raw = await ctx.params
    const lessonId = Id.safeParse(raw.lessonId),
      blockId = Id.safeParse(raw.blockId),
      tool = Tool.safeParse(raw.tool)
    if (!lessonId.success || !blockId.success || !tool.success)
      return { denied: error(400, 'VALIDATION_ERROR') }
    // Revisão do C3b: a sessão de agora pode falhar ao ser lida (leitura do cookie, renovação ou
    // verificação do token). A falha vira a resposta JSON sem cache, nunca um 500 cru do Next.
    let principal: LessonDraftPrincipal | Denied
    try {
      principal = await awaitWithSignal(() => authority.principal(req), req.signal)
    } catch {
      if (req.signal.aborted) return { denied: error(499, 'REQUEST_CANCELLED') }
      return { denied: error(503, 'SESSION_UNAVAILABLE') }
    }
    if ('denied' in principal) return principal
    return {
      subject: principal.subject,
      actor: principal.actor,
      lessonId: lessonId.data.toLowerCase(),
      blockId: blockId.data.toLowerCase(),
      tool: tool.data,
    }
  }
  function call(
    target: LessonDraftTarget,
    operation: string,
    body: Record<string, unknown>,
    signal: AbortSignal,
  ) {
    return deps.gateway.gatewayFetchHmac(
      `${authority.path}/${target.tool}/${target.blockId}/${operation}`,
      {
        method: 'POST',
        signal,
        body: {
          actor: target.actor,
          lessonId: target.lessonId,
          ...authority.body?.(target.subject),
          ...body,
        },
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
    draft: {
      GET: async (req: Request, ctx: Ctx) => {
        const target = await guard(req, ctx)
        if ('denied' in target) return target.denied
        const signal = AbortSignal.any([req.signal, AbortSignal.timeout(20_000)])
        try {
          const response = await awaitWithSignal(() => call(target, 'read', {}, signal), signal)
          if (response.status !== 200) return upstream(response, authority.refusals)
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
          if (response.status !== 200) return upstream(response, authority.refusals)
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
    download: {
      GET: async (req: Request, ctx: Ctx) => {
        const target = await guard(req, ctx)
        if ('denied' in target) return target.denied
        const signal = AbortSignal.any([req.signal, AbortSignal.timeout(20_000)])
        try {
          const response = await awaitWithSignal(() => call(target, 'download', {}, signal), signal)
          if (response.status !== 200) return upstream(response, authority.refusals)
          const signed = await signSchoolLessonDownload({
            raw: response.body,
            claims: target.subject,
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
    reserve: {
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
          if (response.status !== 200) return upstream(response, authority.refusals)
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
              claims: target.subject,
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
    confirm: {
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
          if (inspected.status !== 200) return upstream(inspected, authority.refusals)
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
            claims: target.subject,
            tool: target.tool,
            blockId: target.blockId,
            now: now(),
          })
          const proof = await verifySchoolLessonUpload({ intent, storage, signal, now })
          const confirmed = await awaitWithSignal(
            () => call(target, 'confirm', { proof }, signal),
            signal,
          )
          if (confirmed.status !== 200) return upstream(confirmed, authority.refusals)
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
