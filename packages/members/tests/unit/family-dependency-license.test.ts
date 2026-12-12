import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { createAuthorityWindow } from '@sistemazero/core/contracts'
import { FamilyDependencyFactsSchema } from '@sistemazero/core/family-continuity'
import { licenseCoverage } from '../../src/domain/access-rights/access-decision'
import type {
  FamilyDependencyLicense,
  GrantEvidence,
} from '../../src/domain/access-rights/access-facts'
import { FamilyDependencyUnavailableError } from '../../src/domain/access-rights/family-dependency.errors'
import { FamilyDependencySnapshot } from '../../src/domain/access-rights/family-dependency-snapshot'
import { WORK_CONTINUITY_POLICY } from '../../src/domain/access-rights/work-continuity'
import { PURCHASE_FULFILLMENT_POLICY } from '../../src/domain/commerce/purchase-delivery'

// Fatos sintéticos explícitos: qualifica política/protocolo, não emissão de identidade Auth.
const at = Date.parse('2026-12-11T12:00:00.000Z'),
  profileId = randomUUID(),
  familyId = randomUUID(),
  courseId = randomUUID()
const selection = {
  profileId,
  resource: { kind: 'course', courseId },
  action: 'start',
} satisfies Parameters<typeof licenseCoverage>[0]
function fact(cut = at + 60000): Extract<FamilyDependencyLicense, { state: 'known' }> {
  return {
    state: 'known',
    profileId,
    familyId,
    profileAgeVersion: 8,
    dependentUntil: new Date(cut).toISOString(),
    window: {
      checkedAt: new Date(at).toISOString(),
      validUntil: new Date(at + 2000).toISOString(),
    },
  }
}
test('native financial continuity uses the original fact lease without recreating a child allocation', () => {
  const base = evidence(fact(at - 1000))
  const source = { kind: 'work_continuity' as const, id: randomUUID(), version: 1 }
  const resource = { kind: 'activity_attempt' as const, attemptId: randomUUID() }
  const continuation: GrantEvidence = {
    ...base,
    allocation: null,
    source: { ...source, state: 'confirmed' },
    grant: {
      ...base.grant,
      source,
      beneficiary: { kind: 'profile', profileId },
      resource,
      actions: ['read', 'export'],
      endsAt: new Date(at + 90 * 86_400_000).toISOString(),
      policyVersion: WORK_CONTINUITY_POLICY,
    },
  }
  const query = { profileId, resource, action: 'export' as const }
  expect(licenseCoverage(query, [continuation], new Date(at))).toMatchObject({
    state: 'covered',
    validUntil: at + 2000,
  })
  expect(licenseCoverage(query, [continuation], new Date(at + 2000)).state).not.toBe('covered')
  expect(
    licenseCoverage({ ...query, action: 'start' }, [continuation], new Date(at)).state,
  ).not.toBe('covered')
})

function evidence(familyDependency: FamilyDependencyLicense | null): GrantEvidence {
  const grantId = randomUUID(),
    source = {
      kind: 'purchase',
      id: randomUUID(),
      version: 1,
    } satisfies GrantEvidence['grant']['source']
  return {
    familyDependency,
    grant: {
      id: grantId,
      source,
      beneficiary: { kind: 'family', familyId },
      resource: { kind: 'digital_catalog', audience: 'family' },
      actions: ['start', 'read'],
      status: 'active',
      policyVersion: PURCHASE_FULFILLMENT_POLICY,
      startsAt: new Date(at - 10000).toISOString(),
      endsAt: null,
    },
    source: { ...source, state: 'confirmed' },
    allocation: {
      grantId,
      profileId,
      owner: { kind: 'family', familyId },
      state: 'active',
      version: 1,
      startsAt: new Date(at - 10000).toISOString(),
      endsAt: null,
    },
  }
}

test('fato atual limita a licença ao corte civil e à janela factual original', () => {
  const row = evidence(fact(at + 1000)),
    coverage = licenseCoverage(selection, [row], new Date(at))
  expect(coverage).toMatchObject({ state: 'covered', validUntil: at + 1000 })
  expect(licenseCoverage(selection, [row], new Date(at + 1000)).state).toBe('expired')
  expect(licenseCoverage(selection, [evidence(fact())], new Date(at + 2000)).state).toBe(
    'unavailable',
  )
})

test('desconhecido, família/perfil diferente e janela futura não viram licença', () => {
  for (const dependency of [
    { state: 'unavailable' },
    { ...fact(), familyId: randomUUID() },
    { ...fact(), profileId: randomUUID() },
    {
      ...fact(),
      window: {
        checkedAt: new Date(at + 1).toISOString(),
        validUntil: new Date(at + 2001).toISOString(),
      },
    },
  ] satisfies FamilyDependencyLicense[]) {
    expect(licenseCoverage(selection, [evidence(dependency)], new Date(at)).state).toBe(
      'unavailable',
    )
  }
})

test('uma licença independente válida continua cobrindo quando a dependência está indisponível', () => {
  const independent = evidence(null)
  const result = licenseCoverage(
    selection,
    [evidence({ state: 'unavailable' }), independent],
    new Date(at),
  )
  expect(result).toMatchObject({ state: 'covered', sourceGrantIds: [independent.grant.id] })
})

test('corte corrigido anterior à criação da vaga recusa sem inventar intervalo de alocação', () => {
  const row = evidence(fact(at - 20000)),
    before = JSON.stringify(row.allocation)
  expect(licenseCoverage(selection, [row], new Date(at)).state).toBe('expired')
  expect(JSON.stringify(row.allocation)).toBe(before)
})

test('snapshot conserva o relógio físico e não transforma metadados em novos dois segundos', () => {
  let tick = 0
  const window = createAuthorityWindow({
    clock: () => new Date(at),
    monotonic: () => tick,
    unavailable: () => new FamilyDependencyUnavailableError(),
  })
  const frame = FamilyDependencyFactsSchema.parse({
    source: 'auth-family-dependency-facts-v1',
    request: {
      purpose: 'family_dependency_facts_v1',
      profileIds: [profileId],
      window: window.snapshot(),
    },
    records: [
      {
        state: 'known',
        profileId,
        familyId,
        profileAgeVersion: 8,
        dependentUntil: new Date(at + 60000).toISOString(),
      },
    ],
    checkedAt: window.checkedAt,
    validUntil: window.validUntil,
  })
  const snapshot = new FamilyDependencySnapshot(window, frame)
  expect(snapshot.license(profileId).state).toBe('known')
  expect(snapshot.license(profileId, 8).state).toBe('known')
  expect(snapshot.license(profileId, 9).state).toBe('unavailable')
  tick = 2000
  expect(() => snapshot.license(profileId)).toThrow(FamilyDependencyUnavailableError)
})
