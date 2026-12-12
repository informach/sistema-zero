import { describe, expect, test } from 'bun:test'
import { sha256Hex } from '../security/hash'
import {
  beginCurrentLearningActor,
  type CurrentLearningActorContext,
  currentLearningStorageContext,
} from './current-actor'
import { canonicalLearningEventDeliveryLifecycle } from './learning-event-delivery-lifecycle'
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
  identity: { kind: 'learner_profile' as const, profileId, creatorAccountSnapshotId: creatorId },
  ownershipVersion: 2,
  profileAgeVersion: 3,
  familyDependency: { state: 'unknown', profileId },
  adultSince: '2020-01-01T03:00:00.000Z',
  authCreatedAtUTC6: '2019-01-01T00:00:00.000001Z',
  checkedAt: '2026-12-12T12:00:00.000Z',
  validUntil: '2026-12-12T12:00:01.000Z',
})
describe('own regular authority over the original learner profile', () => {
  test('certificate identity is a private opt-in fact and does not change the physical author', () => {
    const value = fixture(),
      request = { ...value.request, includeCertificateIdentity: true },
      certificateIdentity = { fullName: 'Nome confirmado do titular original', confirmed: true }
    const parsed = OwnedLearningProfileScopeSchema.safeParse({
      ...value,
      request,
      certificateIdentity,
    })
    expect(parsed.success).toBe(true)
    if (!parsed.success || parsed.data.state !== 'resolved')
      throw Error('Owned certificate proof missing')
    expect(parsed.data.identity).toEqual(value.identity)
    for (const changed of [
      { ...value, request },
      { ...value, certificateIdentity },
      { ...value, request, certificateIdentity: { ...certificateIdentity, fullName: '' } },
    ])
      expect(OwnedLearningProfileScopeSchema.safeParse(changed).success).toBe(false)
  })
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

  test('the current actor keeps the same physical generation under regular ownership', async () => {
    const ownership = fixture(),
      opened = Date.parse(ownership.checkedAt)
    let elapsed = 0
    const op = beginCurrentLearningActor(
      {
        kind: 'owned_learner_profile',
        accountId,
        profileId,
        sessionId,
        sessionExpiresAt: new Date(opened + 60_000).toISOString(),
      },
      () => new Date(opened + elapsed),
      creatorId,
      undefined,
      () => elapsed,
    )
    expect(op.lifecycleRequest.subjects).toEqual([{ kind: 'learner_profile', profileId }])
    const lifecycle = {
      source: 'auth-learning-event-delivery-lifecycle-v1',
      request: op.lifecycleRequest,
      records: [
        {
          kind: 'learner_profile',
          profileId,
          profile: {
            profileId,
            creatorAccountSnapshotId: creatorId,
            status: 'active',
            admissionState: 'ready',
            detailsVersion: 1,
            createdAt: ownership.authCreatedAtUTC6,
            custody: null,
            registrationKind: 'unproven',
          },
        },
      ],
      checkedAt: ownership.checkedAt,
      validUntil: ownership.validUntil,
      snapshotHash: '',
    }
    lifecycle.snapshotHash = sha256Hex(canonicalLearningEventDeliveryLifecycle(lifecycle))
    const recapture = async (): Promise<CurrentLearningActorContext> =>
      op.accept({ kind: 'owned_learner_profile', ownership, lifecycle }, recapture)
    const current = await recapture()
    expect(current.identity).toEqual(ownership.identity)
    expect(current.generationCreatedAt).toBe(ownership.authCreatedAtUTC6)
    expect(current.authorizerAccountId).toBe(accountId)
    expect(current.kind).toBe('owned_learner_profile')
    expect(current.registrationKind).toBe('owned_profile')
    expect(current.custody).toBeNull()
    expect(currentLearningStorageContext(current)).toMatchObject({
      kind: 'owned_learner_profile',
      scope: { identity: ownership.identity },
    })
    expect(current.financialOrigin).toEqual({ state: 'known', accountId, familyId: null })
    elapsed = 500
    expect((await recapture()).validUntil).toBe(ownership.validUntil)
    ownership.ownershipVersion++
    await expect(recapture()).rejects.toThrow()
    elapsed = 501
    await expect(recapture()).rejects.toThrow()
  })

  test('owned profile receipts cannot renew an expired physical operation', () => {
    const ownership = fixture(),
      at = Date.parse(ownership.checkedAt)
    let elapsed = 0
    const op = beginCurrentLearningActor(
      {
        kind: 'owned_learner_profile',
        accountId,
        profileId,
        sessionId,
        sessionExpiresAt: new Date(at + 60_000).toISOString(),
      },
      () => new Date(at),
      creatorId,
      undefined,
      () => elapsed,
    )
    op.observe('ownership', ownership)
    elapsed = 1000
    expect(() => op.observe('ownership', ownership)).toThrow()
  })
})
