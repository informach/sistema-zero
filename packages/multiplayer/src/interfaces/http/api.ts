import { MULTIPLAYER_CAPACITY_PLANNED_PAUSE, PLANNED_PAUSE_HEADER } from '@sistemazero/core/http'
import {
  GuardianAdmissionDecisionSchema,
  RoomReportSchema,
} from '@sistemazero/core/multiplayer/invitation'
import {
  PROFILE_REVOCATION_PATH,
  PROFILE_REVOCATION_TOKEN_HEADER,
  type ProfileRevocation,
  ProfileRevocationSchema,
} from '@sistemazero/core/multiplayer/profile-revocation'
import {
  PUBLICATION_WITHDRAWAL_PATH,
  type PublicationWithdrawal,
  PublicationWithdrawalSchema,
} from '@sistemazero/core/multiplayer/publication-withdrawal'
import {
  SUBJECT_PURGE_PATH,
  type SubjectPurgeCommand,
  type SubjectPurgeReceipt,
} from '@sistemazero/core/multiplayer/subject-purge'
import { safeEqual } from '@sistemazero/core/security'
import type { BudgetOperation, RequestBudgets } from '../../application/abuse/request-budgets'
import type { InvitationService } from '../../application/invitations/invitation.service'
import type {
  OwnerDecision,
  SocketRouteDecision,
} from '../../application/operations/node-routing.service'
import type { RoomService } from '../../application/rooms/room.service'
import type { MultiplayerActor } from '../../domain/actor'
import { RoomOriginPreparing, RoomRefusal } from '../../domain/room-refusal'
import { isSubjectPurgedError } from '../../infrastructure/persistence/drizzle/subject-fence'
import type { TrustedNodeRoute } from '../../infrastructure/presence/node-registry'
import { actorFromGateway, assertInternalCaller, HttpAuthError } from './identity'

const MAX_BODY_BYTES = 4 * 1024
/** A criação leva a cópia assinada do projeto salvo (recibo, chaves e endereços), nunca regras. */
const MAX_CREATE_BODY_BYTES = 256 * 1024
/** O corpo inteiro chega neste prazo (a borda e o BFF ficam na rede do servidor). */
const BODY_DEADLINE_MS = 5_000
const PRIVATE = { 'cache-control': 'private, no-store', 'content-type': 'application/json' }
const ROOM_ROUTE = /^\/v1\/rooms\/([0-9a-f-]{36})\/(seats|close|connect|artifact)$/i
/** Rotas entre os nós do serviço (6.6) e da borda: só com o token interno, sem pessoa. */
/** Convites e pedidos de entrada (Etapa 5.3a). Só banco: qualquer réplica responde. */
const INVITE_ROOM_ROUTE =
  /^\/v1\/rooms\/([0-9a-f-]{36})\/(invitations|admissions)(?:\/([0-9a-f-]{36})\/(approve|deny))?$/i
const INVITE_ROUTE = /^\/v1\/invitations\/(resolve|request)$/
/** Denunciar (5.3c): quem hospeda ou teve lugar registra um motivo pronto. */
const REPORT_ROUTE = /^\/v1\/rooms\/([0-9a-f-]{36})\/reports$/i
/** Expulsar (5.3c): quem hospeda tira uma pessoa da sala. */
const KICK_ROUTE = /^\/v1\/rooms\/([0-9a-f-]{36})\/participants\/([0-9a-f-]{36})\/kick$/i
/** Quem está na sala (o "Na sala" de quem hospeda): só leitura do banco. */
const PARTICIPANTS_ROUTE = /^\/v1\/rooms\/([0-9a-f-]{36})\/participants$/i
const ADMISSION_ROUTE = /^\/v1\/admissions\/([0-9a-f-]{36})$/i
/** Quem pediu cancela o próprio pedido que ainda espera (MP-45). */
const ADMISSION_CANCEL_ROUTE = /^\/v1\/admissions\/([0-9a-f-]{36})\/cancel$/i
/** Os lugares da sala para quem tem lugar nela (MP-45): o número, o rótulo, quem abriu, você. */
const ROSTER_ROUTE = /^\/v1\/rooms\/([0-9a-f-]{36})\/roster$/i
/** MP-63: como a sala acabou, para quem teve lugar nela (a tela de fim). */
const OUTCOME_ROUTE = /^\/v1\/rooms\/([0-9a-f-]{36})\/outcome$/i
/**
 * O responsável da criança de outra família (5.3b): os pedidos que esperam por ele e os vínculos
 * de confiança de uma criança, a decisão de um pedido e o desfazer de um vínculo.
 */
