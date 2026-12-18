import { describe, expect, mock, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import {
  CREATION_LIMITS,
  CREATION_UPLOAD_URL_TTL_SECONDS,
  type CreationStorageTool,
  canonicalJson,
  creationStorageKey,
} from '@sistemazero/core/creations'
import { canonicalLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import { moldaContentFingerprint } from '@sistemazero/core/creations/molda-content-fingerprint'
import { MOLDA_SCENE_FORMAT_VERSION } from '@sistemazero/core/creations/molda-format'
import { pensaContentFingerprint } from '@sistemazero/core/creations/pensa-content-fingerprint'
import { emptyPensaBoard } from '@sistemazero/core/pensa'
import { createLessonSceneDocument, sceneToJsonText } from '@sistemazero/molda/scene-document'
import { LESSON_MOLDA_MAX_READ_VERSION } from '../src/lib/lesson-draft-cloud'

/**
 * C1 (Sistema Zero Escola): o BFF dos rascunhos da aula do tablet. A sessão do crachá e a prova da
 * página em toda chamada; o pedido hasheado pelo BFF; só os endereços derivados da fonte são
 * assinados; os bytes, o gzip, o formato e a impressão digital são lidos antes da confirmação.
 */
mock.module('server-only', () => ({}))
const { createSchoolLessonCreationRoutes } = await import('../src/routes/school-lesson-creations')

const PROFILE = '22222222-2222-4222-8222-222222222222'
const SESSION = '33333333-3333-4333-8333-333333333333'
const SCHOOL = '55555555-5555-4555-8555-555555555555'
const LESSON = '88888888-8888-4888-8888-888888888888'
const BLOCK = '99999999-9999-4999-8999-999999999999'
const BIRTH = '2026-12-05T12:00:00.123456Z'
const NOW = Date.parse('2026-12-05T13:00:00.000Z')
const claims = {
  profileId: PROFILE,
  sessionId: SESSION,
  deviceId: randomUUID(),
  institutionId: SCHOOL,
  badgeId: randomUUID(),
  expiresAt: '2026-12-05T13:10:00.000Z',
}
const identity = {
  kind: 'learner_profile' as const,
  profileId: PROFILE,
  creatorAccountSnapshotId: null,
  provenance: { kind: 'institution' as const, institutionId: SCHOOL, registrationId: randomUUID() },
}
const sha = (value: string | Uint8Array) => createHash('sha256').update(value).digest('hex')
const objectHash = (value: unknown) => sha(canonicalJson(value))
const key = (revision: number, subject = PROFILE, tool: CreationStorageTool = 'lesson-molda') =>
  canonicalLessonCreationObjectKey(
    { ...identity, profileId: subject },
    BIRTH,
    creationStorageKey(subject, tool, BLOCK, revision, 'kids'),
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
function lessonRequest(file: { gzip: Uint8Array; fingerprint: string }) {
  return {
    operationId: randomUUID(),
    tool: 'lesson-molda',
    blockId: BLOCK,
    baseRevision: 0,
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
    baseRevision: 0,
    revision: 1,
    acceptedAt: new Date(NOW - 1000).toISOString(),
    expiresAt: new Date(NOW - 1000 + CREATION_UPLOAD_URL_TTL_SECONDS * 1000).toISOString(),
    encoding: { kind: 'molda_document' },
    storageKey: key(1),
    uploadKey: key(1),
    manifestBytes: request.bytes,
    totalBytes: request.bytes,
    gzipSha256: request.gzipSha256,
    parts: [],
    ...overrides,
  }
  return { ticket, ticketHash: objectHash(ticket) }
}

function harness(
  options: { session?: typeof claims | null; objects?: Map<string, Uint8Array> } = {},
) {
  const calls: Array<{ path: string; body: Record<string, unknown> }> = [],
    puts: unknown[] = [],
    gets: string[] = [],
    opened: string[] = [],
    created: string[] = []
  let reply: (path: string, body: Record<string, unknown>) => { status: number; body: unknown } =
    () => ({ status: 200, body: {} })
  const objects = options.objects ?? new Map<string, Uint8Array>()
  const routes = createSchoolLessonCreationRoutes({
    tablet: { readSession: async () => (options.session === undefined ? claims : options.session) },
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
        created.push(input.key)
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
    created,
    objects,
    answer: (fn: typeof reply) => {
      reply = fn
    },
  }
}
const ctx = (overrides: Record<string, string> = {}) => ({
  params: Promise.resolve({ lessonId: LESSON, tool: 'lesson-molda', blockId: BLOCK, ...overrides }),
})
const base = `http://kids.test/api/escola/aulas/${LESSON}/rascunhos/lesson-molda/${BLOCK}`
const req = (path: string, init: RequestInit & { session?: string | null } = {}) => {
  const headers = new Headers(init.headers)
  if (init.session !== null) headers.set('x-sz-session', init.session ?? SESSION)
  if (init.body) headers.set('content-type', 'application/json')
  return new Request(`${base}${path}`, { ...init, headers })
}

describe('BFF dos rascunhos da aula do tablet', () => {
  test('sem sessão do crachá, com a página de outra sessão ou com o endereço torto: nada sai', async () => {
    const noSession = harness({ session: null })
    expect((await noSession.routes.schoolLessonDraft.GET(req(''), ctx())).status).toBe(401)
    const h = harness()
    expect((await h.routes.schoolLessonDraft.GET(req('', { session: null }), ctx())).status).toBe(
      409,
    )
    expect(
      (await h.routes.schoolLessonDraft.GET(req('', { session: randomUUID() }), ctx())).status,
    ).toBe(409)
    expect(
      (
        await h.routes.schoolLessonDraftReserve.POST(
          req('/reservar', { method: 'POST', body: '{}', session: null }),
          ctx(),
        )
      ).status,
    ).toBe(409)
    expect((await h.routes.schoolLessonDraft.GET(req(''), ctx({ tool: 'studio' }))).status).toBe(
      400,
    )
    expect((await h.routes.schoolLessonDraft.GET(req(''), ctx({ blockId: 'x' }))).status).toBe(400)
    expect(h.calls).toEqual([])
  })

  test('ler manda só as claims conferidas do crachá e a aula; o corpo privado não volta cru', async () => {
    const h = harness()
    h.answer(() => ({ status: 200, body: { item: { revision: 3, itemId: BLOCK }, extra: 'x' } }))
    const response = await h.routes.schoolLessonDraft.GET(req(''), ctx())
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toEqual({ item: { revision: 3, itemId: BLOCK } })
    expect(h.calls).toEqual([
      {
        path: `/members/internal/school-student/lesson-creations/lesson-molda/${BLOCK}/read`,
        body: {
          actor: {
            kind: 'school_student',
            school: {
              purpose: 'school_learning_scope_v1',
              profileId: PROFILE,
              sessionId: SESSION,
              institutionId: SCHOOL,
            },
            sessionExpiresAt: claims.expiresAt,
          },
          lessonId: LESSON,
        },
      },
    ])
    h.answer(() => ({
      status: 503,
      body: { error: { code: 'LEARNING_IDENTITY_UNAVAILABLE', message: 'segredo', stack: 'x' } },
    }))
    const refused = await h.routes.schoolLessonDraft.GET(req(''), ctx())
    expect(refused.status).toBe(503)
    expect(await refused.json()).toEqual({ error: { code: 'LEARNING_IDENTITY_UNAVAILABLE' } })
  })

  test('revisão do C2b: o selo do desenho da aula vem do Members e só no Pinta', async () => {
    const h = harness()
    const item = { revision: 3, itemId: BLOCK, formatVersion: 8 }
    h.answer(() => ({ status: 200, body: { item, pintaLessonStorage: 'pinta-lesson-sealed-v1' } }))
    const pinta = await h.routes.schoolLessonDraft.GET(req(''), ctx({ tool: 'lesson-pinta' }))
    expect(await pinta.json()).toEqual({ item, pintaLessonStorage: 'pinta-lesson-sealed-v1' })
    // Sem o selo do Members, a página não recebe selo; no Molda, nunca.
    const molda = await h.routes.schoolLessonDraft.GET(req(''), ctx())
    expect(await molda.json()).toEqual({ item })
    h.answer(() => ({ status: 200, body: { item } }))
    const unsealed = await h.routes.schoolLessonDraft.GET(req(''), ctx({ tool: 'lesson-pinta' }))
    expect(await unsealed.json()).toEqual({ item })
    // Um selo de outro protocolo é defeito do Members.
    h.answer(() => ({ status: 200, body: { item, pintaLessonStorage: 'outro' } }))
    expect(
      (await h.routes.schoolLessonDraft.GET(req(''), ctx({ tool: 'lesson-pinta' }))).status,
    ).toBe(502)
  })

  test('reservar: o tíquete conferido vira PUT único, com tamanho e SHA-256 do gzip assinados', async () => {
    const file = await moldaFile(),
      request = lessonRequest(file),
      { ticket, ticketHash } = ticketFor(request),
      h = harness()
    h.answer(() => ({
      status: 200,
      body: {
        reservation: { ok: true, revision: 1, missingParts: [] },
        intent: { state: 'pending', ticket, ticketHash },
      },
    }))
    const response = await h.routes.schoolLessonDraftReserve.POST(
      req('/reservar', { method: 'POST', body: JSON.stringify(request) }),
      ctx(),
    )
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body).toMatchObject({
      operationId: request.operationId,
      revision: 1,
      method: 'PUT',
      uploadUrl: `https://r2.test/put/${key(1)}`,
      parts: [],
    })
    expect(body.headers['if-none-match']).toBe('*')
    expect(h.puts).toEqual([
      {
        key: key(1),
        contentType: 'application/gzip',
        contentLength: file.gzip.byteLength,
        checksumSha256: sha(file.gzip),
        criarUmaVez: true,
        signingDate: new Date(NOW),
        expiresInSeconds: 599,
      },
    ])
    expect(h.calls[0]?.body.request).toEqual(request)
  })

  test('reservar: tíquete de outro perfil, outro pedido ou outro endereço não assina nada', async () => {
    const file = await moldaFile(),
      request = lessonRequest(file)
    const tampered = [
      ticketFor(request, {
        identity: { ...identity, profileId: randomUUID() },
      }),
      ticketFor(request, { requestHash: 'a'.repeat(64) }),
      ticketFor(request, { gzipSha256: 'b'.repeat(64) }),
      ticketFor(request, { storageKey: key(2), uploadKey: key(2) }),
    ]
    for (const { ticket, ticketHash } of tampered) {
      const h = harness()
      h.answer(() => ({
        status: 200,
        body: {
          reservation: { ok: true, revision: 1 },
          intent: { state: 'pending', ticket, ticketHash },
        },
      }))
      const response = await h.routes.schoolLessonDraftReserve.POST(
        req('/reservar', { method: 'POST', body: JSON.stringify(request) }),
        ctx(),
      )
      expect(response.status === 409 || response.status === 503).toBe(true)
      expect(h.puts).toEqual([])
    }
    const stale = harness()
    stale.answer(() => ({
      status: 200,
      body: { reservation: { ok: false, reason: 'stale-base', currentRevision: 4 }, intent: null },
    }))
    const response = await stale.routes.schoolLessonDraftReserve.POST(
      req('/reservar', { method: 'POST', body: JSON.stringify(request) }),
      ctx(),
    )
    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({
      error: { code: 'CREATION_STALE_BASE' },
      details: { currentRevision: 4 },
    })
  })

  test('confirmar: relê a intenção, confere os bytes e prova; o Members confirma com fonte nova', async () => {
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
    const response = await h.routes.schoolLessonDraftConfirm.POST(
      req('/confirmar', { method: 'POST', body: JSON.stringify({ request }) }),
      ctx(),
    )
    expect(response.status).toBe(200)
    expect((await response.json()).item).toMatchObject({ revision: 1, itemId: BLOCK })
    expect(h.calls.map((call) => call.path.split('/').at(-1))).toEqual(['intent', 'confirm'])
    expect(h.opened).toEqual([key(1)])
    expect(proof).toEqual({
      operationId: request.operationId,
      ticketHash,
      gzipSha256: sha(file.gzip),
      jsonSha256: sha(file.text),
      manifestBytes: file.gzip.byteLength,
      verifiedFormatVersion: 2,
      parts: [],
    })
  })

  test('confirmar: bytes trocados, impressão digital diferente ou pedido mudado não confirmam', async () => {
    const file = await moldaFile(),
      other = await (async () => {
        const document = createLessonSceneDocument({
          start: { kind: 'template', templateId: 'cube' as never },
          modelName: 'outro',
          id: BLOCK,
        })
        return sceneToJsonText(document)
      })().catch(() => `${file.text} `),
      request = lessonRequest(file),
      { ticket, ticketHash } = ticketFor(request)
    const cases: Array<{ objects: Map<string, Uint8Array>; body: unknown }> = [
      // Outro arquivo no endereço aceito (SHA-256 do gzip diferente).
      { objects: new Map([[key(1), gzipSync(other)]]), body: { request } },
      // O pedido reenviado com outra impressão digital não casa com o hash aceito.
      {
        objects: new Map([[key(1), file.gzip]]),
        body: { request: { ...request, contentFingerprint: `v1:${'0'.repeat(64)}` } },
      },
      // Nada no endereço aceito.
      { objects: new Map(), body: { request } },
    ]
    for (const item of cases) {
      const h = harness({ objects: item.objects })
      h.answer((path) =>
        path.endsWith('/intent')
          ? { status: 200, body: { state: 'pending', ticket, ticketHash } }
          : { status: 500, body: {} },
      )
      const response = await h.routes.schoolLessonDraftConfirm.POST(
        req('/confirmar', { method: 'POST', body: JSON.stringify(item.body) }),
        ctx(),
      )
      expect(response.status).toBe(409)
      expect(await response.json()).toEqual({ error: { code: 'SCHOOL_LESSON_FILE_INVALID' } })
      expect(h.calls.map((call) => call.path.split('/').at(-1))).toEqual(['intent'])
    }
  })

  test('confirmar: o Molda aceita a declaração até o teto do leitor e recusa as duas bordas externas', async () => {
    // O modelo base pode ser declarado com o piso vigente, inclusive a geração do Visionário.
    expect(LESSON_MOLDA_MAX_READ_VERSION).toBeGreaterThanOrEqual(6)
    const file = await moldaFile()
    const confirmar = async (formatVersion: number) => {
      const request = { ...lessonRequest(file), formatVersion },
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
                  formatVersion,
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
      const response = await h.routes.schoolLessonDraftConfirm.POST(
        req('/confirmar', { method: 'POST', body: JSON.stringify({ request }) }),
        ctx(),
      )
      return { status: response.status, proof }
    }
    for (
      let formatVersion = MOLDA_SCENE_FORMAT_VERSION;
      formatVersion <= LESSON_MOLDA_MAX_READ_VERSION;
      formatVersion++
    ) {
      const result = await confirmar(formatVersion)
      expect(result.status).toBe(200)
      expect(result.proof?.verifiedFormatVersion).toBe(formatVersion)
    }
    for (const formatVersion of [
      MOLDA_SCENE_FORMAT_VERSION - 1,
      LESSON_MOLDA_MAX_READ_VERSION + 1,
    ]) {
      const result = await confirmar(formatVersion)
      expect(result.status).toBe(409)
      expect(result.proof).toBeUndefined()
    }
  })

  test('confirmar de novo depois de uma resposta perdida devolve o mesmo ACK, sem ler arquivo', async () => {
    const file = await moldaFile(),
      request = lessonRequest(file),
      h = harness()
    h.answer(() => ({
      status: 200,
      body: {
        state: 'committed',
        ack: {
          operationId: request.operationId,
          ticketHash: 'a'.repeat(64),
          proofHash: 'b'.repeat(64),
          item: {
            tool: 'lesson-molda',
            itemId: BLOCK,
            revision: 1,
            formatVersion: 2,
            contentFingerprint: request.contentFingerprint,
          },
        },
      },
    }))
    const response = await h.routes.schoolLessonDraftConfirm.POST(
      req('/confirmar', { method: 'POST', body: JSON.stringify({ request }) }),
      ctx(),
    )
    expect(response.status).toBe(200)
    expect((await response.json()).item.revision).toBe(1)
    expect(h.opened).toEqual([])
    const changed = await h.routes.schoolLessonDraftConfirm.POST(
      req('/confirmar', {
        method: 'POST',
        body: JSON.stringify({
          request: { ...request, contentFingerprint: `v1:${'1'.repeat(64)}` },
        }),
      }),
      ctx(),
    )
    expect(changed.status).toBe(409)
  })

  test('baixar assina só o endereço derivado da fonte do perfil do crachá', async () => {
    const h = harness()
    h.answer(() => ({
      status: 200,
      body: {
        item: { revision: 2, itemId: BLOCK },
        storageRef: key(2),
        parts: [],
        source: { identity, generationCreatedAt: BIRTH },
      },
    }))
    const response = await h.routes.schoolLessonDraftDownload.GET(req('/baixar'), ctx())
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      item: { revision: 2, itemId: BLOCK },
      url: `https://r2.test/get/${key(2)}`,
      parts: [],
    })
    expect(h.gets).toEqual([key(2)])
    for (const body of [
      {
        item: { revision: 2 },
        storageRef: key(2, randomUUID()),
        parts: [],
        source: { identity, generationCreatedAt: BIRTH },
      },
      {
        item: { revision: 2 },
        storageRef: key(2),
        parts: [],
        source: { identity: { ...identity, profileId: randomUUID() }, generationCreatedAt: BIRTH },
      },
    ]) {
      const tampered = harness()
      tampered.answer(() => ({ status: 200, body }))
      const refused = await tampered.routes.schoolLessonDraftDownload.GET(req('/baixar'), ctx())
      expect(refused.status).toBe(409)
      expect(tampered.gets).toEqual([])
    }
    const empty = harness()
    empty.answer(() => ({
      status: 200,
      body: {
        item: null,
        storageRef: null,
        parts: [],
        source: { identity, generationCreatedAt: BIRTH },
      },
    }))
    expect((await empty.routes.schoolLessonDraftDownload.GET(req('/baixar'), ctx())).status).toBe(
      404,
    )
  })

  test('Estúdio e Pinta: o manifesto selado e o desenho completo são conferidos antes da prova', async () => {
    const { createBlankProjectSnapshot } = await import('@sistemazero/studio/blank-project')
    const { copyStudioProjectJson } = await import('@sistemazero/core/studio/project-json')
    const { studioContentFingerprint } = await import('@sistemazero/core/creations')
    const { studioProjectIndexName } = await import('@sistemazero/core/studio/project-index-name')
    const project = {
      ...createBlankProjectSnapshot(BLOCK, 'Meu jogo'),
      kind: 'classic',
      assets: [],
    }
    const requirements = {
      envelopeVersion: 2,
      projectFormat: project.formatVersion,
      materials: 'legacy',
    }
    const json = JSON.stringify({
      format: 'sz-studio-parts',
      version: 2,
      requirements,
      program: { ...project, assets: [] },
      assets: [],
    })
    const studioGzip = gzipSync(json)
    const fingerprint = await studioContentFingerprint(copyStudioProjectJson({ ...project }))
    if (!fingerprint) throw new Error('Impressão ausente')
    const studioRequest = {
      ...lessonRequest({ gzip: studioGzip, fingerprint }),
      tool: 'lesson-studio',
      name: studioProjectIndexName(project.name),
      kind: 'classic',
      itemUpdatedAt: new Date(project.updatedAt).toISOString(),
      formatVersion: project.formatVersion,
      encoding: { kind: 'studio_parts', requirements },
    }
    const studioKey = key(1, PROFILE, 'lesson-studio')
    const studio = ticketFor(studioRequest as never, {
      tool: 'lesson-studio',
      encoding: { kind: 'studio_parts', requirements },
      storageKey: studioKey,
      uploadKey: studioKey,
    })
    for (const [stored, expected] of [
      [studioGzip, 200],
      [gzipSync(json.replace('Meu jogo', 'Outro jogo')), 409],
    ] as const) {
      const h = harness({ objects: new Map([[studioKey, stored]]) })
      h.answer((path, body) =>
        path.endsWith('/intent')
          ? { status: 200, body: { state: 'pending', ...studio } }
          : {
              status: 200,
              body: {
                result: { ok: true },
                intent: {
                  state: 'committed',
                  ack: {
                    operationId: studioRequest.operationId,
                    ticketHash: studio.ticketHash,
                    proofHash: objectHash(body.proof),
                    item: {
                      tool: 'lesson-studio',
                      itemId: BLOCK,
                      name: studioRequest.name,
                      kind: 'classic',
                      itemUpdatedAt: studioRequest.itemUpdatedAt,
                      revision: 1,
                      formatVersion: studioRequest.formatVersion,
                      bytes: studioRequest.bytes,
                      thumb: null,
                      syncedAt: new Date(NOW).toISOString(),
                      contentFingerprint: fingerprint,
                    },
                  },
                },
              },
            },
      )
      const response = await h.routes.schoolLessonDraftConfirm.POST(
        req('/confirmar', { method: 'POST', body: JSON.stringify({ request: studioRequest }) }),
        ctx({ tool: 'lesson-studio' }),
      )
      expect(response.status).toBe(expected)
      expect(h.calls.length).toBe(expected === 200 ? 2 : 1)
    }

    const { automapFixture } = await import('../../pinta/src/testing/automapFixture')
    const { prepareMapRegions } = await import('../../pinta/src/tiles/regionMap')
    const { pintaLessonDocumentFingerprint, readPintaLessonDocument, writePintaLessonDocument } =
      await import('@sistemazero/pinta/assets/lesson')
    const { map, sheet, book } = await automapFixture(),
      region = prepareMapRegions(map)
    if (!region.ok) throw Error(region.reason)
    const root = { ...region.map, schema: 9 as const, automapping: book }
    const file = await writePintaLessonDocument(root, [sheet])
    if (!file.ok) throw Error(file.reason)
    const decoded = await readPintaLessonDocument(file.json)
    if (!decoded.ok) throw Error(decoded.reason)
    const pintaFingerprint = await pintaLessonDocumentFingerprint(decoded)
    if (!pintaFingerprint) throw Error('Impressão ausente')
    const pintaGzip = gzipSync(file.json)
    const encoding = {
      kind: 'pinta_lesson_document',
      envelopeVersion: 1,
      nativeVersion: 8,
      rootId: decoded.root.id,
    }
    const pintaRequest = {
      ...lessonRequest({ gzip: pintaGzip, fingerprint: pintaFingerprint }),
      tool: 'lesson-pinta',
      name: decoded.root.name,
      kind: decoded.root.kind,
      formatVersion: 8,
      maxReadFormatVersion: 8,
      encoding,
    }
    const finalKey = key(1, PROFILE, 'lesson-pinta'),
      uploadKey = finalKey.replace(/\.json\.gz$/, '.upload.gz')
    const pinta = ticketFor(pintaRequest as never, {
      tool: 'lesson-pinta',
      encoding,
      storageKey: finalKey,
      uploadKey,
    })
    const h = harness({ objects: new Map([[uploadKey, pintaGzip]]) })
    let proof: { gzipSha256?: string } | undefined
    h.answer((path, body) => {
      if (path.endsWith('/intent')) return { status: 200, body: { state: 'pending', ...pinta } }
      proof = body.proof as { gzipSha256: string }
      return { status: 503, body: { error: { code: 'LEARNING_IDENTITY_UNAVAILABLE' } } }
    })
    const response = await h.routes.schoolLessonDraftConfirm.POST(
      req('/confirmar', { method: 'POST', body: JSON.stringify({ request: pintaRequest }) }),
      ctx({ tool: 'lesson-pinta' }),
    )
    // A fonte atual nova recusou: o desenho já selado fica, nada é apagado, e o erro volta limpo.
    expect(response.status).toBe(503)
    expect(h.created).toEqual([finalKey])
    expect(proof?.gzipSha256).toBe(sha(pintaGzip))
  })

  // Revisão do C1.
  test('relógio do BFF um pouco atrás do Members: o tíquete aceito agora passa; fora da folga e vencido, não', async () => {
    const file = await moldaFile(),
      request = lessonRequest(file),
      ttl = CREATION_UPLOAD_URL_TTL_SECONDS * 1000
    const at = (acceptedAt: number) =>
      ticketFor(request, {
        acceptedAt: new Date(acceptedAt).toISOString(),
        expiresAt: new Date(acceptedAt + ttl).toISOString(),
      })
    for (const [ticket, expected] of [
      [at(NOW + 50), 200],
      [at(NOW + 29_000), 200],
      [at(NOW + 31_000), 409],
      [at(NOW - ttl), 409],
      [at(NOW - ttl - 1000), 409],
    ] as const) {
      const h = harness()
      h.answer(() => ({
        status: 200,
        body: {
          reservation: { ok: true, revision: 1, missingParts: [] },
          intent: { state: 'pending', ...ticket },
        },
      }))
      const response = await h.routes.schoolLessonDraftReserve.POST(
        req('/reservar', { method: 'POST', body: JSON.stringify(request) }),
        ctx(),
      )
      expect(response.status).toBe(expected)
      expect(h.puts.length).toBe(expected === 200 ? 1 : 0)
      if (expected === 409)
        expect(await response.json()).toEqual({ error: { code: 'SCHOOL_LESSON_FILE_INVALID' } })
    }
  })

  test('intenção pendente sem tíquete na resposta do Members: 502 fixo, sem ler nem assinar', async () => {
    const file = await moldaFile(),
      request = lessonRequest(file)
    for (const intent of [
      { state: 'pending' },
      { state: 'pending', ticket: 'x', ticketHash: 'a'.repeat(64) },
      { state: 'pending', ticket: {}, ticketHash: 7 },
    ]) {
      const confirm = harness()
      confirm.answer(() => ({ status: 200, body: intent }))
      const confirmed = await confirm.routes.schoolLessonDraftConfirm.POST(
        req('/confirmar', { method: 'POST', body: JSON.stringify({ request }) }),
        ctx(),
      )
      expect(confirmed.status).toBe(502)
      expect(await confirmed.json()).toEqual({ error: { code: 'UPSTREAM_ERROR' } })
      expect(confirm.calls.map((call) => call.path.split('/').at(-1))).toEqual(['intent'])
      expect(confirm.opened).toEqual([])
      const reserve = harness()
      reserve.answer(() => ({
        status: 200,
        body: { reservation: { ok: true, revision: 1 }, intent },
      }))
      const reserved = await reserve.routes.schoolLessonDraftReserve.POST(
        req('/reservar', { method: 'POST', body: JSON.stringify(request) }),
        ctx(),
      )
      expect(reserved.status).toBe(502)
      expect(reserve.puts).toEqual([])
    }
  })

  test('401/403 da borda ou do token interno vira 502; a recusa do crachá ou da vaga passa com o código', async () => {
    for (const [status, code, expected] of [
      [401, 'UNAUTHORIZED', [502, 'UPSTREAM_ERROR']],
      [401, 'SCHOOL_SESSION_REQUIRED', [502, 'UPSTREAM_ERROR']],
      [403, 'FORBIDDEN', [502, 'UPSTREAM_ERROR']],
      [403, 'HMAC_ROUTE_FORBIDDEN', [502, 'UPSTREAM_ERROR']],
      [403, undefined, [502, 'UPSTREAM_ERROR']],
      [403, 'ACCESS_DENIED', [403, 'ACCESS_DENIED']],
      [403, 'SCHOOL_SEAT_REQUIRED', [403, 'SCHOOL_SEAT_REQUIRED']],
    ] as const) {
      const h = harness()
      h.answer(() => ({
        status,
        body: code ? { error: { code, message: 'segredo' } } : { message: 'segredo' },
      }))
      for (const response of [
        await h.routes.schoolLessonDraft.GET(req(''), ctx()),
        await h.routes.schoolLessonDraftDownload.GET(req('/baixar'), ctx()),
      ]) {
        expect(response.status).toBe(expected[0])
        expect(await response.json()).toEqual({ error: { code: expected[1] } })
      }
    }
  })
})

test('Pensa: a confirmação lê bytes reais do quadro e recusa conteúdo divergente', async () => {
  const { captureSchoolLessonIntent, verifySchoolLessonUpload } = await import(
    '../src/server/school-lesson-creation-files'
  )
  const document = emptyPensaBoard(),
    text = canonicalJson(document),
    gzip = gzipSync(text)
  const fingerprint = await pensaContentFingerprint(document)
  if (!fingerprint) throw Error('Impressão ausente')
  const request = {
    ...lessonRequest({ gzip, fingerprint }),
    tool: 'lesson-pensa',
    name: document.title,
    kind: 'board',
    formatVersion: 1,
    encoding: { kind: 'pensa_board_document' },
  }
  const { ticket, ticketHash } = ticketFor(request, {
    tool: 'lesson-pensa',
    encoding: request.encoding,
    storageKey: key(1, PROFILE, 'lesson-pensa'),
    uploadKey: key(1, PROFILE, 'lesson-pensa'),
  })
  const intent = captureSchoolLessonIntent({
    ticket,
    ticketHash,
    request,
    claims: { profileId: PROFILE },
    tool: 'lesson-pensa',
    blockId: BLOCK,
    now: NOW,
  })
  const storage = {
    open: async () => ({
      body: new Blob([Uint8Array.from(gzip)]).stream(),
      contentType: 'application/gzip',
      contentLength: gzip.byteLength,
    }),
    create: async () => true,
  }
  const proof = await verifySchoolLessonUpload({
    intent,
    storage,
    signal: new AbortController().signal,
    now: () => NOW,
  })
  expect(proof).toMatchObject({
    verifiedFormatVersion: 1,
    gzipSha256: sha(gzip),
    jsonSha256: sha(text),
    parts: [],
  })
  await expect(
    verifySchoolLessonUpload({
      intent: {
        ...intent,
        request: { ...intent.request, contentFingerprint: `v1:${'f'.repeat(64)}` },
      },
      storage,
      signal: new AbortController().signal,
      now: () => NOW,
    }),
  ).rejects.toThrow()
  await expect(
    verifySchoolLessonUpload({
      intent,
      storage: {
        ...storage,
        open: async () => ({
          body: new Blob([Uint8Array.from(gzipSync('{}'))]).stream(),
          contentType: 'application/gzip',
          contentLength: gzipSync('{}').byteLength,
        }),
      },
      signal: new AbortController().signal,
      now: () => NOW,
    }),
  ).rejects.toThrow()
})
