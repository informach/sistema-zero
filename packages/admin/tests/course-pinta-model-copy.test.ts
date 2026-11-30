import { expect, mock, test } from 'bun:test'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import type { CourseTransferTask } from '@sistemazero/core/course/publication'
import {
  type PintaLessonModel,
  pintaLessonModelKey,
} from '@sistemazero/core/learning/pinta-lesson-model'
import {
  pintaLessonDocumentFingerprint,
  writePintaLessonDocument,
} from '../../pinta/src/assets/lesson'
import { automapFixture } from '../../pinta/src/testing/automapFixture'
import { prepareMapRegions } from '../../pinta/src/tiles/regionMap'
import { createCourseTransferService } from '../src/server/course-transfer'

mock.module('server-only', () => ({}))

async function fixture() {
  const { map, sheet, book } = await automapFixture(),
    prepared = prepareMapRegions(map)
  if (!prepared.ok) throw Error(prepared.reason)
  const file = await writePintaLessonDocument({ ...prepared.map, schema: 9, automapping: book }, [
    sheet,
  ])
  if (!file.ok) throw Error(file.reason)
  const bytes = Uint8Array.from(gzipSync(file.json)),
    sha256 = createHash('sha256').update(bytes).digest('hex'),
    contentFingerprint = await pintaLessonDocumentFingerprint(file.document)
  if (!contentFingerprint) throw Error('Missing fingerprint')
  const model: PintaLessonModel = {
    kind: 'pinta-lesson-model',
    version: 1,
    formatVersion: 8,
    sha256,
    bytes: bytes.length,
    root: {
      id: file.document.root.id,
      name: file.document.root.name,
      kind: file.document.root.kind,
    },
    contentFingerprint,
    storageRef: 'r2priv:' + pintaLessonModelKey(sha256),
  }
  const key = model.storageRef.slice(7),
    origin = 'stage-private/' + key,
    target = 'prod-private/' + key
  const objects = new Map<string, { bytes: Uint8Array; etag: string }>([
    [origin, { bytes, etag: 'source-v1' }],
  ])
  let writes = 0,
    lostAck = false,
    reads = 0
  const storage = {
    async head(bucket: string, key: string) {
      const found = objects.get(bucket + '/' + key)
      return found
        ? {
            etag: found.etag,
            bytes: found.bytes.length,
            metadata: { 'course-source': 'not-a-content-proof' },
            contentType: 'application/gzip',
          }
        : null
    },
    async read(bucket: string, key: string, etag: string, maxBytes: number) {
      reads++
      const found = objects.get(bucket + '/' + key)
      if (!found || found.etag !== etag || found.bytes.length > maxBytes) throw Error('412')
      return Uint8Array.from(found.bytes)
    },
    async create(
      input: { bucket: string; key: string; body: Uint8Array; contentType: string },
      signal: AbortSignal,
    ) {
      signal.throwIfAborted()
      const id = input.bucket + '/' + input.key
      if (objects.has(id)) return false
      writes++
      objects.set(id, { bytes: Uint8Array.from(input.body), etag: 'target-v1' })
      if (lostAck) throw Error('lost-ack')
      return true
    },
  }
  const service = createCourseTransferService(
    {
      origin: {
        publicBaseUrl: 'https://stage.test',
        publicBucket: 'stage',
        privateBucket: 'stage-private',
      },
      destination: {
        publicBaseUrl: 'https://prod.test',
        publicBucket: 'prod',
        privateBucket: 'prod-private',
      },
      sales: { staging: 'https://sales-stage.test', production: 'https://sales.test' },
      mediaProfileHash: 'a'.repeat(64),
    },
    {
      head: storage.head,
      read: storage.read,
      createModel: storage.create,
      copy: async () => {
        throw Error('Generic copy must not receive a native model')
      },
      video: {
        copy: async () => {
          throw Error('not called')
        },
        verify: async () => {
          throw Error('not called')
        },
      },
    },
  )
  const task: CourseTransferTask = {
    kind: 'r2-copy',
    visibility: 'private',
    key,
    destinationKind: 'pinta-model',
    model,
    sources: [model.storageRef],
  }
  return {
    service,
    task,
    model,
    key,
    origin,
    target,
    objects,
    writes: () => writes,
    reads: () => reads,
    loseAck() {
      lostAck = true
    },
  }
}

