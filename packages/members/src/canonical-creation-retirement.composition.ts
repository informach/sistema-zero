import { CanonicalCreationRetirementService } from './application/admin/creation-cleanup/canonical-creation-retirement.service'
import { DrizzleCanonicalCreationRetirementRepository } from './infrastructure/persistence/drizzle/canonical-creation-retirement.repository'
import type { Database } from './infrastructure/persistence/drizzle/db'

export function createCanonicalCreationRetirement(input: {
  db: Database
  clock: () => Date
  env: Readonly<{ INTERNAL_API_TOKEN?: string }>
}) {
  return {
    httpDeps: {
      canonicalCreationRetirement: {
        internalToken: input.env.INTERNAL_API_TOKEN,
        service: new CanonicalCreationRetirementService(
          new DrizzleCanonicalCreationRetirementRepository(input.db, input.clock),
          input.clock,
        ),
      },
    },
  }
}
