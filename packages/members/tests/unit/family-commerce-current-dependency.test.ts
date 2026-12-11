import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import type { AuthorityWindowClock } from '@sistemazero/core/contracts'
import { CurrentFamilyDependencyService } from '../../src/application/access-rights/current-family-dependency.service'
import { FamilyCommerceCoverageService } from '../../src/application/commerce/family-commerce-coverage.service'
import { ParentAuthorityUnavailableError } from '../../src/domain/parent-controls/errors'
import type { FamilyCheckoutScope } from '../../src/domain/ports/family-commerce-authority.port'

// Somente coordenação do caso de uso. A persistência e a emissão Auth têm provas SQL separadas.
const base = Date.parse('2026-12-11T12:00:00.000Z'),
  accountId = randomUUID(),
  familyId = randomUUID(),
  profileId = randomUUID()
const scope: FamilyCheckoutScope = {
  op: 'checkout_scope',
  accountId,
  checkedAt: new Date(base).toISOString(),
  validUntil: new Date(base + 2000).toISOString(),
  family: { familyId, familyVersion: 1, profileIds: [profileId], legacyAccountIds: [] },
}
const coverage = {
  asOf: new Date(base).toISOString(),
  activeFamilyPlan: null,
  admittedProfiles: 1,
  gameCoveredProfiles: 0,
  freeToolsCoveredProfiles: 0,
  libraries: [],
}
function setup(expireAfterSelection = false, independent = false) {
  let now = base,
    original: AuthorityWindowClock | undefined,
    factsCalls = 0,
    coverageCalls = 0
  const order: string[] = [],
    clock = () => new Date(now)
  const dependency = new CurrentFamilyDependencyService({
    clock,
    facts: {
      read: async (request) => {
        factsCalls++
        order.push('facts')
        return {
          source: 'auth-family-dependency-facts-v1',
          request,
          checkedAt: request.window.checkedAt,
          validUntil: request.window.validUntil,
          records: request.profileIds.map((id) => ({
            state: 'known',
            profileId: id,
            familyId,
            profileAgeVersion: 2,
            dependentUntil: new Date(base + 60000).toISOString(),
          })),
        }
      },
    },
  })
  const service = new FamilyCommerceCoverageService({
    clock,
    dependency,
    authority: {
      checkoutScope: async () => {
        order.push('authority')
        return scope
      },
      selectionScope: async () => {
        throw new Error('Fora desta prova.')
      },
    },
    reader: {
      financialProfiles: async (_scope, window) => {
        order.push('selection')
        original = window
        if (expireAfterSelection) now = base + 2000
        return independent ? [] : [profileId]
      },
      read: async (_scope, _now, assertCurrent, _libraries, context) => {
        order.push('coverage')
        coverageCalls++
        assertCurrent()
        expect(context?.window).toBe(original)
        expect(context?.dependency?.license(profileId).state).toBe(
          independent ? undefined : 'known',
        )
        return coverage
      },
    },
  })
  return { service, order, factsCalls: () => factsCalls, coverageCalls: () => coverageCalls }
}

test('cotação prepara fatos entre seleção fechada e snapshot final, na mesma janela', async () => {
  const current = setup(),
    result = await current.service.read({ accountId, familyId })
  expect(current.order).toEqual(['authority', 'selection', 'facts', 'coverage'])
  expect(result.validUntil).toBe(new Date(base + 2000).toISOString())
})

test('expirar na seleção não abre outro prazo nem envia RPC ou consulta positiva', async () => {
  const current = setup(true)
  const cause = await current.service.read({ accountId, familyId }).then(
    () => null,
    (error: unknown) => error,
  )
  expect(cause).toBeInstanceOf(ParentAuthorityUnavailableError)
  expect(current.factsCalls()).toBe(0)
  expect(current.coverageCalls()).toBe(0)
})

test('cobertura independente dispensa consulta financeira', async () => {
  const current = setup(false, true)
  expect((await current.service.read({ accountId, familyId })).coverage.admittedProfiles).toBe(1)
  expect(current.factsCalls()).toBe(0)
})
