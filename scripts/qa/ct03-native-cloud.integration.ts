import { expect, mock, test } from 'bun:test'
import {
  createCreationsCloud,
  type FetchLike,
} from '../../packages/member-shell/src/lib/creations-cloud'
import { createMemorySyncedMarks } from '../../packages/member-shell/src/lib/creations-sync'
import { createLessonDraftCloud } from '../../packages/member-shell/src/lib/lesson-draft-transport'
import { decodePintaLessonSeed } from '../../packages/member-shell/src/lib/pinta-lesson-document'
import type { SessionUser } from '../../packages/member-shell/src/lib/types'
import type { CallOpts, GatewayModule } from '../../packages/member-shell/src/server/gateway'
import type { PintaCausalStorage } from '../../packages/member-shell/src/server/pinta-causal-proof'
import type { SessionModule } from '../../packages/member-shell/src/server/session'
import { galleryLesson } from '../../packages/members/tests/fakes/gallery-lesson'
import {
  pintaLessonDocumentFingerprint,
  writePintaLessonDocument,
} from '../../packages/pinta/src/assets/lesson'
import { automapFixture } from '../../packages/pinta/src/testing/automapFixture'
import { prepareMapRegions } from '../../packages/pinta/src/tiles/regionMap'

mock.module('server-only', () => ({}))
const { createMembersClient } = await import('../../packages/member-shell/src/server/clients')
const { createCreationsRoutes } = await import('../../packages/member-shell/src/routes/creations')
const { createPintaLessonDraftCommit } = await import(
  '../../packages/member-shell/src/routes/pinta-lesson-draft'
)
const originalFetch = globalThis.fetch

