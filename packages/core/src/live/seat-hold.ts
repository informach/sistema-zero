import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'
import type { LiveEnrollment } from './contracts'

/**
 * Vaga da oficina oficial vendida à família (proposta Família, Etapa 4; decisões preservadas 8,
 * 10 e 21). A cotação RESERVA a vaga com prazo visível (`held`); o pagamento entregue a CONFIRMA
 * sob a trava da turma (`active`, origem compra). A reserva vencida deixa de ocupar lugar e é
 * liberada (`released`). Pagamento que chega sem lugar nunca passa da lotação: vai para revisão
 * (outra turma ou devolução), sem perder o dinheiro em silêncio.
 */

/** Quanto tempo a vaga fica guardada durante a compra. */
export const LIVE_SEAT_HOLD_MIN_MS = 5 * 60_000
export const LIVE_SEAT_HOLD_DEFAULT_MS = 30 * 60_000
export const LIVE_SEAT_HOLD_MAX_MS = 24 * 60 * 60_000

/** A reserva de uma vaga durante a compra. */
export interface LiveSeatHold {
  /** A operação da cotação que reservou (idempotência da reserva). */
  operationId: string
  expiresAt: string
}

/** A compra que confirmou a vaga, com os prazos do ingresso (o acesso local vem deles). */
export interface LiveSeatPurchase {
  orderId: string
  componentId: string
  operationId: string
  generation: number
  /** Salvar, editar, testar e jogar o que começou: até aqui. */
  continuationEndsAt: string
  /** Consultar e exportar: até aqui (inclui a continuidade). */
  exportEndsAt: string
  confirmedAt: string
}

/** A reserva ainda segura a vaga agora. */
export function liveSeatHoldCurrent(
  enrollment: Pick<LiveEnrollment, 'status' | 'hold'>,
  now: number,
): boolean {
  return (
    enrollment.status === 'held' &&
    !!enrollment.hold &&
    Number.isFinite(Date.parse(enrollment.hold.expiresAt)) &&
    Date.parse(enrollment.hold.expiresAt) > now
  )
}

/** Lugares ocupados: vagas confirmadas mais reservas que ainda não venceram. */
export function liveOccupiedSeats(
  enrollments: readonly Pick<LiveEnrollment, 'status' | 'hold'>[],
  now: number,
): number {
  return enrollments.filter((item) => item.status === 'active' || liveSeatHoldCurrent(item, now))
    .length
}

/** O prazo pedido para a reserva, dentro dos limites. */
export function liveSeatHoldExpiry(now: number, requestedMs?: number | null): string {
  const ms = Math.min(
    LIVE_SEAT_HOLD_MAX_MS,
    Math.max(LIVE_SEAT_HOLD_MIN_MS, requestedMs ?? LIVE_SEAT_HOLD_DEFAULT_MS),
  )
  return new Date(now + ms).toISOString()
}

export type LiveSeatConfirmation =
  /** Reserva vigente, ou vencida com lugar livre: confirma. */
  | { kind: 'confirm' }
  /** A mesma compra já confirmou esta vaga (reentrega). */
  | { kind: 'already-confirmed' }
  /** Reserva vencida e turma cheia, ou vaga de outra compra: revisão (outra turma ou devolução). */
  | { kind: 'review'; reason: string }

/**
 * Decide a confirmação de uma vaga reservada quando o pagamento é entregue. `occupiedByOthers` =
 * lugares ocupados SEM contar esta vaga.
 */
export function liveSeatConfirmation(input: {
  enrollment: Pick<LiveEnrollment, 'status' | 'hold' | 'purchase'>
  operationId: string
  capacity: number
  occupiedByOthers: number
  now: number
}): LiveSeatConfirmation {
  const { enrollment } = input
  if (enrollment.status === 'active') {
    if (enrollment.purchase?.operationId === input.operationId) return { kind: 'already-confirmed' }
    return { kind: 'review', reason: 'Esta vaga já foi confirmada por outra compra.' }
  }
  if (enrollment.status === 'revoked')
    return { kind: 'review', reason: 'A vaga reservada foi retirada pela equipe.' }
  if (liveSeatHoldCurrent(enrollment, input.now)) return { kind: 'confirm' }
  if (input.occupiedByOthers < input.capacity) return { kind: 'confirm' }
  return {
    kind: 'review',
    reason:
      'O pagamento chegou depois do prazo da reserva e a turma ficou completa: escolha outra turma ou devolva.',
  }
}

/** Reserva pedida pelo funil na cotação (S2S): a conta autenticada e o perfil escolhido por ela. */
export const LiveSeatHoldCommandSchema = z.strictObject({
  operationId: IdentityUuidSchema,
  cohortId: IdentityUuidSchema,
  accountId: IdentityUuidSchema,
  /** O perfil que participa; `null` = a família escolhe depois (vaga sem criança). */
  profileId: IdentityUuidSchema.nullable(),
  holdMs: z.number().int().min(LIVE_SEAT_HOLD_MIN_MS).max(LIVE_SEAT_HOLD_MAX_MS).optional(),
})
export type LiveSeatHoldCommand = z.infer<typeof LiveSeatHoldCommandSchema>

export const LiveSeatHoldReleaseCommandSchema = z.strictObject({ operationId: IdentityUuidSchema })

/** A reserva como o members devolve (`holdSeat`/`releaseSeatHold`), lida pelo funil. */
export const LiveSeatHoldViewSchema = z.object({
  holdId: IdentityUuidSchema,
  cohortId: IdentityUuidSchema,
  status: z.enum(['active', 'revoked', 'held', 'released']),
  /** A vaga ainda está guardada (ou já confirmada). */
  current: z.boolean(),
  expiresAt: z.iso.datetime({ offset: true }).nullable(),
  courseId: IdentityUuidSchema.nullable(),
  title: z.string(),
  timeZone: z.string(),
  deliveryMode: z.string(),
  occurrencePriceCents: z.number().int().positive().nullable(),
  /**
   * A turma vendida com mínimo (`workshop-formation.ts`): quantas crianças pagas e o prazo de
   * decisão, que entram no texto do ingresso. Ausente = a turma não depende de formação.
   */
  formation: z
    .object({
      minimumPaidSeats: z.number().int().min(1).max(40),
      decisionAt: z.iso.datetime({ offset: true }),
    })
    .nullable()
    .optional(),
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
export type LiveSeatHoldView = z.infer<typeof LiveSeatHoldViewSchema>
