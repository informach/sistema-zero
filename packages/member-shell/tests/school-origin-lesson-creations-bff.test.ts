import { describe, expect, mock, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import {
  CREATION_LIMITS,
  CREATION_UPLOAD_URL_TTL_SECONDS,
  canonicalJson,
  creationStorageKey,
} from '@sistemazero/core/creations'
import { canonicalLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import { moldaContentFingerprint } from '@sistemazero/core/creations/molda-content-fingerprint'
import { createLessonSceneDocument, sceneToJsonText } from '@sistemazero/molda/scene-document'
import type { SessionUser } from '../src/lib/types'

/**
 * C3b (Sistema Zero Escola): o BFF dos rascunhos da aula em casa do perfil que a família assumiu da
 * escola. Só a sessão do perfil, com a prova da página e o perfil da fila em toda chamada; o mesmo
 * protocolo do tablet (C1): o pedido hasheado pelo BFF, só os endereços derivados da fonte, os
 * bytes lidos antes da confirmação. O tíquete e a fonte precisam ser do perfil da sessão com a
 * conta criadora nula.
 */
mock.module('server-only', () => ({}))
const { createSchoolOriginLessonCreationRoutes } = await import(
  '../src/routes/school-lesson-creations'
)

const PROFILE = '22222222-2222-4222-8222-222222222222'
const ACCOUNT = '44444444-4444-4444-8444-444444444444'
const SESSION = '33333333-3333-4333-8333-333333333333'
const SCHOOL = '55555555-5555-4555-8555-555555555555'
const LESSON = '88888888-8888-4888-8888-888888888888'
const BLOCK = '99999999-9999-4999-8999-999999999999'
const BIRTH = '2026-12-05T12:00:00.123456Z'
const NOW = Date.parse('2026-12-05T13:00:00.000Z')
const EXPIRES = '2099-01-01T00:00:00.000Z'
const student = {
  id: PROFILE,
  email: '',
  firstName: 'Ana',
  lastName: '',
  role: 'student',
  status: 'active',
  sessionExpiresAt: EXPIRES,
  kids: { kind: 'student', sessionId: SESSION, deviceId: randomUUID(), grantId: randomUUID() },
  activeProfile: { accountId: ACCOUNT, name: 'Ana' },
} as unknown as SessionUser
const identity = {
  kind: 'learner_profile' as const,
  profileId: PROFILE,
  creatorAccountSnapshotId: null,
  provenance: { kind: 'institution' as const, institutionId: SCHOOL, registrationId: randomUUID() },
}
const sha = (value: string | Uint8Array) => createHash('sha256').update(value).digest('hex')
const objectHash = (value: unknown) => sha(canonicalJson(value))
const key = (revision: number) =>
  canonicalLessonCreationObjectKey(
    identity,
    BIRTH,
    creationStorageKey(PROFILE, 'lesson-molda', BLOCK, revision, 'kids'),
  )

async function moldaFile() {
  const document = createLessonSceneDocument({
    start: { kind: 'empty' },
    modelName: 'peca',
    id: BLOCK,
  })
  const text = sceneToJsonText(document),
    gzip = gzipSync(text),
    fingerprint = await moldaContentFingerprint(JSON.parse(text))
  if (!fingerprint) throw new Error('Impressão ausente')
  return { text, gzip, fingerprint }
}
function lessonRequest(file: { gzip: Uint8Array; fingerprint: string }, baseRevision = 0) {
  return {
    operationId: randomUUID(),
    tool: 'lesson-molda',
    blockId: BLOCK,
    baseRevision,
    name: 'peca',
    kind: 'model',
    itemUpdatedAt: '2026-12-05T12:30:00.000Z',
    bytes: file.gzip.byteLength,
    formatVersion: 2,
    maxReadFormatVersion: null,
    thumb: null,
    contentFingerprint: file.fingerprint,
    gzipSha256: sha(file.gzip),
    encoding: { kind: 'molda_document' },
    parts: [],
    limits: {
      maxItemBytes: CREATION_LIMITS.maxItemBytes,
      maxTotalBytes: CREATION_LIMITS.maxTotalBytes,
      maxItemsPerTool: CREATION_LIMITS.maxItemsPerTool,
    },
  }
}
function ticketFor(
  request: ReturnType<typeof lessonRequest>,
  overrides: Record<string, unknown> = {},
) {
  const revision = request.baseRevision + 1
  const ticket = {
    protocol: 'lesson-creation-intent-v1',
    operationId: request.operationId,
    identity,
    generationCreatedAt: BIRTH,
    requestHash: objectHash(request),
    curriculum: {
      courseId: randomUUID(),
      courseVersion: 1,
      lessonId: LESSON,
      blockId: BLOCK,
      blockRevision: 'rev-1',
      publicationHash: 'f'.repeat(64),
    },
    tool: 'lesson-molda',
    blockId: BLOCK,
    baseRevision: request.baseRevision,
    revision,
    acceptedAt: new Date(NOW - 1000).toISOString(),
    expiresAt: new Date(NOW - 1000 + CREATION_UPLOAD_URL_TTL_SECONDS * 1000).toISOString(),
    encoding: { kind: 'molda_document' },
    storageKey: key(revision),
    uploadKey: key(revision),
    manifestBytes: request.bytes,
    totalBytes: request.bytes,
    gzipSha256: request.gzipSha256,
    parts: [],
    ...overrides,
  }
  return { ticket, ticketHash: objectHash(ticket) }
}

function harness(
  options: {
    user?: SessionUser | null
    objects?: Map<string, Uint8Array>
    /** Revisão do C3b: a leitura da sessão que falha (cookie, renovação ou verificação). */
    getSession?: () => Promise<SessionUser | null>
    refreshSession?: () => Promise<never>
  } = {},
) {
  const calls: Array<{ path: string; body: Record<string, unknown> }> = [],
    puts: unknown[] = [],
    gets: string[] = [],
    opened: string[] = []
  let reply: (path: string, body: Record<string, unknown>) => { status: number; body: unknown } =
    () => ({ status: 200, body: {} })
  const objects = options.objects ?? new Map<string, Uint8Array>()
  const routes = createSchoolOriginLessonCreationRoutes({
    session: {
      getSession:
        options.getSession ?? (async () => (options.user === undefined ? student : options.user)),
      verifyAccessToken: async () => ({ ok: false, unavailable: false }) as never,
    },
    refresh: {
      refreshSession: options.refreshSession ?? (async () => ({ state: 'expired' }) as never),
    },
    gateway: {
      gatewayFetchHmac: async (path, opts) => {
        const body = opts.body as Record<string, unknown>
        calls.push({ path, body })
        return reply(path, body)
      },
    },
    storage: {
      open: async (objectKey) => {
        opened.push(objectKey)
        const bytes = objects.get(objectKey)
        return bytes
          ? {
              body: new Blob([Uint8Array.from(bytes)]).stream(),
              contentType: 'application/gzip',
              contentLength: bytes.byteLength,
            }
          : null
      },
      create: async (input) => {
        objects.set(input.key, Uint8Array.from(input.body as Uint8Array))
        return true
      },
      presignPut: async (input) => {
        puts.push(input)
        return `https://r2.test/put/${input.key}`
      },
      presignGet: async (objectKey) => {
        gets.push(objectKey)
        return `https://r2.test/get/${objectKey}`
      },
    },
    clock: () => NOW,
  })
  return {
    routes,
    calls,
    puts,
    gets,
    opened,
    answer: (fn: typeof reply) => {
      reply = fn
    },
  }
}
const ctx = (overrides: Record<string, string> = {}) => ({
  params: Promise.resolve({ lessonId: LESSON, tool: 'lesson-molda', blockId: BLOCK, ...overrides }),
})
const base = `http://kids.test/api/aulas/${LESSON}/rascunhos/lesson-molda/${BLOCK}`
const req = (
  path: string,
  init: RequestInit & { session?: string | null; viewer?: string | null } = {},
) => {
  const headers = new Headers(init.headers)
  if (init.session !== null) headers.set('x-sz-session', init.session ?? SESSION)
  if (init.viewer !== null) headers.set('x-sz-viewer', init.viewer ?? PROFILE)
  if (init.body) headers.set('content-type', 'application/json')
  return new Request(`${base}${path}`, { ...init, headers })
}
const homeActor = {
  kind: 'learner_profile',
  actor: { userId: ACCOUNT, profileId: PROFILE, sessionId: SESSION },
  sessionExpiresAt: EXPIRES,
}

describe('C3b: BFF dos rascunhos da aula em casa do perfil assumido da escola', () => {
  test('sem sessão, conta adulta, suporte, outra página ou outro perfil na fila: nada sai', async () => {
    const adult = {
      ...student,
      kids: undefined,
      activeProfile: undefined,
      regularSessionId: randomUUID(),
    } as unknown as SessionUser
    const support = {
      ...student,
      act: { sub: randomUUID(), mode: 'readonly' },
    } as unknown as SessionUser
    const denied: Array<[ReturnType<typeof harness>, Request, number]> = [
      [harness({ user: null }), req(''), 401],
      [harness({ user: adult }), req(''), 403],
      [harness({ user: support }), req(''), 403],
      [harness(), req('', { session: null }), 409],
      [harness(), req('', { session: randomUUID() }), 409],
      [harness(), req('', { viewer: null }), 409],
      [harness(), req('', { viewer: randomUUID() }), 409],
    ]
    for (const [h, request, status] of denied) {
      expect((await h.routes.schoolOriginLessonDraft.GET(request, ctx())).status).toBe(status)
      expect(h.calls).toEqual([])
    }
    const h = harness()
    expect(
      (
        await h.routes.schoolOriginLessonDraftReserve.POST(
          req('/reservar', { method: 'POST', body: '{}', session: null }),
          ctx(),
        )
      ).status,
    ).toBe(409)
    expect(
      (await h.routes.schoolOriginLessonDraft.GET(req(''), ctx({ tool: 'molda' }))).status,
    ).toBe(400)
    expect(h.calls).toEqual([])
  })

  test('revisão do C3b: outro perfil na fila diz VIEWER_CHANGED, como as rotas irmãs da entrega', async () => {
    const h = harness()
    const response = await h.routes.schoolOriginLessonDraft.GET(
      req('', { viewer: randomUUID() }),
      ctx(),
    )
    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({ error: { code: 'VIEWER_CHANGED' } })
    expect(h.calls).toEqual([])
  })

  test('revisão do C3b: a sessão que falha ao ser lida vira 503 SESSION_UNAVAILABLE em JSON, sem cache', async () => {
    const expired = {
      ...student,
      sessionExpiresAt: '2000-01-01T00:00:00.000Z',
    } as unknown as SessionUser
    const broken: Array<ReturnType<typeof harness>> = [
      harness({
        getSession: async () => {
          throw new Error('cookie ilegível')
        },
      }),
      harness({
        user: expired,
        refreshSession: async () => {
          throw new Error('renovação caiu')
        },
      }),
    ]
    for (const h of broken) {
      for (const response of [
        await h.routes.schoolOriginLessonDraft.GET(req(''), ctx()),
        await h.routes.schoolOriginLessonDraftReserve.POST(
          req('/reservar', { method: 'POST', body: '{}' }),
          ctx(),
        ),
      ]) {
        expect(response.status).toBe(503)
        expect(response.headers.get('cache-control')).toBe('private, no-store')
        expect(await response.json()).toEqual({ error: { code: 'SESSION_UNAVAILABLE' } })
      }
      expect(h.calls).toEqual([])
    }
  })

  test('ler manda só as claims conferidas da sessão do perfil; as recusas voltam só com o código', async () => {
    const h = harness()
    h.answer(() => ({ status: 200, body: { item: { revision: 2, itemId: BLOCK }, extra: 'x' } }))
    const response = await h.routes.schoolOriginLessonDraft.GET(req(''), ctx())
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toEqual({ item: { revision: 2, itemId: BLOCK } })
    expect(h.calls).toEqual([
      {
        path: `/members/internal/school-origin/lesson-creations/lesson-molda/${BLOCK}/read`,
        body: { actor: homeActor, lessonId: LESSON },
      },
    ])
    const cases: Array<[number, string, number, string]> = [
      [409, 'CREATION_PROFILE_NOT_SCHOOL_ORIGIN', 409, 'CREATION_PROFILE_NOT_SCHOOL_ORIGIN'],
      [409, 'CREATION_PROFILE_NOT_ADMITTED', 409, 'CREATION_PROFILE_NOT_ADMITTED'],
      [403, 'ACCESS_DENIED', 403, 'ACCESS_DENIED'],
      // Outro 401/403 (borda, token interno) e a vaga da escola não são desta sessão: 502.
      [403, 'FORBIDDEN', 502, 'UPSTREAM_ERROR'],
      [403, 'SCHOOL_SEAT_REQUIRED', 502, 'UPSTREAM_ERROR'],
      [401, 'UNAUTHORIZED', 502, 'UPSTREAM_ERROR'],
    ]
    for (const [status, code, expected, out] of cases) {
      h.answer(() => ({ status, body: { error: { code, message: 'segredo' } } }))
      const refused = await h.routes.schoolOriginLessonDraft.GET(req(''), ctx())
      expect(refused.status).toBe(expected)
      expect(await refused.json()).toEqual({ error: { code: out } })
    }
  })

  test('reservar: o tíquete do perfil da escola vira PUT único; outro perfil ou conta criadora não assinam', async () => {
    const file = await moldaFile(),
      request = lessonRequest(file, 1),
      { ticket, ticketHash } = ticketFor(request),
      h = harness()
    h.answer(() => ({
      status: 200,
      body: {
        reservation: { ok: true, revision: 2, missingParts: [] },
        intent: { state: 'pending', ticket, ticketHash },
      },
    }))
    const response = await h.routes.schoolOriginLessonDraftReserve.POST(
      req('/reservar', { method: 'POST', body: JSON.stringify(request) }),
      ctx(),
    )
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({
      operationId: request.operationId,
      revision: 2,
      method: 'PUT',
      uploadUrl: `https://r2.test/put/${key(2)}`,
    })
    expect(h.puts).toEqual([
      {
        key: key(2),
        contentType: 'application/gzip',
        contentLength: file.gzip.byteLength,
        checksumSha256: sha(file.gzip),
        criarUmaVez: true,
        signingDate: new Date(NOW),
        expiresInSeconds: 599,
      },
    ])
    expect(h.calls[0]?.path).toBe(
      `/members/internal/school-origin/lesson-creations/lesson-molda/${BLOCK}/reserve`,
    )
    expect(h.calls[0]?.body).toEqual({ actor: homeActor, lessonId: LESSON, request })

    const family = {
      kind: 'learner_profile',
      profileId: PROFILE,
      creatorAccountSnapshotId: ACCOUNT,
    }
    for (const tampered of [
      ticketFor(request, { identity: family }),
      ticketFor(request, { identity: { ...identity, profileId: randomUUID() } }),
    ]) {
      const other = harness()
      other.answer(() => ({
        status: 200,
        body: {
          reservation: { ok: true, revision: 2 },
          intent: { state: 'pending', ticket: tampered.ticket, ticketHash: tampered.ticketHash },
        },
      }))
      const refused = await other.routes.schoolOriginLessonDraftReserve.POST(
        req('/reservar', { method: 'POST', body: JSON.stringify(request) }),
        ctx(),
      )
      expect(refused.status).toBe(409)
      expect(other.puts).toEqual([])
    }
  })

  test('confirmar: relê a intenção, lê os bytes e manda a prova; o ACK repete o pedido', async () => {
    const file = await moldaFile(),
      request = lessonRequest(file),
      { ticket, ticketHash } = ticketFor(request),
      h = harness({ objects: new Map([[key(1), file.gzip]]) })
    let proof: Record<string, unknown> | undefined
    h.answer((path, body) => {
      if (path.endsWith('/intent'))
        return { status: 200, body: { state: 'pending', ticket, ticketHash } }
      proof = body.proof as Record<string, unknown>
      return {
        status: 200,
        body: {
          result: { ok: true, alreadyCommitted: false },
          intent: {
            state: 'committed',
            ack: {
              operationId: request.operationId,
              ticketHash,
              proofHash: objectHash(proof),
              item: {
                tool: 'lesson-molda',
                itemId: BLOCK,
                name: 'peca',
                kind: 'model',
                itemUpdatedAt: request.itemUpdatedAt,
                revision: 1,
                formatVersion: 2,
                bytes: request.bytes,
                thumb: null,
                syncedAt: new Date(NOW).toISOString(),
                contentFingerprint: request.contentFingerprint,
              },
            },
          },
        },
      }
    })
    const response = await h.routes.schoolOriginLessonDraftConfirm.POST(
      req('/confirmar', { method: 'POST', body: JSON.stringify({ request }) }),
      ctx(),
    )
    expect(response.status).toBe(200)
    expect((await response.json()).item).toMatchObject({ revision: 1, itemId: BLOCK })
    expect(h.calls.map((call) => call.path.split('/').at(-1))).toEqual(['intent', 'confirm'])
    expect(h.calls.every((call) => call.path.includes('/school-origin/'))).toBe(true)
    expect(h.opened).toEqual([key(1)])
    expect(proof).toMatchObject({
      operationId: request.operationId,
      ticketHash,
      gzipSha256: sha(file.gzip),
      jsonSha256: sha(file.text),
      verifiedFormatVersion: 2,
    })
    // Bytes trocados no endereço: não confirma.
    const swapped = harness({ objects: new Map([[key(1), gzipSync('{"outro":1}')]]) })
    swapped.answer(() => ({ status: 200, body: { state: 'pending', ticket, ticketHash } }))
    const refused = await swapped.routes.schoolOriginLessonDraftConfirm.POST(
      req('/confirmar', { method: 'POST', body: JSON.stringify({ request }) }),
      ctx(),
    )
    expect(refused.status).toBe(409)
    expect(swapped.calls.map((call) => call.path.split('/').at(-1))).toEqual(['intent'])
  })

  test('baixar: só o endereço derivado da fonte do perfil da escola é assinado', async () => {
    const h = harness()
    const source = { identity, generationCreatedAt: BIRTH }
    h.answer(() => ({
      status: 200,
      body: { item: { revision: 1, itemId: BLOCK }, storageRef: key(1), parts: [], source },
    }))
    const response = await h.routes.schoolOriginLessonDraftDownload.GET(req('/baixar'), ctx())
    expect(response.status).toBe(200)
    expect(await response.json()).toMatchObject({ url: `https://r2.test/get/${key(1)}` })
    expect(h.gets).toEqual([key(1)])
    // A fonte de um perfil criado pela família (conta criadora) nunca é assinada por este BFF.
    const family = harness()
    family.answer(() => ({
      status: 200,
      body: {
        item: { revision: 1, itemId: BLOCK },
        storageRef: key(1),
        parts: [],
        source: {
          identity: {
            kind: 'learner_profile',
            profileId: PROFILE,
            creatorAccountSnapshotId: ACCOUNT,
          },
          generationCreatedAt: BIRTH,
        },
      },
    }))
    const refused = await family.routes.schoolOriginLessonDraftDownload.GET(req('/baixar'), ctx())
    expect(refused.status).toBe(409)
    expect(family.gets).toEqual([])
  })
})
