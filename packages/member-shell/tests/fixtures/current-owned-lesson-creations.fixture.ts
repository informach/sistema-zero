/** Actual HMAC client, route handlers and document codecs. Auth/Members replies and R2 are explicit doubles. */
import { afterEach, expect, mock, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { creationPartStorageKey, creationStorageKey } from '@sistemazero/core/creations'
import {
  CurrentOwnedLessonActorSchema,
  type CurrentOwnedLessonOperation,
  CurrentOwnedLessonOperationSchema,
  type CurrentOwnedLessonRequest,
  CurrentOwnedLessonRequestSchemas,
  canonicalCurrentOwnedLessonResult,
} from '@sistemazero/core/creations/current-owned-lesson'
import {
  PINTA_LESSON_STORAGE_PROTOCOL,
  type PintaLessonDraftTicket,
  pintaLessonDraftSealedKey,
} from '@sistemazero/core/creations/pinta-lesson-storage'
import { canonicalHmacMessage, verifyHmacSignature } from '@sistemazero/core/security'
import { STUDIO_PROJECT_FORMAT_VERSION } from '@sistemazero/core/studio/project-format'
import { createLessonSceneDocument, sceneToJson } from '@sistemazero/molda/scene-document'
import { createAsset } from '@sistemazero/pinta/assets'
import {
  pintaLessonDocumentFingerprint,
  readPintaLessonDocument,
  writePintaLessonDocument,
} from '@sistemazero/pinta/assets/lesson'
import { createEmptyProject } from '@sistemazero/studio/project'
import type { SessionUser } from '../../src/lib/types'
import type { r2PresignPutUgc } from '../../src/server/r2'

mock.module('server-only', () => ({}))
const {
  createCurrentOwnedLessonCreationsClient,
  CurrentOwnedLessonClientError,
  CurrentOwnedLessonUnavailableError,
} = await import('../../src/server/current-owned-lesson-creations-client')
const { createCurrentOwnedLessonAccess } = await import(
  '../../src/routes/current-owned-lesson-creations'
)
const { createCreationsRoutes } = await import('../../src/routes/creations')
const { createPintaLessonDraftCommit } = await import('../../src/routes/pinta-lesson-draft')
const { createGatewayModule } = await import('../../src/server/gateway')
const { createSessionModule } = await import('../../src/server/session')
const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})
const digest = (text: string) => createHash('sha256').update(text).digest('hex')

const BASE = Date.parse('2027-01-01T12:00:00.000Z'),
  BLOCK = randomUUID(),
  HASH = 'a'.repeat(64)
type Tool = CurrentOwnedLessonRequest<'download'>['input']['tool']
type RequestBody = CurrentOwnedLessonRequest<CurrentOwnedLessonOperation>
const failure = (work: Promise<unknown>) =>
  work.then(
    () => null,
    (cause: unknown) => cause,
  )

