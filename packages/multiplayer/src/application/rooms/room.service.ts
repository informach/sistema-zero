import { createHash, randomUUID } from 'node:crypto'
import { isTeamRole } from '@sistemazero/core/identity'
import { MULTIPLAYER_LIMITS_V1 } from '@sistemazero/core/multiplayer'
import type { RoomCloseReason } from '@sistemazero/core/multiplayer/room-close-reasons'
import { type RoomOrigin, roomOriginAuthor } from '@sistemazero/core/multiplayer/room-origin'
import { and, asc, eq, inArray, lte, ne, sql } from 'drizzle-orm'
import { z } from 'zod'
import { actorDisplayLabel, type MultiplayerActor, seatSessionOf } from '../../domain/actor'
import type { HostingPolicy } from '../../domain/ports/hosting-policy.port'
import type {
  ResolvedRoomOrigin,
  RoomOriginResolver,
} from '../../domain/ports/room-origin-resolver.port'
import { RoomOriginPreparing, RoomRefusal } from '../../domain/room-refusal'
import { EventRepository } from '../../infrastructure/persistence/drizzle/event.repository'
import { IdempotencyRepository } from '../../infrastructure/persistence/drizzle/idempotency.repository'
import { RoomRepository } from '../../infrastructure/persistence/drizzle/room.repository'
import {
  roomOpenerOf,
  roomOriginColumns,
  roomOriginOf,
  roomSchoolOf,
} from '../../infrastructure/persistence/drizzle/room-origin'
import {
  admissionRequests,
  hostRoomLeases,
  roomBlocks,
  roomParticipants,
  rooms,
} from '../../infrastructure/persistence/drizzle/schema'
import { SeatRepository } from '../../infrastructure/persistence/drizzle/seat.repository'
import { SlotRepository } from '../../infrastructure/persistence/drizzle/slot.repository'
import {
  type MultiplayerDatabase,
  type RoomTransaction,
  roomAuthorScope,
  withCurrentRoomScope,
  withRoomTransaction,
} from '../../infrastructure/persistence/drizzle/transaction'
import { correlationId } from '../observability/request-context'
import type { CapacityNode, CapacityPolicy } from '../operations/capacity-policy'
import { closeLockedRoom } from './close-room'
import { RoomOriginRequestSchema } from './room-origin-request'

type Room = typeof rooms.$inferSelect

export interface CreatedRoom {
  roomId: string
  generation: number
  authorSlot: number
  revision: string
  status: Room['status']
  reservedUntil: string
}
export interface SeatGrant {
  playerSlot: number
  reservationId: string
  expiresAt: string
  /** A geração da sala agora: depois de uma retomada, a pessoa com lugar segue com esta. */
  generation: number
}

const uuid = z.uuid()
const CreateRoomInputSchema = z.strictObject({
  origin: RoomOriginRequestSchema,
  idempotencyKey: z.string().regex(/^[A-Za-z0-9_-]{16,128}$/),
})
const SeatInputSchema = z.strictObject({
  roomId: uuid,
  generation: z.number().int().min(1).max(4294967295),
})
/** A origem chega crua da borda e só ganha forma depois da conferência. */
export interface CreateRoomInput {
  origin: unknown
  idempotencyKey: string
}
export type SeatInput = z.input<typeof SeatInputSchema>

const CREATE_OPERATION = 'room.create'
/** A resposta da criação fica reproduzível por um dia para o mesmo pedido. */
const IDEMPOTENCY_TTL_MS = 24 * 60 * 60 * 1000
/** Sem processo dono, uma sala só reservada se encerra sozinha e devolve o slot do autor. */
const ROOM_RESERVATION_MS = MULTIPLAYER_LIMITS_V1.seatReservationMs
const OPEN_FOR_SEATS = new Set<Room['status']>(['reserved', 'lobby', 'running'])

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex')
const refuse = (code: ConstructorParameters<typeof RoomRefusal>[0]): never => {
  throw new RoomRefusal(code)
}

/**
 * O lugar ainda é da pessoa: quem joga (`connected`), a reserva no prazo e a volta no prazo. A
 * regra é a de `SeatRepository.expireLapsed`, que só grava `left` na próxima reserva da sala.
 */
function seatStillHeld(
  seat: {
    status: (typeof roomParticipants.$inferSelect)['status']
    reservationUntil: Date | null
    reconnectUntil: Date | null
  },
  now: Date,
): boolean {
  if (seat.status === 'connected') return true
  if (seat.status === 'reserved')
    return seat.reservationUntil !== null && seat.reservationUntil > now
  if (seat.status === 'reconnecting')
    return seat.reconnectUntil !== null && seat.reconnectUntil > now
  return false
}

