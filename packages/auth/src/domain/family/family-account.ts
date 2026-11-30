import { type FamilyAccount, FamilyAccountSchema } from '@sistemazero/core/family-identity'
import { FamilyStateConflictError } from './family.errors'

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
}
