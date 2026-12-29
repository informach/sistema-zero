import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  type AdultRemovalPreflightFacts,
  AdultRemovalPreflightRequestSchema,
  AdultRemovalPreflightSchema,
  canonicalAdultRemovalPreflight,
} from '../src/account-removal'
import { sha256Hex } from '../src/security'

function fixture() {
  const accountId = randomUUID(),
    actor = { userId: randomUUID(), sessionId: randomUUID() },
    request = AdultRemovalPreflightRequestSchema.parse({
      purpose: 'adult_removal_preflight',
      actor,
      target: { kind: 'adult_account', accountId },
    }),
    empty = () => ({ items: [], total: 0, nextCursor: null }),
    facts: AdultRemovalPreflightFacts = {
      operator: { userId: actor.userId, role: 'superadmin', userVersion: 0 },
      account: {
        accountId,
        role: 'customer',
        status: 'active',
        version: 0,
        createdAt: '2026-11-29T00:00:00.123456Z',
      },
      legacyDeletion: { prepared: false, completed: false },
      profiles: empty(),
      guardianships: empty(),
      financialFamilies: empty(),
      memberships: empty(),
      adultInstitutionLinks: empty(),
    },
    value = {
      source: 'auth-adult-removal-preflight-v1',
      request,
      facts,
      checkedAt: '2026-12-01T00:00:00.000Z',
      validUntil: '2026-12-01T00:00:02.000Z',
      snapshotHash: sha256Hex(canonicalAdultRemovalPreflight({ request, facts })),
    }
  return { request, facts, value }
}
test('inventário é estrito, sem aprovação/credencial de exclusão, com ausência explícita e janela limitada', () => {
  const f = fixture()
  expect(AdultRemovalPreflightSchema.safeParse(f.value).success).toBe(true)
  expect(
    AdultRemovalPreflightSchema.safeParse({ ...f.value, facts: { ...f.facts, account: null } })
      .success,
  ).toBe(true)
  for (const extra of [
    { canDelete: true },
    { allowDeleted: true },
    { approvedPurpose: 'adult_removal' },
  ])
    expect(AdultRemovalPreflightSchema.safeParse({ ...f.value, ...extra }).success).toBe(false)
  for (const validUntil of [f.value.checkedAt, '2026-12-01T00:00:02.001Z'])
    expect(AdultRemovalPreflightSchema.safeParse({ ...f.value, validUntil }).success).toBe(false)
  for (const limit of [0, 201])
    expect(AdultRemovalPreflightRequestSchema.safeParse({ ...f.request, limit }).success).toBe(
      false,
    )
})
test('cada coleção tem cursor independente; primeira página parcial nunca é apresentada como inteira', () => {
  const f = fixture(),
    ids = [randomUUID(), randomUUID()].sort()
  f.facts.profiles.items = ids.map((profileId) => ({
    profileId,
    creatorAccountSnapshotId: f.request.target.accountId,
    status: 'active',
    admissionState: 'ready',
    detailsVersion: 1,
    createdAt: '2026-11-29T00:00:00.123456Z',
    custody: null,
    relations: { historicalCreator: true, guardianshipHistory: false },
  }))
  f.facts.profiles.total = 3
  expect(AdultRemovalPreflightSchema.safeParse(f.value).success).toBe(false)
  const value = { ...f.value, request: { ...f.request, limit: 2 } }
  const last = ids.at(-1)
  if (!last) throw new Error('Cursor ausente.')
  f.facts.profiles.nextCursor = last
  expect(AdultRemovalPreflightSchema.safeParse(value).success).toBe(true)
  const swapped = {
    ...value,
    facts: {
      ...f.facts,
      profiles: { ...f.facts.profiles, items: [...f.facts.profiles.items].reverse() },
    },
  }
  expect(AdultRemovalPreflightSchema.safeParse(swapped).success).toBe(false)
  const tail = {
    ...f.value,
    request: { ...f.request, cursors: { ...f.request.cursors, profiles: last } },
    facts: { ...f.facts, profiles: { items: [], total: 3, nextCursor: null } },
  }
  expect(AdultRemovalPreflightSchema.safeParse(tail).success).toBe(true)
})
test('sujeito adulto e operador são correlacionados; UUID igual pode identificar outro perfil a preservar', () => {
  const f = fixture()
  f.facts.profiles.items = [
    {
      profileId: f.request.target.accountId,
      creatorAccountSnapshotId: f.request.target.accountId,
      status: 'active',
      admissionState: 'ready',
      detailsVersion: 1,
      createdAt: '2026-11-29T00:00:00.123456Z',
      custody: null,
      relations: { historicalCreator: true, guardianshipHistory: true },
    },
  ]
  f.facts.profiles.total = 1
  expect(AdultRemovalPreflightSchema.safeParse(f.value).success).toBe(true)
  expect(
    AdultRemovalPreflightSchema.safeParse({
      ...f.value,
      facts: { ...f.facts, operator: { ...f.facts.operator, userId: randomUUID() } },
    }).success,
  ).toBe(false)
  expect(
    AdultRemovalPreflightSchema.safeParse({
      ...f.value,
      request: { ...f.request, target: { kind: 'adult_account', accountId: randomUUID() } },
    }).success,
  ).toBe(false)
  expect(
    AdultRemovalPreflightSchema.safeParse({
      ...f.value,
      facts: { ...f.facts, operator: { ...f.facts.operator, role: 'admin' } },
    }).success,
  ).toBe(false)
  expect(
    AdultRemovalPreflightSchema.safeParse({
      ...f.value,
      facts: {
        ...f.facts,
        profiles: {
          ...f.facts.profiles,
          items: f.facts.profiles.items.map((p) => ({ ...p, email: 'private@example.test' })),
        },
      },
    }).success,
  ).toBe(false)
})
test('hash versionado compreende alvo, cursores e fatos mínimos sem transformar inventário em grant', () => {
  const f = fixture(),
    canonical = canonicalAdultRemovalPreflight(f)
  expect(canonical).toContain('adult_removal_preflight_snapshot_v1')
  expect(sha256Hex(canonical)).toBe(f.value.snapshotHash)
  expect(
    sha256Hex(
      canonicalAdultRemovalPreflight({
        ...f,
        request: { ...f.request, cursors: { ...f.request.cursors, profiles: randomUUID() } },
      }),
    ),
  ).not.toBe(f.value.snapshotHash)
  expect(
    sha256Hex(canonicalAdultRemovalPreflight({ ...f, facts: { ...f.facts, account: null } })),
  ).not.toBe(f.value.snapshotHash)
})
