import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { samePensaSubject } from '../pensa-execution/identity'
import { InstitutionalLearnerStorageIdentitySchema } from './institutional-provenance'
import { sameLearningStorageIdentity } from './storage-identity'

test('conta criadora nula não iguala matrículas distintas no mesmo perfil e geração', () => {
  const identity = InstitutionalLearnerStorageIdentitySchema.parse({
      kind: 'learner_profile',
      profileId: randomUUID(),
      creatorAccountSnapshotId: null,
      provenance: {
        kind: 'institution',
        institutionId: randomUUID(),
        registrationId: randomUUID(),
      },
    }),
    birth = '2026-12-05T12:00:00.123456Z'
  expect(sameLearningStorageIdentity(identity, structuredClone(identity))).toBe(true)
  for (const changed of [
    { ...identity, provenance: { ...identity.provenance, institutionId: randomUUID() } },
    { ...identity, provenance: { ...identity.provenance, registrationId: randomUUID() } },
  ]) {
    expect(sameLearningStorageIdentity(identity, changed)).toBe(false)
    expect(
      samePensaSubject(
        { identity, generationCreatedAt: birth },
        { identity: changed, generationCreatedAt: birth },
      ),
    ).toBe(false)
  }
})