function fixture(tool: Tool = 'lesson-studio', profile?: { id: string; creatorAccountId: string }) {
  const clock = { wall: BASE, mono: 0 }
  const user: SessionUser = {
    id: randomUUID(),
    regularSessionId: randomUUID(),
    sessionExpiresAt: new Date(BASE + 60000).toISOString(),
    role: 'customer',
    status: 'active',
    email: '',
    firstName: 'Pessoa',
    lastName: 'Sintética',
  }
  const transport = createGatewayModule(
    createSessionModule(
      { accessCookie: 'owned-at', refreshCookie: 'owned-rt' },
      'owned-palette',
      'adult',
    ),
  )
  const ownerId = profile?.id ?? user.id,
    creatorId = profile?.creatorAccountId ?? user.id,
    audience = profile ? ('kids' as const) : ('adult' as const)
  const calls: {
    operation: CurrentOwnedLessonOperation
    command: RequestBody
    headers: Headers
    raw: string
  }[] = []
  const initialDocument: unknown =
    tool === 'lesson-molda'
      ? sceneToJson(
          createLessonSceneDocument({ id: BLOCK, start: { kind: 'empty' }, modelName: 'Casa' }),
        )
      : createEmptyProject(BLOCK, 'Rascunho')
  const initialError: unknown = { error: { code: 'ACCESS_DENIED' } }
  const state = {
    format:
      tool === 'lesson-studio' ? STUDIO_PROJECT_FORMAT_VERSION : tool === 'lesson-pinta' ? 8 : 2,
    bytes: 10,
    accepted: false,
    parts: false,
    status: 200,
    beforeReply: async () => {},
    beforePut: async () => {},
    beforeGet: async () => {},
    beforeRead: async () => {},
    transform: (value: unknown): unknown => value,
    sourceError: initialError,
    /** Virada, lote V1: o `retry-after` da recusa do Members (a fonte das criações pausada). */
    retryAfter: null as string | null,
    document: initialDocument,
  }
  const part = () => ({
    hash: HASH,
    bytes: 3,
    rev: 2,
    storageKey: creationPartStorageKey(ownerId, tool, BLOCK, HASH, 2, audience),
  })
  let ticket: PintaLessonDraftTicket = {
    protocol: PINTA_LESSON_STORAGE_PROTOCOL,
    userId: ownerId,
    accountId: creatorId,
    audience,
    blockId: BLOCK,
    revision: 2,
    formatVersion: 8,
    bytes: 10,
    name: 'Desenho',
    kind: 'pixel-sprite',
    contentFingerprint: `v1:${HASH}`,
  }
  function result(operation: CurrentOwnedLessonOperation, request: RequestBody): unknown {
    const input = request.input,
      selected = input.tool
    const summary = {
      tool: selected,
      itemId: BLOCK,
      revision: 2,
      formatVersion: selected === 'lesson-pinta' ? 8 : state.format,
      bytes: state.bytes,
      name: 'Rascunho',
      kind: 'model',
      itemUpdatedAt: new Date(BASE).toISOString(),
      thumb: null,
      syncedAt: new Date(BASE).toISOString(),
    }
    const common = {
      storageKey: creationStorageKey(ownerId, selected, BLOCK, 2, audience),
      revision: 2,
      bytes: state.bytes,
      parts: state.parts ? [part()] : [],
    }
    if (operation === 'list')
      return { ...(profile ? {} : { audience: 'adult' }), items: [summary], nextCursor: null }
    if (operation === 'reserve')
      return {
        ...common,
        formatVersion: state.format,
        ...(selected === 'lesson-pinta'
          ? { pintaLessonStorage: PINTA_LESSON_STORAGE_PROTOCOL }
          : {}),
      }
    if (operation === 'download')
      return {
        ...common,
        summary,
        ...(selected === 'lesson-pinta'
          ? {
              storageKey: pintaLessonDraftSealedKey(ownerId, BLOCK, 2, audience),
              pintaLessonStorage: PINTA_LESSON_STORAGE_PROTOCOL,
            }
          : {}),
      }
    if (operation === 'confirm-prepare')
      return { ...common, accepted: state.accepted, formatVersion: state.format }
    if (operation === 'remove')
      return {
        deleted: true,
        revision: 3,
        storageKey: common.storageKey,
        storageKeys: [common.storageKey],
      }
    if (operation === 'pinta-seal-prepare') return { completed: false, ticket }
    return { item: summary, previousStorageKey: null, releasedStorageKeys: [] }
  }
  globalThis.fetch = Object.assign(
    async (_url: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
      const target = new URL(String(_url))
      if (target.protocol === 'data:' || target.protocol === 'blob:') return realFetch(_url, init)
      if (target.origin !== 'http://gateway.test')
        throw Error('Unexpected external network in fixture')
      const raw = String(init?.body),
        operation = CurrentOwnedLessonOperationSchema.parse(
          new URL(String(_url)).pathname.split('/').at(-1),
        )
      const command = CurrentOwnedLessonRequestSchemas[operation].parse(JSON.parse(raw))
      calls.push({ operation, command, headers: new Headers(init?.headers), raw })
      await state.beforeReply()
      if (state.status !== 200)
        return Response.json(state.sourceError, {
          status: state.status,
          ...(state.retryAfter ? { headers: { 'retry-after': state.retryAfter } } : {}),
        })
      const value = result(operation, command)
      return Response.json(
        state.transform({
          operation,
          request: command,
          ...(profile
            ? {
                identity: {
                  kind: 'learner_profile',
                  profileId: profile.id,
                  creatorAccountSnapshotId: profile.creatorAccountId,
                },
              }
            : {}),
          receipt: {
            authority: {
              actor: { userId: command.actor.accountId, sessionId: command.actor.sessionId },
              subject: profile
                ? { kind: 'learner_profile', profileId: profile.id }
                : { kind: 'adult_account', accountId: command.actor.accountId },
              sessionKind: profile ? 'regular_profile' : 'regular',
              jwtExpiresAt: command.actor.sessionExpiresAt,
            },
            checkedAt: new Date(clock.wall).toISOString(),
            validUntil: new Date(
              Math.min(clock.wall + 2000, Date.parse(command.actor.sessionExpiresAt)),
            ).toISOString(),
          },
          generationCreatedAt: '2026-01-01T00:00:00.000000Z',
          result: value,
          resultHash: digest(canonicalCurrentOwnedLessonResult(value)),
        }),
      )
    },
    { preconnect: realFetch.preconnect },
  )
  const puts: string[] = [],
    gets: string[] = [],
    reads: string[] = [],
    deleted: string[] = []
  const putRequests: Parameters<typeof r2PresignPutUgc>[0][] = []
  const files = new Map<string, Uint8Array>()
  const storage = {
    readJson: async (key: string) => {
      reads.push(key)
      await state.beforeRead()
      return state.document
    },
    presignPut: async (input: Parameters<typeof r2PresignPutUgc>[0]) => {
      puts.push(input.key)
      putRequests.push(structuredClone(input))
      await state.beforePut()
      return `https://storage.invalid/put/${input.key}`
    },
    presignGet: async (key: string) => {
      gets.push(key)
      await state.beforeGet()
      return `https://storage.invalid/get/${key}`
    },
    headObject: async () => true,
    deleteObject: async (key: string) => {
      deleted.push(key)
    },
    deleteObjects: async (keys: readonly string[]) => {
      deleted.push(...keys)
    },
  }
  const session = { audience: 'adult' as const, getSession: async () => user }
  const access = createCurrentOwnedLessonAccess({
    session,
    gateway: transport,
    clock: () => clock.wall,
    monotonic: () => clock.mono,
  })
  const legacyCalls = { count: 0 }
  const unavailable = async (): Promise<never> => {
    legacyCalls.count++
    throw new Error('Legacy transport must never dispatch an adult lesson operation')
  }
  const pintaStorage = {
    open: async (key: string) => {
      reads.push(key)
      await state.beforeRead()
      const value = files.get(key)
      return value
        ? {
            contentType: 'application/gzip',
            contentLength: value.byteLength,
            body: new ReadableStream<Uint8Array>({
              start(c) {
                c.enqueue(value)
                c.close()
              },
            }),
          }
        : null
    },
    create: async (input: { key: string; body: Uint8Array }) => {
      if (files.has(input.key)) return false
      files.set(input.key, input.body)
      return true
    },
  }
  const pinta = createPintaLessonDraftCommit({
    session,
    gateway: transport,
    currentOwnedLesson: access,
    storage: pintaStorage,
  })
  const routeDeps = {
    session,
    members: {
      listCreations: unavailable,
      reserveCreationUpload: unavailable,
      commitCreationUpload: unavailable,
      getCreationDownload: unavailable,
      deleteCreation: unavailable,
    },
    currentOwnedLesson: access,
    pintaLessonDraftCommit: pinta,
    storage,
    defer: (work: () => Promise<void>) => {
      void work()
    },
  }
  const routes = createCreationsRoutes(routeDeps)
  const request = (
    method = 'GET',
    body?: unknown,
    headers?: Record<string, string>,
    signal?: AbortSignal,
  ) =>
    new Request('https://family.invalid/api/creations', {
      method,
      headers: {
        'x-sz-viewer': user.id,
        'x-sz-session': user.regularSessionId ?? '',
        ...(profile ? { 'x-learning-profile-id': profile.id } : {}),
        ...headers,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      signal,
    })
  const context = { params: Promise.resolve({ tool, itemId: BLOCK }) }
  return {
    user,
    owner: { userId: ownerId, accountId: creatorId, audience },
    calls,
    clock,
    state,
    storage,
    puts,
    putRequests,
    gets,
    reads,
    deleted,
    routes,
    request,
    context,
    part,
    files,
    legacyCalls,
    withoutPrivate: () => createCreationsRoutes({ ...routeDeps, currentOwnedLesson: undefined }),
    setTicket: (value: PintaLessonDraftTicket) => {
      ticket = value
    },
    client: (signal?: AbortSignal) =>
      createCurrentOwnedLessonCreationsClient(transport, user, {
        clock: () => clock.wall,
        monotonic: () => clock.mono,
        signal,
        selectedProfileId: profile?.id,
      }),
    transport,
    access,
  }
}

test('all literal operations use real HMAC-only transport, exact body and private nominal replies', async () => {
  const f = fixture(),
    client = f.client()
  const calls = [
    () => client.list({ tool: 'lesson-studio' }),
    () => client.download({ tool: 'lesson-studio', itemId: BLOCK }),
    () =>
      client.reserve({
        tool: 'lesson-studio',
        itemId: BLOCK,
        name: 'Rascunho',
        kind: 'model',
        itemUpdatedAt: new Date(BASE).toISOString(),
        bytes: 10,
        formatVersion: STUDIO_PROJECT_FORMAT_VERSION,
      }),
    () => client.confirmPrepare({ tool: 'lesson-studio', itemId: BLOCK, revision: 2 }),
    () => client.confirm({ tool: 'lesson-studio', itemId: BLOCK, revision: 2 }),
    () => client.remove({ tool: 'lesson-studio', itemId: BLOCK, baseRevision: 2 }),
    () => client.pintaSealPrepare({ tool: 'lesson-pinta', itemId: BLOCK, revision: 2 }),
    () =>
      client.pintaSealConfirm({
        tool: 'lesson-pinta',
        itemId: BLOCK,
        proof: {
          ticket: {
            protocol: PINTA_LESSON_STORAGE_PROTOCOL,
            userId: f.user.id,
            accountId: f.user.id,
            audience: 'adult',
            blockId: BLOCK,
            revision: 2,
            formatVersion: 8,
            bytes: 10,
            name: 'Desenho',
            kind: 'pixel-sprite',
            contentFingerprint: `v1:${HASH}`,
          },
          sha256: HASH,
        },
      }),
  ]
  for (const call of calls) {
    const response = await call(),
      sent = f.calls.at(-1)
    if (!sent) throw Error('RPC ausente')
    expect(sent.headers.get('authorization')).toBeNull()
    expect(sent.headers.get('x-auth-user-id')).toBeNull()
    expect(sent.headers.get('x-consumer-id')).toBe('member-shell')
    expect(
      verifyHmacSignature({
        secret: 'member-shell-test-secret-32-characters',
        body: canonicalHmacMessage({
          method: 'POST',
          path: `/members/internal/lesson-creations/adult/${sent.operation}`,
          body: sent.raw,
        }),
        signatureHeader: sent.headers.get('x-signature') ?? undefined,
        nowSeconds: Math.floor(Date.now() / 1000),
        toleranceSeconds: 5,
      }).valid,
    ).toBe(true)
    expect(JSON.stringify(response)).toBe('{}')
    expect(JSON.stringify(response.value)).not.toContain(f.user.regularSessionId ?? 'missing-sid')
  }
  expect(f.calls).toHaveLength(8)
})

test('mismatched echo, hash or storage owner fails before returning a file capability', async () => {
  for (const change of ['echo', 'hash', 'key']) {
    const f = fixture()
    f.state.transform = (raw) => {
      const reply = currentReply(raw)
      if (change === 'echo') reply.request.requestId = randomUUID()
      if (change === 'hash') reply.resultHash = HASH
      if (change === 'key') {
        const result = downloadResult(reply.result)
        result.storageKey = creationStorageKey(randomUUID(), 'lesson-studio', BLOCK, 2, 'adult')
        reply.result = result
        reply.resultHash = digest(canonicalCurrentOwnedLessonResult(result))
      }
      return reply
    }
    expect(
      await failure(f.client().download({ tool: 'lesson-studio', itemId: BLOCK })),
    ).toBeInstanceOf(CurrentOwnedLessonUnavailableError)
    expect(f.gets).toEqual([])
  }
})

test('document SID/viewer must match before any private RPC; missing private client never falls back', async () => {
  const f = fixture()
  const cases: Record<string, string>[] = [
    { 'x-sz-session': randomUUID() },
    { 'x-sz-viewer': randomUUID() },
    { 'x-sz-session': '' },
  ]
  for (const headers of cases) {
    const response = await f.routes.creationsDownloadUrl.GET(
      f.request('GET', undefined, headers),
      f.context,
    )
    expect(response.status).toBe(409)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
  }
  expect(f.calls).toHaveLength(0)
  const absent = f.withoutPrivate()
  const reserve = {
    name: 'Rascunho',
    kind: 'model',
    bytes: 10,
    itemUpdatedAt: new Date(BASE).toISOString(),
    formatVersion: STUDIO_PROJECT_FORMAT_VERSION,
  }
  const responses = [
    await absent.creationsList.GET(f.request(), f.context),
    await absent.creationsUploadUrl.POST(f.request('POST', reserve), f.context),
    await absent.creationsCommit.POST(f.request('POST', { revision: 2 }), f.context),
    await absent.creationsDownloadUrl.GET(f.request(), f.context),
    await absent.creationsDelete.DELETE(f.request('DELETE', { baseRevision: 2 }), f.context),
  ]
  expect(responses.map((response) => response.status)).toEqual([503, 503, 503, 503, 503])
  expect(f.legacyCalls.count).toBe(0)
  expect(f.puts).toEqual([])
  expect(f.gets).toEqual([])
})

test('reserve and download reject a slow presign without returning any partial URL set', async () => {
  const f = fixture()
  f.state.parts = true
  f.state.beforePut = async () => {
    f.clock.wall += 1100
    f.clock.mono += 1100
  }
  const uploaded = await f.routes.creationsUploadUrl.POST(
    f.request('POST', {
      name: 'Rascunho',
      kind: 'model',
      bytes: 10,
      itemUpdatedAt: new Date(BASE).toISOString(),
      formatVersion: STUDIO_PROJECT_FORMAT_VERSION,
      parts: [{ hash: HASH, bytes: 3 }],
    }),
    f.context,
  )
  expect(uploaded.status).toBe(503)
  expect(await uploaded.text()).not.toContain('https://storage.invalid')
  const g = fixture()
  g.state.parts = true
  g.state.beforeGet = async () => {
    g.clock.wall += 1100
    g.clock.mono += 1100
  }
  const downloaded = await g.routes.creationsDownloadUrl.GET(g.request(), g.context)
  expect(downloaded.status).toBe(503)
  expect(await downloaded.text()).not.toContain('https://storage.invalid')
})

test('Studio bytes can take longer than preparation; confirmation is a new current RPC', async () => {
  const f = fixture()
  f.state.beforeRead = async () => {
    f.clock.wall += 3000
    f.clock.mono += 3000
  }
  const response = await f.routes.creationsCommit.POST(
    f.request('POST', { revision: 2 }),
    f.context,
  )
  expect(response.status).toBe(200)
  expect(f.calls.map((call) => call.operation)).toEqual(['confirm-prepare', 'confirm'])
  expect(f.calls[1]?.command.actor).toEqual(f.calls[0]?.command.actor)
  expect(f.calls[1]?.command.requestId).not.toBe(f.calls[0]?.command.requestId)
  expect(f.reads).toEqual([creationStorageKey(f.user.id, 'lesson-studio', BLOCK, 2, 'adult')])
  expect(await response.json()).toMatchObject({ item: { itemId: BLOCK, tool: 'lesson-studio' } })
})

test('original JWT expiring during bytes prevents confirmation and any cleanup', async () => {
  const f = fixture()
  f.user.sessionExpiresAt = new Date(BASE + 1000).toISOString()
  f.state.beforeRead = async () => {
    f.clock.wall += 1001
    f.clock.mono += 1001
  }
  const response = await f.routes.creationsCommit.POST(
    f.request('POST', { revision: 2 }),
    f.context,
  )
  expect(response.status).toBe(503)
  expect(f.calls.map((call) => call.operation)).toEqual(['confirm-prepare'])
  expect(f.deleted).toEqual([])
})

test('Molda keeps its native document codec; malformed or future document never confirms', async () => {
  const f = fixture('lesson-molda')
  expect(
    (await f.routes.creationsCommit.POST(f.request('POST', { revision: 2 }), f.context)).status,
  ).toBe(200)
  const future = {
    ...sceneToJson(
      createLessonSceneDocument({ id: BLOCK, start: { kind: 'empty' }, modelName: 'Casa' }),
    ),
    formatVersion: 3,
  }
  for (const document of [null, future]) {
    const g = fixture('lesson-molda')
    // Actual codec sees the malformed/future payload, never a decoder stub.
    g.state.document = document
    expect(
      (await g.routes.creationsCommit.POST(g.request('POST', { revision: 2 }), g.context)).status,
    ).toBe(409)
    expect(g.calls.map((call) => call.operation)).toEqual(['confirm-prepare'])
  }
})

test('uncertain or denied confirmation never releases bytes or reports saved', async () => {
  const f = fixture()
  f.state.beforeRead = async () => {
    f.state.status = 503
  }
  const response = await f.routes.creationsCommit.POST(
    f.request('POST', { revision: 2 }),
    f.context,
  )
  expect(response.status).toBe(503)
  expect(f.deleted).toEqual([])
  expect(await response.text()).not.toContain('syncedAt')
})

test.each([
  false,
  true,
])('Pinta8 uses the real codec and fresh private confirmation after long bytes (historical: %p)', async (historical) => {
  const f = fixture(
      'lesson-pinta',
      historical ? { id: randomUUID(), creatorAccountId: randomUUID() } : undefined,
    ),
    root = createAsset({ kind: 'pixel-sprite', name: 'Desenho', frameSize: 16 })
  const file = await writePintaLessonDocument(root, [])
  if (!file.ok) throw Error(file.reason)
  const document = await readPintaLessonDocument(file.json)
  if (!document.ok) throw Error(document.reason)
  const fingerprint = await pintaLessonDocumentFingerprint(document)
  if (!fingerprint) throw Error('sem fingerprint')
  const gzip = gzipSync(file.json)
  f.state.bytes = gzip.byteLength
  f.setTicket({
    protocol: PINTA_LESSON_STORAGE_PROTOCOL,
    ...f.owner,
    blockId: BLOCK,
    revision: 2,
    formatVersion: 8,
    bytes: gzip.byteLength,
    name: file.document.root.name,
    kind: file.document.root.kind,
    contentFingerprint: fingerprint,
  })
  f.files.set(creationStorageKey(f.owner.userId, 'lesson-pinta', BLOCK, 2, f.owner.audience), gzip)
  let elapsed = false
  f.state.beforeRead = async () => {
    if (!elapsed) {
      f.clock.wall += 3000
      f.clock.mono += 3000
      elapsed = true
    }
  }
  const response = await f.routes.creationsCommit.POST(
    f.request('POST', { revision: 2, pintaLessonWrite: PINTA_LESSON_STORAGE_PROTOCOL }),
    f.context,
  )
  expect({
    status: response.status,
    body: await response.clone().json(),
    operations: f.calls.map((call) => call.operation),
    reads: f.reads,
  }).toMatchObject({ status: 200 })
  expect(f.calls.map((call) => call.operation)).toEqual([
    'pinta-seal-prepare',
    'pinta-seal-confirm',
  ])
  expect(f.files.has(pintaLessonDraftSealedKey(f.owner.userId, BLOCK, 2, f.owner.audience))).toBe(
    true,
  )
  expect(await response.text()).not.toContain('receipt')
})

test('expired response and backwards clocks stay closed; cancellation remains the original caller reason', async () => {
  const f = fixture(),
    response = await f.client().download({ tool: 'lesson-studio', itemId: BLOCK })
  f.clock.mono = 2001
  expect(() => response.value).toThrow()
  f.clock.mono = 0
  expect(() => response.value).toThrow()
  const g = fixture(),
    stop = new AbortController(),
    reason = new Error('original caller cancelled')
  const client = g.client(stop.signal)
  stop.abort(reason)
  expect(await failure(client.download({ tool: 'lesson-studio', itemId: BLOCK }))).toBe(reason)
  expect(g.calls).toHaveLength(0)
})

test('current errors preserve structured stale-base details and classification hold, never a false empty list', async () => {
  const f = fixture()
  f.state.status = 409
  // Exact public envelope of Members buildErrorResponse(CreationStaleBaseError).
  f.state.sourceError = {
    error: { code: 'CREATION_STALE_BASE', message: 'Mudou em outro aparelho' },
    details: { currentRevision: 7 },
  }
  const response = await f.routes.creationsUploadUrl.POST(
    f.request('POST', {
      name: 'Rascunho',
      kind: 'model',
      bytes: 10,
      itemUpdatedAt: new Date(BASE).toISOString(),
    }),
    f.context,
  )
  expect(response.status).toBe(409)
  expect(await response.json()).toMatchObject({
    error: { code: 'CREATION_STALE_BASE' },
    details: { currentRevision: 7 },
  })
  f.state.sourceError = { error: { code: 'LEARNING_SUBJECT_CLASSIFICATION_REQUIRED' } }
  expect((await f.routes.creationsList.GET(f.request(), f.context)).status).toBe(409)
  expect(f.puts).toEqual([])
  expect(f.legacyCalls.count).toBe(0)
})

test('virada, lote V1: a fonte das criações pausada chega como 503 com o código e o retry-after', async () => {
  const f = fixture()
  f.state.status = 503
  f.state.sourceError = {
    error: { code: 'CREATION_SOURCE_MIGRATING', message: 'Estamos organizando as criações.' },
  }
  f.state.retryAfter = '12'
  const response = await f.routes.creationsUploadUrl.POST(
    f.request('POST', {
      name: 'Rascunho',
      kind: 'model',
      bytes: 10,
      itemUpdatedAt: new Date(BASE).toISOString(),
    }),
    f.context,
  )
  expect(response.status).toBe(503)
  expect(response.headers.get('retry-after')).toBe('12')
  expect(response.headers.get('cache-control')).toBe('private, no-store')
  expect(await response.json()).toMatchObject({ error: { code: 'CREATION_SOURCE_MIGRATING' } })
  expect(f.puts).toEqual([])
  expect(f.legacyCalls.count).toBe(0)
  // A fonte já virada e o perfil removido também chegam com o código, sem o cabeçalho.
  for (const [code, status] of [
    ['CREATION_REOPEN_REQUIRED', 409],
    ['LEARNER_PROFILE_REMOVED', 410],
  ] as const) {
    const g = fixture()
    g.state.status = status
    g.state.sourceError = { error: { code } }
    g.state.retryAfter = '12'
    const refused = await g.routes.creationsList.GET(g.request(), g.context)
    expect({ code, status: refused.status }).toEqual({ code, status })
    expect(refused.headers.get('retry-after')).toBeNull()
    expect(await refused.json()).toMatchObject({ error: { code } })
  }
})

test('virada, lote V6: a recusa de reabrir chega ao navegador com a fonte indicada (a nuvem troca)', async () => {
  for (const creationSource of ['canonical_subject', 'legacy'] as const) {
    const f = fixture()
    f.state.status = 409
    f.state.sourceError = {
      error: { code: 'CREATION_REOPEN_REQUIRED' },
      details: { creationSource },
    }
    const response = await f.routes.creationsUploadUrl.POST(
      f.request('POST', {
        name: 'Rascunho',
        kind: 'model',
        bytes: 10,
        itemUpdatedAt: new Date(BASE).toISOString(),
      }),
      f.context,
    )
    expect(response.status).toBe(409)
    expect(await response.json()).toMatchObject({
      error: { code: 'CREATION_REOPEN_REQUIRED' },
      details: { creationSource },
    })
    expect(f.puts).toEqual([])
  }
  // A mesma recusa sem a fonte segue sem `details`.
  const g = fixture()
  g.state.status = 409
  g.state.sourceError = { error: { code: 'CREATION_REOPEN_REQUIRED' } }
  const plain = await g.routes.creationsList.GET(g.request(), g.context)
  expect('details' in ((await plain.json()) as object)).toBe(false)
})

test('Members current-actor denial is403 while source and local lifecycle outages remain explicit503', async () => {
  for (const [code, status] of [
    ['CURRENT_LEARNING_ACTOR_DENIED', 403],
    ['CURRENT_LEARNING_ACTOR_UNAVAILABLE', 503],
    ['LEARNING_IDENTITY_UNAVAILABLE', 503],
  ] as const) {
    const f = fixture()
    f.state.status = status
    f.state.sourceError = { error: { code } }
    const response = await f.routes.creationsList.GET(f.request(), f.context)
    expect(response.status).toBe(status)
    expect(await response.json()).toMatchObject({ error: { code } })
    expect(f.puts).toEqual([])
    expect(f.legacyCalls.count).toBe(0)
  }
})

test.each([
  false,
  true,
])('all three tools preserve upload namespace and formats without JWT transports (historical: %p)', async (historical) => {
  for (const tool of ['lesson-studio', 'lesson-pinta', 'lesson-molda'] as const) {
    const f = fixture(
      tool,
      historical ? { id: randomUUID(), creatorAccountId: randomUUID() } : undefined,
    )
    const response = await f.routes.creationsUploadUrl.POST(
      f.request('POST', {
        name: 'Rascunho',
        kind: 'model',
        bytes: 10,
        itemUpdatedAt: new Date(BASE).toISOString(),
        formatVersion: f.state.format,
      }),
      f.context,
    )
    expect({ status: response.status, body: await response.clone().json() }).toMatchObject({
      status: 200,
      body: { revision: 2, formatVersion: f.state.format, method: 'PUT' },
    })
    expect(f.puts).toEqual([creationStorageKey(f.owner.userId, tool, BLOCK, 2, f.owner.audience)])
    expect(f.putRequests[0]).toMatchObject({ expiresInSeconds: 600, contentLength: 10 })
    expect(f.legacyCalls.count).toBe(0)
    expect(await response.text()).not.toContain('receipt')
  }
})

test('download admits reused older part revisions, but reserve never signs an older part for overwrite', async () => {
  const f = fixture()
  f.state.parts = true
  f.state.transform = (raw) => {
    const reply = currentReply(raw),
      result = downloadResult(reply.result)
    result.parts = [
      {
        ...f.part(),
        rev: 1,
        storageKey: creationPartStorageKey(f.user.id, 'lesson-studio', BLOCK, HASH, 1, 'adult'),
      },
    ]
    reply.result = result
    reply.resultHash = digest(canonicalCurrentOwnedLessonResult(result))
    return reply
  }
  expect((await f.routes.creationsDownloadUrl.GET(f.request(), f.context)).status).toBe(200)
  expect(f.gets).toContain(
    creationPartStorageKey(f.user.id, 'lesson-studio', BLOCK, HASH, 1, 'adult'),
  )
  const g = fixture()
  g.state.parts = true
  g.state.transform = (raw) => {
    const reply = currentOwnedLessonReplySchema('reserve').parse(raw)
    reply.result.parts = [
      {
        ...g.part(),
        rev: 1,
        storageKey: creationPartStorageKey(g.user.id, 'lesson-studio', BLOCK, HASH, 1, 'adult'),
      },
    ]
    reply.resultHash = digest(canonicalCurrentOwnedLessonResult(reply.result))
    return reply
  }
  const response = await g.routes.creationsUploadUrl.POST(
    g.request('POST', {
      name: 'Rascunho',
      kind: 'model',
      bytes: 10,
      itemUpdatedAt: new Date(BASE).toISOString(),
      formatVersion: STUDIO_PROJECT_FORMAT_VERSION,
      parts: [{ hash: HASH, bytes: 3 }],
    }),
    g.context,
  )
  expect(response.status).toBe(503)
  expect(g.puts).toEqual([])
})

test('shorter source window and monotonic JWT expiry cannot be renewed by a frozen wall clock', async () => {
  const f = fixture()
  f.state.transform = (raw) => {
    const reply = currentReply(raw)
    reply.receipt = { ...reply.receipt, validUntil: new Date(BASE + 300).toISOString() }
    return reply
  }
  f.state.beforeGet = async () => {
    f.clock.mono += 301
  }
  expect((await f.routes.creationsDownloadUrl.GET(f.request(), f.context)).status).toBe(503)
  const g = fixture()
  g.user.sessionExpiresAt = new Date(BASE + 1000).toISOString()
  const client = g.client()
  g.clock.mono = 1001
  expect(await failure(client.list({ tool: 'lesson-studio' }))).toBeInstanceOf(
    CurrentOwnedLessonUnavailableError,
  )
  expect(g.calls).toHaveLength(0)
})

test('captured user and original cancellation do not follow a mutable options object', async () => {
  const f = fixture(),
    stop = new AbortController(),
    options = { signal: stop.signal, clock: () => f.clock.wall, monotonic: () => f.clock.mono }
  const original = structuredClone(f.user),
    client = createCurrentOwnedLessonCreationsClient(f.transport, f.user, options)
  f.user.id = randomUUID()
  f.user.regularSessionId = randomUUID()
  f.state.status = 403
  expect(await failure(client.list({ tool: 'lesson-studio' }))).toBeInstanceOf(
    CurrentOwnedLessonClientError,
  )
  expect(f.calls[0]?.command.actor.accountId).toBe(original.id)
  expect(f.calls[0]?.command.actor.sessionId).toBe(original.regularSessionId)
  options.signal = new AbortController().signal
  const reason = new Error('original document cancelled')
  stop.abort(reason)
  expect(await failure(client.list({ tool: 'lesson-studio' }))).toBe(reason)
  expect(f.calls).toHaveLength(1)
})

test('support, Kids and profile contexts never become own regular lesson access', async () => {
  const mutations: ((user: SessionUser) => void)[] = [
    (user) => {
      user.act = { sub: randomUUID(), mode: 'write' }
    },
    (user) => {
      user.kids = {
        kind: 'student',
        sessionId: randomUUID(),
        deviceId: randomUUID(),
        grantId: randomUUID(),
      }
    },
    (user) => {
      user.activeProfile = { accountId: randomUUID() }
    },
  ]
  for (const mutate of mutations) {
    const f = fixture()
    mutate(f.user)
    expect((await f.routes.creationsList.GET(f.request(), f.context)).status).toBe(403)
    expect(f.calls).toHaveLength(0)
  }
})

test('browser actor or proof fields are rejected before dispatch', async () => {
  const f = fixture()
  const response = await f.routes.creationsUploadUrl.POST(
    f.request('POST', {
      name: 'Rascunho',
      kind: 'model',
      bytes: 10,
      itemUpdatedAt: new Date(BASE).toISOString(),
      actor: { accountId: randomUUID(), role: 'admin' },
    }),
    f.context,
  )
  expect(response.status).toBe(400)
  expect(f.calls).toHaveLength(0)
})

test('a selected historical profile never accepts a reply for the account or a malformed selection', async () => {
  for (const selected of [randomUUID(), 'invalid-profile']) {
    const f = fixture()
    const response = await f.routes.creationsList.GET(
      f.request('GET', undefined, { 'x-learning-profile-id': selected }),
      f.context,
    )
    expect(response.status).toBe(selected === 'invalid-profile' ? 400 : 503)
    expect(f.calls).toHaveLength(selected === 'invalid-profile' ? 0 : 1)
    expect(f.gets).toHaveLength(0)
  }
})

test('a regular historical owner reads physical profile files without changing the authenticated account', async () => {
  const profile = { id: randomUUID(), creatorAccountId: randomUUID() },
    f = fixture('lesson-molda', profile)
  expect((await f.routes.creationsList.GET(f.request(), f.context)).status).toBe(200)
  const download = await f.routes.creationsDownloadUrl.GET(f.request(), f.context)
  expect(download.status).toBe(200)
  const expectedActor = CurrentOwnedLessonActorSchema.parse({
    kind: 'owned_learner_profile',
    accountId: f.user.id,
    profileId: profile.id,
    sessionId: f.user.regularSessionId,
    sessionExpiresAt: f.user.sessionExpiresAt,
  })
  expect(f.calls.map((call) => call.command.actor)).toEqual([expectedActor, expectedActor])
  expect(f.gets).toEqual([creationStorageKey(profile.id, 'lesson-molda', BLOCK, 2, 'kids')])
  expect(f.legacyCalls.count).toBe(0)
  expect(f.user.id).not.toBe(profile.id)
  expect(f.user.id).not.toBe(profile.creatorAccountId)
})

test.each([
  'missing-origin',
  'other-profile',
  'account-receipt',
  'account-key',
  'other-key',
] as const)('historical lesson files reject mismatched physical authority before signing: %s', async (mismatch) => {
  const profile = { id: randomUUID(), creatorAccountId: randomUUID() },
    f = fixture('lesson-molda', profile)
  f.state.transform = (raw) => {
    const reply = currentReply(raw)
    if (mismatch === 'missing-origin') delete reply.identity
    if (mismatch === 'other-profile')
      reply.identity = {
        kind: 'learner_profile',
        profileId: randomUUID(),
        creatorAccountSnapshotId: profile.creatorAccountId,
      }
    if (mismatch === 'account-receipt') {
      return {
        ...reply,
        receipt: {
          ...reply.receipt,
          authority: {
            ...reply.receipt.authority,
            subject: { kind: 'adult_account', accountId: f.user.id },
            sessionKind: 'regular',
          },
        },
      }
    }
    if (mismatch === 'account-key' || mismatch === 'other-key') {
      reply.result.storageKey = creationStorageKey(
        mismatch === 'account-key' ? f.user.id : randomUUID(),
        'lesson-molda',
        BLOCK,
        2,
        mismatch === 'account-key' ? 'adult' : 'kids',
      )
      reply.resultHash = digest(canonicalCurrentOwnedLessonResult(reply.result))
    }
    return reply
  }
  expect((await f.routes.creationsDownloadUrl.GET(f.request(), f.context)).status).toBe(503)
  expect(f.gets).toHaveLength(0)
  expect(f.legacyCalls.count).toBe(0)
})

test('cancellation during bytes never confirms or deletes another revision', async () => {
  const f = fixture(),
    stop = new AbortController()
  f.state.beforeRead = async () => {
    stop.abort(new Error('document unmounted'))
  }
  const response = await f.routes.creationsCommit.POST(
    f.request('POST', { revision: 2 }, undefined, stop.signal),
    f.context,
  )
  expect(response.status).toBe(499)
  expect(f.calls.map((call) => call.operation)).toEqual(['confirm-prepare'])
  expect(f.deleted).toEqual([])
})

test('Pinta8 download signs only its sealed key; a staged key without protocol stays unavailable', async () => {
  const f = fixture('lesson-pinta')
  expect((await f.routes.creationsDownloadUrl.GET(f.request(), f.context)).status).toBe(200)
  expect(f.gets).toEqual([pintaLessonDraftSealedKey(f.user.id, BLOCK, 2, 'adult')])
  const g = fixture('lesson-pinta')
  g.state.transform = (raw) => {
    const reply = currentReply(raw)
    reply.result.storageKey = creationStorageKey(g.user.id, 'lesson-pinta', BLOCK, 2, 'adult')
    delete reply.result.pintaLessonStorage
    reply.resultHash = digest(canonicalCurrentOwnedLessonResult(reply.result))
    return reply
  }
  expect((await g.routes.creationsDownloadUrl.GET(g.request(), g.context)).status).toBe(503)
  expect(g.gets).toEqual([])
})

test('Pinta8 cannot enter generic confirmation when the browser omits its sealing protocol', async () => {
  const f = fixture('lesson-pinta')
  const response = await f.routes.creationsCommit.POST(
    f.request('POST', { revision: 2 }),
    f.context,
  )
  expect(response.status).toBe(409)
  expect(await response.json()).toMatchObject({
    error: { code: 'PINTA_LESSON_STORAGE_PROTOCOL_REQUIRED' },
  })
  expect(f.calls.map((call) => call.operation)).toEqual(['confirm-prepare'])
  expect(f.reads).toEqual([])
})

test('an adult cannot alias the old Kids Pinta seal transport', async () => {
  const f = fixture('lesson-pinta'),
    count = { calls: 0 }
  const unexpected = async (): Promise<never> => {
    count.calls++
    throw Error('Legacy gateway must not dispatch adult')
  }
  const legacy = createPintaLessonDraftCommit({
    session: { audience: 'kids', getSession: async () => f.user },
    gateway: { gatewayFetch: unexpected, gatewayFetchHmac: unexpected },
  })
  const response = await legacy(f.request('POST'), BLOCK, 2, () => {})
  expect(response.status).toBe(403)
  expect(count.calls).toBe(0)
})

// Parse through the official schemas when modifying a synthetic wire reply.
import {
  CurrentOwnedLessonResultSchemas,
  currentOwnedLessonReplySchema,
} from '@sistemazero/core/creations/current-owned-lesson'

const currentReply = (raw: unknown) => currentOwnedLessonReplySchema('download').parse(raw)
const downloadResult = (raw: unknown) => CurrentOwnedLessonResultSchemas.download.parse(raw)
