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
  .min(1)
  .max(FAMILY_ADULT_CAPACITY)
  .refine((ids) => new Set(ids).size === ids.length)

/** Current own session + current billing membership; neither guardianship nor historical payer. */
export class CurrentFamilyRenewalAuthority {
  private constructor(
    readonly account: CurrentFamilyAccountAuthority,
    readonly familyId: string,
    readonly actorId: string,
    readonly recipientAccountIds: readonly string[],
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
    const recipients = Recipients.parse(proof.adultAccountIds)
    if (proof.familyId !== familyId || !recipients.includes(accountId))
      throw new FamilyOrderConflictError('A conta não administra a cobrança desta família.')
    const result = new CurrentFamilyRenewalAuthority(
      account,
      familyId,
      accountId,
      Object.freeze([...recipients]),
    )
    result.assertFor(familyId)
    return result
  }
  assertFor(familyId: string) {
    this.account.assertAccount(this.actorId)
    if (this.familyId !== familyId)
      throw new FamilyOrderConflictError('Contrato familiar divergente.')
  }
}