/** Pedido de entrada aprovado por quem hospeda (5.3), desta pessoa nesta sala. */
async function admittedIn(
  db: Pick<MultiplayerDatabase, 'select'>,
  roomId: string,
  profileId: string,
): Promise<boolean> {
  const [row] = await db
    .select({ id: admissionRequests.id })
    .from(admissionRequests)
    .where(
      and(
        eq(admissionRequests.roomId, roomId),
        eq(admissionRequests.profileId, profileId),
        eq(admissionRequests.status, 'approved'),
      ),
    )
    .limit(1)
  return Boolean(row)
}

/** Expulso desta sala por quem hospeda (5.3c). */
async function blockedIn(
  db: Pick<MultiplayerDatabase, 'select'>,
  roomId: string,
  profileId: string,
): Promise<boolean> {
  const [row] = await db
    .select({ profileId: roomBlocks.profileId })
    .from(roomBlocks)
    .where(and(eq(roomBlocks.roomId, roomId), eq(roomBlocks.profileId, profileId)))
    .limit(1)
  return Boolean(row)
}

/** O prazo guardado da sala passou (a reconferência não o renovou a tempo). */
function rightsLapsed(accessEnd: Date | null, now: Date): boolean {
  return accessEnd !== null && accessEnd.getTime() <= now.getTime()
}

/**
 * O que identifica o pedido para a idempotência: a origem pedida, sem os endereços assinados (no
 * projeto salvo) nem as capacidades do pin (na publicação: a repetição traz endereços novos).
 */
function originRequestKey(origin: z.infer<typeof RoomOriginRequestSchema>): unknown[] {
  if (origin.kind === 'saved-project')
    return [origin.kind, origin.projectId, origin.revision, origin.audience]
  if (origin.kind === 'school-lesson-draft')
    return [origin.kind, origin.lessonId, origin.blockId, origin.revision]
  return [origin.kind, origin.publicationId, origin.revision]
}

/** O desfecho de uma criação, para as métricas e os rastros (MP-54). */
export interface RoomCreateObservation {
  outcome: 'created' | 'refused' | 'failed' | 'preparing'
  durationMs: number
  code?: RoomRefusal['code']
  capacityCause?: RoomRefusal['capacityCause']
  /** O consumo da capacidade global na hora da decisão (só quando a capacidade decidiu). */
  utilization?: number
  roomId?: string
}

/**
 * As salas que ocupam capacidade (MP-54): todas as abertas, menos a reservada cujo prazo venceu
 * sem processo dono (ela fecha na varredura e não chega a abrir kernel).
 */
export function capacityOpenRooms(now: Date) {
  return sql`(${rooms.status} in ('lobby','running','recovering','draining') or (${rooms.status} = 'reserved' and ${rooms.leaseUntil} > ${now.toISOString()}::timestamptz))`
}

/**
 * Reserva atômica de sala e de lugar (MP-17). Três salas por perfil autor, uma sala por
 * anfitrião e quatro lugares por sala, com reservas e reconexões contando entre os quatro. Os
 * limites moram no banco (slots, índices únicos e locks); este serviço só os ordena numa
 * transação. Quem pode, decide a `HostingPolicy`.
 */
export class RoomService {
  constructor(
    private readonly deps: {
      db: MultiplayerDatabase
      policy: HostingPolicy
      origins: RoomOriginResolver
      clock: () => Date
      processId: string
      /**
       * MP-54: a admissão por capacidade global. A contagem é feita no banco, na transação da
       * criação, sob a trava `mp.capacity`; o nó diz o próprio estado (drenando, lugares do pool,
       * memória do contêiner).
       */
      capacity: { policy: CapacityPolicy; node: () => CapacityNode }
      /** MP-54: cada criação termina aqui (métricas, rastro, registro da recusa). */
      observe?: (observation: RoomCreateObservation) => void
      monotonic?: () => number
    },
  ) {}

