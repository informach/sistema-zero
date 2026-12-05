import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  PINTA_LESSON_STORAGE_PROTOCOL,
  PintaLessonDraftTicketSchema,
  pintaLessonDraftSealedKey,
} from '@sistemazero/core/creations/pinta-lesson-storage'
import { galleryLesson } from '../fakes/gallery-lesson'
import { parentGalleryLesson } from '../fakes/parent-gallery-lesson'

async function fixture(parents = false) {
  const f = parents ? parentGalleryLesson('pinta') : galleryLesson('pinta')
  const block = f.courses.blocks.find((item) => item.id === f.blockId)!
  block.content = { kind: 'pinta', initialAsset: null }
  const path = '/creations/lesson-pinta/' + f.blockId
  const upload = {
    name: 'Meu mapa',
    kind: 'tilemap',
    bytes: 100,
    itemUpdatedAt: new Date().toISOString(),
    formatVersion: 8,
    maxReadFormatVersion: 8,
    fingerprint: 'v2:' + 'a'.repeat(64),
  }
  const reserve = async () => {
    const response = await f.request(path + '/upload', upload)
    expect(response.status).toBe(200)
    const body = (await response.json()) as { revision: number; pintaLessonStorage: string }
    expect(body.pintaLessonStorage).toBe(PINTA_LESSON_STORAGE_PROTOCOL)
    return body.revision
  }
  const revision = await reserve()
  const prepare = () => f.request(path + '/lesson-seal-prepare', { revision })
  const prepared = await prepare()
  expect(prepared.status).toBe(200)
  const plan = (await prepared.json()) as { completed: false; ticket: unknown }
  const ticket = PintaLessonDraftTicketSchema.parse(plan.ticket)
  const proof = { ticket, sha256: 'b'.repeat(64) }
  const commit = (consumer = 'member-shell', raw: unknown = proof) =>
    f.request(
      '/internal' + path + '/lesson-seal-commit',
      { actor: f.owner, proof: raw },
      { 'x-consumer-id': consumer },
    )
  return { ...f, path, upload, reserve, revision, prepare, ticket, proof, commit }
}

test('curso parental sela e retoma desenho completo no namespace adulto', async () => {
  const f = await fixture(true)
  expect(f.ticket.audience).toBe('adult')
  expect((await f.commit()).status).toBe(200)
  const saved = await f.creations.get(f.owner.userId, 'lesson-pinta', f.blockId)
  expect(saved?.storageRef).toBe(
    pintaLessonDraftSealedKey(f.owner.userId, f.blockId, f.revision, 'adult'),
  )
  const read = await f.request(f.path + '/download')
  expect(read.status).toBe(200)
  expect(await read.json()).toMatchObject({
    pintaLessonStorage: PINTA_LESSON_STORAGE_PROTOCOL,
    storageKey: saved?.storageRef,
  })
})
test('legacy Pinta private actor kind cannot be replaced by the audience of its ticket', async () => {
  const f = await fixture()
  const response = await f.request(
    '/internal' + f.path + '/lesson-seal-commit',
    {
      actor: { ...f.owner, subjectKind: 'adult_account' },
      proof: f.proof,
    },
    { 'x-consumer-id': 'member-shell' },
  )
  expect(response.status).toBe(403)
  expect((await f.creations.get(f.owner.userId, 'lesson-pinta', f.blockId))?.revision).toBe(0)
})

