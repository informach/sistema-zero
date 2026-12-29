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

/**
 * `guardian_pending` (5.3b): o pedido de uma criança de OUTRA família espera o responsável DELA
 * aprovar antes de chegar a quem hospeda (aí vira `pending`). O prazo do pedido continua o mesmo.
 * `cancelled` (MP-45, 23/12/2026): quem pediu desistiu ("Cancelar o pedido") enquanto esperava.
 */
export const ADMISSION_STATUSES = [
  'pending',
  'approved',
  'denied',
  'revoked',
  'expired',
  'guardian_pending',
  'cancelled',
] as const

/**
 * Quem pediu cancela o próprio pedido (MP-45): `POST /v1/admissions/:id/cancel`, sem corpo, pela
 * sessão de quem pediu (a identidade nunca vem do corpo). Só o pedido que ainda espera
 * (`pending` ou `guardian_pending`) vira `cancelled`; o que já tem situação final volta como
 * está. A resposta é a mesma `AdmissionRequestView` da consulta.
 */
export const ADMISSION_CANCEL_ACTION = 'cancel'

/**
 * O pedido visto por quem pediu. A sala (id e geração) só aparece depois de aprovado: antes disso,
 * o pedido não revela nada da sala.
 */
export const AdmissionRequestViewSchema = z.strictObject({
  request: z
    .strictObject({
      id: IdentityUuidSchema,
      status: z.enum(ADMISSION_STATUSES),
      room: z
        .strictObject({
          roomId: IdentityUuidSchema,
          generation: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
        })
        .nullable(),
    })
    .refine((request) => request.room === null || request.status === 'approved', {
      message: 'A sala só aparece no pedido aprovado.',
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
        /**
         * 5.3b: o pedido é de uma criança de outra família, já aprovado pelo responsável dela. O
         * `label` é então o apelido público (nunca nome real, escola ou localização).
         */
        otherFamily: z.boolean().optional(),
        createdAt: z.iso.datetime({ offset: true }),
      }),
    )
    .max(MAX_PENDING_ADMISSIONS_PER_ROOM),
})
export type PendingAdmissions = z.infer<typeof PendingAdmissionsSchema>

/**
 * Etapa 5.3b: recusas do pedido de outra família, com motivo para a tela (o código do contrato
 * segue `SPACE_FORBIDDEN`; o motivo vai em `error.reason`):
 * - `public_nickname_required`: a criança de outra família só aparece pelo apelido público, e
 *   ainda não tem um;
 * - `other_family_adult`: adulto de outra conta não pede (convidado adulto não existe; os
 *   convidados gratuitos da 5.4 são perfis com responsável).
 */
export const ADMISSION_REFUSAL_REASONS = ['public_nickname_required', 'other_family_adult'] as const
export type AdmissionRefusalReason = (typeof ADMISSION_REFUSAL_REASONS)[number]
export const ADMISSION_REFUSAL_TEXT: Record<AdmissionRefusalReason, string> = {
  public_nickname_required:
    'Para pedir para entrar na sala de outra família, você precisa de um apelido. Peça a um responsável para escolher um.',
  other_family_adult:
    'Por enquanto, só crianças de outra família podem pedir para entrar nesta sala.',
}

/** Pedidos esperando o responsável de uma criança, vistos por ele (5.3b). */
export const GUARDIAN_PENDING_ADMISSIONS_MAX = 20
/** O apelido público tem de 2 a 40 caracteres (`ParentProfileDetailsChangesSchema`). */
const PublicLabelSchema = z.string().min(1).max(60)

/**
 * O que o responsável vê dos pedidos da SUA criança para entrar em salas de outra família: o
 * apelido público de quem hospeda, o público da sala e os prazos. Nunca o nome real de ninguém.
 */
export const GuardianAdmissionsSchema = z.strictObject({
  requests: z
    .array(
      z.strictObject({
        id: IdentityUuidSchema,
        /** A criança que pediu (a do responsável). */
        profileId: IdentityUuidSchema,
        hostLabel: PublicLabelSchema,
        audience: z.enum(['kids', 'adult']),
        createdAt: z.iso.datetime({ offset: true }),
        expiresAt: z.iso.datetime({ offset: true }),
      }),
    )
    .max(GUARDIAN_PENDING_ADMISSIONS_MAX),
})
export type GuardianAdmissions = z.infer<typeof GuardianAdmissionsSchema>

/**
 * O corpo da aprovação do responsável: `trust` marca quem hospeda como criança amiga (vínculo de
 * confiança); os próximos pedidos da criança para as salas dela pulam a espera do responsável.
 * A identidade de quem decide vem só da sessão.
 */
export const GuardianAdmissionDecisionSchema = z.strictObject({
  trust: z.boolean().optional(),
})
export type GuardianAdmissionDecision = z.infer<typeof GuardianAdmissionDecisionSchema>

/** Vínculos de confiança ativos por criança. */
export const MAX_TRUSTED_PLAY_LINKS = 50

/**
 * Os vínculos de confiança de uma criança (5.3b), vistos pelo responsável: só o apelido público
 * da criança amiga. O id da criança amiga nunca sai (não enumera crianças).
 */
export const TrustedPlayLinksSchema = z.strictObject({
  links: z
    .array(
      z.strictObject({
        id: IdentityUuidSchema,
        profileId: IdentityUuidSchema,
        friendLabel: PublicLabelSchema,
        createdAt: z.iso.datetime({ offset: true }),
      }),
    )
    .max(MAX_TRUSTED_PLAY_LINKS),
})
export type TrustedPlayLinks = z.infer<typeof TrustedPlayLinksSchema>

/**
 * Pergunta S2S do Multiplayer ao Members sobre pessoas de outra família (5.3b), com o mesmo token
 * da `hosting-decision`. Só ids; a resposta nunca leva nome real:
 * - `public-nicknames`: o apelido público de cada perfil (do Auth; sem apelido = `null`);
 * - `guardianship`: a conta (adulta, a da sessão própria de quem decide) é responsável vigente da
 *   criança agora? (a mesma condição do `subject-standing` da criança).
 */
export const PLAY_PEOPLE_MAX_PROFILES = 16
export const PlayPeopleRequestSchema = z.discriminatedUnion('op', [
  z.strictObject({
    op: z.literal('public-nicknames'),
    profileIds: z.array(IdentityUuidSchema).min(1).max(PLAY_PEOPLE_MAX_PROFILES),
  }),
  z.strictObject({
    op: z.literal('guardianship'),
    accountId: IdentityUuidSchema,
    profileId: IdentityUuidSchema,
  }),
])
export type PlayPeopleRequest = z.infer<typeof PlayPeopleRequestSchema>

export const PlayPeopleResponseSchema = z.discriminatedUnion('op', [
  z.strictObject({
    op: z.literal('public-nicknames'),
    nicknames: z
      .array(
        z.strictObject({
          profileId: IdentityUuidSchema,
          publicNickname: z.string().min(1).max(40).nullable(),
        }),
      )
      .max(PLAY_PEOPLE_MAX_PROFILES),
  }),
  z.strictObject({
    op: z.literal('guardianship'),
    accountId: IdentityUuidSchema,
    profileId: IdentityUuidSchema,
    guardian: z.boolean(),
  }),
])
export type PlayPeopleResponse = z.infer<typeof PlayPeopleResponseSchema>

/** Rota privada do Members (sem rota no gateway), com o `HOSTING_DECISIONS_TOKEN_HEADER`. */
export const PLAY_PEOPLE_PATH = '/members/internal/multiplayer/play-people'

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