const GUARDIAN_CHILD_ROUTE =
  /^\/v1\/guardian\/children\/([0-9a-f-]{36})\/(admissions|trusted-links)$/i
const GUARDIAN_DECIDE_ROUTE = /^\/v1\/guardian\/admissions\/([0-9a-f-]{36})\/([A-Za-z]+)$/i
const GUARDIAN_UNTRUST_ROUTE = /^\/v1\/guardian\/trusted-links\/([0-9a-f-]{36})\/revoke$/i
const INTERNAL_ROOM_ROUTE =
  /^\/internal\/v1\/rooms\/([0-9a-f-]{36})\/(recover|shutdown|remove|recheck|publication-check)$/i
/**
 * O pedido que um nó repassou ao dono da sala. O dono nunca repassa de novo (sem segundo salto):
 * se a sala mudou de dono no meio, a recusa é passageira e o cliente pede outra vez.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export const FORWARDED_HEADER = 'x-mp-forwarded'
const UNAVAILABLE = { error: { code: 'SERVICE_UNAVAILABLE' } }

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: PRIVATE })
/**
 * MP-54: em quanto tempo vale tentar outra sala depois da recusa por capacidade. Uma sala de
 * partida curta costuma acabar em minutos; o editor repete sozinho (o código é passageiro).
 */
export const CAPACITY_RETRY_AFTER_SECONDS = 60
/** A recusa tipada: o código e, no pedido de outra família (5.3b), o motivo para a tela. */
const refusalBody = (error: RoomRefusal) => ({
  error: {
    code: error.code,
    ...(error.reason ? { reason: error.reason } : {}),
    ...(error.hint ? { hint: error.hint } : {}),
  },
})

/**
 * A recusa de sala. A de capacidade (MP-54) é de propósito: vai com o marcador que a borda conhece
 * (não conta como falha no disjuntor nem tenta de novo na hora) e o `retry-after`.
 */
function refusalResponse(error: RoomRefusal): Response {
  if (error.code !== 'CAPACITY_REACHED') return json(error.httpStatus, refusalBody(error))
  return new Response(JSON.stringify(refusalBody(error)), {
    status: error.httpStatus,
    headers: {
      ...PRIVATE,
      [PLANNED_PAUSE_HEADER]: MULTIPLAYER_CAPACITY_PLANNED_PAUSE,
      'retry-after': String(CAPACITY_RETRY_AFTER_SECONDS),
    },
  })
}

/**
 * Lê o corpo em pedaços e para no teto: o servidor do Colyseus aceita corpos grandes, então o
 * limite mora aqui. Corpo maior que o teto (ou sem fim) é recusado sem ser lido inteiro.
 */
export async function readBody(
  request: Request,
  limit = MAX_BODY_BYTES,
  deadlineMs = BODY_DEADLINE_MS,
): Promise<Record<string, unknown> | null> {
  const declared = Number(request.headers.get('content-length') ?? '0')
  if (declared > limit) return null
  const reader = request.body?.getReader()
  const parts: Uint8Array[] = []
  let size = 0
  if (reader) {
    // Um corpo que para abaixo do teto não prende a leitura: passado o prazo, recusa.
    let timer: ReturnType<typeof setTimeout> | undefined
    const expired = new Promise<'expired'>((resolve) => {
      timer = setTimeout(() => resolve('expired'), deadlineMs)
    })
    try {
      while (true) {
        const next = await Promise.race([reader.read(), expired])
        if (next === 'expired') {
          await reader.cancel().catch(() => undefined)
          return null
        }
        const { done, value } = next
        if (done) break
        size += value.byteLength
        if (size > limit) {
          await reader.cancel().catch(() => undefined)
          return null
        }
        parts.push(value)
      }
    } finally {
      clearTimeout(timer)
      reader.releaseLock()
    }
  }
  if (!size) return {}
  const bytes = new Uint8Array(size)
  let offset = 0
  for (const part of parts) {
    bytes.set(part, offset)
    offset += part.byteLength
  }
  try {
    const value: unknown = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes))
    return value && typeof value === 'object' && !Array.isArray(value)
      ? (value as Record<string, unknown>)
      : null
  } catch {
    return null
  }
}