test('reserva real negocia leitor 8 apenas para a aula e commit privado publica chave selada', async () => {
  const f = await fixture()
  expect(f.ticket).toMatchObject({
    userId: f.owner.userId,
    accountId: f.owner.accountId,
    blockId: f.blockId,
    revision: f.revision,
    contentFingerprint: f.upload.fingerprint,
    audience: 'kids',
    formatVersion: 8,
  })
  const saved = await f.commit()
  expect(saved.status).toBe(200)
  const row = await f.creations.get(f.owner.userId, 'lesson-pinta', f.blockId)
  expect(row?.storageRef).toBe(
    pintaLessonDraftSealedKey(f.owner.userId, f.blockId, f.revision, 'kids'),
  )
  const download = await f.request(f.path + '/download')
  expect(download.status).toBe(200)
  expect(await download.json()).toMatchObject({
    pintaLessonStorage: PINTA_LESSON_STORAGE_PROTOCOL,
    storageKey: pintaLessonDraftSealedKey(f.owner.userId, f.blockId, f.revision, 'kids'),
  })
  const legacy = await f.request(f.path + '/commit', {
    revision: f.revision,
    verifiedFormatVersion: 8,
    verifiedPartHashes: [],
  })
  expect(legacy.status).toBe(409)
  expect(((await legacy.json()) as { error: { code: string } }).error.code).toBe(
    'CREATION_CLIENT_OUTDATED',
  )
})

test('retry aceito prepara recibo sem temporário e conserva reserva de outra aba', async () => {
  const f = await fixture()
  const saved = await f.commit()
  expect(saved.status).toBe(200)
  const result = await saved.json()
  const newer = await f.reserve()
  const retry = await f.prepare()
  expect(await retry.json()).toEqual({
    completed: true,
    result: { ...result, previousStorageKey: null, releasedStorageKeys: [] },
  })
  expect(
    (await f.creations.get(f.owner.userId, 'lesson-pinta', f.blockId))?.pending?.revision,
  ).toBe(newer)
})

test('consumidor não autorizado, perfil trocado e prova incompatível não confirmam a reserva', async () => {
  const f = await fixture()
  expect((await f.commit('payments')).status).toBe(401)
  expect(
    (await f.commit('member-shell', { ...f.proof, ticket: { ...f.ticket, userId: randomUUID() } }))
      .status,
  ).toBe(400)
  expect(
    (await f.request(f.path + '/lesson-seal-prepare', { revision: f.revision }, {}, f.sibling))
      .status,
  ).not.toBe(200)
  expect((await f.creations.get(f.owner.userId, 'lesson-pinta', f.blockId))?.revision).toBe(0)
})

test('despublicar entre preparo e commit revalida o acesso sem consumir a reserva', async () => {
  const f = await fixture()
  const lesson = f.courses.lessons.find((item) => item.id === f.lessonId)!
  lesson.isPublished = false
  expect((await f.commit()).status).toBe(404)
  const row = await f.creations.get(f.owner.userId, 'lesson-pinta', f.blockId)
  expect(row?.revision).toBe(0)
  expect(row?.pending?.revision).toBe(f.revision)
})

test('reserva posterior impede prova antiga de virar corrente', async () => {
  const f = await fixture()
  const newer = await f.reserve()
  expect((await f.commit()).status).toBe(409)
  const row = await f.creations.get(f.owner.userId, 'lesson-pinta', f.blockId)
  expect(row?.revision).toBe(0)
  expect(row?.pending?.revision).toBe(newer)
})

test('servidor recusa formato futuro, ausência de impressão e leitor futuro da galeria livre', async () => {
  const f = await fixture()
  for (const changes of [
    { formatVersion: 9, maxReadFormatVersion: 9 },
    { fingerprint: undefined },
    { maxReadFormatVersion: 6 },
  ])
    expect((await f.request(f.path + '/upload', { ...f.upload, ...changes })).status).toBe(400)
  expect(
    (
      await f.request('/creations/pinta/' + randomUUID() + '/upload', {
        ...f.upload,
        maxReadFormatVersion: 9,
      })
    ).status,
  ).toBe(400)
})

test('cerca de exclusão da conta bloqueia preparo e confirmação antes de criar novos arquivos', async () => {
  const f = await fixture()
  f.creations.deletingAccounts.add(f.owner.accountId)
  expect((await f.prepare()).status).toBe(403)
  expect((await f.commit()).status).toBe(403)
  expect((await f.creations.get(f.owner.userId, 'lesson-pinta', f.blockId))?.revision).toBe(0)
})