  /**
   * Cria a sala. O `signal` é o de quem pediu (a borda): cancelado antes do fim da transação, nada
   * fica (a transação volta) e a reserva da origem é solta. Cancelado depois do commit, a repetição
   * com a mesma chave devolve a mesma sala.
   */
  async create(
    actor: MultiplayerActor,
    raw: CreateRoomInput,
    options: { readonly signal?: AbortSignal } = {},
  ): Promise<CreatedRoom> {
    const monotonic = this.deps.monotonic ?? (() => performance.now())
    const startedAt = monotonic()
    let utilization: number | undefined
    try {
      const created = await this.createChecked(actor, raw, options, (value) => {
        utilization = value
      })
      this.deps.observe?.({
        outcome: 'created',
        durationMs: monotonic() - startedAt,
        roomId: created.roomId,
        ...(utilization === undefined ? {} : { utilization }),
      })
      return created
    } catch (error) {
      this.deps.observe?.({
        outcome:
          error instanceof RoomRefusal
            ? 'refused'
            : error instanceof RoomOriginPreparing
              ? 'preparing'
              : 'failed',
        durationMs: monotonic() - startedAt,
        ...(error instanceof RoomRefusal ? { code: error.code } : {}),
        ...(error instanceof RoomRefusal && error.capacityCause
          ? { capacityCause: error.capacityCause }
          : {}),
        ...(utilization === undefined ? {} : { utilization }),
      })
      throw error
    }
  }

  private async createChecked(
    actor: MultiplayerActor,
    raw: CreateRoomInput,
    options: { readonly signal?: AbortSignal },
    measured: (utilization: number) => void,
  ): Promise<CreatedRoom> {
    const parsed = CreateRoomInputSchema.safeParse(raw)
    if (!parsed.success) return refuse('RULES_INVALID')
    const input = parsed.data
    const now = this.deps.clock()
    const { signal } = options
    const resolution = await this.deps.origins.resolve({
      actor,
      origin: input.origin,
      now,
      ...(signal ? { signal } : {}),
    })
    if (!resolution.ok) {
      if (resolution.retryAfterMs !== undefined)
        throw new RoomOriginPreparing(resolution.retryAfterMs)
      throw new RoomRefusal(
        resolution.reason,
        undefined,
        resolution.hint === undefined ? {} : { hint: resolution.hint },
      )
    }
    const { hold } = resolution.room
    try {
      const created = await this.createResolved(
        actor,
        input,
        resolution.room,
        now,
        signal,
        measured,
      )
      // A sala nasceu (ou já existia, na repetição): as regras dela ficam no processo.
      hold?.commit(this.deps.clock())
      return created
    } finally {
      hold?.release()
    }
  }

