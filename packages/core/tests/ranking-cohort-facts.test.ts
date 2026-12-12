import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalPensaParticipantFacts,
  PensaParticipantFactsResultSchema,
  PensaParticipantFinancialOriginSchema,
} from '../src/pensa-participant-facts'
import {
  canonicalRankingCohortFacts,
  RankingCohortFactsRequestSchema,
  RankingCohortFactsSchema,
} from '../src/ranking-cohort-facts'
import {
  SubjectFinancialFactsResultSchema,
  type SubjectFinancialFactsTarget,
  SubjectFinancialOriginSchema,
  subjectFinancialFactsKey,
} from '../src/subject-financial-facts'

const birth = '2020-01-01T00:00:00.123456Z',
  at = '2026-12-03T12:00:00.000Z',
  end = '2026-12-03T12:00:02.000Z'
const adult = (accountId = randomUUID()): SubjectFinancialFactsTarget => ({
  identity: { kind: 'adult_account', accountId },
  generationCreatedAt: birth,
})
function request(targets = [adult()]) {
  return RankingCohortFactsRequestSchema.parse({
    purpose: 'ranking_cohort_facts_v1',
    operationId: randomUUID(),
    targets: [...targets].sort((a, b) =>
      subjectFinancialFactsKey(a).localeCompare(subjectFinancialFactsKey(b)),
    ),
    window: { checkedAt: at, validUntil: end },
  })
}
function frame() {
  const input = request()
  return {
    source: 'auth-ranking-cohort-facts-v1',
    request: input,
    records: input.targets.map((target) => ({
      target,
      result: { state: 'not_current', reason: 'absent' },
    })),
    checkedAt: at,
    validUntil: end,
    snapshotHash: 'a'.repeat(64),
  }
}
test('seleção tem até50 alvos únicos ordenados, UTC6 e namespaces explícitos', () => {
  const id = randomUUID(),
    a = adult(id),
    child: SubjectFinancialFactsTarget = {
      identity: { kind: 'learner_profile', profileId: id, creatorAccountSnapshotId: randomUUID() },
      generationCreatedAt: birth,
    }
  expect(request([a, child]).targets.length).toBe(2)
  expect(request(Array.from({ length: 50 }, () => adult())).targets.length).toBe(50)
  expect(() => request(Array.from({ length: 51 }, () => adult()))).toThrow()
  expect(() => request([])).toThrow()
  expect(() => request([a, { ...a, generationCreatedAt: '2020-01-01T00:00:00.123457Z' }])).toThrow()
  const input = request([a, child])
  expect(
    RankingCohortFactsRequestSchema.safeParse({ ...input, targets: [...input.targets].reverse() })
      .success,
  ).toBe(false)
  expect(
    RankingCohortFactsRequestSchema.safeParse({
      ...input,
      targets: [{ ...a, generationCreatedAt: '2020-01-01T00:00:00.123Z' }],
    }).success,
  ).toBe(false)
})
test('não admite SID, papel, contato, licença, propósito antigo ou janela ampliada', () => {
  const input = request()
  for (const extra of [
    { sessionId: randomUUID() },
    { role: 'admin' },
    { email: 'private@example.invalid' },
    { grantId: randomUUID() },
    { purpose: 'pensa_participant_facts_v1' },
  ])
    expect(RankingCohortFactsRequestSchema.safeParse({ ...input, ...extra }).success).toBe(false)
  expect(
    RankingCohortFactsRequestSchema.safeParse({
      ...input,
      window: { ...input.window, validUntil: '2026-12-03T12:00:02.001Z' },
    }).success,
  ).toBe(false)
})
test('resposta completa não pode omitir, duplicar, trocar ordem ou readotar geração', () => {
  const value = frame()
  expect(RankingCohortFactsSchema.safeParse(value).success).toBe(true)
  expect(RankingCohortFactsSchema.safeParse({ ...value, records: [] }).success).toBe(false)
  expect(
    RankingCohortFactsSchema.safeParse({ ...value, records: [...value.records, ...value.records] })
      .success,
  ).toBe(false)
  const first = value.records[0]
  if (!first) throw new Error('Fixture sem alvo.')
  expect(
    RankingCohortFactsSchema.safeParse({
      ...value,
      records: [
        {
          ...first,
          target: { ...first.target, generationCreatedAt: '2020-01-01T00:00:00.123457Z' },
        },
      ],
    }).success,
  ).toBe(false)
  expect(
    RankingCohortFactsSchema.safeParse({
      ...value,
      records: [
        {
          ...first,
          result: {
            state: 'observed',
            lifecycle: {
              kind: 'adult_account',
              accountId: randomUUID(),
              account: { active: false, createdAt: birth },
            },
            financialOrigin: { state: 'known', kind: 'adult_self', accountId: randomUUID() },
          },
        },
      ],
    }).success,
  ).toBe(false)
  const other = { ...value, request: request([adult(), adult()]) }
  const records = other.request.targets.map((target) => ({
    target,
    result: { state: 'not_current', reason: 'absent' },
  }))
  expect(RankingCohortFactsSchema.safeParse({ ...other, records }).success).toBe(true)
  expect(
    RankingCohortFactsSchema.safeParse({ ...other, records: [...records].reverse() }).success,
  ).toBe(false)
})
test('C conhecido/null é diferente de unqualified; terminal não vira ausência', () => {
  const id = randomUUID(),
    creator = randomUUID(),
    target: SubjectFinancialFactsTarget = {
      identity: { kind: 'learner_profile', profileId: id, creatorAccountSnapshotId: creator },
      generationCreatedAt: birth,
    }
  const input = request([target]),
    value = frame(),
    lifecycle = {
      kind: 'learner_profile',
      profileId: id,
      profile: {
        profileId: id,
        creatorAccountSnapshotId: creator,
        createdAt: birth,
        status: 'archived',
        admissionState: 'ready',
        detailsVersion: 1,
        registrationKind: 'unproven',
        custody: null,
      },
    }
  for (const financialOrigin of [
    {
      state: 'known',
      kind: 'family_legacy',
      accountId: null,
      familyId: randomUUID(),
      familyState: 'closed',
    },
    { state: 'unqualified', reason: 'registration_unproven' },
  ])
    expect(
      RankingCohortFactsSchema.safeParse({
        ...value,
        request: input,
        records: [{ target, result: { state: 'observed', lifecycle, financialOrigin } }],
      }).success,
    ).toBe(true)
  expect(
    SubjectFinancialOriginSchema.safeParse({
      state: 'unqualified',
      reason: 'registration_unproven',
      accountId: null,
    }).success,
  ).toBe(false)
})
test('alocação familiar mantém o criador factual e rejeita outro criador ou família', () => {
  const id = randomUUID(),
    creator = randomUUID(),
    familyId = randomUUID(),
    target: SubjectFinancialFactsTarget = {
      identity: { kind: 'learner_profile', profileId: id, creatorAccountSnapshotId: creator },
      generationCreatedAt: birth,
    },
    result = {
      state: 'observed',
      lifecycle: {
        kind: 'learner_profile',
        profileId: id,
        profile: {
          profileId: id,
          creatorAccountSnapshotId: creator,
          createdAt: birth,
          status: 'active',
          admissionState: 'ready',
          detailsVersion: 1,
          registrationKind: 'custody',
          custody: { kind: 'family_account', familyId },
        },
      },
      financialOrigin: { state: 'known', kind: 'profile_allocation', accountId: null, familyId },
    },
    value = { ...frame(), request: request([target]), records: [{ target, result }] }
  expect(RankingCohortFactsSchema.safeParse(value).success).toBe(true)
  expect(
    RankingCohortFactsSchema.safeParse({
      ...value,
      records: [
        {
          target,
          result: {
            ...result,
            lifecycle: {
              ...result.lifecycle,
              profile: { ...result.lifecycle.profile, creatorAccountSnapshotId: randomUUID() },
            },
          },
        },
      ],
    }).success,
  ).toBe(false)
  expect(
    RankingCohortFactsSchema.safeParse({
      ...value,
      records: [
        {
          target,
          result: {
            ...result,
            financialOrigin: { ...result.financialOrigin, familyId: randomUUID() },
          },
        },
      ],
    }).success,
  ).toBe(false)
})

