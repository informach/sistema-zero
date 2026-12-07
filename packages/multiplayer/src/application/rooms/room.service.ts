import { createHash, randomUUID } from 'node:crypto'
import { MULTIPLAYER_LIMITS_V1, type PublicationBinding } from '@sistemazero/core/multiplayer'
import { and, asc, eq, lte } from 'drizzle-orm'
import { z } from 'zod'
import type { MultiplayerActor } from '../../domain/actor'
import type { HostingPolicy } from '../../domain/ports/hosting-policy.port'
import type { PublicationResolver } from '../../domain/ports/publication-resolver.port'
import { RoomRefusal } from '../../domain/room-refusal'
import { EventRepository } from '../../infrastructure/persistence/drizzle/event.repository'
import { IdempotencyRepository } from '../../infrastructure/persistence/drizzle/idempotency.repository'
import { RoomRepository } from '../../infrastructure/persistence/drizzle/room.repository'
import { hostRoomLeases, rooms } from '../../infrastructure/persistence/drizzle/schema'
import { SeatRepository } from '../../infrastructure/persistence/drizzle/seat.repository'
import { SlotRepository } from '../../infrastructure/persistence/drizzle/slot.repository'
import {
  type MultiplayerDatabase,
  type RoomTransaction,
  withRoomTransaction,
} from '../../infrastructure/persistence/drizzle/transaction'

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
}

const uuid = z.uuid()
const CreateRoomInputSchema = z.strictObject({
  publicationId: uuid,
  revision: z.string().min(1).max(160).optional(),
  idempotencyKey: z.string().regex(/^[A-Za-z0-9_-]{16,128}$/),
})
const SeatInputSchema = z.strictObject({
  roomId: uuid,
  generation: z.number().int().min(1).max(4294967295),
})
export type CreateRoomInput = z.input<typeof CreateRoomInputSchema>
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

