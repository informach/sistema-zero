import {
  MULTIPLAYER_LIMITS_V1,
  type MultiplayerManifest,
  type PublicationBinding,
} from '@sistemazero/core/multiplayer'
import { and, eq, gt, inArray } from 'drizzle-orm'
import { RoomRefusal } from '../../domain/room-refusal'
import { RoomRepository } from '../../infrastructure/persistence/drizzle/room.repository'
import {
  roomParticipants,
  rooms,
  upgradeTicketUses,
} from '../../infrastructure/persistence/drizzle/schema'
import { SeatRepository } from '../../infrastructure/persistence/drizzle/seat.repository'
import {
  type MultiplayerDatabase,
  withRoomTransaction,
} from '../../infrastructure/persistence/drizzle/transaction'
import { closeLockedRoom } from './close-room'

type Room = typeof rooms.$inferSelect

export interface OpenedRoom {
  roomId: string
  generation: number
  authorProfileId: string
  hostProfileId: string
  binding: PublicationBinding
  manifest: MultiplayerManifest
  rulesHash: string
  kernelHash: string
}

export interface ConsumedSeat {
  profileId: string
  slot: number
  seatEpoch: number
}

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
 * O que o processo dono de uma sala (MP-18) grava: a abertura, a posse renovada, o começo da
 * partida, quem entra, cai, volta e sai, e o fim. Cada escrita confere a geração e o processo:
 * sala que mudou de dono não aceita mais nada deste processo.
 */
export class RoomRuntimeStore {
  constructor(
    private readonly deps: {
      db: MultiplayerDatabase
      clock: () => Date
      processId: string
    },
  ) {}

  private async scope(roomId: string) {
    const [room] = await this.deps.db
      .select({ authorProfileId: rooms.authorProfileId, hostProfileId: rooms.hostProfileId })
      .from(rooms)
      .where(eq(rooms.id, roomId.toLowerCase()))
    return room ?? null
  }

  private async inRoom<T>(
    roomId: string,
    work: (
      context: Parameters<Parameters<typeof withRoomTransaction>[2]>[0],
      room: Room,
    ) => Promise<T>,
  ): Promise<T> {
    const known = await this.scope(roomId)
    if (!known) return refuse('INVITE_INVALID')
    return withRoomTransaction(
      this.deps.db,
      { authorProfileId: known.authorProfileId, hostProfileIds: [known.hostProfileId] },
      async (context) => {
        const room = await context.lockRoom(roomId)
        if (!room) return refuse('INVITE_INVALID')
        return work(context, room)
      },
    )
  }

  /** De quem é a reserva ainda válida desta sala e geração (leitura, sem consumir). */
  async reservationOwner(input: {
    roomId: string
    generation: number
    reservationId: string
  }): Promise<string | null> {
    const [row] = await this.deps.db
      .select({ profileId: roomParticipants.profileId })
      .from(roomParticipants)
      .innerJoin(rooms, eq(rooms.id, roomParticipants.roomId))
      .where(
        and(
          eq(roomParticipants.roomId, input.roomId.toLowerCase()),
          eq(roomParticipants.reservationId, input.reservationId.toLowerCase()),
          inArray(roomParticipants.status, ['reserved', 'connected']),
          gt(roomParticipants.reservationUntil, this.deps.clock()),
          eq(rooms.generation, input.generation),
          eq(rooms.processId, this.deps.processId),
        ),
      )
    return row?.profileId ?? null
  }

