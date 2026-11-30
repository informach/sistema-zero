import { expect, mock } from 'bun:test'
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
import { PintaLessonModelUpload } from '../../../admin/src/lib/pinta-lesson-model-upload'
import type { PintaCausalStorage } from '../../src/server/pinta-causal-proof'

mock.module('server-only', () => ({}))
const { createPintaLessonModelUploadRoutes } = await import(
  '../../src/routes/pinta-lesson-model-upload'
)

export async function pintaLessonModelFixture(options: { lessonId?: string } = {}) {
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
  const lessonId = options.lessonId ?? randomUUID(),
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

export function createPintaLessonModelUploader(
  f: Awaited<ReturnType<typeof pintaLessonModelFixture>>,
  afterSend?: (method: 'PUT' | 'POST', body: unknown, result: unknown) => void,
) {
  return new PintaLessonModelUpload(
    f.lessonId,
    {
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
    },
    f.userId,
  )
}
