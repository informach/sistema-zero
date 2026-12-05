import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { samePensaSubject } from '../pensa-execution/identity'
import {
  SubjectFinancialFactsResultSchema,
  subjectFinancialFactsMatch,
} from '../subject-financial-facts'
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
  const target = { identity, generationCreatedAt: birth },
    result = SubjectFinancialFactsResultSchema.parse({
      state: 'observed',
      lifecycle: {
        kind: 'learner_profile',
        profileId: identity.profileId,
        profile: {
          profileId: identity.profileId,
          creatorAccountSnapshotId: null,
          provenance: identity.provenance,
          status: 'active',
          admissionState: 'pending',
          detailsVersion: 1,
          createdAt: birth,
          custody: null,
          registrationKind: 'unproven',
        },
      },
      financialOrigin: { state: 'unqualified', reason: 'financial_source_unproven' },
    })
  expect(subjectFinancialFactsMatch(target, result)).toBe(true)
  if (result.state !== 'observed') throw new Error('Expected the observed institutional fixture')
  expect(
    subjectFinancialFactsMatch(target, {
      ...result,
      financialOrigin: {
        state: 'known',
        kind: 'family_legacy',
        accountId: randomUUID(),
        familyId: randomUUID(),
        familyState: 'active',
      },
    }),
  ).toBe(false)
})