  /** A sala reservada por este processo abre: passa a `lobby` e a posse começa a contar. */
  open(roomId: string): Promise<OpenedRoom> {
    return this.inRoom(roomId, async (context, room) => {
      const now = this.deps.clock()
      if (room.processId !== this.deps.processId) return refuse('STALE_GENERATION')
      // Só a reserva nova abre. Sala que já abriu (e foi cercada ou caiu) volta só pela
      // recuperação, com geração nova: nunca revive na mesma geração.
      if (room.status !== 'reserved' || room.leaseUntil <= now) return refuse('STALE_GENERATION')
      const opened = await new RoomRepository(context).transition({
        roomId: room.id,
        generation: room.generation,
        processId: room.processId,
        from: 'reserved',
        to: 'lobby',
        now,
        leaseUntil: new Date(now.getTime() + MULTIPLAYER_LIMITS_V1.processLeaseMs),
      })
      if (!opened) return refuse('STALE_GENERATION')
      return {
        roomId: room.id,
        generation: room.generation,
        authorProfileId: room.authorProfileId,
        hostProfileId: room.hostProfileId,
        binding: bindingOf(room),
        manifest: room.manifest,
        rulesHash: room.rulesHash,
        kernelHash: room.kernelHash,
      }
    })
  }

  /** Renova a posse. `false`: a sala não é mais deste processo nesta geração. */
  renew(roomId: string, generation: number): Promise<boolean> {
    return this.inRoom(roomId, async (context, room) => {
      const now = this.deps.clock()
      if (room.generation !== generation || room.processId !== this.deps.processId) return false
      const renewed = await new RoomRepository(context).renewLease({
        roomId: room.id,
        generation,
        processId: this.deps.processId,
        now,
        leaseUntil: new Date(now.getTime() + MULTIPLAYER_LIMITS_V1.processLeaseMs),
      })
      return renewed !== null
    }).catch((error) => {
      if (error instanceof RoomRefusal) return false
      throw error
    })
  }

  /** A primeira partida começa: `lobby` → `running`. Os recomeços não mudam o estado da sala. */
  markRunning(roomId: string, generation: number): Promise<void> {
    return this.inRoom(roomId, async (context, room) => {
      if (room.generation !== generation || room.processId !== this.deps.processId)
        return refuse('STALE_GENERATION')
      if (room.status === 'running') return
      const moved = await new RoomRepository(context).transition({
        roomId: room.id,
        generation,
        processId: this.deps.processId,
        from: 'lobby',
        to: 'running',
        now: this.deps.clock(),
      })
      if (!moved) return refuse('STALE_GENERATION')
    })
  }

  /**
   * A conexão consome a reserva válida desta pessoa nesta sala (a borda já conferiu que a reserva
   * é dela antes de entregar a reserva de socket) e, na MESMA transação, o bilhete de upgrade
   * (MP-20): o `jti` vale uma vez, e só o processo dono grava (gatilho `room_upgrade_process_fence`).
   * Bilhete já usado: `TICKET_INVALID`, sem tocar no lugar. O uso e o prazo do bilhete são do
   * relógio do bilhete (o de parede, o mesmo da borda), que já conferiu o prazo; o lugar segue o
   * relógio da sala.
   */
  consumeFor(input: {
    roomId: string
    generation: number
    profileId: string
    ticket: { jtiHash: string; consumedAt: Date; expiresAt: Date }
  }): Promise<ConsumedSeat> {
    return this.inRoom(input.roomId, async (context, room) => {
      const now = this.deps.clock()
      if (room.generation !== input.generation || room.processId !== this.deps.processId)
        return refuse('STALE_GENERATION')
      if (room.status !== 'lobby' && room.status !== 'running') return refuse('STALE_GENERATION')
      const used = await context.db
        .insert(upgradeTicketUses)
        .values({
          jtiHash: input.ticket.jtiHash,
          roomId: room.id,
          generation: room.generation,
          profileId: input.profileId.toLowerCase(),
          processId: this.deps.processId,
          consumedAt: input.ticket.consumedAt,
          expiresAt: input.ticket.expiresAt,
        })
        .onConflictDoNothing({ target: upgradeTicketUses.jtiHash })
        .returning({ jtiHash: upgradeTicketUses.jtiHash })
      if (!used.length) return refuse('TICKET_INVALID')
      const seats = new SeatRepository(context)
      await seats.expireLapsed(room.id, now)
      const current = (await seats.participants(room.id)).find(
        (row) =>
          row.profileId === input.profileId.toLowerCase() &&
          row.reservationId !== null &&
          row.reservationUntil !== null &&
          row.reservationUntil > now,
      )
      if (!current?.reservationId) return refuse('TICKET_INVALID')
      const row = await seats.consume({
        roomId: room.id,
        reservationId: current.reservationId,
        now,
      })
      if (!row) return refuse('TICKET_INVALID')
      return { profileId: row.profileId, slot: row.slot, seatEpoch: row.seatEpoch }
    })
  }