  private async createResolved(
    actor: MultiplayerActor,
    input: z.infer<typeof CreateRoomInputSchema>,
    resolved: ResolvedRoomOrigin,
    now: Date,
    signal: AbortSignal | undefined,
    measured: (utilization: number) => void,
  ): Promise<CreatedRoom> {
    const { origin, manifest, ownershipReceiptHash } = resolved
    // Só a revisão presa abre sala: pedido de outra revisão não escolhe o que o servidor roda. O
    // lease do pin (MP-27) só existe na publicação.
    if (
      input.origin.kind === 'publication' &&
      (origin.kind !== 'publication' || input.origin.revision !== origin.binding.revision)
    )
      return refuse('PROTOCOL_MISMATCH')
    if (resolved.artifactLease && origin.kind !== 'publication') return refuse('PROTOCOL_MISMATCH')
    // Projeto salvo: a origem é a cópia que a fonte conferiu contra os bytes (o hash do recibo). A
    // revisão é a que o Members indicou ao BFF: nem o recibo nem o manifesto selados a carregam,
    // então o serviço não a prova sozinho (ponto em aberto no recibo da 6.4).
    if (
      input.origin.kind === 'saved-project' &&
      (origin.kind !== 'saved-project' ||
        origin.projectId !== input.origin.projectId ||
        origin.sourceHash !== input.origin.receipt.jsonSha256 ||
        origin.revision !== input.origin.revision)
    )
      return refuse('PROTOCOL_MISMATCH')
    // Rascunho da aula da escola: a aula, o bloco e a revisão são os do pedido (o BFF os leu do
    // Members); o perfil e a escola, os da sessão do crachá (a fonte já os conferiu).
    if (
      input.origin.kind === 'school-lesson-draft' &&
      (origin.kind !== 'school-lesson-draft' ||
        origin.lessonId !== input.origin.lessonId.toLowerCase() ||
        origin.blockId !== input.origin.blockId.toLowerCase() ||
        origin.revision !== input.origin.revision ||
        origin.profileId !== actor.subjectId.toLowerCase() ||
        origin.institutionId !== actor.school?.institutionId)
    )
      return refuse('PROTOCOL_MISMATCH')
    const decision = await this.deps.policy.authorizeRoom({
      actor,
      origin,
      language: manifest.engine.language,
      ...(resolved.extensions ? { extensions: resolved.extensions } : {}),
      now,
      ...(resolved.schoolStanding ? { schoolStanding: resolved.schoolStanding } : {}),
    })
    if (!decision.allowed) return refuse(decision.reason)
    // Só o rascunho da aula abre a sala da turma, e ele só abre a sala da turma da mesma escola.
    if (
      (origin.kind === 'school-lesson-draft') !== Boolean(decision.school) ||
      (origin.kind === 'school-lesson-draft' &&
        (decision.school?.institutionId !== origin.institutionId ||
          decision.school?.classId !== origin.classId))
    )
      return refuse('HOSTING_UNAVAILABLE')
    const author = roomOriginAuthor(origin)

    const keyHash = sha256(input.idempotencyKey)
    const payloadHash = sha256(
      JSON.stringify([CREATE_OPERATION, ...originRequestKey(input.origin)]),
    )
    const host = actor.subjectId.toLowerCase()
    // Quem pediu já desistiu (a borda respondeu 504 ou o navegador cancelou): nenhuma vaga é presa.
    if (signal?.aborted) return refuse('SERVICE_UNAVAILABLE')
    // A vaga de anfitrião presa numa sala vencida de OUTRO autor sai antes, na transação do autor
    // dela: os locks de dois autores nunca são tomados juntos, então não há ordem a quebrar.
    const blocking = await this.hostAbandonedRoom(host, author, now)
    if (blocking) await this.closeIfAbandoned(blocking)
    // Leitura sem lock só para conhecer os anfitriões das salas abandonadas do autor; dentro da
    // transação tudo é conferido de novo sob os locks.
    const abandoned = await this.abandonedRooms(author, now)
    const hosts = [host, ...abandoned.map((room) => room.hostProfileId)]
    return withRoomTransaction(
      this.deps.db,
      {
        authorAudience: author.audience,
        authorProfileId: author.profileId,
        hostProfileIds: [...new Set(hosts)].slice(0, 4),
      },
      async (context) => {
        const idempotency = new IdempotencyRepository(context)
        const previous = await idempotency.lookup({
          actorId: host,
          operation: CREATE_OPERATION,
          keyHash,
          payloadHash,
          now,
        })
        // Mesma chave com outro pedido: 422, como o pedido que não atende ao contrato.
        if (previous.kind === 'conflict') return refuse('RULES_INVALID')
        if (previous.kind === 'replay') {
          const room = await context.lockRoom(previous.roomId)
          if (!room) throw new Error('A sala da resposta idempotente não está no escopo do autor.')
          return createdView(room)
        }
        await this.closeAbandoned(context, now)
        const [lease] = await context.db
          .select()
          .from(hostRoomLeases)
          .where(eq(hostRoomLeases.hostProfileId, host))
          .for('update')
        if (lease) return refuse('HOST_ROOM_LIMIT')
        const slots = new SlotRepository(context)
        const slot = await slots.available()
        if (!slot) return refuse('AUTHOR_ROOM_LIMIT')
        // MP-54: a capacidade global é a última conferência antes de gravar, sob a trava própria
        // (sempre DEPOIS das do autor e dos anfitriões: a ordem nunca se inverte). A contagem é a
        // exata deste instante; a recusa não mexe em nenhuma sala aberta.
        await context.db.execute(
          sql`select pg_advisory_xact_lock(hashtextextended('mp.capacity',0))`,
        )
        const [load] = await context.db
          .select({
            global: sql<number>`count(*)::int`,
            node: sql<number>`(count(*) filter (where ${rooms.processId} = ${this.deps.processId}))::int`,
          })
          .from(rooms)
          .where(capacityOpenRooms(now))
        const admission = this.deps.capacity.policy.admit(this.deps.capacity.node(), {
          globalOpenRooms: load?.global ?? 0,
          nodeOpenRooms: load?.node ?? 0,
        })
        measured(admission.utilization)
        if (!admission.admitted)
          throw new RoomRefusal('CAPACITY_REACHED', undefined, { capacityCause: admission.cause })
        const reservedUntil = new Date(now.getTime() + ROOM_RESERVATION_MS)
        const room = await new RoomRepository(context).insert({
          id: randomUUID(),
          ...roomOriginColumns(origin, ownershipReceiptHash),
          // MP-48: o nome do jogo, só para as telas (o Admin e o Família).
          ...(resolved.title ? { title: resolved.title } : {}),
          // MP-27: o pin da revisão no studio-runtime, gravado com a sala (renovado enquanto ela
          // está aberta e solto quando fecha, pelo `ArtifactLeaseService`).
          ...(resolved.artifactLease
            ? {
                artifactLeaseUrl: resolved.artifactLease.url,
                artifactLeaseUntil: resolved.artifactLease.leaseUntil,
              }
            : {}),
          authorAccountId: author.accountId,
          authorProfileId: author.profileId,
          authorSlot: slot.slot,
          audience: author.audience,
          hostProfileId: host,
          // MP-45: a sala do jogo de outro autor aberta por uma pessoa da família guarda quem a
          // abriu (da sessão, nunca do corpo). A equipe abrindo a sala do jogo de alguém (a prévia da
          // staging) segue como antes: a sala é da família do autor e responde pelo direito dele.
          ...(host === author.profileId.toLowerCase() || isTeamRole(actor.role)
            ? {}
            : { openerAccountId: actor.accountId.toLowerCase(), openerProfileId: host }),
          // Na escola, o apelido do crachá (a sessão do crachá não tem nome de exibição) e a turma
          // de agora do aluno: só entra quem é dela.
          hostLabel: decision.school?.label ?? actorDisplayLabel(actor),
          schoolInstitutionId: decision.school?.institutionId ?? null,
          schoolClassId: decision.school?.classId ?? null,
          status: 'reserved',
          generation: 1,
          processId: this.deps.processId,
          leaseUntil: reservedUntil,
          accessEnd: decision.accessEnd,
          rightsRecheckAt: decision.recheckAt,
          rightsEpoch: decision.rightsEpoch,
          policyVersion: decision.policyVersion,
          rulesHash: manifest.rulesHash,
          kernelHash: manifest.kernelHash,
          manifest,
          createdAt: now,
          updatedAt: now,
        })
        await slots.occupy({
          slot: slot.slot,
          roomId: room.id,
          generation: room.generation,
          hostProfileId: host,
          leaseUntil: reservedUntil,
        })
        await new EventRepository(context).append({
          id: randomUUID(),
          roomId: room.id,
          generation: room.generation,
          kind: 'room-reserved',
          actorProfileId: host,
          correlationId: correlationId(),
          createdAt: now,
        })
        await idempotency.complete({
          actorId: host,
          operation: CREATE_OPERATION,
          keyHash,
          payloadHash,
          roomId: room.id,
          responseStatus: 201,
          now,
          expiresAt: new Date(now.getTime() + IDEMPOTENCY_TTL_MS),
        })
        // A última conferência antes do commit: desistiu no meio, a transação volta inteira (sala,
        // slot do autor, vaga de anfitrião e a chave). Depois daqui, a mesma chave reaproveita.
        if (signal?.aborted) return refuse('SERVICE_UNAVAILABLE')
        return createdView(room)
      },
    )
  }

