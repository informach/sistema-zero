import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import type { LiveEnrollment } from './contracts'
import { LIVE_SEAT_HOLD_MAX_MS, LIVE_SEAT_HOLD_MIN_MS, type LiveSeatPurchase } from './seat-hold'

/**
 * Turma exclusiva com convidados de outras famílias (proposta Família, Etapa 4; decisão preservada
 * 9; proposta técnica 08, "Turma exclusiva com convidados de outras famílias"). Quem compra adquire a
 * CAPACIDADE da turma inteira, não a responsabilidade pelas crianças convidadas: a turma sai da venda
 * avulsa, cada lugar vira um slot e o comprador convida famílias por um convite opaco, de uso único
 * e com prazo antes do início. Cada família entra com a própria conta e escolhe só a própria criança;
 * o comprador não vê o perfil nem vira responsável. Antes do início o slot pode ser liberado e
 * convidado de novo; depois, não troca de criança. Retirar um convidado não devolve dinheiro.
 */
export interface LiveGroupInvitation {
  id: string
  /** SHA-256 do segredo; o segredo só existe no link entregue ao comprador. */
  secretSha256: string
  createdAt: string
  expiresAt: string
}

export interface LiveGroupSlot {
  id: string
  /** O convite aberto deste slot (um só por vez). */
  invitation: LiveGroupInvitation | null
  /** A vaga da criança que aceitou. */
  enrollmentId: string | null
}

export interface LiveGroupBooking {
  id: string
  /** A conta que comprou (e só ela convida). */
  accountId: string
  /** A operação da cotação que reservou (idempotência da reserva). */
  operationId: string
  /** `held` = reservada durante a compra; `confirmed` = paga; `released` = venceu ou foi desfeita. */
  status: 'held' | 'confirmed' | 'released'
  /** Até quando a reserva segura a turma sem pagamento. */
  expiresAt: string
  createdAt: string
  slots: LiveGroupSlot[]
  purchase?: LiveSeatPurchase | null
}

/** Cada convite vale no máximo isto, e nunca depois do primeiro encontro. */
export const LIVE_GROUP_INVITATION_MAX_MS = 14 * 24 * 60 * 60_000

/** A turma está tomada pelo grupo agora (reserva vigente ou compra confirmada). */
export function liveGroupCurrent(
  group: Pick<LiveGroupBooking, 'status' | 'expiresAt'> | null | undefined,
  now: number,
): boolean {
  if (!group) return false
  if (group.status === 'confirmed') return true
  return (
    group.status === 'held' &&
    Number.isFinite(Date.parse(group.expiresAt)) &&
    Date.parse(group.expiresAt) > now
  )
}

/**
 * Lugares tomados na turma: com o grupo vigente, todos (a turma é dele); senão, as vagas confirmadas
 * e as reservas vigentes.
 */
export function liveCohortOccupiedSeats(
  input: {
    capacity: number
    group?: Pick<LiveGroupBooking, 'status' | 'expiresAt'> | null
    occupied: number
  },
  now: number,
): number {
  return liveGroupCurrent(input.group, now)
    ? Math.max(input.capacity, input.occupied)
    : input.occupied
}

/** O prazo da reserva do grupo, nos mesmos limites da vaga avulsa. */
export function liveGroupHoldExpiry(now: number, requestedMs: number): string {
  return new Date(
    now + Math.min(LIVE_SEAT_HOLD_MAX_MS, Math.max(LIVE_SEAT_HOLD_MIN_MS, requestedMs)),
  ).toISOString()
}

/** O estado mínimo de cada slot que o comprador vê: sem nome nem perfil da criança. */
export type LiveGroupSlotState =
  | { slotId: string; state: 'empty' }
  | { slotId: string; state: 'invited'; expiresAt: string }
  | { slotId: string; state: 'accepted' }

export function liveGroupSlotState(
  slot: LiveGroupSlot,
  enrollments: readonly Pick<LiveEnrollment, 'id' | 'status'>[],
  now: number,
): LiveGroupSlotState {
  const enrollment = slot.enrollmentId
    ? enrollments.find((item) => item.id === slot.enrollmentId)
    : undefined
  if (enrollment?.status === 'active') return { slotId: slot.id, state: 'accepted' }
  if (slot.invitation && Date.parse(slot.invitation.expiresAt) > now)
    return { slotId: slot.id, state: 'invited', expiresAt: slot.invitation.expiresAt }
  return { slotId: slot.id, state: 'empty' }
}

/** A reserva do grupo pedida pelo funil na cotação (S2S): a conta autenticada que compra. */
export const LiveGroupHoldCommandSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  cohortId: IdentityUuidSchema,
  accountId: IdentityUuidSchema,
  holdMs: z.number().int().min(LIVE_SEAT_HOLD_MIN_MS).max(LIVE_SEAT_HOLD_MAX_MS).optional(),
})
export type LiveGroupHoldCommand = z.infer<typeof LiveGroupHoldCommandSchema>

/** A reserva do grupo como o members devolve, lida pelo funil. */
export const LiveGroupHoldViewSchema = z.object({
  groupBookingId: IdentityUuidSchema,
  cohortId: IdentityUuidSchema,
  status: z.enum(['held', 'confirmed', 'released']),
  current: z.boolean(),
  expiresAt: z.iso.datetime({ offset: true }),
  title: z.string(),
  timeZone: z.string(),
  deliveryMode: z.string(),
  /** Quantas crianças a turma recebe (os slots). */
  capacity: z.number().int().positive(),
  groupOccurrencePriceCents: z.number().int().positive().nullable(),
  occurrences: z
    .array(
      z.object({
        occurrenceId: IdentityUuidSchema,
        sessionId: IdentityUuidSchema,
        startsAt: z.iso.datetime({ offset: true }),
        endsAt: z.iso.datetime({ offset: true }),
      }),
    )
    .min(1)
    .max(24),
})
export type LiveGroupHoldView = z.infer<typeof LiveGroupHoldViewSchema>
