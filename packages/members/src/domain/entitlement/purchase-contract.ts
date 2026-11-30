import { createHash } from 'node:crypto'
import {
  PurchasedAccessPolicySchema,
  PurchaseFulfillmentSnapshotSchema,
} from '@sistemazero/core/commerce'
import { canonicalJson } from '@sistemazero/core/creations/content-fingerprint'
import { DomainError } from '@sistemazero/core/errors'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import type { PurchaseContractProposal } from '../ports/purchase-contract.port'

export class PurchaseContractConflictError extends DomainError {
  readonly code = 'PURCHASE_CONTRACT_CONFLICT'
  constructor() {
    super('O contrato desta compra não corresponde à origem registrada.')
  }
}
export class PurchaseContractUnavailableError extends DomainError {
  readonly code = 'PURCHASE_CONTRACT_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir o contrato da compra.')
  }
}
export class PurchaseContractInvalidError extends DomainError {
  readonly code = 'PURCHASE_CONTRACT_INVALID'
  constructor() {
    super('O contrato de entrega da compra é inválido.')
  }
}
export const PurchaseSourceSchema = z.strictObject({
  kind: z.enum(['payment', 'subscription']),
  id: IdentityUuidSchema,
})
const ProposalSchema = z
  .strictObject({
    accountId: IdentityUuidSchema,
    source: PurchaseSourceSchema,
    fulfillment: PurchaseFulfillmentSnapshotSchema,
    accessPolicy: PurchasedAccessPolicySchema,
    termsVersion: z.string().min(1).max(200),
    billingIntervalMonths: z.number().int().positive().max(1200).nullable(),
    purchasedAt: z.date(),
  })
  .superRefine((value, ctx) => {
    if (
      value.source.kind === 'subscription'
        ? value.accessPolicy.mode !== 'billing_cycle' || value.billingIntervalMonths === null
        : value.accessPolicy.mode === 'billing_cycle' || value.billingIntervalMonths !== null
    )
      ctx.addIssue({ code: 'custom', message: 'Origem e política da compra não correspondem.' })
    if (
      value.fulfillment.stackOnActiveSameOffer === true &&
      (value.source.kind !== 'payment' || value.accessPolicy.mode !== 'fixed')
    )
      ctx.addIssue({
        code: 'custom',
        message: 'A renovação antecipada exige uma compra por prazo fixo.',
      })
  })
export function capturePurchaseContract(input: PurchaseContractProposal) {
  const checked = ProposalSchema.safeParse(input)
  if (!checked.success) throw new PurchaseContractInvalidError()
  const parsed = checked.data,
    proposal = { ...parsed, purchasedAt: new Date(parsed.purchasedAt.getTime()) }
  const { purchasedAt: _time, ...definition } = proposal
  return {
    proposal,
    contractHash: createHash('sha256')
      .update(canonicalJson({ version: 1, ...definition }))
      .digest('hex'),
  }
}
