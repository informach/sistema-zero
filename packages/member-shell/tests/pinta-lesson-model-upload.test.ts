import { expect, mock, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import {
  PINTA_LESSON_MODEL_PROTOCOL,
  pintaLessonModelKey,
  pintaLessonModelUploadKey,
} from '@sistemazero/core/learning/pinta-lesson-model'
import { createLessonAsset } from '@sistemazero/pinta/assets'
import {
  pintaLessonDocumentFingerprint,
  writePintaLessonDocument,
} from '@sistemazero/pinta/assets/lesson'
import { PintaLessonModelSourceService } from '../../members/src/application/learning/pinta-lesson-model-source.service'
import type { PintaCausalStorage } from '../src/server/pinta-causal-proof'

mock.module('server-only', () => ({}))
const { createPintaLessonModelUploadRoutes, preparePintaLessonModelCommand } = await import(
  '../src/routes/pinta-lesson-model-upload'
)

async function fixture() {
  const asset = createLessonAsset('vector-background', 32, 'Modelo da aula')
  const file = await writePintaLessonDocument(asset, [asset])
  if (!file.ok) throw Error(file.reason)
  const fingerprint = await pintaLessonDocumentFingerprint(file.document)
  if (!fingerprint) throw Error('Missing fixture fingerprint')
  const gzip = gzipSync(file.json),
    sha256 = createHash('sha256').update(gzip).digest('hex')
  let userId = randomUUID(),
    denied = 0,
    gate: (() => Promise<void>) | undefined
  const lessonId = randomUUID(),
    requestId = randomUUID()
  const input = {
    protocol: PINTA_LESSON_MODEL_PROTOCOL,
    requestId,
    bytes: gzip.length,
    sha256,
    root: {
      id: file.document.root.id,
      kind: file.document.root.kind,
      name: file.document.root.name,
    },
    contentFingerprint: fingerprint,
  }
  const files = new Map<string, Buffer>(),
    grants = new Map<string, number>(),
    authorized: string[] = [],
    signed: string[] = [],
    created: string[] = [],
    opened: string[] = []
  const storage: PintaCausalStorage = {
    async open(key) {
      opened.push(key)
      const bytes = files.get(key)
      if (!bytes) return null
      const body = new Response(Uint8Array.from(bytes)).body
      if (!body) throw Error('Missing fixture body')
      return { body, contentLength: bytes.length, contentType: 'application/gzip' }
    },
    async create(value) {
      created.push(value.key)
      if (files.has(value.key)) return false
      files.set(value.key, Buffer.from(value.body))
      return true
    },
  }
  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    async fetch(request) {
      const url = new URL(request.url),
        key = url.pathname.slice('/private/'.length)
      if (!url.pathname.startsWith('/private/')) return new Response(null, { status: 404 })
      if (request.method === 'PUT' && url.searchParams.get('put') === 'signed' && grants.has(key)) {
        const bytes = Buffer.from(await request.arrayBuffer())
        if (
          bytes.length !== grants.get(key) ||
          request.headers.get('content-type') !== 'application/gzip'
        )
          return new Response(null, { status: 403 })
        files.set(key, bytes)
        return new Response(null, { status: 200 })
      }
      const bytes = files.get(key)
      if (
        request.method !== 'GET' ||
        url.searchParams.get('get') !== 'signed' ||
        !signed.includes(key) ||
        !bytes
      )
        return new Response(null, { status: 403 })
      return new Response(Uint8Array.from(bytes), {
        headers: { 'content-type': 'application/gzip', 'content-length': String(bytes.length) },
      })
    },
  })
  const routes = createPintaLessonModelUploadRoutes({
    async authorize(id) {
      authorized.push(id)
      await gate?.()
      return denied
        ? { ok: false, status: denied, body: { error: { code: 'FORBIDDEN' } } }
        : { ok: true, userId }
    },
    async presign(key, bytes) {
      grants.set(key, bytes)
      return new URL('private/' + key, server.url).href + '?put=signed'
    },
    async sign(key) {
      signed.push(key)
      return new URL('private/' + key, server.url).href + '?get=signed'
    },
    storage,
  })
  const context = { params: Promise.resolve({ id: lessonId }) }
  const call = (method: 'PUT' | 'POST', raw: unknown = input, signal?: AbortSignal) =>
    routes[method](
      new Request(new URL('model', server.url), {
        method,
        signal,
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(raw),
      }),
      context,
    )
  return {
    input,
    files,
    grants,
    authorized,
    signed,
    created,
    opened,
    routes,
    context,
    call,
    gzip,
    originalName: asset.name,
    get userId() {
      return userId
    },
    lessonId,
    base: new URL('private/', server.url).href,
    async upload() {
      const response = await call('PUT')
      expect(response.status).toBe(200)
      const target = await response.json()
      expect(
        (
          await fetch(target.uploadUrl, {
            method: 'PUT',
            headers: { 'content-type': 'application/gzip' },
            body: gzip,
          })
        ).status,
      ).toBe(200)
      return target
    },
    deny(status: number) {
      denied = status
    },
    switchUser() {
      userId = randomUUID()
    },
    setGate(next: () => Promise<void>) {
      gate = next
    },
    close() {
      server.stop(true)
    },
  }
}

