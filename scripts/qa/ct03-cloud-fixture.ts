import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import {
  type PintaLessonModel,
  pintaLessonModelKey,
} from '../../packages/core/src/learning/pinta-lesson-model'
import type { FetchLike } from '../../packages/member-shell/src/lib/creations-cloud'
import type { SessionUser } from '../../packages/member-shell/src/lib/types'
import type { CallOpts, GatewayModule } from '../../packages/member-shell/src/server/gateway'
import type { PintaCausalStorage } from '../../packages/member-shell/src/server/pinta-causal-proof'
import type { SessionModule } from '../../packages/member-shell/src/server/session'
import { PintaLessonSourceService } from '../../packages/members/src/application/learning/pinta-lesson-source.service'
import { galleryLesson } from '../../packages/members/tests/fakes/gallery-lesson'
import {
  pintaLessonDocumentFingerprint,
  writePintaLessonDocument,
} from '../../packages/pinta/src/assets/lesson'
import { automapFixture } from '../../packages/pinta/src/testing/automapFixture'
import { prepareMapRegions } from '../../packages/pinta/src/tiles/regionMap'

const { createMembersClient } = await import('../../packages/member-shell/src/server/clients')
const { createCreationsRoutes } = await import('../../packages/member-shell/src/routes/creations')
const { createPintaLessonDraftCommit } = await import(
  '../../packages/member-shell/src/routes/pinta-lesson-draft'
)
const { createPintaLessonDeliveryRoutes } = await import(
  '../../packages/member-shell/src/routes/pinta-lesson-delivery'
)
const { createPintaLessonReadRoutes, createPintaLessonModelReadRoute } = await import(
  '../../packages/member-shell/src/routes/pinta-lesson-read'
)
const originalFetch = globalThis.fetch

export async function createCt03CloudFixture(options: { teacherModel?: boolean } = {}) {
  const token = 'ct03-local-http-fixture-only'
  let reader: PintaLessonSourceService | undefined
  const env = galleryLesson('pinta', {
    internalToken: token,
    pintaLessonSource: {
      load: (...args) => {
        if (!reader) throw Error('Snapshot reader not initialized')
        return reader.load(...args)
      },
    },
  })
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
    cleanup: string[] = [],
    deliveryBodies: unknown[] = []
  let deliveryRoutes: ReturnType<typeof createPintaLessonDeliveryRoutes>
  let readRoutes: ReturnType<typeof createPintaLessonReadRoutes>
  let modelReadRoute: ReturnType<typeof createPintaLessonModelReadRoute>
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
      const lessonRoute =
        /^\/api\/members\/lessons\/([^/]+)\/blocks\/([^/]+)\/(pinta-document-delivery|pinta-submission|pinta-carryover|pinta-model)$/.exec(
          path,
        )
      if (lessonRoute) {
        const context = {
          params: Promise.resolve({ lessonId: lessonRoute[1]!, blockId: lessonRoute[2]! }),
        }
        if (lessonRoute[3] === 'pinta-model') return modelReadRoute.GET(request, context)
        if (lessonRoute[3] === 'pinta-document-delivery') {
          deliveryBodies.push(await request.clone().json())
          return deliveryRoutes.POST(request, context)
        }
        return (lessonRoute[3] === 'pinta-submission' ? readRoutes.own : readRoutes.chain).GET(
          request,
          context,
        )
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
        if (ghost.status !== 200) throw Error('Concurrent reservation was refused')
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
  reader = new PintaLessonSourceService({
    storageBaseURL: new URL('/objects/', server.url).href,
    allowLoopbackHttp: true,
    request: originalFetch,
  })
  deliveryRoutes = createPintaLessonDeliveryRoutes(session, gateway, {
    copy: async (source, destination) => {
      const bytes = files.get(source)
      if (!bytes) throw Error('Missing source copy')
      files.set(destination, new Uint8Array(bytes))
    },
    sign: async (key) => new URL('/objects/' + key, server.url).href,
  })
  readRoutes = createPintaLessonReadRoutes(
    session,
    createMembersClient(gateway, { audience: 'kids' }),
    async (key) => 'https://ugc.test/objects/' + key,
  )
  modelReadRoute = createPintaLessonModelReadRoute(
    session,
    createMembersClient(gateway, { audience: 'kids' }),
    async (key) => 'https://ugc.test/objects/' + key,
  )
  let model: PintaLessonModel | null = null
  if (options.teacherModel) {
    const gzip = gzipSync(file.json),
      sha256 = createHash('sha256').update(gzip).digest('hex')
    model = {
      kind: 'pinta-lesson-model',
      version: 1,
      formatVersion: 8,
      sha256,
      bytes: gzip.length,
      contentFingerprint: fingerprint,
      root: {
        id: file.document.root.id,
        name: file.document.root.name,
        kind: file.document.root.kind,
      },
      storageRef: 'r2priv:' + pintaLessonModelKey(sha256),
    }
    files.set(pintaLessonModelKey(sha256), Uint8Array.from(gzip))
    const block = env.courses.blocks.find((item) => item.id === env.blockId)
    if (!block) throw Error('Missing model fixture block')
    block.content = { kind: 'pinta', initialAsset: model }
  }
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
    model,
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
    deliveryBodies,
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
