import { expect, test } from 'bun:test'
import {
  NativeStudioPublicationProvenanceSchema,
  PublicationAuthorOriginSchema,
} from './publication-author-origin'
import {
  NativePublicationBindingEvidenceV2Schema,
  PublicationBindingEvidenceV2Schema,
} from './publication-binding-v2'

const authorId = '11111111-1111-4111-a111-111111111111'
const accountId = '22222222-2222-4222-a222-222222222222'
const publicationId = '33333333-3333-4333-a333-333333333333'
function source() {
  return {
    version: 2,
    publication: {
      version: 1,
      publicationId,
      reservationId: '44444444-4444-4444-a444-444444444444',
      threadId: '55555555-5555-4555-a555-555555555555',
      authorId,
      accountId,
      authorIdentity: 'profile',
      audience: 'kids',
      snapshotHash: 'a'.repeat(64),
      context: { kind: 'lesson', lessonId: publicationId, blockId: accountId },
      space: { kind: 'public', id: null },
    },
    origin: {
      version: 1,
      identity: {
        kind: 'learner_profile',
        profileId: authorId,
        creatorAccountSnapshotId: accountId,
      },
      learnerProfileCreatedAt: '2026-01-01T00:00:00.000123Z',
      courseId: publicationId,
      acceptedAt: '2026-12-01T00:00:00.000000Z',
    },
  }
}

test('a origem infantil conserva identidade, criação e aceite sem responsável atual', () => {
  const value = NativeStudioPublicationProvenanceSchema.parse(source())
  expect(value.origin.identity).toEqual(
    PublicationAuthorOriginSchema.parse(source().origin).identity,
  )
  expect(value.origin.learnerProfileCreatedAt).toBe('2026-01-01T00:00:00.000123Z')
  expect(value.publication.accountId).toBe(accountId)
})

test('o escritor nativo exige geração no recibo e recusa divergência na origem infantil', () => {
  const value = NativeStudioPublicationProvenanceSchema.parse(source())
  const evidence = {
    version: 2,
    author: { kind: 'learner_profile', profileId: authorId },
    proof: value.publication,
    origin: value.origin,
    subjectGenerationCreatedAt: value.origin.learnerProfileCreatedAt,
    artifact: {
      publicationId,
      revision: 'b'.repeat(64),
      ownerHash: 'c'.repeat(64),
      sourceHash: 'd'.repeat(64),
      artifactHash: 'e'.repeat(64),
    },
  }
  expect(NativePublicationBindingEvidenceV2Schema.safeParse(evidence).success).toBe(true)
  for (const generation of [
    undefined,
    '2026-01-01T00:00:00.000124Z',
    '2026-12-02T00:00:00.000000Z',
  ])
    expect(
      NativePublicationBindingEvidenceV2Schema.safeParse({
        ...evidence,
        subjectGenerationCreatedAt: generation,
      }).success,
    ).toBe(false)
})

test('a origem de adulto usa conta sem perfil ou geração infantil inventados', () => {
  const value = source()
  const adult = NativeStudioPublicationProvenanceSchema.parse({
    ...value,
    publication: {
      ...value.publication,
      authorId: accountId,
      authorIdentity: 'account',
      audience: 'adult',
    },
    origin: {
      ...value.origin,
      identity: { kind: 'adult_account', accountId },
      learnerProfileCreatedAt: null,
    },
  })
  expect(adult.origin.identity).toEqual({ kind: 'adult_account', accountId })
  expect(adult.origin.learnerProfileCreatedAt).toBeNull()
})

test('UUID igual não mistura namespaces ou conta criadora com autor', () => {
  const value = source()
  for (const origin of [
    {
      ...value.origin,
      identity: { kind: 'adult_account', accountId: authorId },
      learnerProfileCreatedAt: null,
    },
    { ...value.origin, identity: { ...value.origin.identity, profileId: accountId } },
    { ...value.origin, identity: { ...value.origin.identity, creatorAccountSnapshotId: authorId } },
  ])
    expect(NativeStudioPublicationProvenanceSchema.safeParse({ ...value, origin }).success).toBe(
      false,
    )
})

test('geração e cronologia são exatas, incluindo microssegundos', () => {
  const value = source().origin
  for (const altered of [
    { ...value, learnerProfileCreatedAt: null },
    { ...value, learnerProfileCreatedAt: '2026-01-01T00:00:00.000Z' },
    { ...value, learnerProfileCreatedAt: '2026-12-01T00:00:00.000001Z' },
    { ...value, version: 2 },
    { ...value, acceptedAt: 'infinito' },
  ])
    expect(PublicationAuthorOriginSchema.safeParse(altered).success).toBe(false)
})

test('a origem não recebe sessão, licença, pagador ou prova de guarda', () => {
  for (const extra of [
    { sessionId: accountId },
    { payerAccountId: accountId },
    { currentGuardianAccountId: accountId },
    { allowed: true },
    { email: 'privado@example.test' },
  ])
    expect(PublicationAuthorOriginSchema.safeParse({ ...source().origin, ...extra }).success).toBe(
      false,
    )
})

test('a evidência expandida recusa origem conflitante sem reclassificar a evidência antiga', () => {
  const value = NativeStudioPublicationProvenanceSchema.parse(source())
  const legacyEvidence = {
    version: 2,
    author: { kind: 'learner_profile', profileId: authorId },
    proof: value.publication,
    artifact: {
      publicationId,
      revision: 'b'.repeat(64),
      ownerHash: 'c'.repeat(64),
      sourceHash: 'd'.repeat(64),
      artifactHash: 'e'.repeat(64),
    },
  }
  expect(PublicationBindingEvidenceV2Schema.safeParse(legacyEvidence).success).toBe(true)
  expect(
    PublicationBindingEvidenceV2Schema.safeParse({ ...legacyEvidence, origin: value.origin })
      .success,
  ).toBe(true)
  expect(
    PublicationBindingEvidenceV2Schema.safeParse({
      ...legacyEvidence,
      origin: { ...value.origin, identity: { ...source().origin.identity, profileId: accountId } },
    }).success,
  ).toBe(false)
})