  async reserveSeat(actor: MultiplayerActor, raw: SeatInput): Promise<SeatGrant> {
    const parsed = SeatInputSchema.safeParse(raw)
    if (!parsed.success) return refuse('RULES_INVALID')
    const input = parsed.data
    const profileId = actor.subjectId.toLowerCase()
    // A sala no escopo de agora: quem volta enquanto a vez de anfitrião passa adiante não é
    // recusado como se a sala não existisse (`withCurrentRoomScope`); a troca que continua a cada
    // tentativa é passageira e a pessoa tenta de novo.
    const result = await withCurrentRoomScope(
      this.deps.db,
      input.roomId,
      async (context, room): Promise<SeatGrant> => {
        const now = this.deps.clock()
        const seats = new SeatRepository(context)
        if (room.generation !== input.generation) {
          // Depois de uma eleição (6.5/6.6), quem já tem lugar descobre a geração nova aqui: o
          // lugar e a época atravessam a retomada. Quem chega com geração velha sem lugar, não.
          await seats.expireLapsed(room.id, now)
          const held = (await seats.participants(room.id)).some(
            (p) => p.profileId === profileId && p.status !== 'left',
          )
          if (input.generation > room.generation || !held) return refuse('STALE_GENERATION')
          // A sala ainda está voltando em outro processo: passageiro, a pessoa tenta de novo.
          if (room.status === 'recovering') return refuse('SERVICE_UNAVAILABLE')
        }
        if (
          !OPEN_FOR_SEATS.has(room.status) ||
          (room.status === 'reserved' && room.leaseUntil <= now)
        )
          return refuse('STALE_GENERATION')
        // O direito de hospedar acabou no prazo guardado: ninguém novo entra até a sala fechar.
        if (rightsLapsed(room.accessEnd, now)) return refuse('HOSTING_UNAVAILABLE')
        // Expulso desta sala (5.3c): não volta, nem com convite novo.
        if (await blockedIn(context.db, room.id, profileId)) return refuse('SPACE_FORBIDDEN')
        const decision = await this.deps.policy.authorizeSeat({
          actor,
          room: {
            roomId: room.id,
            origin: roomOriginOf(room),
            hostProfileId: room.hostProfileId,
            opener: roomOpenerOf(room),
            school: roomSchoolOf(room),
          },
          admitted: await admittedIn(context.db, room.id, profileId),
          now,
        })
        if (!decision.allowed) return refuse(decision.reason)
        await seats.expireLapsed(room.id, now)
        const active = (await seats.participants(room.id)).filter((p) => p.status !== 'left')
        const reservationId = randomUUID()
        const reservationUntil = new Date(now.getTime() + MULTIPLAYER_LIMITS_V1.seatReservationMs)
        const mine = active.find((p) => p.profileId === profileId)
        // Sem anfitrião (5.5): ninguém novo entra; só volta quem hospedava (e pode receber a vez de
        // volta) e quem já joga ou caiu. Quem só reservou e nunca entrou no jogo conta como novo: a
        // sala recusaria a conexão dele. Aqui nem a reserva sai.
        if (
          room.hostlessSince !== null &&
          profileId !== room.hostProfileId &&
          (!mine || mine.status === 'reserved')
        )
          return refuse('INVITE_INVALID')
        if (mine) {
          // Reconexão e reenvio conservam lugar e época; só a reserva de conexão é renovada, e
          // quem já joga continua jogando.
          const row = await seats.refreshReservation({
            roomId: room.id,
            profileId,
            current: mine.status,
            reservationId,
            reservationUntil,
            session: seatSessionOf(actor),
          })
          return grantView(row.slot, reservationId, reservationUntil, room.generation)
        }
        if (active.length >= MULTIPLAYER_LIMITS_V1.playersPerRoom) return refuse('PLAYER_LIMIT')
        const taken = new Set(active.map((p) => p.slot))
        const slot = [1, 2, 3, 4].find((n) => !taken.has(n))
        if (slot === undefined) return refuse('PLAYER_LIMIT')
        await seats.occupy({
          roomId: room.id,
          profileId,
          slot,
          reservationId,
          reservationUntil,
          now,
          session: seatSessionOf(actor),
        })
        return grantView(slot, reservationId, reservationUntil, room.generation)
      },
    )
    if (result.kind === 'locked') return result.value
    return refuse(result.kind === 'moving' ? 'SERVICE_UNAVAILABLE' : 'INVITE_INVALID')
  }

