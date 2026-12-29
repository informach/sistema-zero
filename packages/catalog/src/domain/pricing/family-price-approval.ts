import { Sha256Schema } from '@sistemazero/core/contracts'
import {
  type FamilyPriceApproval,
  FamilyPriceApprovalKindSchema,
  FamilyPriceApprovalScopeSchema,
} from '@sistemazero/core/family-commerce'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'

/** Registro do aceite humano: quem aceitou, o documento conferido e o que ele cobre. */
export const RegisterFamilyPriceApprovalSchema = z.strictObject({
  approvalId: IdentityUuidSchema,
  kind: FamilyPriceApprovalKindSchema,
  scope: FamilyPriceApprovalScopeSchema,
  /** Revisões exatas aceitas; oferta e fonte são derivadas delas pelo Catalog. */
  revisionIds: z
    .array(IdentityUuidSchema)
    .min(1)
    .max(100)
    .refine((ids) => new Set(ids).size === ids.length, 'Revisão repetida.'),
  documentUrl: z
    .url()
    .max(2_000)
    .refine((url) => new URL(url).protocol === 'https:', 'Documento exige HTTPS.'),
  documentSha256: Sha256Schema,
  actorUserId: IdentityUuidSchema,
})
export type RegisterFamilyPriceApproval = z.infer<typeof RegisterFamilyPriceApprovalSchema>

export const RevokeFamilyPriceApprovalSchema = z.strictObject({
  approvalId: IdentityUuidSchema,
  actorUserId: IdentityUuidSchema,
  reason: z.string().trim().min(1).max(500),
})
export type RevokeFamilyPriceApproval = z.infer<typeof RevokeFamilyPriceApprovalSchema>

/**
 * Motivo para o aceite não autorizar a publicação da revisão, ou `null`.
 * Aceite revogado, de outro tipo ou de outra revisão (inclusive anterior da mesma oferta)
 * não serve. A revisão fixa oferta, preço, termos, garantia e fonte.
 */
export function approvalRefusal(
  approval: FamilyPriceApproval | undefined,
  expected: Readonly<{ kind: FamilyPriceApproval['kind']; revisionId: string }>,
): string | null {
  const label = expected.kind === 'pricing' ? 'O aceite de preço' : 'A qualificação da entrega'
  if (!approval) return `${label} não foi registrado.`
  if (approval.kind !== expected.kind) return `${label} referencia um registro de outro tipo.`
  if (approval.state !== 'active') return `${label} foi revogado.`
  if (!approval.revisionIds.includes(expected.revisionId)) return `${label} não cobre esta revisão.`
  return null
}
