import { expect, test } from 'bun:test'
import { StudioPublicationProvenanceSchema } from './publication-provenance'

const proof = {
  version: 1,
  publicationId: '11111111-1111-4111-a111-111111111111',
  reservationId: '22222222-2222-4222-a222-222222222222',
  threadId: '33333333-3333-4333-a333-333333333333',
  authorId: '44444444-4444-4444-a444-444444444444',
  accountId: '55555555-5555-4555-a555-555555555555',
  authorIdentity: 'profile',
  audience: 'kids',
  snapshotHash: 'a'.repeat(64),
  context: { kind: 'free', audience: 'kids' },
  space: { kind: 'public', id: null },
}
test('proveniência exige espécie explícita e contexto compatível, sem autoridade de execução', () => {
  expect(StudioPublicationProvenanceSchema.safeParse(proof).success).toBe(true)
  for (const invalid of [
    { ...proof, authorIdentity: null },
    { ...proof, authorIdentity: 'unresolved' },
    { ...proof, authorIdentity: 'account' },
    { ...proof, accountId: null },
    { ...proof, context: { kind: 'free', audience: 'adult' } },
    { ...proof, snapshotHash: 'a'.repeat(63) },
    { ...proof, space: { kind: 'public', id: proof.accountId } },
    { ...proof, allowed: true },
  ])
    expect(StudioPublicationProvenanceSchema.safeParse(invalid).success).toBe(false)
  // A declared account identity is representable, but the Members verifier must refuse it.
  expect(
    StudioPublicationProvenanceSchema.safeParse({
      ...proof,
      authorIdentity: 'account',
      authorId: proof.accountId,
    }).success,
  ).toBe(true)
})