export interface HttpApiDeps {
  rooms: RoomService
  /** Convites fechados e pedidos de entrada (5.3a). Sem ele, as rotas recusam. */
  invitations?: InvitationService
  /**
   * Troca a reserva da borda pela reserva de socket da sala (MP-18) e o bilhete curto de upgrade
   * (MP-20), que só vale pela borda. Sem ela, a rota recusa.
   */
  connect?: (
    actor: MultiplayerActor,
    input: { roomId: string; generation: number; reservationId: string },
  ) => Promise<{ seat: unknown; upgradeTicket: string }>
  /**
   * O jogo da sala para quem tem lugar nela: o projeto conferido e as regras do servidor. Sem
   * ela, a rota recusa.
   */
  artifact?: (actor: MultiplayerActor, roomId: string) => Promise<unknown>
  /**
   * Avisa a sala aberta que quem hospeda a encerrou: neste processo, ou no nó dono (o dono foi
   * conferido antes de fechar no banco).
   */
  onRoomClosed?: (roomId: string, owner: 'self' | TrustedNodeRoute) => Promise<void>
  /** Avisa a sala aberta (aqui ou no nó dono) que uma pessoa foi expulsa (5.3c). */
  onParticipantRemoved?: (
    roomId: string,
    profileId: string,
    owner: 'self' | TrustedNodeRoute,
  ) => Promise<void>
  /**
   * Várias réplicas (6.6, MP-24): quem é o dono da sala, o repasse ao nó dono e o destino do
   * socket que a borda pede. Sem isto, tudo é deste processo (uma réplica).
   */
  routing?: {
    owner(roomId: string): Promise<OwnerDecision>
    forward(
      owner: TrustedNodeRoute,
      input: { method: string; path: string; headers: Headers; body?: unknown },
    ): Promise<Response>
    socketRoute(input: {
      binding: string
      roomId: string
      generation: number
    }): Promise<SocketRouteDecision>
  }
  /** Este nó aceita salas e admissões novas (falso drenando ou sem registro estável). */
  accepting?: () => boolean
  /** As operações entre os nós (retomada pedida, aviso de fim, drenagem e situação do nó). */
  internal?: {
    recover(roomId: string, generation: number): Promise<unknown>
    shutdown(roomId: string): Promise<void>
    /** Tira a pessoa da sala aberta neste processo (o aviso da expulsão vindo de outro nó). */
    remove?(roomId: string, profileId: string): Promise<void>
    /** Reconfere na hora quem o aviso cita, na sala aberta neste processo (aviso de outro nó, 5.5c). */
    recheck?(roomId: string, notice: ProfileRevocation): Promise<void>
    /** MP-25: a sala aberta neste processo confere já a publicação dela (aviso de outro nó). */
    checkPublication?(roomId: string): Promise<void>
    drain(nodeId: string): Promise<unknown>
    status(): Promise<unknown>
    /** MP-54: as métricas deste processo, no texto do Prometheus. */
    metrics?(): string
  }
  /** MP-54: os bytes do jogo da sala entregues (a saída que o provedor cobra). */
  onArtifactSent?: (bytes: number) => void
  internalToken: string | undefined
  /**
   * Aviso imediato (5.5c): o Members e o Auth avisam por `PROFILE_REVOCATION_PATH`, com o token
   * próprio do aviso (nunca o interno entre os nós). Sem token ou sem serviço, a rota não existe.
   */
  revocations?: {
    token: string | undefined
    service: { notify(notice: ProfileRevocation): Promise<{ rooms: number }> }
    /**
     * MP-25: a publicação retirada (o Hub avisa por `PUBLICATION_WITHDRAWAL_PATH`, com o mesmo token
     * do aviso). Sem ele, a rota não existe.
     */
    publications?: { notify(notice: PublicationWithdrawal): Promise<{ rooms: number }> }
  }
  /**
   * Exclusão (MP-55): o Members pede por `SUBJECT_PURGE_PATH` com o MESMO token do aviso imediato
   * (quem o tem já é quem apaga contas). Sem token ou sem serviço, a rota não existe.
   */
  purge?: { purge(command: SubjectPurgeCommand): Promise<SubjectPurgeReceipt> }
  /** Orçamentos por conta e por sala (MP-55), por cima dos limites da borda. */
  budgets?: RequestBudgets
  /** Só testes: o prazo da leitura do corpo (padrão 5 s). */
  bodyDeadlineMs?: number
  ready: () => Promise<boolean>
  onError?: (error: unknown) => void
}

