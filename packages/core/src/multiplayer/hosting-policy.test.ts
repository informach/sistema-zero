import { expect, test } from 'bun:test'
import {
  addCalendarMonths,
  HOSTING_POLICY_VERSION,
  type HostingPolicyInput,
  mergeRightsIntervals,
  type RightsInterval,
  resolveHostingPolicy,
} from './hosting-policy'
import type { MultiplayerManifest } from './types'

const manifest: MultiplayerManifest = {
  formatVersion: 1,
  mode: 'cooperative',
  enabledModes: ['cooperative'],
  minimumPlayers: 2,
  engine: {
    engineId: 'game-2d',
    language: 'javascript',
    engineVersion: '1.0.0',
    adapterVersion: '1.0.0',
    engineHash: 'a'.repeat(64),
    protocolVersion: 1,
  },
  rulesHash: 'b'.repeat(64),
  kernelHash: 'c'.repeat(64),
  protocolVersion: 1,
  limitsVersion: 1,
}
function interval(
  startsAt: string,
  endsAt: string | null,
  sourceId = 'purchase:one',
  benefits = { singlePlayer: true, multiplayer: true },
): RightsInterval {
  return { startsAt, endsAt, sourceId, sourceVersion: 1, benefits }
}
function fixture(overrides: Partial<HostingPolicyInput> = {}): HostingPolicyInput {
  return {
    now: '2027-02-01T00:00:00Z',
    binding: {
      publicationId: '11111111-1111-4111-a111-111111111111',
      revision: 'a'.repeat(64),
      accountId: '22222222-2222-4222-a222-222222222222',
      profileId: '33333333-3333-4333-a333-333333333333',
      audience: 'kids',
      ownershipVersion: 1,
      space: { kind: 'public', id: null },
    },
    manifest,
    intervals: [],
    policyVersion: HOSTING_POLICY_VERSION,
    rightsEpoch: 1,
    legacyGraceEnd: null,
    ...overrides,
  }
}
test('intervalo futuro não cobre um buraco atual e não antecipa acesso individual', () => {
  const intervals = [
    interval('2027-01-01T00:00:00Z', '2027-02-01T00:00:00Z'),
    interval('2027-03-01T00:00:00Z', '2027-04-01T00:00:00Z', 'subscription:two'),
  ]
  expect(resolveHostingPolicy(fixture({ now: '2027-02-10T00:00:00Z', intervals }))).toMatchObject({
    allowed: false,
    reason: 'ACCESS_ENDED',
    effectiveEnd: '2027-02-01T00:00:00.000Z',
  })
  expect(
    resolveHostingPolicy(fixture({ manifest: null, intervals: [intervals[1]!] })).allowed,
  ).toBe(false)
})
test('o limite é exclusivo: Multiplayer encerra em T e individual em T mais doze meses', () => {
  const intervals = [interval('2027-01-01T00:00:00Z', '2027-02-01T00:00:00Z')]
  expect(
    resolveHostingPolicy(fixture({ now: '2027-01-31T23:59:59.999Z', intervals })).allowed,
  ).toBe(true)
  expect(resolveHostingPolicy(fixture({ intervals })).allowed).toBe(false)
  expect(resolveHostingPolicy(fixture({ manifest: null, intervals }))).toMatchObject({
    allowed: true,
    effectiveEnd: '2028-02-01T00:00:00.000Z',
  })
  expect(
    resolveHostingPolicy(fixture({ now: '2028-02-01T00:00:00Z', manifest: null, intervals })),
  ).toMatchObject({ allowed: false, reason: 'ACCESS_ENDED' })
})
test('fontes sobrepostas ou contíguas estendem somente a capacidade que oferecem', () => {
  const intervals = [
    interval('2027-01-01T00:00:00Z', '2027-02-01T00:00:00Z'),
    interval('2027-02-01T00:00:00Z', '2027-03-01T00:00:00Z', 'institution:school'),
    interval('2027-02-15T00:00:00Z', '2027-08-01T00:00:00Z', 'purchase:individual', {
      singlePlayer: true,
      multiplayer: false,
    }),
  ]
  expect(resolveHostingPolicy(fixture({ intervals }))).toMatchObject({
    allowed: true,
    effectiveEnd: '2027-03-01T00:00:00.000Z',
    singlePlayerEnd: '2028-08-01T00:00:00.000Z',
  })
  expect(resolveHostingPolicy(fixture({ now: '2027-03-01T00:00:00Z', intervals })).allowed).toBe(
    false,
  )
})
test('união conserva origem e versão sem alterar os objetos de entrada', () => {
  const a = interval('2027-01-01T00:00:00Z', '2027-02-01T00:00:00Z'),
    b = interval('2027-02-01T00:00:00Z', '2027-03-01T00:00:00Z'),
    other = { ...b, sourceId: 'institution:school' }
  const original = JSON.stringify([a, b, other]),
    merged = mergeRightsIntervals([b, other, a])
  expect(merged.length).toBe(2)
  expect(merged.find((i) => i.sourceId === a.sourceId)?.endsAt).toBe('2027-03-01T00:00:00.000Z')
  expect(JSON.stringify([a, b, other])).toBe(original)
})
test('termo ilimitado só existe quando explícito e nunca é inferido de dado ausente', () => {
  expect(
    resolveHostingPolicy(fixture({ intervals: [interval('2027-01-01T00:00:00Z', null)] })),
  ).toMatchObject({ allowed: true, effectiveEnd: null })
  expect(resolveHostingPolicy(fixture()).allowed).toBe(false)
  expect(() =>
    resolveHostingPolicy(
      fixture({
        intervals: [
          {
            ...interval('2027-01-01T00:00:00Z', null),
            endsAt: undefined,
          } as unknown as RightsInterval,
        ],
      }),
    ),
  ).toThrow()
})
test('calendário usa UTC e clamp, incluindo 29/02 e 31/01, sem duração aproximada', () => {
  expect(addCalendarMonths('2028-02-29T23:45:12.345Z', 12)).toBe('2029-02-28T23:45:12.345Z')
  expect(addCalendarMonths('2027-01-31T10:00:00Z', 1)).toBe('2027-02-28T10:00:00.000Z')
  expect(addCalendarMonths('2028-02-29T01:00:00+03:00', 12)).toBe('2029-02-28T22:00:00.000Z')
  expect(() => addCalendarMonths('2027-01-01', 12)).toThrow()
  expect(() => addCalendarMonths('2027-01-01T00:00:00Z', 0.5)).toThrow()
})
test('rechecagem nunca ultrapassa fim conhecido ou lease e inclui começo futuro', () => {
  const intervals = [interval('2027-02-01T00:00:01Z', '2027-02-01T00:00:05Z')]
  expect(resolveHostingPolicy(fixture({ intervals })).recheckAt).toBe('2027-02-01T00:00:01.000Z')
  expect(resolveHostingPolicy(fixture({ now: '2027-02-01T00:00:02Z', intervals })).recheckAt).toBe(
    '2027-02-01T00:00:05.000Z',
  )
  expect(resolveHostingPolicy(fixture()).recheckAt).toBe('2027-02-01T00:00:15.000Z')
})
test('transição legada explícita não concede Multiplayer e versões desconhecidas falham', () => {
  const legacyGraceEnd = '2027-08-01T00:00:00Z'
  expect(resolveHostingPolicy(fixture({ legacyGraceEnd })).allowed).toBe(false)
  expect(resolveHostingPolicy(fixture({ manifest: null, legacyGraceEnd })).allowed).toBe(true)
  expect(
    resolveHostingPolicy(fixture({ now: legacyGraceEnd, manifest: null, legacyGraceEnd })).allowed,
  ).toBe(false)
  expect(
    resolveHostingPolicy(
      fixture({ manifest: null, legacyGraceEnd, policyVersion: HOSTING_POLICY_VERSION + 1 }),
    ),
  ).toMatchObject({ allowed: false, reason: 'PROTOCOL_MISMATCH' })
  expect(
    resolveHostingPolicy(fixture({ manifest: null, legacyGraceEnd, policyVersion: 1 })),
  ).toMatchObject({ allowed: false, reason: 'PROTOCOL_MISMATCH' })
  expect(
    resolveHostingPolicy(fixture({ manifest: null, legacyGraceEnd, policyVersion: 4 })),
  ).toMatchObject({ allowed: false, reason: 'PROTOCOL_MISMATCH' })
  expect(
    resolveHostingPolicy(fixture({ manifest: null, legacyGraceEnd, policyVersion: 5 })),
  ).toMatchObject({ allowed: false, reason: 'PROTOCOL_MISMATCH' })
  expect(
    resolveHostingPolicy(fixture({ manifest: null, legacyGraceEnd, policyVersion: 6 })),
  ).toMatchObject({ allowed: false, reason: 'PROTOCOL_MISMATCH' })
})
