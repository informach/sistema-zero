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
 * convidado de novo; depois, não troca de criança, salvo a troca excepcional da equipe (com o
 * motivo registrado), que reabre o lugar até o encontro seguinte. Retirar um convidado não devolve
 * dinheiro.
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
  /**
   * A troca excepcional da equipe depois do início (técnica 08): o comprador convida outra família
   * até aqui, o começo do encontro seguinte. Ausente = a regra de sempre (só antes do início).
   */
  reopenedUntil?: string | null
}

/** O registro da troca excepcional de um lugar depois do início: quem, quando e por quê. */
export interface LiveGroupSlotRecovery {
  slotId: string
  /** A vaga que saiu do lugar (`null` = o lugar estava vazio). */
  enrollmentId: string | null
  actorId: string
  reason: string
  recoveredAt: string
  reopenedUntil: string
}

export const LIVE_GROUP_RECOVERY_REASON_MIN = 10
export const LIVE_GROUP_RECOVERY_REASON_MAX = 500

export function liveGroupRecoveryReasonIssue(reason: unknown): string | null {
  if (typeof reason !== 'string') return 'Escreva o motivo da troca.'
  const length = reason.trim().length
  return length < LIVE_GROUP_RECOVERY_REASON_MIN || length > LIVE_GROUP_RECOVERY_REASON_MAX
    ? `O motivo da troca tem de ${LIVE_GROUP_RECOVERY_REASON_MIN} a ${LIVE_GROUP_RECOVERY_REASON_MAX} caracteres.`
    : null
}

/**
 * Até quando o lugar aceita convite: antes do início, o primeiro encontro; depois, só o lugar
 * reaberto pela equipe, até `reopenedUntil`. `null` = não aceita convite agora.
 */
export function liveGroupInvitationDeadline(input: {
  slot: Pick<LiveGroupSlot, 'reopenedUntil'>
  sessionStarts: readonly string[]
  now: number
}): string | null {
  const starts = input.sessionStarts.map((value) => Date.parse(value)).sort((a, b) => a - b)
  const first = starts[0]
  if (first === undefined || !Number.isFinite(first)) return null
  if (first > input.now) return new Date(first).toISOString()
  const reopened = input.slot.reopenedUntil ? Date.parse(input.slot.reopenedUntil) : Number.NaN
  return Number.isFinite(reopened) && reopened > input.now ? new Date(reopened).toISOString() : null
}

export interface LiveGroupBooking {
  id: string
  /** A conta que comprou (e só ela convida). */
  accountId: string
  /** A operação da cotação que reservou (idempotência da reserva). */
  operationId: string
  /**
   * `held` = reservada durante a compra; `confirmed` = paga; `released` = venceu ou foi desfeita;
   * `withdrawn` = quem comprou desistiu no prazo (a turma volta à venda e o dinheiro é devolvido).
   */
  status: 'held' | 'confirmed' | 'released' | 'withdrawn'
  /** Até quando a reserva segura a turma sem pagamento. */
  expiresAt: string
  createdAt: string
  slots: LiveGroupSlot[]
  purchase?: LiveSeatPurchase | null
  /** A desistência no prazo (o pedido que o funil devolve). */
  withdrawal?: { requestedAt: string; orderId: string; componentId: string } | null
  /** As trocas excepcionais de lugar feitas pela equipe depois do início. */
  recoveries?: LiveGroupSlotRecovery[]
}

/**
 * Direito de arrependimento da compra pela internet (CDC, art. 49): quem comprou a turma inteira
 * desiste em até 7 dias depois do pagamento, desde que nenhum encontro tenha começado, e recebe o
 * valor inteiro. Depois disso, o caso vai para o atendimento (sem devolução automática).
 */
export const LIVE_GROUP_WITHDRAWAL_DAYS = 7

/** Até quando a desistência vale: 7 dias depois do pagamento ou o primeiro encontro, o que vier antes. */
export function liveGroupWithdrawalDeadline(
  group: Pick<LiveGroupBooking, 'status' | 'purchase'>,
  sessions: readonly { startsAt: string }[],
): string | null {
  const paidAt = Date.parse(group.purchase?.confirmedAt ?? '')
  if (group.status !== 'confirmed' || !Number.isFinite(paidAt)) return null
  const limits = [
    paidAt + LIVE_GROUP_WITHDRAWAL_DAYS * 24 * 60 * 60_000,
    ...sessions.map((session) => Date.parse(session.startsAt)).filter(Number.isFinite),
  ]
  return new Date(Math.min(...limits)).toISOString()
}

/** O motivo da recusa da desistência agora, ou `null`. */
export function liveGroupWithdrawalIssue(
  group: Pick<LiveGroupBooking, 'status' | 'purchase'>,
  sessions: readonly { startsAt: string }[],
  now: number,
): string | null {
  if (group.status !== 'confirmed' || !group.purchase)
    return 'Esta turma não tem compra confirmada para desistir.'
  if (sessions.some((session) => Date.parse(session.startsAt) <= now))
    return 'A turma já começou: para desistir agora, fale com o atendimento.'
  const deadline = liveGroupWithdrawalDeadline(group, sessions)
  if (!deadline || Date.parse(deadline) <= now)
    return 'O prazo de 7 dias para desistir já passou: fale com o atendimento.'
  return null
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
  status: z.enum(['held', 'confirmed', 'released', 'withdrawn']),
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

/** A desistência pedida pelo funil (S2S): a compra que pagou a turma. */
export const LiveGroupWithdrawalCommandSchema = z.strictObject({
  groupBookingId: IdentityUuidSchema,
  orderId: IdentityUuidSchema,
  componentId: IdentityUuidSchema,
})
export type LiveGroupWithdrawalCommand = z.infer<typeof LiveGroupWithdrawalCommandSchema>

/** `withdrawn` (também na repetição) ou `refused` com a frase (prazo, turma começada, outra compra). */
export const LiveGroupWithdrawalResultSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('withdrawn'),
    groupBookingId: IdentityUuidSchema,
    withdrawnAt: z.iso.datetime({ offset: true }),
  }),
  z.object({ kind: z.literal('refused'), reason: z.string().min(1).max(300) }),
])
export type LiveGroupWithdrawalResult = z.infer<typeof LiveGroupWithdrawalResultSchema>
