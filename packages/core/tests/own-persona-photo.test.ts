/** Pure byte protocol, not an Auth/R2 admission. */
import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  canonicalOwnAvatarPhotoRequest,
  OwnAvatarPhotoRequestSchema,
  OwnAvatarPhotoTicketSchema,
  ownAvatarPhotoObjectKey,
} from '../src/own-persona-photo'

function fixture() {
  const request = OwnAvatarPhotoRequestSchema.parse({
      operationId: randomUUID(),
      sha256: 'a'.repeat(64),
      bytes: 200,
      contentType: 'image/webp',
      width: 512,
      height: 512,
    }),
    identity = {
      kind: 'learner_profile' as const,
      profileId: randomUUID(),
      creatorAccountSnapshotId: randomUUID(),
    },
    generationCreatedAt = '2026-12-03T12:00:00.123456Z'
  return OwnAvatarPhotoTicketSchema.parse({
    protocol: 'own-avatar-photo-v1',
    identity,
    generationCreatedAt,
    request,
    requestHash: 'b'.repeat(64),
    domainOrigin: { domain: 'persona', receiptRef: randomUUID(), originHash: 'c'.repeat(64) },
    expectedHeadRevision: 0,
    objectKey: ownAvatarPhotoObjectKey({
      identity,
      generationCreatedAt,
      operationId: request.operationId,
    }),
    acceptedAt: '2026-12-03T12:00:00.000Z',
    expiresAt: '2026-12-03T12:10:00.000Z',
  })
}
test('chave da foto distingue adulto e criança com mesmo UUID e duas gerações UTC6', () => {
  const f = fixture(),
    base = { ...f, operationId: f.request.operationId },
    adult = ownAvatarPhotoObjectKey({
      ...base,
      identity: {
        kind: 'adult_account',
        accountId:
          f.identity.kind === 'learner_profile' ? f.identity.profileId : f.identity.accountId,
      },
    }),
    otherBirth = ownAvatarPhotoObjectKey({
      ...base,
      generationCreatedAt: '2026-12-03T12:00:00.123457Z',
    })
  expect(adult).not.toBe(f.objectKey)
  expect(adult).toContain('/avatar3d-adult/')
  expect(f.objectKey).toContain('/avatar3d/')
  expect(otherBirth).not.toBe(f.objectKey)
})
test('aceite recusa chave/operação/geração divergente e prazo alterado sem normalizar', () => {
  const f = fixture()
  for (const changed of [
    { ...f, objectKey: f.objectKey.replace('/avatar3d/', '/avatar3d-adult/') },
    { ...f, generationCreatedAt: '2026-12-03T12:00:00.123457Z' },
    { ...f, request: { ...f.request, operationId: randomUUID() } },
    { ...f, expiresAt: '2026-12-03T12:10:00.001Z' },
    { ...f, expiresAt: '2026-12-03T12:09:59.999Z' },
    { ...f, expectedHeadRevision: -1 },
  ])
    expect(OwnAvatarPhotoTicketSchema.safeParse(changed).success).toBe(false)
})
test('bytes medidos são limitados e estritos; não recebem papel, licença, imagem ou sessão', () => {
  const f = fixture()
  for (const changed of [
    { ...f.request, bytes: 0 },
    { ...f.request, bytes: 5 * 1024 * 1024 + 1 },
    { ...f.request, sha256: 'a' },
    { ...f.request, contentType: 'image/png' },
    { ...f.request, width: 513 },
    { ...f.request, role: 'admin' },
    { ...f.request, sessionId: randomUUID() },
  ])
    expect(OwnAvatarPhotoRequestSchema.safeParse(changed).success).toBe(false)
  expect(canonicalOwnAvatarPhotoRequest(f.request)).toBe(
    canonicalOwnAvatarPhotoRequest(Object.fromEntries(Object.entries(f.request).reverse())),
  )
})
