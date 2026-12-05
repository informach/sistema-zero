import { expect, mock, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { creationStorageKey } from '@sistemazero/core/creations'
import {
  PINTA_LESSON_STORAGE_PROTOCOL,
  pintaLessonDraftSealedKey,
} from '@sistemazero/core/creations/pinta-lesson-storage'
import { createAsset } from '@sistemazero/pinta/assets'
import {
  pintaLessonDocumentFingerprint,
  readPintaLessonDocument,
  writePintaLessonDocument,
} from '@sistemazero/pinta/assets/lesson'
import type { SessionUser } from '../src/lib/types'
import type { CallOpts } from '../src/server/gateway'
import type { PintaCausalStorage } from '../src/server/pinta-causal-proof'

mock.module('server-only', () => ({}))
const { createPintaLessonDraftCommit } = await import('../src/routes/pinta-lesson-draft')

async function fixture() {
  const user: SessionUser = {
    id: randomUUID(),
    email: '',
    firstName: 'Aluno',
    lastName: '',
    role: 'customer',
    status: 'active',
    activeProfile: { accountId: randomUUID() },
  }
  const blockId = randomUUID(),
    revision = 2
  const root = createAsset({ kind: 'pixel-sprite', name: 'Meu desenho', frameSize: 16 })
  const file = await writePintaLessonDocument(root, [])
  if (!file.ok) throw Error(file.reason)
  const decoded = await readPintaLessonDocument(file.json)
  if (!decoded.ok) throw Error(decoded.reason)
  const contentFingerprint = await pintaLessonDocumentFingerprint(decoded)
  if (!contentFingerprint) throw Error('Missing fingerprint')
  const bytes = gzipSync(file.json)
  const ticket = {
    protocol: PINTA_LESSON_STORAGE_PROTOCOL,
    userId: user.id,
    accountId: user.activeProfile!.accountId!,
    blockId,
    audience: 'kids' as const,
    revision,
    formatVersion: 8 as const,
    bytes: bytes.length,
    name: file.document.root.name,
    kind: file.document.root.kind,
    contentFingerprint,
  }
  const stage = creationStorageKey(user.id, 'lesson-pinta', blockId, revision)
  const final = pintaLessonDraftSealedKey(user.id, blockId, revision, 'kids')
  const files = new Map<string, Buffer>([[stage, bytes]]),
    opened: string[] = [],
    cleaned: string[] = []
  const calls: { path: string; opts: CallOpts }[] = []
  const item = { tool: 'lesson-pinta', itemId: blockId, revision, formatVersion: 8 }
  const result = {
    item,
    releasedStorageKeys: [
      creationStorageKey(user.id, 'lesson-pinta', blockId, 1),
      final,
      creationStorageKey(randomUUID(), 'lesson-pinta', blockId, 1),
      stage,
    ],
  }
  let plan: unknown = { completed: false, ticket },
    consumerStatus = 200
  let beforeCreate: (() => Promise<void>) | undefined
  const storage: PintaCausalStorage = {
    open: async (key) => {
      opened.push(key)
      const value = files.get(key)
      if (!value) return null
      return {
        contentType: 'application/gzip',
        contentLength: value.length,
        body: new ReadableStream<Uint8Array>({
          start(c) {
            c.enqueue(Uint8Array.from(value))
            c.close()
          },
        }),
      }
    },
    create: async (input) => {
      await beforeCreate?.()
      if (files.has(input.key)) return false
      files.set(input.key, Buffer.from(input.body))
      return true
    },
  }
  const commit = createPintaLessonDraftCommit({
    session: { audience: 'kids', getSession: async () => user },
    storage,
    gateway: {
      gatewayFetch: async (path, opts) => {
        calls.push({ path, opts })
        return { status: 200, body: plan }
      },
      gatewayFetchHmac: async (path, opts) => {
        calls.push({ path, opts })
        return {
          status: consumerStatus,
          body: consumerStatus === 200 ? result : { error: { code: 'RETRY' } },
        }
      },
    },
  })
  const request = (viewer = user.id, signal?: AbortSignal) =>
    new Request('https://kids.test/api', {
      method: 'POST',
      headers: { 'x-sz-viewer': viewer },
      signal,
    })
  return {
    commit,
    request,
    user,
    ticket,
    blockId,
    revision,
    files,
    opened,
    calls,
    cleaned,
    result,
    bytes,
    json: file.json,
    root,
    stage,
    final,
    run: (req = request()) => commit(req, blockId, revision, (keys) => cleaned.push(...keys)),
    setPlan: (value: unknown) => {
      plan = value
    },
    failCommit: () => {
      consumerStatus = 503
    },
    beforeCreate: (op: () => Promise<void>) => {
      beforeCreate = op
    },
  }
}

test('BFF sela bytes reais e envia prova pequena somente pela rota HMAC', async () => {
  const f = await fixture(),
    response = await f.run()
  expect({ status: response.status, opened: f.opened, calls: f.calls.length }).toMatchObject({
    status: 200,
  })
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(await response.json()).toEqual({ item: f.result.item })
  expect(f.files.get(f.final)).toEqual(f.bytes)
  expect(f.calls[1]?.path).toContain('/internal/creations/lesson-pinta/')
  expect(f.calls[1]?.opts.body).toEqual({
    actor: {
      userId: f.user.id,
      accountId: f.ticket.accountId,
      subjectKind: 'learner_profile',
      privileged: false,
    },
    proof: { ticket: f.ticket, sha256: createHash('sha256').update(f.bytes).digest('hex') },
  })
  expect(f.cleaned).toEqual([f.stage, creationStorageKey(f.user.id, 'lesson-pinta', f.blockId, 1)])
})

test('recibo já aceito retorna antes de ler temporário ou criar outro selo', async () => {
  const f = await fixture()
  f.files.clear()
  f.setPlan({ completed: true, result: f.result })
  expect((await f.run()).status).toBe(200)
  expect(f.calls).toHaveLength(1)
  expect(f.opened).toEqual([])
  expect(f.cleaned).toEqual([])
})

test('perfil, público ou revisão trocados são recusados antes de acessar arquivos', async () => {
  const f = await fixture()
  for (const changes of [
    { userId: randomUUID() },
    { accountId: randomUUID() },
    { blockId: randomUUID() },
    { audience: 'adult' },
    { revision: 3 },
  ]) {
    f.setPlan({ completed: false, ticket: { ...f.ticket, ...changes } })
    expect((await f.run()).status).toBe(503)
  }
  expect((await f.run(f.request(randomUUID()))).status).toBe(409)
  expect(f.opened).toEqual([])
  expect(f.cleaned).toEqual([])
})

test('arquivo ausente ou resposta de commit incerta não apagam cópia final', async () => {
  const f = await fixture()
  f.failCommit()
  expect((await f.run()).status).toBe(503)
  expect(f.files.get(f.final)).toEqual(f.bytes)
  expect(f.cleaned).toEqual([])
  f.files.clear()
  const response = await f.run()
  expect(response.status).toBe(503)
  expect(await response.text()).not.toContain('signature')
  expect(f.cleaned).toEqual([])
})

test('cancelamento de uma criação não cooperativa não envia commit tardio nem limpa bytes', async () => {
  const f = await fixture(),
    controller = new AbortController()
  f.beforeCreate(async () => {
    controller.abort(new Error('cancelled'))
  })
  expect((await f.run(f.request(f.user.id, controller.signal))).status).toBe(499)
  await Promise.resolve()
  expect(f.calls).toHaveLength(1)
  expect(f.cleaned).toEqual([])
})

test('documento simples conserva metadados e impressão entre duas leituras completas', async () => {
  const f = await fixture()
  const again = await readPintaLessonDocument(f.json)
  expect(again.ok).toBe(true)
  if (!again.ok) throw Error(again.reason)
  expect({ name: again.root.name, kind: again.root.kind }).toEqual({
    name: f.ticket.name,
    kind: f.ticket.kind,
  })
  expect(f.root.name).toBe('Meu desenho')
  expect(f.ticket.name).toBe('meu-desenho')
  expect(await pintaLessonDocumentFingerprint(again)).toBe(f.ticket.contentFingerprint)
})
