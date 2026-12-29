import { randomUUID } from 'node:crypto'
import type { RoomCloseReason } from '@sistemazero/core/multiplayer/room-close-reasons'
import { EventRepository } from '../../infrastructure/persistence/drizzle/event.repository'
import { RoomRepository } from '../../infrastructure/persistence/drizzle/room.repository'
import type { rooms } from '../../infrastructure/persistence/drizzle/schema'
import { SeatRepository } from '../../infrastructure/persistence/drizzle/seat.repository'
import { SlotRepository } from '../../infrastructure/persistence/drizzle/slot.repository'
import type { RoomTransaction } from '../../infrastructure/persistence/drizzle/transaction'
import { correlationId } from '../observability/request-context'

/**
 * Fecha uma sala JÁ bloqueada na transação: todos saem, o evento fica no diário e o slot do autor
 * e a vaga de anfitrião voltam juntos. Usado pela reserva (MP-17) e pelo processo dono (MP-18).
 * Todo caminho que fecha sala passa aqui; a sala com pin de revisão (MP-27) é avisada depois do
 * commit (`watchClosedRoomsWithLease`) para o pin ser solto.
 */
export async function closeLockedRoom(
  context: RoomTransaction,
  room: typeof rooms.$inferSelect,
  reason: RoomCloseReason,
  now: Date,
) {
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
    correlationId: correlationId(),
    createdAt: now,
  })
  if (!(await new SlotRepository(context).releaseClosed(room.id, room.generation)))
    throw new Error('O slot do autor não voltou junto com o encerramento da sala.')
  // MP-27: o pin da revisão é solto depois do commit (fora da transação); a varredura repete.
  if (room.artifactLeaseUrl && !room.artifactReleasedAt)
    context.closedWithArtifactLease.add(room.id)
}
