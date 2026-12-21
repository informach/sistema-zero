import { z } from 'zod'
import { IdentityUuidSchema } from '../identity'

/**
 * Convites fechados das salas (Etapa 5.3, MP-19). O código é de alta entropia (32 bytes em
 * base64url) e o serviço guarda só o hash. Conhecer o código não dá lugar: ele só deixa PEDIR a
 * entrada, que quem hospeda aprova. Consultar um código inválido, vencido ou de sala fechada
 * responde igual, sem dizer de quem é a sala nem quem está nela.
 */

/** Sem uso, o convite vence em 24 h; com uso, nunca passa de 7 dias (contratos, MP-19). */
export const INVITATION_IDLE_MS = 24 * 60 * 60_000
export const INVITATION_MAX_MS = 7 * 24 * 60 * 60_000
/** O pedido de entrada espera a decisão de quem hospeda por até 10 minutos. */
export const ADMISSION_REQUEST_TTL_MS = 10 * 60_000
/** Pedidos esperando ao mesmo tempo numa sala: acima disso, o pedido novo é recusado. */
export const MAX_PENDING_ADMISSIONS_PER_ROOM = 8

export const InvitationCodeSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/)

export const InvitationIssuedSchema = z.strictObject({
  invitation: z.strictObject({
    id: IdentityUuidSchema,
    code: InvitationCodeSchema,
    expiresAt: z.iso.datetime({ offset: true }),
  }),
})
export type InvitationIssued = z.infer<typeof InvitationIssuedSchema>

/** O mínimo para a tela de quem recebeu o código: o público da sala e até quando vale. */
export const InvitationResolvedSchema = z.strictObject({
  invitation: z.strictObject({
    audience: z.enum(['kids', 'adult']),
    expiresAt: z.iso.datetime({ offset: true }),
  }),
})
export type InvitationResolved = z.infer<typeof InvitationResolvedSchema>

export const ADMISSION_STATUSES = ['pending', 'approved', 'denied', 'revoked', 'expired'] as const

/**
 * O pedido visto por quem pediu. A sala (id e geração) só aparece depois de aprovado: antes disso,
 * o pedido não revela nada da sala.
 */
export const AdmissionRequestViewSchema = z.strictObject({
  request: z.strictObject({
    id: IdentityUuidSchema,
    status: z.enum(ADMISSION_STATUSES),
    room: z
      .strictObject({
        roomId: IdentityUuidSchema,
        generation: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
      })
      .nullable(),
  }),
})
export type AdmissionRequestView = z.infer<typeof AdmissionRequestViewSchema>

/** Os pedidos esperando, vistos só por quem hospeda: o nome de exibição e quando pediu. */
export const PendingAdmissionsSchema = z.strictObject({
  requests: z
    .array(
      z.strictObject({
        id: IdentityUuidSchema,
        label: z.string().min(1).max(60),
        createdAt: z.iso.datetime({ offset: true }),
      }),
    )
    .max(MAX_PENDING_ADMISSIONS_PER_ROOM),
})
export type PendingAdmissions = z.infer<typeof PendingAdmissionsSchema>

/** Gera um código novo (só no servidor; o cliente nunca escolhe o código). */
export function newInvitationCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')
}

/** Somente motivos predefinidos. A denúncia de sala não recebe texto livre. */
export const RoomReportSchema = z.strictObject({
  reason: z.enum(['unsafe-content', 'unexpected-player', 'other']),
})
