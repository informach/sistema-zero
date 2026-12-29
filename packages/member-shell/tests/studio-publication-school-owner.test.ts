import { expect, mock, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'

mock.module('server-only', () => ({}))
const { studioPublicationOwner } = await import('../src/server/studio-publication')

test('correlação mantém os bytes históricos da conta e separa a sessão escolar', () => {
  const profileId = randomUUID(),
    accountId = randomUUID(),
    institutionId = randomUUID()
  const oldHash = createHash('sha256')
    .update(JSON.stringify(['studio-publication-v1', accountId, profileId]))
    .digest('hex')
  expect(studioPublicationOwner(profileId, accountId)).toBe(oldHash)
  const school = { profileId, institutionId, sessionId: randomUUID() }
  const owner = studioPublicationOwner(profileId, null, school)
  expect(owner).not.toBe(oldHash)
  expect(studioPublicationOwner(profileId, null, { ...school, sessionId: randomUUID() })).toBe(
    owner,
  )
  expect(
    studioPublicationOwner(profileId, null, { ...school, institutionId: randomUUID() }),
  ).not.toBe(owner)
  expect(() => studioPublicationOwner(profileId, null)).toThrow()
  expect(() => studioPublicationOwner(randomUUID(), null, school)).toThrow()
  expect(() =>
    studioPublicationOwner(profileId, null, { ...school, sessionId: 'invalid' }),
  ).toThrow()
})
