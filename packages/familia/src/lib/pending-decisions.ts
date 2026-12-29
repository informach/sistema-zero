import { ParentConsentChangesSchema } from '@sistemazero/core/consents'
import { GuardianManagementViewSchema } from '@sistemazero/core/family-identity/guardian-management'
import { maskFamilyInvitationEmail } from '@sistemazero/core/family-membership/nickname'
import { PedidosMuralDoResponsavelSchema } from '@sistemazero/core/mural/pedidos'
import { z } from 'zod'
import { lerPedidosDeJogo } from './multiplayer-responsavel'

/**
 * As decisões que esperam pelo responsável (Mesa da família, 15/12/2026): o número amarelo de
 * "Minha família" no menu e o bloco "Precisa de você" do Início. Cada leitura falha sozinha: o que
 * não deu para ler não entra, e nunca vira "nada pendente" escondendo um erro de outra criança.
 */
export const PendingDecisionSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    kind: z.literal('aparelho'),
    profileId: z.string(),
    name: z.string(),
    title: z.string(),
    action: z.string(),
  }),
  z.strictObject({
    kind: z.literal('mural'),
    profileId: z.string(),
    name: z.string(),
    pedidoId: z.string(),
    titulo: z.string(),
  }),
  z.strictObject({
    kind: z.literal('autorizacao'),
    profileId: z.string(),
    name: z.string(),
    purpose: z.string(),
  }),
  z.strictObject({
    /** Multiplayer (5.3b): a criança foi chamada para a sala de outra família. */
    kind: z.literal('jogo'),
    profileId: z.string(),
    name: z.string(),
    pedidoId: z.string(),
    hostLabel: z.string(),
    audience: z.enum(['kids', 'adult']),
    expiresAt: z.string(),
  }),
  z.strictObject({
    kind: z.literal('responsavel'),
    profileId: z.string(),
    name: z.string(),
    email: z.string(),
  }),
])
export type PendingDecision = z.infer<typeof PendingDecisionSchema>

export const PendingDecisionsSchema = z.strictObject({
  count: z.number().int().min(0),
  items: z.array(PendingDecisionSchema).max(400),
})
export type PendingDecisions = z.infer<typeof PendingDecisionsSchema>

export interface PendingChild {
  id: string
  name: string
}

const SETE_DIAS = 7 * 24 * 60 * 60 * 1000

/** Os pedidos do Mural que esperam pela decisão. */
export function muralDecisions(child: PendingChild, body: unknown): PendingDecision[] {
  const parsed = PedidosMuralDoResponsavelSchema.safeParse(body)
  if (!parsed.success || parsed.data.profileId !== child.id) return []
  return parsed.data.pedidos.map((pedido) => ({
    kind: 'mural',
    profileId: child.id,
    name: child.name,
    pedidoId: pedido.id,
    titulo: pedido.titulo,
  }))
}

/** As autorizações que mudaram de versão depois que a pessoa permitiu. */
export function consentDecisions(child: PendingChild, body: unknown): PendingDecision[] {
  const parsed = ParentConsentChangesSchema.safeParse(body)
  if (!parsed.success || parsed.data.profileId !== child.id) return []
  return parsed.data.changes.map((change) => ({
    kind: 'autorizacao',
    profileId: child.id,
    name: child.name,
    purpose: change.purpose,
  }))
}

/** Quem aceitou acompanhar a criança nos últimos 7 dias (só o responsável principal lê). */
export function guardianDecisions(
  child: PendingChild,
  body: unknown,
  now: number,
): PendingDecision[] {
  const parsed = GuardianManagementViewSchema.safeParse(body)
  if (!parsed.success || parsed.data.profileId !== child.id) return []
  const desde = now - SETE_DIAS
  return parsed.data.invitations
    .filter(
      (invitation) =>
        invitation.state === 'accepted' &&
        invitation.acceptedAt !== null &&
        invitation.acceptedAt !== undefined &&
        Date.parse(invitation.acceptedAt) >= desde,
    )
    .map((invitation) => ({
      kind: 'responsavel',
      profileId: child.id,
      name: child.name,
      email: maskFamilyInvitationEmail(invitation.recipientEmail),
    }))
}

/** Os pedidos de jogo de outra família que esperam o responsável da criança (Multiplayer, 5.3b). */
export function jogoDecisions(child: PendingChild, body: unknown): PendingDecision[] {
  return lerPedidosDeJogo(child.id, body).map((pedido) => ({
    kind: 'jogo',
    profileId: child.id,
    name: child.name,
    pedidoId: pedido.id,
    hostLabel: pedido.hostLabel,
    audience: pedido.audience,
    expiresAt: pedido.expiresAt,
  }))
}
