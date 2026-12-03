import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { LearningShowcaseSourceSchema } from '../src/learning-identity'

const start = Date.parse('2026-12-02T12:00:00Z')
function source(kind: 'learner_profile' | 'adult_account') {
  const accountId = randomUUID(),
    profileId = accountId,
    authorizer = randomUUID(),
    sessionId = randomUUID(),
    actor =
      kind === 'adult_account'
        ? { kind, accountId, sessionId, sessionExpiresAt: new Date(start + 1000).toISOString() }
        : {
            kind,
            actor: { userId: authorizer, profileId, sessionId },
            sessionExpiresAt: new Date(start + 1000).toISOString(),
          },
    identity =
      kind === 'adult_account'
        ? { kind, accountId }
        : { kind, profileId, creatorAccountSnapshotId: accountId }
  return {
    request: { actor, lessonId: randomUUID(), blockId: randomUUID() },
    identity,
    learnerProfileCreatedAt: kind === 'learner_profile' ? '2020-01-01T00:00:00.123456Z' : null,
    checkedAt: new Date(start).toISOString(),
    validUntil: new Date(start + 1000).toISOString(),
    payload: {
      eligible: true,
      title: 'Projeto',
      summary: 'Trabalho aceito',
      chain: null,
      defaultCoverUrl: null,
      courseId: randomUUID(),
      audience: kind === 'adult_account' ? 'adult' : 'kids',
    },
  }
}

test.each([
  'learner_profile',
  'adult_account',
] as const)('fonte de vitrine %s preserva identidade explícita e janela original', (kind) => {
  const raw = source(kind),
    proof = LearningShowcaseSourceSchema.parse(raw)
  expect(proof.request).toEqual(raw.request)
  expect(proof.identity).toEqual(raw.identity)
  expect(Object.isFrozen(proof)).toBe(true)
  expect(Object.isFrozen(proof.payload)).toBe(true)
})

test('fonte de vitrine não transforma criança em conta, não estende o JWT e rejeita campos privados', () => {
  const proof = source('learner_profile')
  for (const invalid of [
    { ...proof, identity: { kind: 'adult_account', accountId: randomUUID() } },
    {
      ...proof,
      identity: {
        kind: 'learner_profile',
        profileId: randomUUID(),
        creatorAccountSnapshotId: randomUUID(),
      },
    },
    { ...proof, learnerProfileCreatedAt: null },
    { ...proof, learnerProfileCreatedAt: '2020-01-01T00:00:00.123Z' },
    { ...proof, validUntil: new Date(start + 1001).toISOString() },
    { ...proof, checkedAt: new Date(start - 2000).toISOString() },
    { ...proof, payload: { ...proof.payload, audience: 'adult' } },
    { ...proof, payload: { ...proof.payload, payer: randomUUID() } },
  ])
    expect(LearningShowcaseSourceSchema.safeParse(invalid).success).toBe(false)
})
