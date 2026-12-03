import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalPensaParticipantFacts,
  PensaParticipantFactsRequestSchema,
  PensaParticipantFactsSchema,
} from '../src/pensa-participant-facts'

const at = '2026-12-03T12:00:00.000Z',
  id = randomUUID(),
  creator = randomUUID()
function request() {
  return {
    purpose: 'pensa_participant_facts_v1',
    operationId: randomUUID(),
    target: {
      identity: { kind: 'learner_profile', profileId: id, creatorAccountSnapshotId: creator },
      generationCreatedAt: '2020-01-01T00:00:00.123456Z',
    },
    window: { checkedAt: at, validUntil: '2026-12-03T12:00:02.000Z' },
  }
}
function frame() {
  return {
    source: 'auth-pensa-participant-facts-v1',
    request: request(),
    checkedAt: at,
    validUntil: '2026-12-03T12:00:02.000Z',
    snapshotHash: 'a'.repeat(64),
    result: {
      state: 'observed',
      lifecycle: {
        kind: 'learner_profile',
        profileId: id,
        profile: {
          profileId: id,
          creatorAccountSnapshotId: creator,
          status: 'active',
          admissionState: 'ready',
          detailsVersion: 1,
          createdAt: '2020-01-01T00:00:00.123456Z',
          custody: null,
          registrationKind: 'legacy_private',
        },
      },
      financialOrigin: { state: 'known', kind: 'legacy_private', accountId: creator },
    },
  }
}
test('pedido próprio não aceita SID, papel, projeto ou janela ampliada', () => {
  const input = request()
  expect(PensaParticipantFactsRequestSchema.safeParse(input).success).toBe(true)
  for (const extra of [{ sessionId: randomUUID() }, { role: 'admin' }, { projectId: randomUUID() }])
    expect(PensaParticipantFactsRequestSchema.safeParse({ ...input, ...extra }).success).toBe(false)
  expect(
    PensaParticipantFactsRequestSchema.safeParse({
      ...input,
      window: { ...input.window, validUntil: '2026-12-03T12:00:02.001Z' },
    }).success,
  ).toBe(false)
})
test('fato confere tuple/UTC6 e nunca converte origem não qualificada em C nulo', () => {
  const value = frame()
  expect(PensaParticipantFactsSchema.safeParse(value).success).toBe(true)
  expect(
    PensaParticipantFactsSchema.safeParse({
      ...value,
      request: {
        ...value.request,
        target: { ...value.request.target, generationCreatedAt: '2020-01-01T00:00:00.123457Z' },
      },
    }).success,
  ).toBe(false)
  expect(
    PensaParticipantFactsSchema.safeParse({
      ...value,
      result: {
        ...value.result,
        financialOrigin: { state: 'unqualified', reason: 'registration_unproven', accountId: null },
      },
    }).success,
  ).toBe(false)
  expect(
    PensaParticipantFactsSchema.safeParse({
      ...value,
      result: {
        ...value.result,
        financialOrigin: { state: 'unqualified', reason: 'registration_unproven' },
      },
    }).success,
  ).toBe(true)
})
test('hash factual inclui eco e janela inteira sem virar prova de participação', () => {
  const first = frame(),
    other = {
      ...first,
      request: {
        ...first.request,
        window: { ...first.request.window, validUntil: '2026-12-03T12:00:01.900Z' },
      },
    }
  expect(canonicalPensaParticipantFacts(first)).not.toBe(canonicalPensaParticipantFacts(other))
  expect(
    PensaParticipantFactsSchema.safeParse({ ...other, validUntil: first.validUntil }).success,
  ).toBe(false)
})