  /**
   * A origem da sala para quem tem lugar nela (o jogo da sala: projeto e regras conferidos pelo
   * servidor). Sem lugar ativo, sala fechada ou sem direito pela `HostingPolicy`, nada sai.
   */
  async seatedOrigin(actor: MultiplayerActor, rawRoomId: string): Promise<RoomOrigin> {
    return (await this.seatedRoom(actor, rawRoomId)).origin
  }

  /**
   * MP-45: a origem e a geração da sala para quem tem lugar nela (a página de quem entra confere a
   * geração antes de pedir o ambiente Python do jogo da sala).
   */
  async seatedRoom(
    actor: MultiplayerActor,
    rawRoomId: string,
  ): Promise<{ origin: RoomOrigin; generation: number }> {
    const parsed = uuid.safeParse(rawRoomId)
    if (!parsed.success) return refuse('RULES_INVALID')
    const roomId = parsed.data.toLowerCase()
    const [room] = await this.deps.db.select().from(rooms).where(eq(rooms.id, roomId))
    if (!room) return refuse('INVITE_INVALID')
    const now = this.deps.clock()
    if (
      room.status === 'closed' ||
      room.status === 'draining' ||
      (room.status === 'reserved' && room.leaseUntil <= now)
    )
      return refuse('STALE_GENERATION')
    if (rightsLapsed(room.accessEnd, now)) return refuse('HOSTING_UNAVAILABLE')
    const [seat] = await this.deps.db
      .select({
        status: roomParticipants.status,
        reservationUntil: roomParticipants.reservationUntil,
        reconnectUntil: roomParticipants.reconnectUntil,
      })
      .from(roomParticipants)
      .where(
        and(
          eq(roomParticipants.roomId, roomId),
          eq(roomParticipants.profileId, actor.subjectId.toLowerCase()),
          ne(roomParticipants.status, 'left'),
        ),
      )
    // O mesmo prazo que `SeatRepository.expireLapsed` aplica (preguiçoso, só na próxima reserva):
    // reserva ou volta vencida já não é lugar, mesmo que a linha ainda não diga `left`.
    if (!seat || !seatStillHeld(seat, now)) return refuse('SPACE_FORBIDDEN')
    const origin = roomOriginOf(room)
    if (await blockedIn(this.deps.db, roomId, actor.subjectId.toLowerCase()))
      return refuse('SPACE_FORBIDDEN')
    const decision = await this.deps.policy.authorizeSeat({
      actor,
      room: {
        roomId,
        origin,
        hostProfileId: room.hostProfileId,
        opener: roomOpenerOf(room),
        school: roomSchoolOf(room),
      },
      admitted: await admittedIn(this.deps.db, roomId, actor.subjectId.toLowerCase()),
      now,
    })
    if (!decision.allowed) return refuse(decision.reason)
    return { origin, generation: room.generation }
  }