/**
 * HTTP das salas, independente de framework: o mesmo `fetch` é montado no roteador do servidor do
 * Colyseus (6.2). A identidade vem só da borda; o corpo escolhe a publicação ou a
 * sala, nunca quem pede.
 */
export function createHttpApi(deps: HttpApiDeps) {
  /**
   * A rota que só o dono atende: aqui (`null`) ou repassada ao nó dono, com a mesma identidade da
   * borda. Repasse de repasse não existe.
   */
  async function toOwner(
    request: Request,
    url: URL,
    roomId: string,
    body?: unknown,
  ): Promise<Response | null> {
    if (!deps.routing) return null
    const decision = await deps.routing.owner(roomId)
    if (!decision.ok) return json(decision.status, { error: { code: decision.code } })
    if (decision.owner === 'self') return null
    if (request.headers.get(FORWARDED_HEADER)) return json(503, UNAVAILABLE)
    return deps.routing.forward(decision.owner, {
      method: request.method,
      path: url.pathname,
      headers: request.headers,
      body,
    })
  }

  /**
   * Gasta a ficha da operação (conta e, quando há, sala). O pedido repassado por outro nó já gastou
   * a ficha lá: não conta duas vezes.
   */
  function spend(
    request: Request,
    operation: BudgetOperation,
    actor: MultiplayerActor,
    roomId?: string,
  ) {
    if (!deps.budgets || request.headers.get(FORWARDED_HEADER)) return
    if (
      !deps.budgets.take(operation, {
        account: actor.accountId,
        ...(roomId ? { room: roomId } : {}),
      })
    )
      throw new RoomRefusal('RATE_LIMITED')
  }

  /** A exclusão pedida pelo Members (MP-55): o token do aviso, corpo estrito, recibo. */
  async function purgeRoute(request: Request): Promise<Response> {
    const token = deps.revocations?.token
    if (!token || !deps.purge) return json(404, { error: { code: 'NOT_FOUND' } })
    const provided = request.headers.get(PROFILE_REVOCATION_TOKEN_HEADER)
    if (!provided || !safeEqual(provided, token) || request.headers.has('authorization'))
      return json(401, { error: { code: 'UNAUTHENTICATED' } })
    if (request.method !== 'POST') return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
    try {
      const body = await readBody(request, MAX_BODY_BYTES, deps.bodyDeadlineMs)
      if (!body) return json(422, { error: { code: 'RULES_INVALID' } })
      return json(200, await deps.purge.purge(body as SubjectPurgeCommand))
    } catch (error) {
      if (error instanceof RoomRefusal) return json(error.httpStatus, refusalBody(error))
      deps.onError?.(error)
      return json(503, UNAVAILABLE)
    }
  }

  /** O aviso imediato do Members e do Auth (5.5c): token próprio, corpo estrito. */
  async function revocationRoute(request: Request): Promise<Response> {
    const route = deps.revocations
    if (!route?.token) return json(404, { error: { code: 'NOT_FOUND' } })
    const provided = request.headers.get(PROFILE_REVOCATION_TOKEN_HEADER)
    if (!provided || !safeEqual(provided, route.token) || request.headers.has('authorization'))
      return json(401, { error: { code: 'UNAUTHENTICATED' } })
    if (request.method !== 'POST') return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
    try {
      const body = await readBody(request, MAX_BODY_BYTES, deps.bodyDeadlineMs)
      const notice = ProfileRevocationSchema.safeParse(body)
      if (!notice.success) return json(422, { error: { code: 'RULES_INVALID' } })
      return json(200, await route.service.notify(notice.data))
    } catch (error) {
      deps.onError?.(error)
      return json(503, UNAVAILABLE)
    }
  }

  /** O aviso de publicação retirada do Hub (MP-25): o token do aviso, corpo estrito. */
  async function withdrawalRoute(request: Request): Promise<Response> {
    const route = deps.revocations
    if (!route?.token || !route.publications) return json(404, { error: { code: 'NOT_FOUND' } })
    const provided = request.headers.get(PROFILE_REVOCATION_TOKEN_HEADER)
    if (!provided || !safeEqual(provided, route.token) || request.headers.has('authorization'))
      return json(401, { error: { code: 'UNAUTHENTICATED' } })
    if (request.method !== 'POST') return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
    try {
      const body = await readBody(request, MAX_BODY_BYTES, deps.bodyDeadlineMs)
      const notice = PublicationWithdrawalSchema.safeParse(body)
      if (!notice.success) return json(422, { error: { code: 'RULES_INVALID' } })
      return json(200, await route.publications.notify(notice.data))
    } catch (error) {
      deps.onError?.(error)
      return json(503, UNAVAILABLE)
    }
  }

  /** As rotas entre os nós e da borda: token interno obrigatório (sem token, nada). */
  async function internalRoute(request: Request, url: URL): Promise<Response> {
    try {
      if (!deps.internalToken) return json(503, UNAVAILABLE)
      assertInternalCaller(request.headers, deps.internalToken)
      if (url.pathname === '/internal/v1/node') {
        if (request.method !== 'GET') return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
        if (!deps.internal) return json(503, UNAVAILABLE)
        return json(200, await deps.internal.status())
      }
      if (url.pathname === '/internal/v1/metrics') {
        if (request.method !== 'GET') return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
        if (!deps.internal?.metrics) return json(503, UNAVAILABLE)
        return new Response(deps.internal.metrics(), {
          status: 200,
          headers: {
            'cache-control': 'private, no-store',
            'content-type': 'text/plain; version=0.0.4; charset=utf-8',
          },
        })
      }
      if (request.method !== 'POST') return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
      const body = await readBody(request, MAX_BODY_BYTES, deps.bodyDeadlineMs)
      if (!body) throw new RoomRefusal('RULES_INVALID')
      if (url.pathname === '/internal/v1/socket-route') {
        if (!deps.routing) return json(200, { self: true })
        const { binding, roomId, generation } = body
        if (
          typeof binding !== 'string' ||
          typeof roomId !== 'string' ||
          typeof generation !== 'number' ||
          !Number.isSafeInteger(generation)
        )
          throw new RoomRefusal('RULES_INVALID')
        const decision = await deps.routing.socketRoute({ binding, roomId, generation })
        if (!decision.ok)
          return json(decision.status, {
            error: { code: decision.code, reason: decision.reason },
          })
        return json(
          200,
          decision.route === 'self'
            ? { self: true }
            : { route: { node: decision.route.node, address: decision.route.address } },
        )
      }
      if (url.pathname === '/internal/v1/drain') {
        if (!deps.internal || typeof body.nodeId !== 'string')
          throw new RoomRefusal('RULES_INVALID')
        return json(200, await deps.internal.drain(body.nodeId))
      }
      const match = INTERNAL_ROOM_ROUTE.exec(url.pathname)
      const roomId = match?.[1]
      const operation = match?.[2]
      if (!roomId || !operation || !deps.internal)
        return json(404, { error: { code: 'NOT_FOUND' } })
      if (operation === 'shutdown') {
        await deps.internal.shutdown(roomId)
        return json(200, { ok: true })
      }
      if (operation === 'publication-check') {
        if (!deps.internal.checkPublication) throw new RoomRefusal('RULES_INVALID')
        await deps.internal.checkPublication(roomId)
        return json(200, { ok: true })
      }
      if (operation === 'recheck') {
        const notice = ProfileRevocationSchema.safeParse(body)
        if (!deps.internal.recheck || !notice.success) throw new RoomRefusal('RULES_INVALID')
        await deps.internal.recheck(roomId, notice.data)
        return json(200, { ok: true })
      }
      if (operation === 'remove') {
        if (
          !deps.internal.remove ||
          typeof body.profileId !== 'string' ||
          !UUID.test(body.profileId)
        )
          throw new RoomRefusal('RULES_INVALID')
        await deps.internal.remove(roomId, body.profileId)
        return json(200, { ok: true })
      }
      if (typeof body.generation !== 'number' || !Number.isSafeInteger(body.generation))
        throw new RoomRefusal('RULES_INVALID')
      return json(200, await deps.internal.recover(roomId, body.generation))
    } catch (error) {
      if (error instanceof RoomRefusal)
        return json(error.httpStatus, { error: { code: error.code } })
      if (error instanceof HttpAuthError)
        return json(error.status, { error: { code: 'UNAUTHENTICATED' } })
      deps.onError?.(error)
      return json(503, UNAVAILABLE)
    }
  }

  /** Convites e pedidos: o método de cada rota é fixo; a identidade é só a da borda. */
  async function invitationRoute(request: Request, url: URL): Promise<Response> {
    try {
      assertInternalCaller(request.headers, deps.internalToken)
      const actor = actorFromGateway(request.headers)
      const service = deps.invitations
      if (!service) throw new RoomRefusal('SERVICE_UNAVAILABLE')
      const child = GUARDIAN_CHILD_ROUTE.exec(url.pathname)
      if (child) {
        if (request.method !== 'GET') return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
        const [, profileId, kind] = child as unknown as [string, string, string]
        return json(
          200,
          kind === 'admissions'
            ? await service.guardianPending(actor, profileId)
            : await service.trustedLinks(actor, profileId),
        )
      }
      const guardianDecision = GUARDIAN_DECIDE_ROUTE.exec(url.pathname)
      if (guardianDecision) {
        const [, requestId, verdict] = guardianDecision as unknown as [string, string, string]
        // Só os dois verbos exatos: qualquer outra grafia não decide nada.
        if (verdict !== 'approve' && verdict !== 'deny')
          return json(404, { error: { code: 'NOT_FOUND' } })
        if (request.method !== 'POST') return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
        spend(request, 'room.moderate', actor)
        const body = GuardianAdmissionDecisionSchema.safeParse(
          await readBody(request, MAX_BODY_BYTES, deps.bodyDeadlineMs),
        )
        if (!body.success) throw new RoomRefusal('RULES_INVALID')
        return json(200, await service.guardianDecide(actor, requestId, verdict, body.data))
      }
      const untrust = GUARDIAN_UNTRUST_ROUTE.exec(url.pathname)
      if (untrust) {
        if (request.method !== 'POST') return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
        spend(request, 'room.moderate', actor)
        return json(200, await service.untrust(actor, untrust[1] as string))
      }
      const reported = REPORT_ROUTE.exec(url.pathname)
      if (reported) {
        if (request.method !== 'POST') return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
        spend(request, 'room.report', actor, reported[1])
        const body = await readBody(request, MAX_BODY_BYTES, deps.bodyDeadlineMs)
        const report = RoomReportSchema.safeParse(body)
        if (!report.success) throw new RoomRefusal('RULES_INVALID')
        return json(201, await service.report(actor, reported[1] as string, report.data.reason))
      }
      const seated = PARTICIPANTS_ROUTE.exec(url.pathname)
      if (seated) {
        if (request.method !== 'GET') return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
        return json(200, await service.participants(actor, seated[1] as string))
      }
      const kick = KICK_ROUTE.exec(url.pathname)
      if (kick) {
        if (request.method !== 'POST') return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
        const [, roomId, profileId] = kick as unknown as [string, string, string]
        spend(request, 'room.moderate', actor, roomId)
        const result = await service.kick(actor, roomId, profileId)
        // A sala aberta desconecta a pessoa (aqui ou no nó dono); o banco já a tirou e bloqueou.
        // A expulsão já está gravada: falha ao achar o dono não vira erro (a vigia do lugar a tira).
        const owner = deps.routing ? await deps.routing.owner(roomId).catch(() => null) : null
        await deps
          .onParticipantRemoved?.(
            roomId.toLowerCase(),
            profileId.toLowerCase(),
            owner?.ok ? owner.owner : 'self',
          )
          .catch(() => undefined)
        return json(200, result)
      }
      const cancelled = ADMISSION_CANCEL_ROUTE.exec(url.pathname)
      if (cancelled) {
        if (request.method !== 'POST') return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
        spend(request, 'room.moderate', actor)
        return json(200, await service.cancel(actor, cancelled[1] as string))
      }
      const roster = ROSTER_ROUTE.exec(url.pathname)
      if (roster) {
        if (request.method !== 'GET') return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
        return json(200, await service.roster(actor, roster[1] as string))
      }
      const outcome = OUTCOME_ROUTE.exec(url.pathname)
      if (outcome) {
        if (request.method !== 'GET') return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
        return json(200, await service.outcome(actor, outcome[1] as string))
      }
      const admission = ADMISSION_ROUTE.exec(url.pathname)
      if (admission) {
        if (request.method !== 'GET') return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
        return json(200, await service.status(actor, admission[1] as string))
      }
      const room = INVITE_ROOM_ROUTE.exec(url.pathname)
      if (room) {
        const [, roomId, kind, requestId, verdict] = room as unknown as [
          string,
          string,
          string,
          string | undefined,
          'approve' | 'deny' | undefined,
        ]
        if (kind === 'admissions' && !requestId) {
          if (request.method !== 'GET') return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
          return json(200, await service.pending(actor, roomId))
        }
        if (request.method !== 'POST') return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
        spend(request, kind === 'invitations' ? 'invitation.issue' : 'room.moderate', actor, roomId)
        if (kind === 'invitations' && !requestId)
          return json(201, await service.issue(actor, roomId))
        // Só os dois verbos exatos: qualquer outra grafia não decide nada.
        if (kind === 'admissions' && requestId && (verdict === 'approve' || verdict === 'deny'))
          return json(200, await service.decide(actor, roomId, requestId, verdict))
        return json(404, { error: { code: 'NOT_FOUND' } })
      }
      if (request.method !== 'POST') return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
      const body = await readBody(request, MAX_BODY_BYTES, deps.bodyDeadlineMs)
      if (!body) throw new RoomRefusal('RULES_INVALID')
      const operation = INVITE_ROUTE.exec(url.pathname)?.[1]
      spend(request, 'invitation.code', actor)
      if (operation === 'resolve') return json(200, await service.resolve(body.code))
      return json(201, await service.request(actor, body.code))
    } catch (error) {
      if (error instanceof RoomRefusal) return refusalResponse(error)
      if (error instanceof HttpAuthError)
        return json(error.status, {
          error: { code: error.status === 401 ? 'UNAUTHENTICATED' : 'FORBIDDEN' },
        })
      // MP-55: a lápide recusou no banco (fora de uma transação de sala).
      if (isSubjectPurgedError(error)) return json(403, { error: { code: 'SPACE_FORBIDDEN' } })
      deps.onError?.(error)
      return json(503, UNAVAILABLE)
    }
  }

  return async function handle(request: Request): Promise<Response> {
    const url = new URL(request.url)
    if (request.method === 'GET' && url.pathname === '/healthz') return json(200, { ok: true })
    if (request.method === 'GET' && url.pathname === '/readyz')
      return (await deps.ready().catch(() => false))
        ? json(200, { ok: true })
        : json(503, { ok: false })
    if (url.pathname === PROFILE_REVOCATION_PATH) return revocationRoute(request)
    if (url.pathname === PUBLICATION_WITHDRAWAL_PATH) return withdrawalRoute(request)
    if (url.pathname === SUBJECT_PURGE_PATH) return purgeRoute(request)
    if (url.pathname.startsWith('/internal/')) return internalRoute(request, url)
    const invite =
      INVITE_ROOM_ROUTE.exec(url.pathname) ??
      PARTICIPANTS_ROUTE.exec(url.pathname) ??
      INVITE_ROUTE.exec(url.pathname) ??
      ADMISSION_ROUTE.exec(url.pathname) ??
      ADMISSION_CANCEL_ROUTE.exec(url.pathname) ??
      ROSTER_ROUTE.exec(url.pathname) ??
      OUTCOME_ROUTE.exec(url.pathname) ??
      KICK_ROUTE.exec(url.pathname) ??
      REPORT_ROUTE.exec(url.pathname) ??
      GUARDIAN_CHILD_ROUTE.exec(url.pathname) ??
      GUARDIAN_DECIDE_ROUTE.exec(url.pathname) ??
      GUARDIAN_UNTRUST_ROUTE.exec(url.pathname)
    if (invite) return invitationRoute(request, url)
    const roomRoute = ROOM_ROUTE.exec(url.pathname)
    const isCreate = url.pathname === '/v1/rooms'
    if (!isCreate && !roomRoute) return json(404, { error: { code: 'NOT_FOUND' } })
    const action = roomRoute?.[2]
    if (request.method !== (action === 'artifact' ? 'GET' : 'POST'))
      return json(405, { error: { code: 'METHOD_NOT_ALLOWED' } })
    try {
      assertInternalCaller(request.headers, deps.internalToken)
      const actor = actorFromGateway(request.headers)
      if (action === 'artifact') {
        if (!deps.artifact || !roomRoute?.[1]) throw new RoomRefusal('SERVICE_UNAVAILABLE')
        const routed = await toOwner(request, url, roomRoute[1])
        if (routed) return routed
        const text = JSON.stringify(await deps.artifact(actor, roomRoute[1]))
        deps.onArtifactSent?.(Buffer.byteLength(text))
        return new Response(text, { status: 200, headers: PRIVATE })
      }
      const body = await readBody(
        request,
        isCreate ? MAX_CREATE_BODY_BYTES : MAX_BODY_BYTES,
        deps.bodyDeadlineMs,
      )
      if (!body) throw new RoomRefusal('RULES_INVALID')
      if (isCreate) {
        // Drenando, ou sem o registro estável, o nó não abre sala nova (a sala nasce aqui).
        if (deps.accepting && !deps.accepting()) throw new RoomRefusal('SERVICE_UNAVAILABLE')
        spend(request, 'room.create', actor)
        // O sinal do pedido: a borda que desiste (prazo de 10 s) cancela a leitura da cópia e a
        // transação antes do commit, e a sala não fica órfã.
        const created = await deps.rooms.create(
          actor,
          {
            origin: body.origin,
            idempotencyKey: request.headers.get('idempotency-key') ?? '',
          },
          { signal: request.signal },
        )
        return json(201, { room: created })
      }
      const [, roomId] = roomRoute as RegExpExecArray
      const input = { roomId: roomId as string, generation: body.generation as number }
      spend(request, action === 'close' ? 'room.moderate' : 'room.seat', actor, input.roomId)
      if (action === 'seats') return json(201, { seat: await deps.rooms.reserveSeat(actor, input) })
      if (action === 'connect') {
        if (!deps.connect) throw new RoomRefusal('SERVICE_UNAVAILABLE')
        // Só o processo dono troca a reserva pelo bilhete: outro nó repassa (6.6).
        const routed = await toOwner(request, url, input.roomId, body)
        if (routed) return routed
        if (deps.accepting && !deps.accepting()) throw new RoomRefusal('SERVICE_UNAVAILABLE')
        const admission = await deps.connect(actor, {
          ...input,
          reservationId: body.reservationId as string,
        })
        return json(201, { seat: admission.seat, upgradeTicket: admission.upgradeTicket })
      }
      // O dono é conferido antes de fechar: depois, o banco já não diz quem tinha a sala aberta.
      const owner = deps.routing ? await deps.routing.owner(input.roomId) : null
      const closed = await deps.rooms.close(actor, input)
      await deps
        .onRoomClosed?.(input.roomId, owner?.ok ? owner.owner : 'self')
        .catch(() => undefined)
      return json(200, closed)
    } catch (error) {
      // O mapa do Mundo 3D ainda em preparo: nada foi criado; a tela repete a MESMA criação.
      if (error instanceof RoomOriginPreparing)
        return json(202, { preparing: { retryAfterMs: error.retryAfterMs } })
      if (error instanceof RoomRefusal) return refusalResponse(error)
      if (error instanceof HttpAuthError)
        return json(error.status, {
          error: { code: error.status === 401 ? 'UNAUTHENTICATED' : 'FORBIDDEN' },
        })
      if (isSubjectPurgedError(error)) return json(403, { error: { code: 'SPACE_FORBIDDEN' } })
      deps.onError?.(error)
      return json(503, { error: { code: 'SERVICE_UNAVAILABLE' } })
    }
  }
}
