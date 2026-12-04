import { expect, test } from 'bun:test'
import { HOSTING_POLICY_VERSION, type RightsInterval, resolveHostingRights } from './hosting-policy'
import { type NativeHostingRightsInput, resolveNativeHostingRights } from './native-hosting-policy'
import { PublicationBindingV2Schema } from './publication-binding-v2'

const accountId = '11111111-1111-4111-a111-111111111111'
const profileId = '22222222-2222-4222-a222-222222222222'
const publicationId = '33333333-3333-4333-a333-333333333333'
const generation = '2026-01-01T00:00:00.000123Z'
function fixture(
  now: string,
  intervals: readonly RightsInterval[],
  adult = false,
): NativeHostingRightsInput {
  const binding = PublicationBindingV2Schema.parse({
    version: 2,
    publicationId,
    revision: 'a'.repeat(64),
    author: adult ? { kind: 'adult_account', accountId } : { kind: 'learner_profile', profileId },
    ownershipVersion: 1,
    artifactOwnerHash: 'b'.repeat(64),
    audience: adult ? 'adult' : 'kids',
    space: { kind: 'public', id: null },
  })
  return {
    now,
    binding,
    subjectGenerationCreatedAt: generation,
    policyVersion: HOSTING_POLICY_VERSION,
    rightsEpoch: 4,
    proof: {
      checkedAt: new Date(Date.parse(now) - 500).toISOString(),
      validUntil: new Date(Date.parse(now) + 1000).toISOString(),
    },
    intervals: intervals.map((interval) => ({
      ...interval,
      author: binding.author,
      subjectGenerationCreatedAt: generation,
      publicationId,
    })),
  }
}
const interval = (startsAt: string, endsAt: string | null, multiplayer = true): RightsInterval => ({
  startsAt,
  endsAt,
  sourceId: 'original-verificado',
  sourceVersion: 1,
  benefits: { singlePlayer: true, multiplayer },
})
const periods = [
  interval('2026-01-01T00:00:00.000Z', '2026-06-01T00:00:00.000Z'),
  interval('2026-08-01T00:00:00.000Z', '2026-12-01T00:00:00.000Z', false),
]

test('a conta adulta e o perfil conservam sua identidade com os mesmos cálculos temporais já qualificados', () => {
  const historical = {
    publicationId,
    revision: 'a'.repeat(64),
    accountId,
    profileId,
    audience: 'kids' as const,
    ownershipVersion: 1,
    space: { kind: 'public' as const, id: null },
  }
  for (const now of [
    '2026-01-01T00:00:00.000Z',
    '2026-05-31T23:59:59.999Z',
    '2026-06-01T00:00:00.000Z',
    '2026-08-01T00:00:00.000Z',
    '2027-12-01T00:00:00.000Z',
  ]) {
    const old = resolveHostingRights({
      now,
      binding: historical,
      intervals: periods,
      policyVersion: HOSTING_POLICY_VERSION,
      rightsEpoch: 4,
      legacyGraceEnd: null,
    })
    for (const adult of [false, true]) {
      const input = fixture(now, periods, adult),
        native = resolveNativeHostingRights(input)
      for (const mode of ['individual', 'multiplayer'] as const) {
        const { binding: _before, ...before } = old[mode],
          { binding: _after, ...after } = native[mode]
        expect(after).toEqual({
          ...before,
          recheckAt: new Date(
            Math.min(Date.parse(before.recheckAt), Date.parse(input.proof.validUntil)),
          ).toISOString(),
        })
        expect(native[mode].binding).toEqual(input.binding)
        expect(native[mode].binding).not.toHaveProperty('profileId')
      }
    }
  }
})

test('o namespace e a geração precisam corresponder em todos os intervalos, mesmo ao lado de outro positivo', () => {
  const f = fixture('2026-05-01T00:00:00.000Z', periods)
  const first = f.intervals[0]
  if (!first) throw new Error('Período da fixture ausente.')
  for (const changed of [
    { ...first, author: { kind: 'adult_account', accountId: profileId } },
    { ...first, publicationId: accountId },
    { ...first, subjectGenerationCreatedAt: '2026-01-01T00:00:00.000124Z' },
    { ...first, currentGuardianAccountId: accountId },
  ])
    expect(() =>
      resolveNativeHostingRights({ ...f, intervals: [...f.intervals, changed] }),
    ).toThrow()
})

test('a consulta não renova a janela e nunca toma uma prova futura ou expirada como permissão', () => {
  const f = fixture('2026-05-01T00:00:00.000Z', periods)
  const nearEnd = resolveNativeHostingRights({
    ...f,
    now: new Date(Date.parse(f.proof.validUntil) - 1).toISOString(),
  })
  expect(nearEnd.multiplayer.recheckAt).toBe(f.proof.validUntil)
  for (const proof of [
    { ...f.proof, checkedAt: '2026-05-02T00:00:00.000Z' },
    { ...f.proof, validUntil: f.now },
    { ...f.proof, validUntil: '2026-05-01T00:00:03.000Z' },
  ])
    expect(() => resolveNativeHostingRights({ ...f, proof })).toThrow()
})

test('T encerra Multiplayer e o último milissegundo dos doze meses continua individual', () => {
  const periods = [interval('2027-01-01T00:00:00.000Z', '2028-02-29T12:00:00.000Z')]
  expect(
    resolveNativeHostingRights(fixture('2028-02-29T12:00:00.000Z', periods)).multiplayer.allowed,
  ).toBe(false)
  expect(
    resolveNativeHostingRights(fixture('2029-02-28T11:59:59.999Z', periods)).individual.allowed,
  ).toBe(true)
  expect(
    resolveNativeHostingRights(fixture('2029-02-28T12:00:00.000Z', periods)).individual.allowed,
  ).toBe(false)
  const empty = resolveNativeHostingRights(fixture('2026-05-01T00:00:00.000Z', []))
  expect(empty.individual.allowed).toBe(false)
  expect(empty.multiplayer.allowed).toBe(false)
})

test('intervalo desconhecido não vira ilimitado e versão futura não conserva permissão', () => {
  const f = fixture('2026-05-01T00:00:00.000Z', periods)
  expect(
    resolveNativeHostingRights({ ...f, policyVersion: HOSTING_POLICY_VERSION + 1 }).multiplayer
      .reason,
  ).toBe('PROTOCOL_MISMATCH')
  const unlimited = resolveNativeHostingRights(
    fixture(f.now, [interval('2026-01-01T00:00:00.000Z', null)]),
  )
  expect(unlimited.individual.effectiveEnd).toBeNull()
  expect(unlimited.multiplayer.allowed).toBe(true)
  const first = f.intervals[0]
  if (!first) throw new Error('Período da fixture ausente.')
  expect(() =>
    resolveNativeHostingRights({ ...f, intervals: [{ ...first, endsAt: undefined }] }),
  ).toThrow()
  expect(() =>
    resolveNativeHostingRights({ ...f, legacyGraceEnd: '2099-01-01T00:00:00.000Z' }),
  ).toThrow()
  expect(() => resolveNativeHostingRights({ ...f, intervals: new Array(4097) })).toThrow()
})

test('uma demonstração adulta no público Kids continua sendo obra da conta adulta', () => {
  const f = fixture('2026-05-01T00:00:00.000Z', periods, true)
  f.binding.audience = 'kids'
  const decision = resolveNativeHostingRights(f).multiplayer
  expect(decision.allowed).toBe(true)
  expect(decision.binding.author).toEqual({ kind: 'adult_account', accountId })
  expect(decision.binding).not.toHaveProperty('profileId')
})
