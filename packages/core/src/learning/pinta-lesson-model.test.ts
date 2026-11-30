import { expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  PINTA_LESSON_MODEL_PROTOCOL,
  type PintaLessonModel,
  PintaLessonModelSchema,
  PintaLessonModelUploadSchema,
  pintaLessonModelKey,
  pintaLessonModelUploadKey,
} from './pinta-lesson-model'

const hash = 'a'.repeat(64)
const model: PintaLessonModel = {
  kind: 'pinta-lesson-model',
  version: 1,
  formatVersion: 8,
  sha256: hash,
  bytes: 100,
  contentFingerprint: 'v2:' + 'b'.repeat(64),
  root: { id: 'root', kind: 'tilemap', name: 'Modelo completo' },
  storageRef: 'r2priv:' + pintaLessonModelKey(hash),
}

test('modelo contém só metadados pequenos e chave didática derivada do hash', () => {
  expect(PintaLessonModelSchema.parse(model)).toEqual(model)
  expect(
    PintaLessonModelSchema.safeParse({
      ...model,
      storageRef: 'r2priv:creations/private/student.gz',
    }).success,
  ).toBe(false)
  expect(
    PintaLessonModelSchema.safeParse({ ...model, storageRef: 'https://example.com/file.gz' })
      .success,
  ).toBe(false)
  expect(
    PintaLessonModelSchema.safeParse({ ...model, downloadUrl: 'https://signed.invalid' }).success,
  ).toBe(false)
})
test('malformado e futuro são recusados sem fazer safeParse lançar', () => {
  for (const change of [
    { sha256: '../bad' },
    { version: 2 },
    { formatVersion: 9 },
    { bytes: 40 * 1024 * 1024 + 1 },
    { root: { ...model.root, kind: 'unknown' } },
  ])
    expect(PintaLessonModelSchema.safeParse({ ...model, ...change }).success).toBe(false)
  expect(() => pintaLessonModelKey('../bad')).toThrow()
})
test('temporário é isolado por equipe, aula e requisição, sem apontar para o final', () => {
  const userId = randomUUID(),
    lessonId = randomUUID(),
    requestId = randomUUID()
  const temp = pintaLessonModelUploadKey(userId, lessonId, requestId)
  expect(temp).not.toBe(pintaLessonModelKey(hash))
  expect(temp).toContain(userId + '/' + lessonId + '/' + requestId)
  expect(pintaLessonModelUploadKey(userId, lessonId, randomUUID())).not.toBe(temp)
  expect(() => pintaLessonModelUploadKey(userId, '../lesson', requestId)).toThrow()
  expect(
    PintaLessonModelUploadSchema.safeParse({
      protocol: PINTA_LESSON_MODEL_PROTOCOL,
      userId,
      lessonId,
      requestId,
      sha256: hash,
      bytes: model.bytes,
      root: model.root,
      contentFingerprint: model.contentFingerprint,
    }).success,
  ).toBe(true)
})
