import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  type ConversationDeliveryLifecycleRecord,
  canonicalLearningEventDeliveryLifecycle,
  type LearningEventDeliveryLifecycleRequest,
  LearningEventDeliveryLifecycleSchema,
} from '@sistemazero/core/learning-identity'
import { sha256Hex } from '@sistemazero/core/security'
import {
  broadcastLegacyProfileRequests,
  captureBroadcastLegacyProfiles,
} from '../../src/domain/conversations/broadcast-legacy-profiles'
import { LearningEventDeliveryLifecycleUnavailableError } from '../../src/domain/learning/learning-event-lifecycle'

const base = Date.parse('2026-12-02T12:00:00Z')
function profiles(count: number): ConversationDeliveryLifecycleRecord[] {
  return Array.from({ length: count }, () => {
    const profileId = randomUUID()
    return {
      profileId,
      profile: {
        profileId,
        creatorAccountSnapshotId: randomUUID(),
        status: 'active',
        admissionState: 'ready',
        detailsVersion: 1,
        createdAt: '2026-11-29T00:00:00.123456Z',
        custody: null,
      },
    }
  })
}
function source(
  request: LearningEventDeliveryLifecycleRequest,
  profiles: readonly ConversationDeliveryLifecycleRecord[],
  duration = 2000,
) {
  const records = request.subjects.map((subject) => {
    if (subject.kind !== 'learner_profile') throw new Error('Somente perfil neste consumidor')
    const profile = profiles.find((row) => row.profileId === subject.profileId)?.profile
    return {
      kind: 'learner_profile' as const,
      profileId: subject.profileId,
      profile: profile ? { ...profile, registrationKind: 'legacy_private' } : null,
    }
  })
  return LearningEventDeliveryLifecycleSchema.parse({
    source: 'auth-learning-event-delivery-lifecycle-v1',
    request,
    records,
    checkedAt: new Date(base).toISOString(),
    validUntil: new Date(base + duration).toISOString(),
    snapshotHash: sha256Hex(canonicalLearningEventDeliveryLifecycle({ request, records })),
  })
}

test('51 registros privados são conferidos em dois lotes correlacionados e conservam a menor janela', () => {
  const operationId = randomUUID(),
    records = profiles(51),
    requests = broadcastLegacyProfileRequests(operationId, records)
  expect(requests.map((request) => request.subjects.length)).toEqual([50, 1])
  expect(requests.flatMap((request) => request.subjects)).toEqual(
    records.map((row) => ({ kind: 'learner_profile', profileId: row.profileId })),
  )
  let time = base
  const facts = requests.map((request, index) =>
      source(request, records, index === 0 ? 2000 : 100),
    ),
    qualified = captureBroadcastLegacyProfiles(facts, operationId, records, () => new Date(time))
  expect(qualified.allowed.size).toBe(51)
  expect(qualified.deadline).toBe(base + 100)
  time = base + 101
  expect(() => qualified.assertCurrent()).toThrow(LearningEventDeliveryLifecycleUnavailableError)
})
test('origem, geração e ausência de prova jamais são reparadas por UUID ou custodyNULL', () => {
  const operationId = randomUUID(),
    records = profiles(1),
    request = broadcastLegacyProfileRequests(operationId, records)[0]
  if (!request) throw new Error('Pedido esperado')
  const original = source(request, records),
    changedRecords = original.records.map((record) =>
      record.kind === 'learner_profile' && record.profile
        ? { ...record, profile: { ...record.profile, createdAt: '2026-11-29T00:00:00.123457Z' } }
        : record,
    )
  const facts = LearningEventDeliveryLifecycleSchema.parse({
    ...original,
    records: changedRecords,
    snapshotHash: sha256Hex(
      canonicalLearningEventDeliveryLifecycle({
        request: original.request,
        records: changedRecords,
      }),
    ),
  })
  expect(() =>
    captureBroadcastLegacyProfiles([facts], operationId, records, () => new Date(base)),
  ).toThrow(LearningEventDeliveryLifecycleUnavailableError)
  expect(() =>
    captureBroadcastLegacyProfiles(undefined, operationId, records, () => new Date(base)),
  ).toThrow(LearningEventDeliveryLifecycleUnavailableError)
})
