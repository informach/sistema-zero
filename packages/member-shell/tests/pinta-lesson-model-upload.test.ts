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
import { PintaLessonModelUpload } from '../../admin/src/lib/pinta-lesson-model-upload'
import { PintaLessonModelSourceService } from '../../members/src/application/learning/pinta-lesson-model-source.service'
import type { PintaCausalStorage } from '../src/server/pinta-causal-proof'

mock.module('server-only', () => ({}))
const {
  createPintaLessonModelUploadRoutes,
  preparePintaLessonModelCommand,
  createPintaLessonModelPreviewRoute,
} = await import('../src/routes/pinta-lesson-model-upload')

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
    json: file.json,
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

function authoringUploader(
  f: Awaited<ReturnType<typeof fixture>>,
  afterSend?: (method: 'PUT' | 'POST', body: unknown, result: unknown) => void,
) {
  return new PintaLessonModelUpload(f.lessonId, {
    allowLoopbackHttp: true,
    async send(method, body, signal) {
      const response = await f.call(method, body, signal)
      if (!response.ok) throw Error('Upload refused: ' + response.status)
      const result = await response.json()
      afterSend?.(method, body, result)
      return result
    },
    async put(url, bytes, signal) {
      const result = await fetch(url, {
        method: 'PUT',
        signal,
        credentials: 'omit',
        headers: { 'content-type': 'application/gzip' },
        body: bytes,
      })
      if (!result.ok) throw Error('Private upload refused')
    },
  })
}

test('produtor completo prepara, envia e confirma pelo handler real sem guardar a assinatura no modelo', async () => {
  const f = await fixture()
  try {
    const uploader = authoringUploader(f)
    const [model, concurrent] = await Promise.all([
      uploader.upload(f.json, AbortSignal.timeout(5000), () => {}),
      uploader.upload(f.json, AbortSignal.timeout(5000), () => {}),
    ])
    expect(concurrent).toEqual(model)
    expect(model.root).toEqual(f.input.root)
    expect(model.contentFingerprint).toBe(f.input.contentFingerprint)
    expect(JSON.stringify(model)).not.toContain('signature')
    expect(f.files.get(pintaLessonModelKey(model.sha256))).toBeDefined()
    expect(f.created).toHaveLength(1)
    expect(await uploader.upload(f.json, AbortSignal.timeout(5000), () => {})).toEqual(model)
    expect(
      await authoringUploader(f).upload(f.json, AbortSignal.timeout(5000), () => {}, model),
    ).toEqual(model)
    expect(f.authorized).toHaveLength(2)
  } finally {
    f.close()
  }
})

test('confirmação incerta reaproveita gzip, requestId e uma única chave final', async () => {
  const f = await fixture(),
    sent: unknown[] = []
  let uncertain = true
  try {
    const uploader = authoringUploader(f, (method, body) => {
      if (method === 'POST') {
        sent.push(structuredClone(body))
        if (uncertain) {
          uncertain = false
          throw Error('ack-lost')
        }
      }
    })
    await expect(uploader.upload(f.json, AbortSignal.timeout(5000), () => {})).rejects.toThrow(
      'ack-lost',
    )
    const model = await uploader.upload(f.json, AbortSignal.timeout(5000), () => {})
    expect(sent).toHaveLength(2)
    expect(sent[0]).toEqual(sent[1])
    expect(f.created).toHaveLength(1)
    expect(f.files.has(pintaLessonModelKey(model.sha256))).toBe(true)
  } finally {
    f.close()
  }
})

test('trocar o formulário durante o preparo não envia o PUT nem confirma o arquivo tardio', async () => {
  const f = await fixture()
  let current = true
  try {
    const uploader = authoringUploader(f, (method) => {
      if (method === 'PUT') current = false
    })
    await expect(
      uploader.upload(f.json, AbortSignal.timeout(5000), () => {
        if (!current) throw Error('opening-changed')
      }),
    ).rejects.toThrow('opening-changed')
    expect(f.files.size).toBe(0)
    expect(f.created).toEqual([])
    expect(f.authorized).toHaveLength(1)
  } finally {
    f.close()
  }
})

test('prévia da equipe seleciona o bloco no rascunho/publicado autorizado e não aceita referência da query', async () => {
  const f = await fixture()
  try {
    await f.upload()
    const result = await (await f.call('POST')).json(),
      blockId = randomUUID(),
      calls: string[] = [],
      signed: string[] = []
    const route = createPintaLessonModelPreviewRoute({
      read: async (id, source) => {
        calls.push(id + '/' + source)
        return {
          status: 200,
          body: {
            document: {
              blocks: [{ id: blockId, content: { kind: 'pinta', initialAsset: result.model } }],
            },
          },
        }
      },
      sign: async (key) => {
        signed.push(key)
        return 'https://private.test/' + key
      },
    })
    for (const source of ['draft', 'published']) {
      const response = await route.GET(
        new Request(
          'https://admin.test/api?source=' + source + '&blockId=' + blockId + '&storageRef=forged',
        ),
        { params: Promise.resolve({ id: f.lessonId }) },
      )
      expect(response.status).toBe(200)
      expect(await response.json()).toEqual({
        model: result.model,
        downloadUrl: 'https://private.test/' + pintaLessonModelKey(f.input.sha256),
      })
    }
    expect(calls).toEqual([f.lessonId + '/draft', f.lessonId + '/published'])
    expect(signed).toEqual([
      pintaLessonModelKey(f.input.sha256),
      pintaLessonModelKey(f.input.sha256),
    ])
    const absent = await route.GET(new Request('https://admin.test/api?blockId=' + randomUUID()), {
      params: Promise.resolve({ id: f.lessonId }),
    })
    expect(absent.status).toBe(404)
    expect(signed).toHaveLength(2)
  } finally {
    f.close()
  }
})

test('prévia negada e cancelada não assinam arquivo', async () => {
  const signed: string[] = []
  const route = createPintaLessonModelPreviewRoute({
    read: async () => ({ status: 403, body: { error: { code: 'FORBIDDEN' } } }),
    sign: async (key) => {
      signed.push(key)
      return 'private'
    },
  })
  const context = { params: Promise.resolve({ id: randomUUID() }) },
    url = 'https://admin.test/api?blockId=' + randomUUID()
  expect((await route.GET(new Request(url), context)).status).toBe(403)
  const controller = new AbortController()
  controller.abort()
  expect((await route.GET(new Request(url, { signal: controller.signal }), context)).status).toBe(
    499,
  )
  expect(signed).toEqual([])
})
