import { FamilyCommerceCoverageService } from './application/commerce/family-commerce-coverage.service'
import { createCurrentFamilyDependency } from './family-dependency.composition'
import { createFamilyCommerceAuthorityHttpGateway } from './infrastructure/gateways/family-commerce-authority-http.gateway'
import type { Database } from './infrastructure/persistence/drizzle/db'
import { DrizzleFamilyCommerceCoverageRepository } from './infrastructure/persistence/drizzle/family-commerce-coverage.repository'

export function familyCommerceAuthority(input: {
  clock: () => Date
  env: Readonly<{ AUTH_BASE_URL?: string; AUTH_INTERNAL_TOKEN?: string }>
}) {
  return input.env.AUTH_BASE_URL && input.env.AUTH_INTERNAL_TOKEN
    ? createFamilyCommerceAuthorityHttpGateway({
        baseUrl: input.env.AUTH_BASE_URL,
        internalToken: input.env.AUTH_INTERNAL_TOKEN,
        clock: input.clock,
      })
    : undefined
}

/** Mantém a composição comercial fora dos módulos de aprendizagem/identidade. */
export function familyCommerceCoverageHttpDeps(input: {
  db: Database
  clock: () => Date
  env: Readonly<{ AUTH_BASE_URL?: string; AUTH_INTERNAL_TOKEN?: string }>
}) {
  return new FamilyCommerceCoverageService({
    authority: familyCommerceAuthority(input),
    reader: new DrizzleFamilyCommerceCoverageRepository(input.db),
    dependency: createCurrentFamilyDependency(input),
    clock: input.clock,
  })
}
