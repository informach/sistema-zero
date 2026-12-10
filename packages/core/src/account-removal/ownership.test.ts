import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { AdultRemovalScopeSchema, canonicalAdultRemovalScope } from './case'

test('inventário aceita titularidade positiva sem confundir criador ou guarda e preserva o formato antigo', () => {
  const target = randomUUID()
  const profile = {
    profileId: randomUUID(),
    creatorAccountSnapshotId: target,
    status: 'active',
    admissionState: 'ready',
    detailsVersion: 1,
    createdAt: '2026-01-01T00:00:00.000001Z',
    custody: null,
    relations: { historicalCreator: true, guardianshipHistory: false },
  }
  const scope = {
    target: { kind: 'adult_account', accountId: target },
    facts: {
      account: {
        accountId: target,
        role: 'customer',
        status: 'active',
        version: 0,
        createdAt: '2026-01-01T00:00:00.000001Z',
      },
      legacyDeletion: { prepared: false, completed: false },
      profiles: [profile],
      guardianships: [],
      financialFamilies: [],
      memberships: [],
      adultInstitutionLinks: [],
    },
  }
  const legacy = AdultRemovalScopeSchema.parse(scope)
  expect(legacy.facts.profiles[0]).not.toHaveProperty('adultOwnership')
  expect(canonicalAdultRemovalScope(legacy)).toBe(
    JSON.stringify({ purpose: 'adult_removal_scope_v1', scope }),
  )
  const ownProfile = {
    ...profile,
    creatorAccountSnapshotId: randomUUID(),
    relations: { historicalCreator: false, guardianshipHistory: false },
    adultOwnership: { userId: target, version: 1, confirmedAt: profile.createdAt },
  }
  const ownScope = { ...scope, facts: { ...scope.facts, profiles: [ownProfile] } }
  expect(AdultRemovalScopeSchema.safeParse(ownScope).success).toBe(true)
  expect(
    AdultRemovalScopeSchema.safeParse({
      ...ownScope,
      facts: {
        ...ownScope.facts,
        profiles: [
          { ...ownProfile, adultOwnership: { ...ownProfile.adultOwnership, userId: randomUUID() } },
        ],
      },
    }).success,
  ).toBe(false)
  expect(
    canonicalAdultRemovalScope({
      ...ownScope,
      facts: {
        ...ownScope.facts,
        profiles: [{ ...ownProfile, adultOwnership: { ...ownProfile.adultOwnership, version: 2 } }],
      },
    }),
  ).not.toBe(canonicalAdultRemovalScope(ownScope))
  const { adultOwnership: _proof, ...unrelated } = ownProfile
  expect(
    AdultRemovalScopeSchema.safeParse({
      ...scope,
      facts: { ...scope.facts, profiles: [unrelated] },
    }).success,
  ).toBe(false)
})