test('duas preparações e retry copiam um único arquivo regional integral na mesma chave privada', async () => {
  const f = await fixture(),
    results = await Promise.all([f.service.execute(f.task), f.service.execute(f.task)])
  expect(results[0]).toEqual(results[1])
  expect(results[0]).toMatchObject({
    kind: 'r2-copy',
    visibility: 'private',
    sourceKey: f.key,
    destinationKey: f.key,
    url: f.model.storageRef,
    bytes: f.model.bytes,
  })
  expect(f.writes()).toBe(1)
  await f.service.verify(f.task, results[0]!)
  expect(await f.service.execute(f.task)).toEqual(results[0])
  expect(f.writes()).toBe(1)
  expect(f.objects.get(f.target)?.bytes).toEqual(f.objects.get(f.origin)?.bytes)
})
test('ACK perdido confere o destino integral e reutiliza o vencedor sem apagar nem duplicar', async () => {
  const f = await fixture()
  f.loseAck()
  const result = await f.service.execute(f.task)
  expect(f.writes()).toBe(1)
  await f.service.verify(f.task, result)
  expect(await f.service.execute(f.task)).toEqual(result)
  expect(f.writes()).toBe(1)
})
test('conferência recusa origem ou destino alterado e não recria uma cópia removida', async () => {
  const f = await fixture(),
    result = await f.service.execute(f.task),
    original = f.objects.get(f.origin)!,
    saved = f.objects.get(f.target)!
  f.objects.set(f.origin, { ...original, etag: 'source-v2' })
  await expect(f.service.verify(f.task, result)).rejects.toThrow('origem mudou')
  f.objects.set(f.origin, original)
  const bad = Uint8Array.from(saved.bytes)
  bad[bad.length - 1] = (bad[bad.length - 1] ?? 0) ^ 1
  f.objects.set(f.target, { ...saved, bytes: bad })
  await expect(f.service.verify(f.task, result)).rejects.toThrow()
  await expect(f.service.execute(f.task)).rejects.toThrow()
  expect(f.writes()).toBe(1)
  f.objects.delete(f.target)
  await expect(f.service.verify(f.task, result)).rejects.toThrow('ainda não existe')
  expect(f.writes()).toBe(1)
})
test('papel genérico, público, referência pessoal ou formato futuro não chega à cópia privada', async () => {
  const f = await fixture()
  if (f.task.kind !== 'r2-copy') throw Error('Missing task')
  for (const task of [
    { ...f.task, destinationKind: 'file', model: undefined },
    { ...f.task, visibility: 'public' },
    { ...f.task, model: { ...f.model, version: 2 } },
    { ...f.task, model: { ...f.model, storageRef: 'r2priv:kids/conta/pinta/item/1.gz' } },
  ]) {
    await expect(f.service.execute(task as CourseTransferTask)).rejects.toThrow()
  }
  expect(f.writes()).toBe(0)
  expect(f.reads()).toBe(0)
})
test('metadados incompatíveis e cancelamento conservam origem e não criam um destino', async () => {
  const f = await fixture()
  if (f.task.kind !== 'r2-copy') throw Error('Missing task')
  await expect(
    f.service.execute({
      ...f.task,
      model: { ...f.model, root: { ...f.model.root, id: 'outra-raiz' } },
    }),
  ).rejects.toThrow()
  const controller = new AbortController()
  controller.abort()
  await expect(f.service.execute(f.task, controller.signal)).rejects.toThrow()
  expect(f.writes()).toBe(0)
  expect(f.objects.has(f.origin)).toBe(true)
})
