import { type FamilyAccount, FamilyAccountSchema } from '@sistemazero/core/family-identity'
import { FamilyStateConflictError } from './family.errors'

/** One transition definition for aggregate commands and the atomic SQL removal worker. */
export const FAMILY_PRINCIPAL_REMOVAL_TRANSITIONS = [
  { from: 'active', to: 'recovery_pending' },
  { from: 'closed', to: 'closed' },
] as const

/** Estado da família, independente da existência do comprador ou de um login principal. */
export class FamilyAccountAggregate {
  private constructor(private state: FamilyAccount) {}

  static create(id: string, principalUserId: string, now: Date): FamilyAccountAggregate {
    return new FamilyAccountAggregate(
      FamilyAccountSchema.parse({
        id,
        principalUserId,
        state: 'active',
        version: 1,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      }),
    )
  }

  static restore(snapshot: FamilyAccount): FamilyAccountAggregate {
    return new FamilyAccountAggregate(FamilyAccountSchema.parse(snapshot))
  }

  toSnapshot(): FamilyAccount {
    return { ...this.state }
  }

  losePrincipal(principalUserId: string, now: Date): void {
    if (this.state.state === 'recovery_pending' && this.state.principalUserId === null) return
    if (this.state.state !== 'active' || this.state.principalUserId !== principalUserId)
      throw new FamilyStateConflictError()
    this.state = FamilyAccountSchema.parse({
      ...this.state,
      principalUserId: null,
      state: 'recovery_pending',
      version: this.state.version + 1,
      updatedAt: now.toISOString(),
    })
  }

  /** Adult identity removal releases the FK without reopening a closed family or promoting a guardian. */
  releasePrincipalForAccountRemoval(principalUserId: string, now: Date): void {
    if (
      this.state.principalUserId === null &&
      ['closed', 'recovery_pending'].includes(this.state.state)
    )
      return
    const transition = FAMILY_PRINCIPAL_REMOVAL_TRANSITIONS.find(
      (value) => value.from === this.state.state,
    )
    if (
      !transition ||
      this.state.principalUserId !== principalUserId ||
      this.state.version >= 2_147_483_647
    )
      throw new FamilyStateConflictError()
    this.state = FamilyAccountSchema.parse({
      ...this.state,
      state: transition.to,
      principalUserId: null,
      version: this.state.version + 1,
      updatedAt: now.toISOString(),
    })
  }
}
