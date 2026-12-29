/** Nominal actor frames are explicit fixtures. No admission, database or R2 is simulated as real. */
import { expect, test } from 'bun:test'
import {
  OwnAvatarPhotoConflictError,
  OwnAvatarPhotoUnavailableError,
} from '../../src/domain/avatar/own-avatar-photo.errors'
import {
  buildOwnAvatarPhotoTicket,
  correlateOwnAvatarPhotoTicket,
  verifyOwnAvatarPhotoProof,
} from '../../src/domain/avatar/own-avatar-photo-protocol'
import { learningCreationContextFixture } from '../support/learning-creation-context-fixture'

function fixture(kind: 'adult_account' | 'learner_profile' = 'learner_profile') {
  const common = {
      clock: () => new Date('2026-12-03T12:00:00.000Z'),
      authCreatedAtUTC6: '2026-01-01T00:00:00.123456Z',
    },
    context = learningCreationContextFixture(
      kind === 'adult_account'
        ? { ...common, kind, accountId: crypto.randomUUID(), role: 'customer' }
        : {
            ...common,
            kind,
            profileId: crypto.randomUUID(),
            creatorAccountSnapshotId: crypto.randomUUID(),
            authorizerAccountId: crypto.randomUUID(),
            familyId: crypto.randomUUID(),
            financialOriginAccountId: null,
          },
    ),
    admitted = buildOwnAvatarPhotoTicket({
      context,
      request: {
        operationId: crypto.randomUUID(),
        sha256: 'a'.repeat(64),
        bytes: 1234,
        contentType: 'image/webp',
        width: 512,
        height: 512,
      },
      expectedHeadRevision: 2,
      domainOrigin: {
        domain: 'persona',
        receiptRef: crypto.randomUUID(),
        originHash: 'b'.repeat(64),
      },
    }),
    ticket = admitted.ticket,
    proof = {
      ...ticket.request,
      objectKey: ticket.objectKey,
      ticketHash: admitted.ticketHash,
      photoUrl: `https://media.example.invalid/${ticket.objectKey}`,
    }
  return {
    context,
    ...admitted,
    proof,
    prefixes: ['https://media.example.invalid/community/avatar3d/'],
  }
}
test('aceite usa identidade nominal/geração e mantém a duração original dos bytes', () => {
  for (const kind of ['adult_account', 'learner_profile'] as const) {
    const f = fixture(kind)
    expect(correlateOwnAvatarPhotoTicket(f.context, f.ticket, f.ticketHash)).toEqual(f.ticket)
    expect(f.ticket.expectedHeadRevision).toBe(2)
    expect(Date.parse(f.ticket.expiresAt) - Date.parse(f.ticket.acceptedAt)).toBe(600000)
    expect(verifyOwnAvatarPhotoProof(f.ticket, f.ticketHash, f.proof, f.prefixes).proof).toEqual(
      f.proof,
    )
  }
})
test('URL de outro dono/namespace/host, URL rastreadora e bytes trocados não confirmam', () => {
  const f = fixture()
  for (const changed of [
    { ...f.proof, photoUrl: f.proof.photoUrl.replace('/avatar3d/', '/avatar3d-adult/') },
    {
      ...f.proof,
      photoUrl: f.proof.photoUrl.replace(
        'media.example.invalid',
        'media.example.invalid.attacker.invalid',
      ),
    },
    { ...f.proof, photoUrl: `${f.proof.photoUrl}?tracking=1` },
    {
      ...f.proof,
      photoUrl: f.proof.photoUrl.replace(
        `${f.ticket.request.operationId}.webp`,
        `${crypto.randomUUID()}.webp`,
      ),
    },
    { ...f.proof, bytes: 1235 },
    { ...f.proof, sha256: 'c'.repeat(64) },
    { ...f.proof, ticketHash: 'd'.repeat(64) },
  ])
    expect(() => verifyOwnAvatarPhotoProof(f.ticket, f.ticketHash, changed, f.prefixes)).toThrow(
      OwnAvatarPhotoConflictError,
    )
  expect(() => verifyOwnAvatarPhotoProof(f.ticket, f.ticketHash, f.proof, [])).toThrow(
    OwnAvatarPhotoUnavailableError,
  )
  expect(() => correlateOwnAvatarPhotoTicket(fixture().context, f.ticket, f.ticketHash)).toThrow(
    OwnAvatarPhotoConflictError,
  )
})
