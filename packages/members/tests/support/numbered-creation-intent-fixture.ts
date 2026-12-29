import { randomUUID } from 'node:crypto'
import {
  NumberedCreationAcceptanceSchema,
  NumberedCreationProofSchema,
  type NumberedCreationTicket,
} from '@sistemazero/core/creations/numbered-intent'

/** Hashes de bytes sintéticos declarados. Não simula R2 nem valida um documento real. */
export function numberedAcceptanceFixture(parts: readonly { hash: string }[] = []) {
  return NumberedCreationAcceptanceSchema.parse({
    operationId: randomUUID(),
    gzipSha256: '1'.repeat(64),
    parts: parts.map((p) => ({ hash: p.hash, gzipSha256: '2'.repeat(64) })),
  })
}
export function numberedProofFixture(reservation: {
  numberedTicket?: NumberedCreationTicket
  numberedTicketHash?: string
}) {
  const ticket = reservation.numberedTicket
  if (!ticket || !reservation.numberedTicketHash)
    throw new Error('Intenção numerada persistida ausente na fixture.')
  return NumberedCreationProofSchema.parse({
    operationId: ticket.operationId,
    ticketHash: reservation.numberedTicketHash,
    gzipSha256: ticket.gzipSha256,
    jsonSha256: '3'.repeat(64),
    manifestBytes: ticket.manifestBytes,
    verifiedFormatVersion: ticket.metadata.formatVersion,
    parts: ticket.parts.map(({ hash, gzipSha256, bytes }) => ({ hash, gzipSha256, bytes })),
  })
}
