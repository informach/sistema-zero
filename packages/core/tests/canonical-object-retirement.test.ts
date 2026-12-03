import { expect, test } from 'bun:test'
import {
  CanonicalObjectRetirementJobSchema,
  canonicalCreationObjectKey,
  canonicalObjectRetirementIntent,
} from '../src/creations/canonical-object-retirement'

const id = '11111111-1111-4111-8111-111111111111',
  other = '22222222-2222-4222-8222-222222222222'
const child = { kind: 'learner_profile' as const, profileId: id, creatorAccountSnapshotId: other }
function fixture() {
  return CanonicalObjectRetirementJobSchema.parse({
    purpose: 'canonical_creation_object_retirement_v1',
    source: 'canonical',
    jobId: other,
    tool: 'pinta',
    subject: child,
    objectKey: canonicalCreationObjectKey(
      child,
      `creations/${id}/pinta/arte/units/${other}/2.sealed.gz`,
    ),
    objectKeySha256: 'a'.repeat(64),
    intentSha256: 'b'.repeat(64),
    notBefore: '2027-01-01T00:00:00.000Z',
    lease: {
      claimedAt: '2027-01-01T00:01:00.000Z',
      expiresAt: '2027-01-01T00:11:00.000Z',
      attempt: 1,
    },
  })
}
test('limpeza usa sujeito explícito e chave exata, sem aceitar prefixo ou outro namespace do mesmoUUID', () => {
  const job = fixture()
  for (const objectKey of [
    `creations/${id}/pinta/arte/1.json.gz`,
    `subject-creations/v1/adult_account/creations/adult/${id}/pinta/arte/1.json.gz`,
    `subject-creations/v1/learner_profile/creations/${other}/pinta/arte/1.json.gz`,
    `subject-creations/v1/learner_profile/creations/${id}/pinta/`,
    `subject-creations/v1/learner_profile/creations/${id}/pinta/arte/../../studio/file.gz`,
  ])
    expect(CanonicalObjectRetirementJobSchema.safeParse({ ...job, objectKey }).success).toBe(false)
  expect(
    CanonicalObjectRetirementJobSchema.safeParse({
      ...job,
      subject: { kind: 'adult_account', accountId: id },
    }).success,
  ).toBe(false)
  expect(CanonicalObjectRetirementJobSchema.safeParse({ ...job, tool: 'studio' }).success).toBe(
    false,
  )
  expect(
    CanonicalObjectRetirementJobSchema.safeParse({ ...job, prefixes: ['creations/'] }).success,
  ).toBe(false)
})
test('intenção permanece estável entre leases e não contém sessão, autorizador ou chave bruta', () => {
  const job = fixture(),
    retry = { ...job, lease: { ...job.lease, attempt: 2 } }
  expect(canonicalObjectRetirementIntent(job)).toBe(canonicalObjectRetirementIntent(retry))
  expect(canonicalObjectRetirementIntent(job)).not.toContain(job.objectKey)
  expect(CanonicalObjectRetirementJobSchema.safeParse({ ...job, sessionId: other }).success).toBe(
    false,
  )
  expect(
    CanonicalObjectRetirementJobSchema.safeParse({
      ...job,
      lease: { ...job.lease, expiresAt: '2027-01-01T00:11:00.001Z' },
    }).success,
  ).toBe(false)
  expect(
    CanonicalObjectRetirementJobSchema.safeParse({ ...job, notBefore: '2027-01-02T00:00:00Z' })
      .success,
  ).toBe(false)
})

test('endereços do Molda usam o mesmo namespace e não são aceitos como jobs Pinta/Estúdio', () => {
  const physical = `creations/${id}/molda/modelo/2.json.gz`,
    key = canonicalCreationObjectKey(child, physical)
  expect(key).toBe(`subject-creations/v1/learner_profile/${physical}`)
  expect(() =>
    canonicalCreationObjectKey(child, `creations/${other}/molda/modelo/2.json.gz`),
  ).toThrow()
  expect(() =>
    canonicalCreationObjectKey(child, `creations/${id}/molda/modelo/../../arte.gz`),
  ).toThrow()
  expect(
    CanonicalObjectRetirementJobSchema.safeParse({ ...fixture(), tool: 'pinta', objectKey: key })
      .success,
  ).toBe(false)
  expect(
    CanonicalObjectRetirementJobSchema.safeParse({ ...fixture(), tool: 'molda', objectKey: key })
      .success,
  ).toBe(true)
})