async function fixture() {
  const token = 'ct03-local-http-fixture-only'
  const env = galleryLesson('pinta', { internalToken: token })
  env.courses.blocks.find((item) => item.id === env.blockId)!.content = {
    kind: 'pinta',
    initialAsset: null,
  }
  const { map, sheet, book } = await automapFixture(),
    regional = prepareMapRegions(map)
  if (!regional.ok) throw Error(regional.reason)
  const root = { ...regional.map, schema: 9 as const, automapping: book }
  const file = await writePintaLessonDocument(root, [sheet])
  if (!file.ok) throw Error(file.reason)
  const fingerprint = await pintaLessonDocumentFingerprint(file.document)
  if (!fingerprint) throw Error('Missing fingerprint')
  const user: SessionUser = {
    id: env.owner.userId,
    email: '',
    firstName: 'Aluno',
    lastName: '',
    role: 'customer',
    status: 'active',
    activeProfile: { accountId: env.owner.accountId },
  }
  const files = new Map<string, Uint8Array<ArrayBuffer>>(),
    allowedPuts = new Map<string, number>()
  const requests: Array<{ path: string; method: string }> = [],
    cleanup: string[] = []
  let routes: ReturnType<typeof createCreationsRoutes>,
    stripProtocol = false,
    invalidReceipt = false
  let reserveAnother = false,
    ghostDone = false,
    lastUpload: unknown
  const server = Bun.serve({
    hostname: '127.0.0.1',
    port: 0,
    async fetch(request) {
      const url = new URL(request.url),
        path = url.pathname
      requests.push({ path, method: request.method })
      if (path.startsWith('/members/')) return env.app.handle(request)
      if (path.startsWith('/objects/')) {
        const key = decodeURIComponent(path.slice('/objects/'.length))
        if (request.method === 'PUT') {
          const bytes = new Uint8Array(await request.arrayBuffer())
          if (allowedPuts.get(key) !== bytes.length) return new Response(null, { status: 403 })
          files.set(key, bytes)
          return new Response(null, { status: 200 })
        }
        const bytes = files.get(key)
        return bytes
          ? new Response(bytes, { headers: { 'content-type': 'application/gzip' } })
          : new Response(null, { status: 404 })
      }
      const match = /^\/api\/creations\/(lesson-pinta)\/([^/]+)\/(upload|commit|download)$/.exec(
        path,
      )
      if (!match) return new Response(null, { status: 404 })
      const context = { params: Promise.resolve({ tool: match[1]!, itemId: match[2]! }) }
      const response =
        match[3] === 'upload'
          ? await routes.creationsUploadUrl.POST(request, context)
          : match[3] === 'commit'
            ? await routes.creationsCommit.POST(request, context)
            : await routes.creationsDownloadUrl.GET(request, context)
      if (response.status !== 200) return response
      if (stripProtocol && match[3] === 'upload') {
        const body = await response.json()
        delete body.pintaLessonStorage
        return Response.json(body)
      }
      if (invalidReceipt && match[3] === 'commit') {
        const body = await response.json()
        body.item.revision++
        return Response.json(body)
      }
      return response
    },
  })
  const forward = async (path: string, opts: CallOpts = {}, consumer?: string) => {
    const url = new URL(path, server.url)
    for (const [key, value] of Object.entries(opts.query ?? {}))
      if (value != null) url.searchParams.set(key, String(value))
    const response = await originalFetch(url, {
      method: opts.method ?? 'GET',
      signal: opts.signal,
      headers: {
        'x-internal-token': token,
        'x-auth-user-id': user.id,
        'x-auth-account-id': env.owner.accountId,
        'content-type': 'application/json',
        ...(consumer ? { 'x-consumer-id': consumer } : {}),
      },
      ...(opts.body === undefined ? {} : { body: JSON.stringify(opts.body) }),
    })
    return { status: response.status, body: await response.json() }
  }
  // Only the authenticated proxy/storage boundaries are replaced. Real BFFs, HTTP routes,
  // service authorization, creation repository, codec, gzip and client queue all run.
  const gateway = {
    gatewayFetch: async (path: string, opts: CallOpts) => {
      if (path.endsWith('/upload')) lastUpload = opts.body
      return forward(path, opts)
    },
    gatewayFetchHmac: async (path: string, opts: CallOpts) => {
      if (reserveAnother && !ghostDone && path.endsWith('/lesson-seal-commit')) {
        ghostDone = true
        const ghost = await forward('/members/creations/lesson-pinta/' + env.blockId + '/upload', {
          method: 'POST',
          body: lastUpload,
        })
        expect(ghost.status).toBe(200)
      }
      return forward(path, opts, 'member-shell')
    },
  } as unknown as GatewayModule
  const session = { audience: 'kids', getSession: async () => user } as SessionModule
  const causalStorage: PintaCausalStorage = {
    open: async (key) => {
      const response = await originalFetch(new URL('/objects/' + key, server.url))
      if (response.status === 404) return null
      const bytes = new Uint8Array(await response.arrayBuffer())
      return {
        contentType: 'application/gzip',
        contentLength: bytes.length,
        body: new ReadableStream<Uint8Array>({
          start(c) {
            c.enqueue(bytes)
            c.close()
          },
        }),
      }
    },
    create: async (input) => {
      if (files.has(input.key)) return false
      files.set(input.key, new Uint8Array(Buffer.from(input.body)))
      return true
    },
  }
  routes = createCreationsRoutes({
    session,
    members: createMembersClient(gateway, { audience: 'kids' }),
    pintaLessonDraftCommit: createPintaLessonDraftCommit({
      session,
      gateway,
      storage: causalStorage,
    }),
    defer: (work) => {
      void work()
    },
    storage: {
      readJson: async () => {
        throw Error('The complete lesson must not use the Studio reader')
      },
      presignPut: async (input) => {
        allowedPuts.set(input.key, input.contentLength)
        return 'https://ugc.test/objects/' + input.key
      },
      presignGet: async (key) => 'https://ugc.test/objects/' + key,
      deleteObject: async (key) => {
        cleanup.push(key)
        files.delete(key)
      },
    },
  })
  const request: FetchLike = async (input, init) => {
    const value = String(input),
      url = value.startsWith('https://ugc.test/') ? new URL(value).pathname : value
    return originalFetch(new URL(url, server.url), init)
  }
  const meta = {
    itemId: env.blockId,
    name: file.document.root.name,
    kind: file.document.root.kind,
    updatedAt: 1000,
    formatVersion: 8,
    fingerprint,
    baseRevision: 0,
  }
  const upload = {
    documentJson: file.json,
    name: meta.name,
    kind: meta.kind,
    updatedAt: meta.updatedAt,
    formatVersion: 8,
    fingerprint,
  }
  return {
    env,
    user,
    file,
    root,
    sheet,
    fingerprint,
    meta,
    upload,
    request,
    files,
    requests,
    cleanup,
    setStripProtocol(value: boolean) {
      stripProtocol = value
    },
    setInvalidReceipt(value: boolean) {
      invalidReceipt = value
    },
    reserveAnother() {
      reserveAnother = true
    },
    close() {
      server.stop(true)
    },
  }
}

