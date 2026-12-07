import { and, eq, inArray, lte, ne } from 'drizzle-orm'
import { roomParticipants, roomSeats } from './schema'
import type { RoomTransaction } from './transaction'

type Participant = typeof roomParticipants.$inferSelect

/** Lugares e participantes de UMA sala já bloqueada na transação. Não decide direito. */
export class SeatRepository {
  constructor(private readonly context: RoomTransaction) {}

  /** Reserva vencida e reconexão vencida deixam de contar entre os quatro lugares. */
  async expireLapsed(roomId: string, now: Date) {
    const c = this.context
    c.assertRoom(roomId)
    const lapsed = await c.db
      .update(roomParticipants)
      .set({
        status: 'left',
        leftAt: now,
        reservedSeatEpoch: null,
        reservationId: null,
        reservationUntil: null,
        reconnectUntil: null,
      })
      .where(
        and(
          eq(roomParticipants.roomId, roomId),
          eq(roomParticipants.status, 'reserved'),
          lte(roomParticipants.reservationUntil, now),
        ),
      )
      .returning()
    const gone = await c.db
      .update(roomParticipants)
      .set({ status: 'left', leftAt: now, reservedSeatEpoch: null, reconnectUntil: null })
      .where(
        and(
          eq(roomParticipants.roomId, roomId),
          eq(roomParticipants.status, 'reconnecting'),
          lte(roomParticipants.reconnectUntil, now),
        ),
      )
      .returning()
    // Reserva de troca de conexão vencida: some, e quem joga continua no lugar.
    await c.db
      .update(roomParticipants)
      .set({ reservationId: null, reservationUntil: null })
      .where(
        and(
          eq(roomParticipants.roomId, roomId),
          eq(roomParticipants.status, 'connected'),
          lte(roomParticipants.reservationUntil, now),
        ),
      )
    return lapsed.length + gone.length
  }

  async participants(roomId: string): Promise<Participant[]> {
    const c = this.context
    c.assertRoom(roomId)
    return c.db.select().from(roomParticipants).where(eq(roomParticipants.roomId, roomId))
  }

  /**
   * Mantém lugar e época de quem já está na sala e renova só a reserva de conexão. Quem joga
   * (`connected`) continua jogando: a reserva é a de trocar de conexão, e vencer não o tira do
   * lugar. Quem estava reconectando volta a `reserved` no mesmo lugar.
   */
  async refreshReservation(input: {
    roomId: string
    profileId: string
    current: Participant['status']
    reservationId: string
    reservationUntil: Date
  }) {
    const c = this.context
    c.assertRoom(input.roomId)
    if (input.current === 'left') throw new Error('Quem saiu ocupa um lugar novo, não renova.')
    const [row] = await c.db
      .update(roomParticipants)
      .set({
        status: input.current === 'connected' ? 'connected' : 'reserved',
        reconnectUntil: null,
        reservationId: input.reservationId,
        reservationUntil: input.reservationUntil,
      })
      .where(
        and(
          eq(roomParticipants.roomId, input.roomId),
          eq(roomParticipants.profileId, input.profileId),
          eq(roomParticipants.status, input.current),
          ne(roomParticipants.status, 'left'),
        ),
      )
      .returning()
    if (!row) throw new Error('O participante ativo não foi encontrado na sala bloqueada.')
    return row
  }

  /** Novo ocupante do lugar: a época avança, para a anterior nunca valer para quem chega. */
  async occupy(input: {
    roomId: string
    profileId: string
    slot: number
    reservationId: string
    reservationUntil: Date
    now: Date
  }) {
    const c = this.context
    c.assertRoom(input.roomId)
    const [seat] = await c.db
      .select()
      .from(roomSeats)
      .where(and(eq(roomSeats.roomId, input.roomId), eq(roomSeats.slot, input.slot)))
      .for('update')
    const seatEpoch = (seat?.seatEpoch ?? 0) + 1
    if (seat)
      await c.db
        .update(roomSeats)
        .set({ seatEpoch })
        .where(and(eq(roomSeats.roomId, input.roomId), eq(roomSeats.slot, input.slot)))
    else await c.db.insert(roomSeats).values({ roomId: input.roomId, slot: input.slot, seatEpoch })
    const values = {
      slot: input.slot,
      seatEpoch,
      reservedSeatEpoch: seatEpoch,
      status: 'reserved' as const,
      joinedAt: input.now,
      reconnectUntil: null,
      leftAt: null,
      reservationId: input.reservationId,
      reservationUntil: input.reservationUntil,
    }
    const [row] = await c.db
      .insert(roomParticipants)
      .values({ roomId: input.roomId, profileId: input.profileId, ...values })
      .onConflictDoUpdate({
        target: [roomParticipants.roomId, roomParticipants.profileId],
        set: values,
        setWhere: eq(roomParticipants.status, 'left'),
      })
      .returning()
    if (!row) throw new Error('O participante ainda ocupa outro lugar desta sala.')
    return row
  }

  /** Encerramento: todos saem; as épocas ficam na história de cada lugar. */
  async leaveAll(roomId: string, now: Date) {
    const c = this.context
    c.assertRoom(roomId)
    await c.db
      .update(roomParticipants)
      .set({
        status: 'left',
        leftAt: now,
        reservedSeatEpoch: null,
        reservationId: null,
        reservationUntil: null,
        reconnectUntil: null,
      })
      .where(
        and(
          eq(roomParticipants.roomId, roomId),
          inArray(roomParticipants.status, ['reserved', 'connected', 'reconnecting']),
        ),
      )
  }
}