test('upload direto privado, selo e conferência do Members usam o arquivo inteiro, sem conteúdo no JSON da aula', async () => {
  const f = await fixture()
  try {
    const target = await f.upload()
    expect(target.ticket.userId).toBe(f.userId)
    expect(target.ticket.lessonId).toBe(f.lessonId)
    expect(target.uploadUrl).not.toContain('pinta-lesson-models/')
    const response = await f.call('POST')
    expect(response.status).toBe(200)
    const result = await response.json()
    expect(result.model.storageRef).toBe('r2priv:' + pintaLessonModelKey(f.input.sha256))
    expect(JSON.stringify(result.model)).not.toContain('http')
    expect(f.files.get(pintaLessonModelKey(f.input.sha256))).toEqual(f.gzip)
    const source = new PintaLessonModelSourceService({
      storageBaseURL: f.base,
      allowLoopbackHttp: true,
    })
    expect(await source.load(result.model, result.sourceURL, AbortSignal.timeout(2000))).toEqual(
      result.model,
    )
    f.files.delete(pintaLessonModelUploadKey(f.userId, f.lessonId, f.input.requestId))
    expect(await (await f.call('POST')).json()).toEqual(result)
    expect(f.created).toHaveLength(1)
    expect(f.authorized).toEqual([f.lessonId, f.lessonId, f.lessonId])
  } finally {
    f.close()
  }
})

test('sessão e acesso ao rascunho recusados não preparam nem abrem arquivo', async () => {
  for (const status of [401, 403, 404]) {
    const f = await fixture()
    try {
      f.deny(status)
      expect((await f.call('PUT')).status).toBe(status)
      expect((await f.call('POST')).status).toBe(status)
      expect(f.grants.size).toBe(0)
      expect(f.opened).toEqual([])
      expect(f.signed).toEqual([])
    } finally {
      f.close()
    }
  }
})

test('o browser não escolhe o autor, a aula, a chave final nem envia o documento pelo JSON', async () => {
  const f = await fixture()
  try {
    for (const extra of [
      { userId: randomUUID() },
      { lessonId: randomUUID() },
      { storageRef: 'r2priv:private/file.gz' },
    ]) {
      expect((await f.call('PUT', { ...f.input, ...extra })).status).toBe(400)
      expect((await f.call('POST', { ...f.input, ...extra })).status).toBe(400)
    }
    expect((await f.call('PUT', { ...f.input, document: 'x'.repeat(17_000) })).status).toBe(413)
    expect(f.grants.size).toBe(0)
    expect(f.opened).toEqual([])
  } finally {
    f.close()
  }
})

test('troca da equipe antes do selo e metadados falsos preservam o temporário sem confirmar modelo', async () => {
  for (const changedOwner of [true, false]) {
    const f = await fixture()
    try {
      await f.upload()
      if (changedOwner) f.switchUser()
      const input = changedOwner
        ? f.input
        : { ...f.input, root: { ...f.input.root, id: 'wrong-root' } }
      expect((await f.call('POST', input)).status).toBe(503)
      expect(f.created).toEqual([])
      expect(f.signed).toEqual([])
      expect(f.files.size).toBe(1)
    } finally {
      f.close()
    }
  }
})

test('cancelamento durante autorização não prepara PUT nem devolve assinatura tardia', async () => {
  const f = await fixture(),
    controller = new AbortController()
  const entered = Promise.withResolvers<void>(),
    release = Promise.withResolvers<void>()
  try {
    f.setGate(async () => {
      entered.resolve()
      await release.promise
    })
    const pending = f.call('PUT', f.input, controller.signal)
    await entered.promise
    controller.abort()
    expect((await pending).status).toBe(499)
    expect(f.grants.size).toBe(0)
    expect(f.opened).toEqual([])
  } finally {
    release.resolve()
    f.close()
  }
})

test('metadados anteriores à admissão do codec não confirmam o arquivo normalizado', async () => {
  const f = await fixture()
  try {
    expect(f.originalName).not.toBe(f.input.root.name)
    await f.upload()
    const wrong = { ...f.input, root: { ...f.input.root, name: f.originalName } }
    expect((await f.call('POST', wrong)).status).toBe(503)
    expect(f.created).toEqual([])
    expect(f.signed).toEqual([])
    expect((await f.call('POST')).status).toBe(200)
  } finally {
    f.close()
  }
})

test('a fila guarda só a referência e cada envio renova a assinatura derivada do hash confirmado', async () => {
  const f = await fixture()
  try {
    await f.upload()
    const result = await (await f.call('POST')).json()
    const command = {
      expectedRevision: randomUUID(),
      operationId: randomUUID(),
      change: { type: 'pinta-model', blockId: randomUUID(), model: result.model },
    }
    const calls: string[] = []
    const sign = async (key: string) => {
      calls.push(key)
      return 'https://private.test/' + key + '?grant=' + calls.length
    }
    const first = await preparePintaLessonModelCommand(
      { ...command, modelSourceURL: 'https://forged.invalid/' },
      sign,
      AbortSignal.timeout(1000),
    )
    const second = await preparePintaLessonModelCommand(command, sign, AbortSignal.timeout(1000))
    expect(first.modelSourceURL).toContain('?grant=1')
    expect(second.modelSourceURL).toContain('?grant=2')
    expect(calls).toEqual([
      pintaLessonModelKey(f.input.sha256),
      pintaLessonModelKey(f.input.sha256),
    ])
    expect(command).not.toHaveProperty('modelSourceURL')
    expect(first.change).toEqual(command.change)
    await expect(
      preparePintaLessonModelCommand(
        { ...command, change: { ...command.change, model: { ...result.model, version: 2 } } },
        sign,
        AbortSignal.timeout(1000),
      ),
    ).rejects.toThrow()
    expect(calls).toHaveLength(2)
    const controller = new AbortController()
    controller.abort()
    await expect(preparePintaLessonModelCommand(command, sign, controller.signal)).rejects.toThrow()
    expect(calls).toHaveLength(2)
  } finally {
    f.close()
  }
})