test('nuvem real da aula confirma selo e reabre regiões/regras/peças sem armazenamento local', async () => {
  const f = await fixture(),
    marks = createMemorySyncedMarks()
  const first = createLessonDraftCloud({
    viewerId: f.user.id,
    audience: 'kids',
    fetch: f.request,
    marks: { pinta: marks },
  })
  const second = createLessonDraftCloud({
    viewerId: f.user.id,
    audience: 'kids',
    fetch: f.request,
    marks: { pinta: createMemorySyncedMarks() },
  })
  try {
    first.pinta.enqueue(f.env.blockId, async () => f.upload)
    await first.pinta.confirm(f.env.blockId, 15_000)
    expect(first.pinta.getState(f.env.blockId).status).toBe('saved')
    expect(marks.revision(f.env.blockId)).toBe(1)
    const row = await f.env.creations.get(f.user.id, 'lesson-pinta', f.env.blockId)
    expect(row?.storageRef).toEndWith('/1.pinta-lesson.json.gz')
    const remote = await second.pinta.peek(f.env.blockId)
    if (!remote) throw Error('Missing cloud drawing')
    expect(remote.pintaLessonStorage).toBe('pinta-lesson-sealed-v1')
    const decoded = await decodePintaLessonSeed(await remote.load())
    expect(decoded.root).toEqual(f.root)
    expect(decoded.assets.find((item) => item.id === f.sheet.id)).toEqual(f.sheet)
    expect(f.requests.filter((r) => r.path.endsWith('/lesson-seal-commit'))).toHaveLength(1)
  } finally {
    await first.dispose()
    await second.dispose()
    f.close()
  }
}, 20_000)

test('serviço antigo sem capacidade selada não recebe PUT nem confirmação', async () => {
  const f = await fixture()
  f.setStripProtocol(true)
  const cloud = createCreationsCloud({
    tool: 'lesson-pinta',
    viewerId: f.user.id,
    audience: 'kids',
    maxFormatVersion: 8,
    fetch: f.request,
  })
  try {
    await expect(cloud.upload(f.meta, f.file.json)).rejects.toMatchObject({
      code: 'CLOUD_FORMAT_UNSUPPORTED',
    })
    expect(f.requests.filter((r) => r.method === 'PUT')).toEqual([])
    expect((await f.env.creations.get(f.user.id, 'lesson-pinta', f.env.blockId))?.revision).toBe(0)
  } finally {
    cloud.dispose()
    f.close()
  }
})

test('recibo incompatível não é anunciado como salvo e conserva a cópia aceita', async () => {
  const f = await fixture(),
    cloud = createCreationsCloud({
      tool: 'lesson-pinta',
      viewerId: f.user.id,
      audience: 'kids',
      maxFormatVersion: 8,
      fetch: f.request,
    })
  f.setInvalidReceipt(true)
  try {
    await expect(cloud.upload(f.meta, f.file.json)).rejects.toMatchObject({
      code: 'PINTA_LESSON_RECEIPT_INVALID',
    })
    const row = await f.env.creations.get(f.user.id, 'lesson-pinta', f.env.blockId)
    expect(row?.revision).toBe(1)
    expect(row?.storageRef && f.files.has(row.storageRef)).toBe(true)
  } finally {
    cloud.dispose()
    f.close()
  }
})

test('reserva de outra aba durante o selo preserva a recusa 409 e permite nova revisão', async () => {
  const f = await fixture(),
    marks = createMemorySyncedMarks()
  f.reserveAnother()
  const cloud = createLessonDraftCloud({
    viewerId: f.user.id,
    audience: 'kids',
    fetch: f.request,
    marks: { pinta: marks },
  })
  try {
    cloud.pinta.enqueue(f.env.blockId, async () => f.upload)
    await cloud.pinta.confirm(f.env.blockId, 15_000)
    expect(marks.revision(f.env.blockId)).toBe(3)
    expect(cloud.pinta.getState(f.env.blockId).status).toBe('saved')
    expect((await f.env.creations.get(f.user.id, 'lesson-pinta', f.env.blockId))?.revision).toBe(3)
  } finally {
    await cloud.dispose()
    f.close()
  }
}, 20_000)
