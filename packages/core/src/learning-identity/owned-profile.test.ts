import { describe, expect, test } from 'bun:test'
import {
  OWNED_LEARNING_PROFILE_SOURCE,
  OwnedLearningProfileRequestSchema,
  OwnedLearningProfileScopeSchema,
} from './owned-profile'

const accountId = '10000000-0000-4000-8000-000000000001',
  profileId = '10000000-0000-4000-8000-000000000002',
  sessionId = '10000000-0000-4000-8000-000000000003',
  creatorId = '10000000-0000-4000-8000-000000000004'
const request = OwnedLearningProfileRequestSchema.parse({
  purpose: 'own_learning_profile',
  actor: { userId: accountId, profileId, sessionId },
})
const fixture = () => ({
  source: OWNED_LEARNING_PROFILE_SOURCE,
  state: 'resolved',
  request,
  session: {
    state: 'resolved',
    request: { purpose: 'own_regular_session', actor: { userId: accountId, sessionId } },
    accountId,
    role: 'customer',
    userVersion: 1,
    checkedAt: '2026-12-12T12:00:00.000Z',
    validUntil: '2026-12-12T12:00:01.000Z',
  },
  identity: { kind: 'learner_profile', profileId, creatorAccountSnapshotId: creatorId },
  ownershipVersion: 2,
  profileAgeVersion: 3,
  adultSince: '2020-01-01T03:00:00.000Z',
  authCreatedAtUTC6: '2019-01-01T00:00:00.000001Z',
  checkedAt: '2026-12-12T12:00:00.000Z',
  validUntil: '2026-12-12T12:00:01.000Z',
})
describe('own regular authority over the original learner profile', () => {
  test('retains the physical profile and historical creator independently from the owner', () => {
    const proof = OwnedLearningProfileScopeSchema.parse(fixture())
    expect(proof.state).toBe('resolved')
    if (proof.state !== 'resolved') throw new Error('Missing resolved fixture')
    expect(proof.identity).toEqual({
      kind: 'learner_profile',
      profileId,
      creatorAccountSnapshotId: creatorId,
    })
    expect(proof.session.accountId).toBe(accountId)
    expect(Object.isFrozen(proof)).toBe(true)
  })
  test('retains an institutional origin without turning the owner into the historical creator', () => {
    expect(
      OwnedLearningProfileScopeSchema.safeParse({
        ...fixture(),
        identity: {
          kind: 'learner_profile',
          profileId,
          creatorAccountSnapshotId: null,
          provenance: { kind: 'institution', institutionId: creatorId, registrationId: sessionId },
        },
      }).success,
    ).toBe(true)
  })
  test.each([
    'account',
    'profile',
    'session',
    'window',
    'age',
    'birth',
    'duration',
  ])('%s cannot change within a receipt', (kind) => {
    const proof = fixture()
    if (kind === 'account') proof.session.accountId = creatorId
    if (kind === 'profile') proof.identity.profileId = creatorId
    if (kind === 'session') proof.session.request.actor.sessionId = creatorId
    if (kind === 'window') proof.validUntil = '2026-12-12T12:00:01.001Z'
    if (kind === 'age') proof.adultSince = '2026-12-13T00:00:00.000Z'
    if (kind === 'birth') proof.authCreatedAtUTC6 = '2026-12-13T00:00:00.000001Z'
    if (kind === 'duration') {
      proof.validUntil = '2026-12-12T12:00:02.001Z'
      proof.session.validUntil = proof.validUntil
    }
    expect(OwnedLearningProfileScopeSchema.safeParse(proof).success).toBe(false)
  })
  test('old regular and Kids proofs cannot stand in for selected profile authority', () => {
    expect(OwnedLearningProfileScopeSchema.safeParse(fixture().session).success).toBe(false)
    expect(
      OwnedLearningProfileRequestSchema.safeParse({ ...request, purpose: 'kids.study' }).success,
    ).toBe(false)
  })
})
