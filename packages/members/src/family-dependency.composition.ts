import { FamilyDependencyAdmission } from './application/profile-admission/family-dependency-admission'
import { createFamilyDependencyFactsHttpGateway } from './infrastructure/gateways/family-dependency-facts-http.gateway'
import type { Database } from './infrastructure/persistence/drizzle/db'
import { DrizzleFamilyDependencySourceReader } from './infrastructure/persistence/drizzle/family-dependency-source.reader'

export function createFamilyDependencyAdmission(input: {
  db: Database
  clock: () => Date
  env: Readonly<{ AUTH_BASE_URL?: string; AUTH_INTERNAL_TOKEN?: string }>
}) {
  return new FamilyDependencyAdmission({
    sources: new DrizzleFamilyDependencySourceReader(input.db),
    facts: createFamilyDependencyFactsHttpGateway({
      baseUrl: input.env.AUTH_BASE_URL,
      internalToken: input.env.AUTH_INTERNAL_TOKEN,
      clock: input.clock,
    }),
    clock: input.clock,
  })
}