function bindingOf(room: Room): PublicationBinding {
  return {
    publicationId: room.publicationId,
    revision: room.revision,
    accountId: room.authorAccountId,
    profileId: room.authorProfileId,
    audience: room.audience,
    ownershipVersion: room.ownershipVersion,
    space:
      room.spaceKind === 'public'
        ? { kind: 'public', id: null }
        : { kind: room.spaceKind, id: room.spaceId as string },
  }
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
      publications: PublicationResolver
      clock: () => Date
      processId: string
    },
  ) {}

  async create(actor: MultiplayerActor, raw: CreateRoomInput): Promise<CreatedRoom> {
    const parsed = CreateRoomInputSchema.safeParse(raw)
    if (!parsed.success) return refuse('RULES_INVALID')
    const input = parsed.data
    const now = this.deps.clock()
    const resolution = await this.deps.publications.resolve({
      actor,
      publicationId: input.publicationId,
      now,
    })
    if (!resolution.ok) return refuse(resolution.reason)
    const { binding, manifest, ownershipReceiptHash } = resolution.publication
    // Só a revisão ativa abre sala: pedido de revisão antiga não escolhe o que o servidor roda.
    if (input.revision !== undefined && input.revision !== binding.revision)
      return refuse('PROTOCOL_MISMATCH')
    const decision = await this.deps.policy.authorizeRoom({ actor, binding, now })
    if (!decision.allowed) return refuse(decision.reason)

    const keyHash = sha256(input.idempotencyKey)
    const payloadHash = sha256(
      JSON.stringify([CREATE_OPERATION, input.publicationId, input.revision ?? null]),
    )
    const host = actor.subjectId.toLowerCase()
    // A vaga de anfitrião presa numa sala vencida de OUTRO autor sai antes, na transação do autor
    // dela: os locks de dois autores nunca são tomados juntos, então não há ordem a quebrar.
    const blocking = await this.hostAbandonedRoom(host, binding.profileId, now)
    if (blocking) await this.closeIfAbandoned(blocking)
    // Leitura sem lock só para conhecer os anfitriões das salas abandonadas do autor; dentro da
    // transação tudo é conferido de novo sob os locks.
    const abandoned = await this.abandonedRooms(binding.profileId, now)
    const hosts = [host, ...abandoned.map((room) => room.hostProfileId)]
    return withRoomTransaction(
      this.deps.db,
      { authorProfileId: binding.profileId, hostProfileIds: [...new Set(hosts)].slice(0, 4) },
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
        const reservedUntil = new Date(now.getTime() + ROOM_RESERVATION_MS)
        const room = await new RoomRepository(context).insert({
          id: randomUUID(),
          publicationId: binding.publicationId,
          revision: binding.revision,
          authorAccountId: binding.accountId,
          authorProfileId: binding.profileId,
          authorSlot: slot.slot,
          audience: binding.audience,
          ownershipVersion: binding.ownershipVersion,
          ownershipReceiptHash,
          spaceKind: binding.space.kind,
          spaceId: binding.space.id,
          hostProfileId: host,
          status: 'reserved',
          generation: 1,
          processId: this.deps.processId,
          leaseUntil: reservedUntil,
          accessEnd: decision.accessEnd,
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
          correlationId: randomUUID(),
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
        return createdView(room)
      },
    )
  }

  async reserveSeat(actor: MultiplayerActor, raw: SeatInput): Promise<SeatGrant> {
    const parsed = SeatInputSchema.safeParse(raw)
    if (!parsed.success) return refuse('RULES_INVALID')
    const input = parsed.data
    const profileId = actor.subjectId.toLowerCase()
    const known = await this.peek(input.roomId)
    if (!known) return refuse('INVITE_INVALID')
    return withRoomTransaction(
      this.deps.db,
      { authorProfileId: known.authorProfileId, hostProfileIds: [known.hostProfileId] },
      async (context) => {
        const now = this.deps.clock()
        const room = await context.lockRoom(input.roomId)
        if (!room) return refuse('INVITE_INVALID')
        if (room.generation !== input.generation) return refuse('STALE_GENERATION')
        if (
          !OPEN_FOR_SEATS.has(room.status) ||
          (room.status === 'reserved' && room.leaseUntil <= now)
        )
          return refuse('STALE_GENERATION')
        const decision = await this.deps.policy.authorizeSeat({
          actor,
          room: { roomId: room.id, binding: bindingOf(room), hostProfileId: room.hostProfileId },
          now,
        })
        if (!decision.allowed) return refuse(decision.reason)
        const seats = new SeatRepository(context)
        await seats.expireLapsed(room.id, now)
        const active = (await seats.participants(room.id)).filter((p) => p.status !== 'left')
        const reservationId = randomUUID()
        const reservationUntil = new Date(now.getTime() + MULTIPLAYER_LIMITS_V1.seatReservationMs)
        const mine = active.find((p) => p.profileId === profileId)
        if (mine) {
          // Reconexão e reenvio conservam lugar e época; só a reserva de conexão é renovada, e
          // quem já joga continua jogando.
          const row = await seats.refreshReservation({
            roomId: room.id,
            profileId,
            current: mine.status,
            reservationId,
            reservationUntil,
          })
          return grantView(row.slot, reservationId, reservationUntil)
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
        })
        return grantView(slot, reservationId, reservationUntil)
      },
    )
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
      { authorProfileId: known.authorProfileId, hostProfileIds: [known.hostProfileId] },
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
   * Varredura das salas reservadas cujo processo dono nunca chegou. Uma sala que falha não para
   * as outras: cada uma tem a própria transação, e as falhas são contadas à parte.
   */
  async sweepAbandoned(): Promise<{ closed: number; failed: number }> {
    const now = this.deps.clock()
    const candidates = await this.deps.db
      .select({
        id: rooms.id,
        authorProfileId: rooms.authorProfileId,
        hostProfileId: rooms.hostProfileId,
      })
      .from(rooms)
      .where(and(eq(rooms.status, 'reserved'), lte(rooms.leaseUntil, now)))
      .orderBy(asc(rooms.id))
      .limit(100)
    let closed = 0
    let failed = 0
    for (const candidate of candidates) {
      try {
        if (await this.closeIfAbandoned(candidate)) closed++
      } catch {
        failed++
      }
    }
    return { closed, failed }
  }

  private closeIfAbandoned(candidate: {
    id: string
    authorProfileId: string
    hostProfileId: string
  }): Promise<boolean> {
    return withRoomTransaction(
      this.deps.db,
      { authorProfileId: candidate.authorProfileId, hostProfileIds: [candidate.hostProfileId] },
      async (context) => {
        const room = await context.lockRoom(candidate.id)
        const at = this.deps.clock()
        if (room?.status !== 'reserved' || room.leaseUntil > at) return false
        await this.closeLocked(context, room, 'reservation-expired', at)
        return true
      },
    )
  }

  /** A sala vencida que prende a vaga deste anfitrião, se for de outro autor. */
  private async hostAbandonedRoom(host: string, authorProfileId: string, now: Date) {
    const [room] = await this.deps.db
      .select({
        id: rooms.id,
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
    if (!room || room.authorProfileId === authorProfileId.toLowerCase()) return null
    return room
  }

  private async abandonedRooms(authorProfileId: string, now: Date) {
    return this.deps.db
      .select({ id: rooms.id, hostProfileId: rooms.hostProfileId })
      .from(rooms)
      .where(
        and(
          eq(rooms.authorProfileId, authorProfileId.toLowerCase()),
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

  private async closeLocked(context: RoomTransaction, room: Room, reason: string, now: Date) {
    const closed = await new RoomRepository(context).transition({
      roomId: room.id,
      generation: room.generation,
      processId: room.processId,
      from: room.status,
      to: 'closed',
      now,
      closeReason: reason,
    })
    if (!closed) throw new Error('A sala bloqueada mudou antes do encerramento.')
    await new SeatRepository(context).leaveAll(room.id, now)
    await new EventRepository(context).append({
      id: randomUUID(),
      roomId: room.id,
      generation: room.generation,
      kind: `room-${reason}`,
      correlationId: randomUUID(),
      createdAt: now,
    })
    if (!(await new SlotRepository(context).releaseClosed(room.id, room.generation)))
      throw new Error('O slot do autor não voltou junto com o encerramento da sala.')
  }

  private async peek(roomId: string) {
    const [room] = await this.deps.db
      .select({ authorProfileId: rooms.authorProfileId, hostProfileId: rooms.hostProfileId })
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

function grantView(playerSlot: number, reservationId: string, expiresAt: Date): SeatGrant {
  return { playerSlot, reservationId, expiresAt: expiresAt.toISOString() }
}
