import type {
  FamilyProfileAllocationChoice,
  FamilyProfileAllocationPageSchema,
  FamilyProfileAllocationQuery,
  FamilyProfileAllocationReceiptSchema,
  FamilyProfileAllocationRelease,
} from '@sistemazero/core/profile-admission'
import type { z } from 'zod'
import type { PreparedFamilyDependency } from '../access-rights/prepared-family-dependency'

export interface FamilyAllocationWindow {
  readonly actorId: string
  readonly familyId: string
  readonly validUntil: string
  assertCurrent(): Date
  remainingMs(): number
}
export interface FamilyProfileAllocationsRepository {
  allocate(
    command: FamilyProfileAllocationChoice,
    window: FamilyAllocationWindow,
    dependency?: PreparedFamilyDependency,
  ): Promise<z.infer<typeof FamilyProfileAllocationReceiptSchema>>
  release(
    command: FamilyProfileAllocationRelease,
    window: FamilyAllocationWindow,
  ): Promise<z.infer<typeof FamilyProfileAllocationReceiptSchema>>
  list(
    query: FamilyProfileAllocationQuery,
    window: FamilyAllocationWindow,
  ): Promise<z.infer<typeof FamilyProfileAllocationPageSchema>>
}
