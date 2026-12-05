import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { InstitutionalLearnerStorageIdentitySchema } from './institutional-provenance'
import { SchoolLearningScopeSchema } from './school-scope'

function fixture() {
  const profileId = randomUUID(),
    institutionId = randomUUID(),
    registrationId = randomUUID()
  return {
    state: 'resolved' as const,
    request: {
      purpose: 'school_learning_scope_v1' as const,
      profileId,
      institutionId,
      sessionId: randomUUID(),
    },
    identity: {
      kind: 'learner_profile' as const,
      profileId,
      creatorAccountSnapshotId: null,
      provenance: { kind: 'institution' as const, institutionId, registrationId },
    },
    principal: { kind: 'learner_profile' as const, profileId },
    authorizationVersion: 1,
    generationCreatedAt: '2026-12-05T12:00:00.000001Z',
    registrationId,
    deviceId: randomUUID(),
    badgeId: randomUUID(),
    checkedAt: '2026-12-05T13:00:00.000Z',
    validUntil: '2026-12-05T13:00:02.000Z',
  }
}
test('o principal escolar é o perfil; origem institucional não inventa conta', () => {
  const proof = fixture()
  expect(SchoolLearningScopeSchema.parse(proof)).toEqual(proof)
  expect(
    InstitutionalLearnerStorageIdentitySchema.safeParse({
      ...proof.identity,
      creatorAccountSnapshotId: proof.request.institutionId,
    }).success,
  ).toBe(false)
  expect(
    InstitutionalLearnerStorageIdentitySchema.safeParse({
      ...proof.identity,
      provenance: undefined,
    }).success,
  ).toBe(false)
})
test('a matrícula de origem não é reescrita quando o perfil estuda em outra escola', () => {
  const proof = fixture()
  proof.request.institutionId = randomUUID()
  proof.registrationId = randomUUID()
  expect(SchoolLearningScopeSchema.safeParse(proof).success).toBe(true)
})
test('outro sujeito, conta substituta ou janela renovada não são uma identidade escolar', () => {
  const proof = fixture()
  for (const changed of [
    { ...proof, principal: { kind: 'learner_profile', profileId: randomUUID() } },
    { ...proof, principal: { kind: 'adult_account', accountId: randomUUID() } },
    { ...proof, validUntil: '2026-12-05T13:00:03.000Z' },
    { ...proof, generationCreatedAt: '2026-12-05T14:00:00.000000Z' },
  ])
    expect(SchoolLearningScopeSchema.safeParse(changed).success).toBe(false)
})
