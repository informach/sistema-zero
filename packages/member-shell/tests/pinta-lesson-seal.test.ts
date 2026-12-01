import { expect, mock, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { creationStorageKey } from '@sistemazero/core/creations'
import {
  PINTA_LESSON_STORAGE_PROTOCOL,
  pintaLessonDraftSealedKey,
} from '@sistemazero/core/creations/pinta-lesson-storage'
import {
  pintaLessonDocumentFingerprint,
  readPintaLessonDocument,
  writePintaLessonDocument,
} from '@sistemazero/pinta/assets/lesson'
import { automapFixture } from '../../pinta/src/testing/automapFixture'
import { prepareMapRegions } from '../../pinta/src/tiles/regionMap'
import type { PintaCausalStorage } from '../src/server/pinta-causal-proof'

mock.module('server-only', () => ({}))
const { sealPintaLessonDraft } = await import('../src/server/pinta-lesson-seal')
const { sealPintaLessonModel } = await import('../src/server/pinta-lesson-model-seal')
const { PINTA_LESSON_MODEL_PROTOCOL, pintaLessonModelKey, pintaLessonModelUploadKey } =
  await import('@sistemazero/core/learning/pinta-lesson-model')
async function fixture() {
  const { map, sheet, book } = await automapFixture(),
    region = prepareMapRegions(map)
  if (!region.ok) throw Error(region.reason)
  const root = { ...region.map, schema: 9 as const, automapping: book }
  const file = await writePintaLessonDocument(root, [sheet])
  if (!file.ok) throw Error(file.reason)
  const decoded = await readPintaLessonDocument(file.json)
  if (!decoded.ok) throw Error(decoded.reason)
  const fingerprint = await pintaLessonDocumentFingerprint(decoded)
  if (!fingerprint) throw Error('Missing fingerprint')
  const gzip = gzipSync(file.json),
    userId = randomUUID(),
    blockId = randomUUID()
  const ticket = {
    protocol: PINTA_LESSON_STORAGE_PROTOCOL,
    userId,
    accountId: randomUUID(),
    blockId,
    audience: 'kids' as const,
    revision: 1,
    formatVersion: 8 as const,
    bytes: gzip.length,
    name: root.name,
    kind: root.kind,
    contentFingerprint: fingerprint,
  }
  const staged = creationStorageKey(userId, 'lesson-pinta', blockId, 1)
  const final = pintaLessonDraftSealedKey(userId, blockId, 1, 'kids')
  const files = new Map<string, Buffer>([[staged, gzip]]),
    opened: string[] = [],
    created: string[] = []
  let beforeCreate: (() => Promise<void>) | undefined
  const storage: PintaCausalStorage = {
    open: async (key) => {
      opened.push(key)
      const bytes = files.get(key)
      if (!bytes) return null
      return {
        contentLength: bytes.length,
        contentType: 'application/gzip',
        body: new ReadableStream<Uint8Array>({
          start(controller) {
            for (let i = 0; i < bytes.length; i += 31) controller.enqueue(bytes.subarray(i, i + 31))
            controller.close()
          },
        }),
      }
    },
    create: async (input) => {
      created.push(input.key)
      await beforeCreate?.()
      if (files.has(input.key)) return false
      files.set(input.key, Buffer.from(input.body))
      return true
    },
  }
  const seal = () => sealPintaLessonDraft(storage, ticket, AbortSignal.timeout(2000))
  return {
    ticket,
    staged,
    final,
    files,
    opened,
    created,
    storage,
    seal,
    gzip,
    json: file.json,
    rootId: decoded.root.id,
    setBeforeCreate(next: () => Promise<void>) {
      beforeCreate = next
    },
  }
}

test('selo usa os bytes gzip exatos conferidos, em chave sem PUT do navegador', async () => {
  const f = await fixture(),
    proof = await f.seal()
  expect(proof.ticket).toEqual(f.ticket)
  expect(proof.sha256).toBe(createHash('sha256').update(f.gzip).digest('hex'))
  expect(f.files.get(f.final)).toEqual(f.gzip)
  expect(f.created).toEqual([f.final])
  expect(f.final).not.toBe(f.staged)
})

test('retry usa a cópia selada depois que o temporário foi removido e não a sobrescreve', async () => {
  const f = await fixture(),
    first = await f.seal()
  f.files.delete(f.staged)
  f.opened.length = 0
  expect(await f.seal()).toEqual(first)
  expect(f.opened).toEqual([f.final])
  expect(f.created).toHaveLength(1)
})

test('dois selos concorrentes convergem para a cópia imutável vencedora', async () => {
  const f = await fixture(),
    proofs = await Promise.all([f.seal(), f.seal()])
  expect(proofs[0]).toEqual(proofs[1])
  expect(f.files.get(f.final)).toEqual(f.gzip)
  expect(f.opened.filter((key) => key === f.final).length).toBeGreaterThanOrEqual(3)
})

test('conteúdo trocado com tamanho reservado correto não transforma a impressão declarada em prova', async () => {
  const f = await fixture(),
    changed = JSON.parse(f.json)
  const root = changed.gallery.assets.find((asset: { id: string }) => asset.id === changed.rootId)
  root.book.seed++
  const bytes = gzipSync(JSON.stringify(changed))
  f.files.set(f.staged, bytes)
  f.ticket.bytes = bytes.length
  await expect(f.seal()).rejects.toThrow('Seus dados foram mantidos')
  expect(f.created).toEqual([])
  expect(f.files.has(f.final)).toBe(false)
})

test('cópia final incompatível não é apagada nem substituída pelo temporário', async () => {
  const f = await fixture(),
    corrupted = Buffer.from(f.gzip)
  corrupted[corrupted.length - 1] = corrupted[corrupted.length - 1]! ^ 1
  f.files.set(f.final, corrupted)
  await expect(f.seal()).rejects.toThrow('Seus dados foram mantidos')
  expect(f.created).toEqual([])
  expect(f.files.get(f.final)).toEqual(corrupted)
  expect(f.opened).toEqual([f.final])
})

test('arquivo ausente, cortado e bilhete incompatível não criam selo', async () => {
  for (const issue of ['missing', 'cut', 'owner', 'name']) {
    const f = await fixture()
    if (issue === 'missing') f.files.delete(f.staged)
    if (issue === 'cut') f.files.set(f.staged, f.gzip.subarray(0, -1))
    if (issue === 'name') f.ticket.name = 'wrong'
    const ticket = issue === 'owner' ? { ...f.ticket, userId: 'invalid' } : f.ticket
    await expect(
      sealPintaLessonDraft(f.storage, ticket, AbortSignal.timeout(2000)),
    ).rejects.toThrow()
    expect(f.created).toEqual([])
  }
})

test('cancelar uma criação condicional não devolve uma prova tardia', async () => {
  const f = await fixture(),
    controller = new AbortController()
  let entered!: () => void, release!: () => void
  const writing = new Promise<void>((resolve) => {
    entered = resolve
  })
  const barrier = new Promise<void>((resolve) => {
    release = resolve
  })
  f.setBeforeCreate(async () => {
    entered()
    await barrier
  })
  const pending = sealPintaLessonDraft(f.storage, f.ticket, controller.signal)
  try {
    await writing
    controller.abort(new Error('withdrawn'))
    await expect(pending).rejects.toThrow('withdrawn')
  } finally {
    release()
    await pending.catch(() => {})
  }
})

async function modelFixture() {
  const f = await fixture()
  const ticket = {
    protocol: PINTA_LESSON_MODEL_PROTOCOL,
    userId: f.ticket.userId,
    lessonId: randomUUID(),
    requestId: randomUUID(),
    bytes: f.gzip.length,
    sha256: createHash('sha256').update(f.gzip).digest('hex'),
    root: { id: f.rootId, name: f.ticket.name, kind: f.ticket.kind },
    contentFingerprint: f.ticket.contentFingerprint,
  }
  const staged = pintaLessonModelUploadKey(ticket.userId, ticket.lessonId, ticket.requestId),
    final = pintaLessonModelKey(ticket.sha256)
  f.files.delete(f.staged)
  f.files.set(staged, f.gzip)
  const seal = () => sealPintaLessonModel(f.storage, ticket, AbortSignal.timeout(2000))
  return { ...f, ticket, staged, final, seal }
}

test('modelo regional inteiro é privado didático, idempotente sem temporário e fora da conta pessoal', async () => {
  const f = await modelFixture(),
    model = await f.seal()
  expect(model).toMatchObject({
    kind: 'pinta-lesson-model',
    version: 1,
    formatVersion: 8,
    sha256: f.ticket.sha256,
    bytes: f.gzip.length,
    root: f.ticket.root,
    contentFingerprint: f.ticket.contentFingerprint,
    storageRef: 'r2priv:' + f.final,
  })
  expect(f.files.get(f.final)).toEqual(f.gzip)
  expect(model.storageRef).not.toContain(f.ticket.userId)
  expect(JSON.stringify(model)).not.toContain('https:')
  f.files.delete(f.staged)
  f.opened.length = 0
  expect(await f.seal()).toEqual(model)
  expect(f.opened).toEqual([f.final])
  expect(f.created).toEqual([f.final])
})

test('modelo não aceita raiz, hash, tamanho ou impressão declarados sem a prova dos bytes', async () => {
  for (const issue of ['root', 'sha', 'bytes', 'fingerprint', 'crc', 'arbitrary-key']) {
    const f = await modelFixture()
    if (issue === 'root') f.ticket.root.id = 'wrong-root'
    if (issue === 'sha') f.ticket.sha256 = 'c'.repeat(64)
    if (issue === 'bytes') f.ticket.bytes++
    if (issue === 'fingerprint') f.ticket.contentFingerprint = 'v2:' + 'd'.repeat(64)
    if (issue === 'crc') {
      const corrupted = Buffer.from(f.gzip)
      corrupted[corrupted.length - 1] = corrupted[corrupted.length - 1]! ^ 1
      f.files.set(f.staged, corrupted)
    }
    const ticket =
      issue === 'arbitrary-key' ? { ...f.ticket, storageRef: 'creations/private.gz' } : f.ticket
    await expect(
      sealPintaLessonModel(f.storage, ticket, AbortSignal.timeout(2000)),
    ).rejects.toThrow('O desenho foi mantido')
    expect(f.created).toEqual([])
    expect(f.files.has(f.final)).toBe(false)
  }
})

test('duas confirmações do modelo convergem e não substituem um vencedor incompatível', async () => {
  const f = await modelFixture(),
    pair = await Promise.all([f.seal(), f.seal()])
  expect(pair[0]).toEqual(pair[1])
  expect(f.files.get(f.final)).toEqual(f.gzip)
  const g = await modelFixture(),
    other = gzipSync('{}')
  g.setBeforeCreate(async () => {
    g.files.set(g.final, other)
  })
  await expect(g.seal()).rejects.toThrow('O desenho foi mantido')
  expect(g.files.get(g.final)).toEqual(other)
})

test('cancelar a confirmação do modelo nunca devolve referência tardia', async () => {
  const f = await modelFixture(),
    controller = new AbortController()
  const entered = Promise.withResolvers<void>(),
    release = Promise.withResolvers<void>()
  f.setBeforeCreate(async () => {
    entered.resolve()
    await release.promise
  })
  const pending = sealPintaLessonModel(f.storage, f.ticket, controller.signal)
  try {
    await entered.promise
    controller.abort(new Error('model-withdrawn'))
    await expect(pending).rejects.toThrow('model-withdrawn')
  } finally {
    release.resolve()
    await pending.catch(() => {})
  }
})
