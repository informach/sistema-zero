import {
  type FamilyRenewalTarget,
  sameFamilyRenewalTarget,
} from '@sistemazero/core/commerce/family-renewal'
import { FAMILY_ADULT_CAPACITY } from '@sistemazero/core/family-membership'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import type { CurrentFamilyAccountAuthority } from './account-authority'
import { FamilyOrderConflictError } from './ports'

export type FamilyBillingParticipantsProof = Readonly<{
  familyId: string
  adultAccountIds: readonly string[]
  assertCurrent(): void
  remainingMs(): number
}>
export interface FamilyRenewalFamilySource {
  capture(accountId: string, familyId: string): Promise<FamilyBillingParticipantsProof>
}
/** Destinatários atuais somente; nunca prova que quem consulta pode cancelar o contrato. */
export interface FamilyBillingRecipientSource {
  capture(familyId: string): Promise<FamilyBillingParticipantsProof>
}
const Recipients = z
  .array(IdentityUuidSchema)
  .max(FAMILY_ADULT_CAPACITY)
  .refine((ids) => new Set(ids).size === ids.length)

/** Sessão própria atual; a compra original precisa ser reconferida nos fatos do contrato. */
export class CurrentFamilyRenewalAuthority {
  private constructor(
    readonly account: CurrentFamilyAccountAuthority,
    readonly familyId: string,
    readonly actorId: string,
    readonly recipientAccountIds: readonly string[],
    private readonly purchaseTarget: FamilyRenewalTarget | null,
  ) {}

  static async capture(
    source: FamilyRenewalFamilySource,
    account: CurrentFamilyAccountAuthority,
    accountId: string,
    familyId: string,
  ) {
    account.assertAccount(accountId)
    const proof = await source.capture(accountId, familyId)
    account.restrictBy(proof)
    const recipients = Recipients.min(1).parse(proof.adultAccountIds)
    if (proof.familyId !== familyId || !recipients.includes(accountId))
      throw new FamilyOrderConflictError('A conta não administra a cobrança desta família.')
    const result = new CurrentFamilyRenewalAuthority(
      account,
      familyId,
      accountId,
      Object.freeze([...recipients]),
      null,
    )
    result.assertFor(familyId)
    return result
  }
  static async captureOriginalPurchaser(
    source: FamilyBillingRecipientSource,
    account: CurrentFamilyAccountAuthority,
    accountId: string,
    familyId: string,
    target: FamilyRenewalTarget,
  ) {
    account.assertAccount(accountId)
    const proof = await source.capture(familyId)
    account.restrictBy(proof)
    if (proof.familyId !== familyId)
      throw new FamilyOrderConflictError('Contrato familiar divergente.')
    const result = new CurrentFamilyRenewalAuthority(
      account,
      familyId,
      accountId,
      Object.freeze([...Recipients.parse(proof.adultAccountIds)]),
      Object.freeze({ ...target }),
    )
    result.assertFor(familyId)
    return result
  }
  get kind(): 'financial_adult' | 'original_purchaser' {
    return this.purchaseTarget === null ? 'financial_adult' : 'original_purchaser'
  }
  assertFamilyListAccess(familyId: string) {
    this.assertFor(familyId)
    if (this.purchaseTarget)
      throw new FamilyOrderConflictError('Esta consulta exige participação financeira atual.')
  }
  assertContract(
    order: { id: string; familyId: string; accountId: string },
    target: FamilyRenewalTarget,
  ) {
    this.assertFor(order.familyId)
    if (
      order.id !== target.orderId ||
      (this.purchaseTarget &&
        (order.accountId !== this.actorId || !sameFamilyRenewalTarget(this.purchaseTarget, target)))
    )
      throw new FamilyOrderConflictError('A conta não contratou este pacote.')
  }
  assertFor(familyId: string) {
    this.account.assertAccount(this.actorId)
    if (this.familyId !== familyId)
      throw new FamilyOrderConflictError('Contrato familiar divergente.')
  }
}
