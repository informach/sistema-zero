import { expect, test } from 'bun:test'
import {
  PINTA_LESSON_STORAGE_PROTOCOL,
  PintaLessonDraftTicketSchema,
  pintaLessonDraftSealedKey,
} from './pinta-lesson-storage'
import { creationStorageKey } from './storage-keys'

const userId = '11111111-1111-4111-8111-111111111111',
  blockId = '22222222-2222-4222-8222-222222222222'
const ticket = {
  protocol: PINTA_LESSON_STORAGE_PROTOCOL,
  userId,
  accountId: userId,
  blockId,
  audience: 'kids' as const,
  revision: 1,
  formatVersion: 8 as const,
  bytes: 100,
  name: 'Mapa',
  kind: 'tilemap',
  contentFingerprint: 'v2:' + 'a'.repeat(64),
}

test('chave final é fixa por revisão e separada da chave PUT, por público/perfil/bloco', () => {
  for (const audience of ['kids', 'adult'] as const) {
    const final = pintaLessonDraftSealedKey(userId, blockId, 1, audience)
    expect(final).not.toBe(creationStorageKey(userId, 'lesson-pinta', blockId, 1, audience))
    expect(final).toEndWith('/' + blockId + '/1.pinta-lesson.json.gz')
    expect(pintaLessonDraftSealedKey(userId, blockId, 2, audience)).not.toBe(final)
  }
  expect(pintaLessonDraftSealedKey(userId, blockId, 1, 'kids')).not.toBe(
    pintaLessonDraftSealedKey(userId, blockId, 1, 'adult'),
  )
  for (const revision of [0, -1, 0.5, Number.MAX_SAFE_INTEGER + 1])
    expect(() => pintaLessonDraftSealedKey(userId, blockId, revision, 'kids')).toThrow()
  expect(() => pintaLessonDraftSealedKey('../user', blockId, 1, 'kids')).toThrow()
})

test('bilhete não aceita chaves do cliente, futuro, metadados sem impressão ou conta adulta de outro dono', () => {
  expect(PintaLessonDraftTicketSchema.safeParse(ticket).success).toBe(true)
  for (const change of [
    { storageKey: 'injected' },
    { formatVersion: 9 },
    { contentFingerprint: null },
    { bytes: 40 * 1024 * 1024 + 1 },
    { revision: 0 },
    { userId: 'invalid' },
    { audience: 'adult', accountId: blockId },
  ])
    expect(PintaLessonDraftTicketSchema.safeParse({ ...ticket, ...change }).success).toBe(false)
})
