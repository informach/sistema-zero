import { expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { pintaLessonDeliveryKey } from '@sistemazero/core/learning'

mock.module('server-only', () => ({}))
const { createPintaLessonReviewRead } = await import('../src/server/pinta-lesson-read-view')
const owner = { userId: randomUUID(), blockId: randomUUID() }
const requestId = randomUUID(),
  copyGeneration = randomUUID()
const snapshot = {
  kind: 'pinta-lesson-delivery',
  version: 1,
  requestId,
  copyGeneration,
  blockRevision: 'r1',
  source: {
    itemId: owner.blockId,
    revision: 2,
    formatVersion: 8,
    storageKey: pintaLessonDeliveryKey(owner.userId, owner.blockId, requestId, copyGeneration),
  },
}
function fixture(status = 200, raw: unknown = snapshot, gate = async () => {}) {
  const signed: string[] = [],
    versions: string[] = []
  const GET = createPintaLessonReviewRead(
    async (_params, version) => {
      versions.push(version)
      await gate()
      return status !== 200
        ? { ok: false, status, body: { error: { code: 'FORBIDDEN' } } }
        : { ok: true, owner, snapshot: raw }
    },
    async (key) => {
      signed.push(key)
      return 'https://ugc.test/' + key
    },
  )
  const url =
    'https://admin.test/document?requestId=' + requestId + '&copyGeneration=' + copyGeneration
  const context = { params: Promise.resolve({ record: 'authorized-by-backend' }) }
  return { GET, url, context, signed, versions }
}

test('revisão reautoriza o registro atual/anterior e assina somente a geração que foi exibida', async () => {
  for (const version of ['current', 'previous']) {
    const f = fixture()
    const response = await f.GET(
      new Request(f.url + '&version=' + version + '&storageKey=forged'),
      f.context,
    )
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect((await response.json()).asset).toEqual(snapshot)
    expect(f.versions).toEqual([version])
    expect(f.signed).toEqual([snapshot.source.storageKey])
  }
})

test('recusa de acesso e seleção desatualizada não recebem assinatura', async () => {
  const denied = fixture(403)
  expect((await denied.GET(new Request(denied.url), denied.context)).status).toBe(403)
  expect(denied.signed).toEqual([])
  const changed = fixture()
  expect(
    (
      await changed.GET(
        new Request(changed.url.replace(copyGeneration, randomUUID())),
        changed.context,
      )
    ).status,
  ).toBe(409)
  expect(changed.signed).toEqual([])
  const malformed = fixture()
  expect(
    (await malformed.GET(new Request(malformed.url + '&version=other'), malformed.context)).status,
  ).toBe(400)
  expect(malformed.versions).toEqual([])
})

test('referência de outro dono, bloco ou versão futura é recusada antes de assinar', async () => {
  for (const raw of [
    { ...snapshot, version: 2 },
    { ...snapshot, source: { ...snapshot.source, itemId: randomUUID() } },
    {
      ...snapshot,
      source: {
        ...snapshot.source,
        storageKey: pintaLessonDeliveryKey(randomUUID(), owner.blockId, requestId, copyGeneration),
      },
    },
  ]) {
    const f = fixture(200, raw)
    expect((await f.GET(new Request(f.url), f.context)).status).toBe(409)
    expect(f.signed).toEqual([])
  }
})

test('cancelamento durante a autorização não produz URL privada tardia', async () => {
  const entered = Promise.withResolvers<void>(),
    release = Promise.withResolvers<void>()
  const f = fixture(200, snapshot, async () => {
    entered.resolve()
    await release.promise
  })
  const controller = new AbortController()
  const response = f.GET(new Request(f.url, { signal: controller.signal }), f.context)
  try {
    await entered.promise
    controller.abort()
    expect((await response).status).toBe(499)
    expect(f.signed).toEqual([])
  } finally {
    release.resolve()
  }
})
