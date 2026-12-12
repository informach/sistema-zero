import type { Logger } from '@sistemazero/core/logging'
import { CurrentFamilyDependencyService } from './application/access-rights/current-family-dependency.service'
import { FamilyDependencyReconciliationService } from './application/access-rights/family-dependency-reconciliation.service'
import { FamilyDependencyAdmission } from './application/profile-admission/family-dependency-admission'
import { createFamilyDependencyChangesHttpGateway } from './infrastructure/gateways/family-dependency-changes-http.gateway'
import { createFamilyDependencyFactsHttpGateway } from './infrastructure/gateways/family-dependency-facts-http.gateway'
import { DrizzleAccessRightsRepository } from './infrastructure/persistence/drizzle/access-rights.repository'
import { DrizzleCurrentDemoDependencyReader } from './infrastructure/persistence/drizzle/current-demo-dependency.reader'
import type { Database } from './infrastructure/persistence/drizzle/db'
import { DrizzleFamilyDependencyChangesInbox } from './infrastructure/persistence/drizzle/family-dependency-changes.inbox'
import { DrizzleFamilyDependencyReconciliationRepository } from './infrastructure/persistence/drizzle/family-dependency-reconciliation.repository'
import { DrizzleFamilyDependencySourceReader } from './infrastructure/persistence/drizzle/family-dependency-source.reader'

type DependencyInput = {
  clock: () => Date
  env: Readonly<{ AUTH_BASE_URL?: string; AUTH_INTERNAL_TOKEN?: string }>
}
function dependencyFacts(input: DependencyInput) {
  return createFamilyDependencyFactsHttpGateway({
    baseUrl: input.env.AUTH_BASE_URL,
    internalToken: input.env.AUTH_INTERNAL_TOKEN,
    clock: input.clock,
  })
}
export function createCurrentFamilyDependency(input: DependencyInput) {
  return new CurrentFamilyDependencyService({ facts: dependencyFacts(input), clock: input.clock })
}
export function createCurrentDemoDependency(input: DependencyInput & { db: Database }) {
  return new DrizzleCurrentDemoDependencyReader(input.db, createCurrentFamilyDependency(input))
}
/** Apenas composição com Database principal; transações chamam a projeção On sem RPC. */
export function createCurrentAccessRights(input: DependencyInput & { db: Database }) {
  return new DrizzleAccessRightsRepository(input.db, {
    reader: createCurrentFamilyDependency(input),
    clock: input.clock,
  })
}

export function createFamilyDependencyAdmission(input: {
  db: Database
  clock: () => Date
  env: Readonly<{ AUTH_BASE_URL?: string; AUTH_INTERNAL_TOKEN?: string }>
}) {
  return new FamilyDependencyAdmission({
    sources: new DrizzleFamilyDependencySourceReader(input.db),
    facts: dependencyFacts(input),
    clock: input.clock,
  })
}

export function createFamilyDependencyReconciliation(
  input: DependencyInput & { db: Database; logger: Logger },
  dependency: FamilyDependencyAdmission,
) {
  return new FamilyDependencyReconciliationService({
    repository: new DrizzleFamilyDependencyReconciliationRepository(input.db),
    dependency,
    changes: createFamilyDependencyChangesHttpGateway({
      baseUrl: input.env.AUTH_BASE_URL,
      internalToken: input.env.AUTH_INTERNAL_TOKEN,
      clock: input.clock,
    }),
    inbox: new DrizzleFamilyDependencyChangesInbox(input.db),
    clock: input.clock,
    logger: input.logger,
  })
}
