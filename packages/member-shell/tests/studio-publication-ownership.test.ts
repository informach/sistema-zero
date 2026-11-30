import { afterEach, expect, mock, spyOn, test } from 'bun:test'
import { reservationFixture } from './fixtures/studio-reservation'

mock.module('server-only', () => ({}))
const storage = await import('../src/server/r2')
const ownership = await import('../src/server/studio-publication-ownership')
afterEach(() => mock.restore())

test('o hash de dono preserva os bytes do protocolo de publicações já guardadas', async () => {
  const { studioPublicationOwner } = await import('../src/server/studio-publication')
  expect(
    studioPublicationOwner(
      '33333333-3333-4333-a333-333333333333',
      '22222222-2222-4222-a222-222222222222',
    ),
  ).toBe('927c2843c337eb9aa33abcfd16edc3d01370211d9014912e4841a1ceed566449')
})

function privateRecords() {
  const records = new Map<string, Uint8Array>()
  spyOn(storage, 'r2HeadObjectPrivate').mockImplementation(async (key) =>
    records.has(key)
      ? { contentLength: records.get(key)!.length, contentType: 'application/json', etag: null }
      : null,
  )
  spyOn(storage, 'r2CreateObjectPrivate').mockImplementation(async (input) => {
    if (records.has(input.key)) return false
    records.set(input.key, new Uint8Array(input.body))
    return true
  })
  spyOn(storage, 'r2GetObjectPrivate').mockImplementation(async (key) => {
    const bytes = records.get(key)
    if (!bytes) throw new Error('Recibo ausente na fixture.')
    return {
      body: new Blob([new Uint8Array(bytes)]).stream(),
      contentType: 'application/json',
      contentLength: bytes.length,
    }
  })
  return records
}

test('novos recibos preservam conta e espécie de identidade e reenvio não muda a prova', async () => {
  const records = privateRecords(),
    reservation = reservationFixture(),
    key = `studio/publication-owners/${reservation.audience}/${reservation.playId}.json`
  const created = await ownership.recordStudioPublicationOwner(
    reservation.audience,
    reservation.playId,
    reservation.authorId,
    reservation,
    'profile',
  )
  const bytes = records.get(key)
  expect(created).toMatchObject({
    version: 2,
    accountId: reservation.accountId,
    identityKind: 'profile',
  })
  expect(
    await ownership.readStudioPublicationOwner(reservation.audience, reservation.playId),
  ).toMatchObject({ version: 2, accountId: reservation.accountId, identityKind: 'profile' })
  await ownership.recordStudioPublicationOwner(
    reservation.audience,
    reservation.playId,
    reservation.authorId,
    reservation,
    'profile',
  )
  expect(records.get(key)).toEqual(bytes)
  await expect(
    ownership.recordStudioPublicationOwner(
      reservation.audience,
      reservation.playId,
      reservation.authorId,
      reservation,
      'unresolved',
    ),
  ).rejects.toThrow()
  expect(records.get(key)).toEqual(bytes)
})

test('o leitor preserva recibo legado sem inventar o vínculo financeiro', async () => {
  const records = privateRecords(),
    reservation = reservationFixture(),
    key = `studio/publication-owners/${reservation.audience}/${reservation.playId}.json`
  const { studioReservationFingerprint } = await import('../src/server/studio-reservation-binding')
  const bytes = Buffer.from(
    JSON.stringify({
      playId: reservation.playId,
      authorId: reservation.authorId,
      audience: reservation.audience,
      bindingHash: studioReservationFingerprint(reservation),
    }),
  )
  records.set(key, bytes)
  expect(
    await ownership.recordStudioPublicationOwner(
      reservation.audience,
      reservation.playId,
      reservation.authorId,
      reservation,
      'profile',
    ),
  ).toMatchObject({ version: 1, accountId: null, identityKind: 'unresolved' })
  expect(records.get(key)).toEqual(bytes)
})

test('o leitor recusa espécie de identidade em formato não textual', async () => {
  const records = privateRecords(),
    reservation = reservationFixture(),
    key = `studio/publication-owners/${reservation.audience}/${reservation.playId}.json`
  records.set(
    key,
    Buffer.from(
      JSON.stringify({
        version: 2,
        playId: reservation.playId,
        authorId: reservation.authorId,
        audience: reservation.audience,
        accountId: reservation.accountId,
        identityKind: ['profile'],
        bindingHash: 'a'.repeat(64),
        createdAt: Date.now(),
      }),
    ),
  )
  await expect(
    ownership.readStudioPublicationOwner(reservation.audience, reservation.playId),
  ).rejects.toThrow()
})

test('a late publication writer cannot replace the retired ownership record', async () => {
  const playId = crypto.randomUUID(),
    authorId = crypto.randomUUID()
  const key = `studio/publication-owners/kids/${playId}.json`
  const tombstone = Buffer.from(JSON.stringify({ playId, audience: 'kids', retired: true }))
  const records = new Map<string, Uint8Array>([[key, tombstone]])
  // The earlier HEAD observed absence, but retirement committed before the writer's PUT.
  spyOn(storage, 'r2HeadObjectPrivate').mockResolvedValue(null)
  spyOn(storage, 'r2PutObjectPrivate').mockImplementation(async (input) => {
    records.set(input.key, new Uint8Array(input.body))
  })
  spyOn(storage, 'r2CreateObjectPrivate').mockImplementation(async (input) => {
    if (records.has(input.key)) return false
    records.set(input.key, new Uint8Array(input.body))
    return true
  })
  spyOn(storage, 'r2GetObjectPrivate').mockImplementation(async (inputKey) => {
    const bytes = records.get(inputKey)!
    return {
      body: new Blob([new Uint8Array(bytes)]).stream(),
      contentType: 'application/json',
      contentLength: bytes.length,
    }
  })
  await expect(
    ownership.recordStudioPublicationOwner(
      'kids',
      playId,
      authorId,
      reservationFixture({ playId, authorId }),
    ),
  ).rejects.toThrow()
  expect(records.get(key)).toEqual(tombstone)
})