  /**
   * As origens das salas abertas deste processo (as regras e o projeto que ficam na memória): o
   * projeto salvo, o rascunho da aula da escola e a publicação (MP-27).
   */
  async openArtifactOrigins(): Promise<RoomOrigin[]> {
    const open = await this.deps.db
      .select()
      .from(rooms)
      .where(and(eq(rooms.processId, this.deps.processId), ne(rooms.status, 'closed')))
    return open.map(roomOriginOf)
  }

  /** Quem hospeda encerra a própria sala; o slot do autor e a vaga de anfitrião voltam juntos. */
  async close(actor: MultiplayerActor, raw: SeatInput): Promise<{ closed: true }> {
    const parsed = SeatInputSchema.safeParse(raw)
    if (!parsed.success) return refuse('RULES_INVALID')
    const input = parsed.data
    const known = await this.peek(input.roomId)
    if (!known) return refuse('INVITE_INVALID')
    if (known.hostProfileId !== actor.subjectId.toLowerCase()) return refuse('SPACE_FORBIDDEN')
    return withRoomTransaction(
      this.deps.db,
      roomAuthorScope(known, [known.hostProfileId]),
      async (context) => {
        const now = this.deps.clock()
        const room = await context.lockRoom(input.roomId)
        if (!room) return refuse('INVITE_INVALID')
        if (room.generation !== input.generation) return refuse('STALE_GENERATION')
        if (room.status === 'closed') return { closed: true as const }
        await this.closeLocked(context, room, 'host-closed', now)
        return { closed: true as const }
      },
    )
  }

  /**
   * Varredura das salas sem dono: a reservada cujo processo nunca chegou e a aberta cuja posse
   * venceu sem renovação (processo caído ou cercado). Com a retomada (6.5) ligada, a aberta volta
   * em outro processo ou fecha com motivo; sem ela, fecha e devolve slot e vaga. Uma sala que
   * falha não para as outras.
   */
  async sweepAbandoned(
    recover?: (roomId: string, generation: number) => Promise<{ status: 'restored' | 'closed' }>,
  ): Promise<{ closed: number; failed: number; recovered?: number }> {
    const now = this.deps.clock()
    const candidates = await this.deps.db
      .select({
        id: rooms.id,
        audience: rooms.audience,
        authorProfileId: rooms.authorProfileId,
        hostProfileId: rooms.hostProfileId,
        status: rooms.status,
        generation: rooms.generation,
      })
      .from(rooms)
      .where(
        and(
          inArray(rooms.status, ['reserved', 'lobby', 'running', 'recovering']),
          lte(rooms.leaseUntil, now),
        ),
      )
      .orderBy(asc(rooms.id))
      .limit(100)
    let closed = 0
    let failed = 0
    let recovered = 0
    for (const candidate of candidates) {
      try {
        // Com a retomada (6.5), a sala aberta sem dono volta em outro processo ou fecha com
        // motivo no prazo; a reservada que nunca abriu fecha como antes.
        if (recover && candidate.status !== 'reserved') {
          const result = await recover(candidate.id, candidate.generation)
          if (result.status === 'restored') recovered++
          else closed++
        } else if (await this.closeIfAbandoned(candidate)) closed++
      } catch (error) {
        // Outro candidato venceu a eleição (ou a sala voltou a ter dono): não é falha. Sala de
        // outro kernel (6.6) fica para um nó da mesma versão.
        if (
          error instanceof RoomRefusal &&
          (error.code === 'STALE_GENERATION' || error.code === 'PROTOCOL_MISMATCH')
        )
          continue
        failed++
      }
    }
    return recover ? { closed, failed, recovered } : { closed, failed }
  }