test('eco, observações e janela inteira entram no hash sem ampliar a validade', () => {
  const value = frame(),
    other = {
      ...value,
      request: {
        ...value.request,
        window: { ...value.request.window, validUntil: '2026-12-03T12:00:01.999Z' },
      },
    }
  expect(canonicalRankingCohortFacts(value)).not.toBe(canonicalRankingCohortFacts(other))
  expect(RankingCohortFactsSchema.safeParse(other).success).toBe(false)
  expect(
    RankingCohortFactsSchema.safeParse({ ...value, checkedAt: '2026-12-03T12:00:00.001Z' }).success,
  ).toBe(false)
})
test('aliases neutros preservam os schemas e bytes canônicos Pensa V1', () => {
  expect(PensaParticipantFactsResultSchema).toBe(SubjectFinancialFactsResultSchema)
  expect(PensaParticipantFinancialOriginSchema).toBe(SubjectFinancialOriginSchema)
  const input = request(),
    target = input.targets[0]
  if (!target) throw new Error('Fixture sem alvo.')
  const old = {
      purpose: 'pensa_participant_facts_v1',
      operationId: input.operationId,
      target,
      window: input.window,
    },
    result = { state: 'not_current', reason: 'absent' }
  expect(canonicalPensaParticipantFacts({ request: old, result })).toBe(
    JSON.stringify({ purpose: 'pensa_participant_facts_snapshot_v1', request: old, result }),
  )
})