  /** A conexão consome a reserva emitida pela borda para esta sala e esta geração. */
  consume(input: {
    roomId: string
    generation: number
    reservationId: string
  }): Promise<ConsumedSeat> {
    return this.inRoom(input.roomId, async (context, room) => {
      const now = this.deps.clock()
      if (room.generation !== input.generation || room.processId !== this.deps.processId)
        return refuse('STALE_GENERATION')
      if (room.status !== 'lobby' && room.status !== 'running') return refuse('STALE_GENERATION')
      const seats = new SeatRepository(context)
      await seats.expireLapsed(room.id, now)
      const row = await seats.consume({ roomId: room.id, reservationId: input.reservationId, now })
      if (!row) return refuse('TICKET_INVALID')
      return { profileId: row.profileId, slot: row.slot, seatEpoch: row.seatEpoch }
    })
  }

  /** Queda sem consentimento: o lugar fica guardado pelo prazo de reconexão. */
  dropped(roomId: string, profileId: string): Promise<Date | null> {
    return this.inRoom(roomId, async (context, room) => {
      if (room.processId !== this.deps.processId) return null
      const until = new Date(this.deps.clock().getTime() + MULTIPLAYER_LIMITS_V1.reconnectMs)
      const row = await new SeatRepository(context).markReconnecting({
        roomId: room.id,
        profileId,
        reconnectUntil: until,
      })
      return row ? until : null
    })
  }

  /** Saída com consentimento, ou o prazo de reconexão venceu (`lapsedOnly`). */
  left(roomId: string, profileId: string, lapsedOnly = false): Promise<boolean> {
    return this.inRoom(roomId, async (context, room) => {
      if (room.processId !== this.deps.processId) return false
      const row = await new SeatRepository(context).leave({
        roomId: room.id,
        profileId,
        now: this.deps.clock(),
        onlyLapsedReconnect: lapsedOnly,
      })
      return row !== null
    })
  }

  /**
   * Vence reservas e reconexões fora do prazo e devolve quem ainda conta entre os quatro. A sala
   * usa para tirar do kernel quem caiu e não voltou (ou pediu o lugar e nunca conectou).
   */
  seats(
    roomId: string,
  ): Promise<
    { profileId: string; slot: number; seatEpoch: number; status: string; returning: boolean }[]
  > {
    return this.inRoom(roomId, async (context, room) => {
      if (room.processId !== this.deps.processId) return []
      const now = this.deps.clock()
      const seats = new SeatRepository(context)
      await seats.expireLapsed(room.id, now)
      return (await seats.participants(room.id))
        .filter((row) => row.status !== 'left')
        .map((row) => ({
          profileId: row.profileId,
          slot: row.slot,
          seatEpoch: row.seatEpoch,
          status: row.status,
          // Tem uma reserva válida: está voltando (ou trocando de conexão) agora.
          returning: row.reservationUntil !== null && row.reservationUntil > now,
        }))
    })
  }

  /** O fim da sala por este processo: todos saem, slot e vaga de anfitrião voltam. */
  close(roomId: string, generation: number, reason: string): Promise<boolean> {
    return this.inRoom(roomId, async (context, room) => {
      if (room.status === 'closed') return false
      if (room.generation !== generation || room.processId !== this.deps.processId) return false
      await closeLockedRoom(context, room, reason, this.deps.clock())
      return true
    })
  }
}