  private closeIfAbandoned(candidate: {
    id: string
    audience: 'kids' | 'adult'
    authorProfileId: string
    hostProfileId: string
  }): Promise<boolean> {
    return withRoomTransaction(
      this.deps.db,
      roomAuthorScope(candidate, [candidate.hostProfileId]),
      async (context) => {
        const room = await context.lockRoom(candidate.id)
        const at = this.deps.clock()
        if (!room || room.status === 'closed' || room.status === 'draining' || room.leaseUntil > at)
          return false
        await this.closeLocked(
          context,
          room,
          room.status === 'reserved' ? 'reservation-expired' : 'owner-lost',
          at,
        )
        return true
      },
    )
  }

  /** A sala vencida que prende a vaga deste anfitrião, se for de outro autor. */
  private async hostAbandonedRoom(
    host: string,
    author: { audience: 'kids' | 'adult'; profileId: string },
    now: Date,
  ) {
    const [room] = await this.deps.db
      .select({
        id: rooms.id,
        audience: rooms.audience,
        authorProfileId: rooms.authorProfileId,
        hostProfileId: rooms.hostProfileId,
      })
      .from(hostRoomLeases)
      .innerJoin(rooms, eq(rooms.id, hostRoomLeases.roomId))
      .where(
        and(
          eq(hostRoomLeases.hostProfileId, host),
          eq(rooms.status, 'reserved'),
          lte(rooms.leaseUntil, now),
        ),
      )
    // O mesmo autor TIPADO (MP-09): o mesmo UUID no outro público é outro autor.
    if (
      !room ||
      (room.authorProfileId === author.profileId.toLowerCase() && room.audience === author.audience)
    )
      return null
    return room
  }

  private async abandonedRooms(
    author: { audience: 'kids' | 'adult'; profileId: string },
    now: Date,
  ) {
    return this.deps.db
      .select({ id: rooms.id, hostProfileId: rooms.hostProfileId })
      .from(rooms)
      .where(
        and(
          eq(rooms.audience, author.audience),
          eq(rooms.authorProfileId, author.profileId.toLowerCase()),
          eq(rooms.status, 'reserved'),
          lte(rooms.leaseUntil, now),
        ),
      )
      .orderBy(asc(rooms.id))
      .limit(3)
  }

  private async closeAbandoned(context: RoomTransaction, now: Date) {
    const candidates = await context.db
      .select({ id: rooms.id, hostProfileId: rooms.hostProfileId })
      .from(rooms)
      .where(
        and(
          eq(rooms.audience, context.scope.authorAudience),
          eq(rooms.authorProfileId, context.scope.authorProfileId),
          eq(rooms.status, 'reserved'),
          lte(rooms.leaseUntil, now),
        ),
      )
      .orderBy(asc(rooms.id))
    for (const candidate of candidates) {
      // Anfitrião que não entrou no escopo fica para a varredura; nunca se tranca fora de ordem.
      if (!context.scope.hostProfileIds.includes(candidate.hostProfileId)) continue
      const room = await context.lockRoom(candidate.id)
      if (room?.status === 'reserved' && room.leaseUntil <= now)
        await this.closeLocked(context, room, 'reservation-expired', now)
    }
  }

  private closeLocked(context: RoomTransaction, room: Room, reason: RoomCloseReason, now: Date) {
    return closeLockedRoom(context, room, reason, now)
  }

  private async peek(roomId: string) {
    const [room] = await this.deps.db
      .select({
        audience: rooms.audience,
        authorProfileId: rooms.authorProfileId,
        hostProfileId: rooms.hostProfileId,
      })
      .from(rooms)
      .where(eq(rooms.id, roomId.toLowerCase()))
    return room ?? null
  }
}

function createdView(room: Room): CreatedRoom {
  return {
    roomId: room.id,
    generation: room.generation,
    authorSlot: room.authorSlot,
    revision: room.revision,
    status: room.status,
    reservedUntil: room.leaseUntil.toISOString(),
  }
}

function grantView(
  playerSlot: number,
  reservationId: string,
  expiresAt: Date,
  generation: number,
): SeatGrant {
  return { playerSlot, reservationId, expiresAt: expiresAt.toISOString(), generation }
}
