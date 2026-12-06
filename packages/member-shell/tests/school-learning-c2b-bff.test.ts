import { describe, expect, mock, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import { pintaLessonDeliveryKey } from '@sistemazero/core/learning'
import { lessonStudioProjectId } from '@sistemazero/core/studio/lesson-project-id'
import { studioPythonAnalysisBinding } from '@sistemazero/core/studio/python-language-authorization'
import { resolvePythonLearningLevel } from '@sistemazero/core/studio/python-learning'
import { StudioLessonRuntimeDecisionSchema } from '@sistemazero/core/studio/runtime-authorization'
import { studioRuntimeSubject } from '@sistemazero/core/studio/runtime-subject'
import { AuthorizeLessonRuntimeService } from '../../members/src/application/studio/authorize-lesson-runtime.service'
import { createStudioRuntimeHosts } from '../../members/src/domain/studio/runtime-hosts'
import { createStudioRuntimePolicy } from '../../members/src/domain/studio/runtime-policy'
import { authoringFixture } from '../../members/tests/fakes/studio-authoring-policy'

/**
 * C2b (Sistema Zero Escola): o BFF do tablet para o Python do Estúdio (a decisão do ambiente sem o
 * perfil, o aquecimento e a análise da linguagem), a entrega do desenho do Pinta pelo transporte
 * privado, a leitura do desenho entregue e (D3) a galeria pelo transporte dela. Borda, Members e armazenamento são
 * fakes rotulados; a decisão do ambiente sai do serviço real do Members.
 */
mock.module('server-only', () => ({}))
// Revisão do C2b: a leitura do desenho entregue nunca descomprime de forma síncrona no processo do
// Next.js. O espião conta as chamadas síncronas; o módulo do BFF só é importado depois dele.
const realZlib = { ...(await import('node:zlib')) }
const realGunzipSync = realZlib.gunzipSync
let syncGunzips = 0
mock.module('node:zlib', () => ({
  ...realZlib,
  gunzipSync: (...args: Parameters<typeof realGunzipSync>) => {
    syncGunzips++
    return realGunzipSync(...args)
  },
}))
const { createSchoolLearningRoutes } = await import('../src/routes/school-learning')
const { createSchoolPintaDelivery } = await import('../src/server/school-pinta-delivery')
const { schoolLessonObjectKey } = await import('../src/server/school-lesson-creation-files')
const { createSchoolPythonLanguageRoutes, schoolPythonLanguageOwner } = await import(
  '../src/routes/studio-python-language'
)

const PERFIL = '22222222-2222-4222-8222-222222222222'
const SESSAO = '33333333-3333-4333-8333-333333333333'
const OUTRA = '33333333-3333-4333-8333-000000000009'
const ESCOLA = '55555555-5555-4555-8555-555555555555'
const AULA = '88888888-8888-4888-8888-888888888888'
const BLOCO = '99999999-9999-4999-8999-999999999999'
const PARTE = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const claims = {
  profileId: PERFIL,
  sessionId: SESSAO,
  deviceId: '44444444-4444-4444-8444-444444444444',
  institutionId: ESCOLA,
  badgeId: '66666666-6666-4666-8666-666666666666',
  expiresAt: '2026-12-05T13:10:00.000Z',
}
const school = {
  purpose: 'school_learning_scope_v1' as const,
  profileId: PERFIL,
  institutionId: ESCOLA,
  sessionId: SESSAO,
}

type Upstream = { path: string; method?: string; body?: unknown }
function harness(
  options: {
    edge?: (call: Upstream) => { status: number; body: unknown }
    hmac?: (
      call: Upstream & { signal?: AbortSignal; timeoutMs?: number },
    ) => { status: number; body: unknown } | Promise<{ status: number; body: unknown }>
    objects?: Map<string, Uint8Array<ArrayBuffer>>
    /** Antes de abrir cada cópia (a prova do teto de leituras ao mesmo tempo). */
    beforeOpen?: (key: string) => Promise<void>
    timeout?: (ms: number) => AbortSignal
  } = {},
) {
  const edge: Upstream[] = [],
    hmac: Upstream[] = [],
    copies: [string, string][] = []
  const tablet = {
    readSession: async () => claims,
    gatewayFetch: async (path: string, opts: { method?: string; body?: unknown } = {}) => {
      const call = { path, method: opts.method, body: opts.body }
      edge.push(call)
      return (options.edge ?? (() => ({ status: 200, body: { ok: true } })))(call) as never
    },
  }
  const gateway = {
    gatewayFetchHmac: async (
      path: string,
      opts: { method?: string; body?: unknown; signal?: AbortSignal; timeoutMs?: number } = {},
    ) => {
      const call = { path, method: opts.method, body: opts.body }
      hmac.push(call)
      return (await (options.hmac ?? (() => ({ status: 500, body: null })))({
        ...call,
        ...(opts.signal ? { signal: opts.signal } : {}),
        ...(opts.timeoutMs !== undefined ? { timeoutMs: opts.timeoutMs } : {}),
      })) as never
    },
  }
  const delivery = createSchoolPintaDelivery({
    gateway,
    storage: {
      copy: async (source: string, destination: string) => {
        copies.push([source, destination])
      },
      sign: async (key: string) => `https://ugc.test/${key}?assinado=1`,
      signModel: async (key: string) => `https://privado.test/${key}?assinado=1`,
      open: async (key: string) => {
        await options.beforeOpen?.(key)
        const bytes = options.objects?.get(key)
        if (!bytes) return null
        return {
          body: new Response(bytes).body as ReadableStream<Uint8Array>,
          contentType: 'application/gzip',
          contentLength: bytes.byteLength,
        }
      },
    },
    ...(options.timeout ? { timeout: options.timeout } : {}),
  })
  const routes = createSchoolLearningRoutes({ tablet, delivery })
  function call(path: string, init: { method?: string; body?: unknown; session?: string } = {}) {
    const headers = new Headers({ 'content-type': 'application/json' })
    if (init.session !== '') headers.set('x-sz-session', init.session ?? SESSAO)
    const method = init.method ?? 'GET'
    const request = new Request(`http://kids.test/api/escola/membros/${path}`, {
      method,
      headers,
      ...(init.body === undefined ? {} : { body: JSON.stringify(init.body) }),
    })
    const ctx = { params: Promise.resolve({ path: path.split('/') }) }
    return method === 'GET'
      ? routes.schoolLearning.GET(request, ctx)
      : routes.schoolLearning.POST(request, ctx)
  }
  return { tablet, gateway, edge, hmac, copies, call }
}

async function runtimeFixture() {
  const f = await authoringFixture('python', 'classic')
  const policy = await createStudioRuntimePolicy(
    f.configuration,
    createStudioRuntimeHosts(f.configuration.catalog, [
      { runtime: f.project.runtime, origin: 'https://runtime.test' },
    ]),
  )
  const baselineId = 'b'.repeat(64)
  const service = new AuthorizeLessonRuntimeService(
    {
      execute: async () =>
        ({
          id: baselineId,
          bound: true,
          readOnly: false,
          configuration: {
            initialProject: f.project,
            pythonLevel: resolvePythonLearningLevel(2),
          },
        }) as never,
    },
    policy,
  )
  // O editor do tablet guarda o projeto pela sessão do crachá.
  const project = { ...f.project, id: lessonStudioProjectId(BLOCO, SESSAO) }
  const decide = (operation: 'analyze' | 'execute' = 'execute') =>
    service.execute(
      {
        userId: PERFIL,
        accountId: null,
        subjectKind: 'learner_profile',
        privileged: false,
        readOnly: false,
        audience: 'kids',
        school,
      } as never,
      { lessonId: AULA, blockId: BLOCO },
      {
        baselineId,
        operation,
        subject: studioRuntimeSubject(project),
        revision: 'a'.repeat(64),
      },
    )
  return { ...f, baselineId, project, decide }
}

describe('C2b: o ambiente Python do bloco no tablet', () => {
  test('a decisão do Members, conferida contra o crachá, chega à página só com a sessão', async () => {
    const r = await runtimeFixture()
    const decision = await r.decide()
    const h = harness({ edge: () => ({ status: 200, body: decision }) })
    const body = {
      baselineId: r.baselineId,
      operation: 'execute',
      subject: studioRuntimeSubject(r.project),
      revision: 'a'.repeat(64),
    }
    const response = await h.call(`lessons/${AULA}/blocks/${BLOCO}/studio-runtime`, {
      method: 'POST',
      body,
    })
    expect(response.status).toBe(200)
    const text = await response.text()
    // A página nunca recebe o perfil nem a escola.
    expect(text.includes(PERFIL) || text.includes(ESCOLA)).toBe(false)
    const view = StudioLessonRuntimeDecisionSchema.parse(JSON.parse(text))
    expect(view.actor).toEqual({
      userId: SESSAO,
      accountId: null,
      school: { purpose: 'school_tablet_session_v1', sessionId: SESSAO },
    })
    expect({ ...view, actor: decision.actor }).toEqual(decision)
    expect(h.edge).toEqual([
      { path: `/members/lessons/${AULA}/blocks/${BLOCO}/studio-runtime`, method: 'POST', body },
    ])
  })

  test('decisão de outro perfil, outra sessão, outra aula, conta ou projeto do perfil: 502', async () => {
    const r = await runtimeFixture()
    const decision = await r.decide()
    const OTHER = randomUUID()
    for (const forged of [
      {
        ...decision,
        actor: { userId: OTHER, accountId: null, school: { ...school, profileId: OTHER } },
      },
      { ...decision, actor: { ...decision.actor, school: { ...school, sessionId: OUTRA } } },
      { ...decision, actor: { ...decision.actor, school: { ...school, institutionId: OTHER } } },
      { ...decision, actor: { userId: PERFIL, accountId: PERFIL } },
      { ...decision, projectId: lessonStudioProjectId(BLOCO, PERFIL) },
      { ...decision, context: { ...decision.context, blockId: PARTE } },
      {
        ...decision,
        actor: {
          userId: SESSAO,
          accountId: null,
          school: { purpose: 'school_tablet_session_v1', sessionId: SESSAO },
        },
      },
      { error: 'não é decisão' },
    ]) {
      const h = harness({ edge: () => ({ status: 200, body: forged }) })
      const response = await h.call(`lessons/${AULA}/blocks/${BLOCO}/studio-runtime`, {
        method: 'POST',
        body: {
          baselineId: r.baselineId,
          operation: 'execute',
          subject: studioRuntimeSubject(r.project),
          revision: 'a'.repeat(64),
        },
      })
      expect(response.status).toBe(502)
    }
    // Pedido torto ou sem a prova da página: nada vai à borda.
    const h = harness()
    expect(
      (await h.call(`lessons/${AULA}/blocks/${BLOCO}/studio-runtime`, { method: 'POST', body: {} }))
        .status,
    ).toBe(400)
    expect(
      (
        await h.call(`lessons/${AULA}/blocks/${BLOCO}/studio-runtime`, {
          method: 'POST',
          body: {},
          session: '',
        })
      ).status,
    ).toBe(409)
    expect(h.edge).toEqual([])
  })

  test('o aquecimento dos objetivos vai à borda com a revisão, no método do Members', async () => {
    const h = harness({ edge: () => ({ status: 202, body: { warming: true } }) })
    const revision = randomUUID()
    const response = await h.call(`lessons/${AULA}/sections/${PARTE}/project-check/warm`, {
      method: 'POST',
      body: { revision },
    })
    expect([response.status, await response.json()]).toEqual([202, { warming: true }])
    expect(h.edge).toEqual([
      {
        path: `/members/lessons/${AULA}/sections/${PARTE}/project-check/warm`,
        method: 'POST',
        body: { revision },
      },
    ])
  })
})

describe('C2b: a entrega do desenho do Pinta pelo transporte privado', () => {
  const requestId = randomUUID(),
    generation = randomUUID(),
    input = { requestId, revision: 'r'.repeat(32), sourceRevision: 3, message: 'Olha!' },
    identity = {
      kind: 'learner_profile' as const,
      profileId: PERFIL,
      creatorAccountSnapshotId: null,
      provenance: {
        kind: 'institution' as const,
        institutionId: ESCOLA,
        registrationId: randomUUID(),
      },
    },
    generationCreatedAt = '2026-12-05T12:00:00.123456Z',
    destination = pintaLessonDeliveryKey(PERFIL, BLOCO, requestId, generation),
    snapshot = {
      kind: 'pinta-lesson-delivery',
      version: 1,
      requestId,
      copyGeneration: generation,
      blockRevision: input.revision,
      source: { itemId: BLOCO, revision: 3, formatVersion: 8, storageKey: destination },
    },
    source = schoolLessonObjectKey({
      identity,
      generationCreatedAt,
      tool: 'lesson-pinta',
      blockId: BLOCO,
      revision: 3,
    }),
    plan = (extra: Record<string, unknown> = {}) => ({
      completed: false,
      copyGeneration: generation,
      snapshot,
      copies: [{ source, destination }],
      source: { identity, generationCreatedAt },
      ...extra,
    })
  const path = `lessons/${AULA}/blocks/${BLOCO}/pinta-document-delivery`
  const base = `/members/internal/school-student/lesson-deliveries/pinta/${AULA}/${BLOCO}`

  test('prepara, copia só do endereço derivado da fonte do crachá e confirma', async () => {
    const h = harness({
      hmac: (call) =>
        call.path.endsWith('/prepare')
          ? { status: 200, body: plan() }
          : { status: 200, body: { submittedAt: '2026-12-05T13:00:00.000Z' } },
    })
    const response = await h.call(path, { method: 'POST', body: input })
    expect([response.status, await response.json()]).toEqual([
      200,
      { submittedAt: '2026-12-05T13:00:00.000Z' },
    ])
    const actor = {
      kind: 'school_student',
      school: {
        purpose: 'school_learning_scope_v1',
        profileId: PERFIL,
        sessionId: SESSAO,
        institutionId: ESCOLA,
      },
      sessionExpiresAt: claims.expiresAt,
    }
    expect(h.hmac).toEqual([
      { path: `${base}/prepare`, method: 'POST', body: { actor, input } },
      {
        path: `${base}/commit`,
        method: 'POST',
        body: {
          actor,
          input,
          copyGeneration: generation,
          source: { storageKey: destination, url: `https://ugc.test/${destination}?assinado=1` },
        },
      },
    ])
    expect(h.copies).toEqual([[source, destination]])
    // Nada passa pela borda do JWT nem pela galeria.
    expect(h.edge).toEqual([])
  })

  test('plano com fonte, destino, revisão ou perfil que não batem: nada é copiado nem confirmado', async () => {
    const other = randomUUID()
    for (const forged of [
      plan({ copies: [{ source: source.replace('/3.json.gz', '/2.json.gz'), destination }] }),
      plan({ copies: [{ source: source.replaceAll(PERFIL, other), destination }] }),
      plan({ copies: [{ source, destination: destination.replace(PERFIL, other) }] }),
      plan({
        copies: [
          { source, destination },
          { source, destination },
        ],
      }),
      plan({ snapshot: { ...snapshot, requestId: randomUUID() } }),
      plan({ source: { identity: { ...identity, profileId: other }, generationCreatedAt } }),
      plan({ source: { identity, generationCreatedAt: '2026-12-05T12:00:01.123456Z' } }),
    ]) {
      const h = harness({ hmac: () => ({ status: 200, body: forged }) })
      const response = await h.call(path, { method: 'POST', body: input })
      expect([response.status, (await response.json()).error.code]).toEqual([
        503,
        'PINTA_DELIVERY_FAILED',
      ])
      expect(h.copies).toEqual([])
      expect(h.hmac.length).toBe(1)
    }
  })

  test('recibo já gravado, recusa do Members, corpo torto e sem a prova da página', async () => {
    const done = harness({
      hmac: () => ({ status: 200, body: { completed: true, result: { submittedAt: 'x' } } }),
    })
    expect(await (await done.call(path, { method: 'POST', body: input })).json()).toEqual({
      submittedAt: 'x',
    })
    expect(done.copies).toEqual([])
    for (const [status, code, expected] of [
      [409, 'LEARNING_CONFLICT', 409],
      [403, 'SCHOOL_SEAT_REQUIRED', 403],
      [400, 'VALIDATION_ERROR', 400],
      [403, 'FORBIDDEN', 502],
      [401, 'UNAUTHORIZED', 502],
    ] as const) {
      const h = harness({
        hmac: () => ({ status, body: { error: { code, message: 'Frase.', stack: 'x' } } }),
      })
      const response = await h.call(path, { method: 'POST', body: input })
      expect(response.status).toBe(expected)
      const json = await response.json()
      expect(JSON.stringify(json).includes('stack')).toBe(false)
    }
    const h = harness()
    expect(
      (await h.call(path, { method: 'POST', body: { ...input, sourceRevision: 0 } })).status,
    ).toBe(400)
    expect((await h.call(path, { method: 'POST', body: input, session: OUTRA })).status).toBe(409)
    expect(h.hmac).toEqual([])
  })

  test('D3: a galeria da aula vai ao transporte privado da galeria (os trabalhos desta aula), nunca à borda do player', async () => {
    const delivered: unknown[] = []
    const edge: unknown[] = []
    const build = (withGallery: boolean) =>
      createSchoolLearningRoutes({
        tablet: {
          readSession: async () => claims,
          gatewayFetch: async (path: string) => {
            edge.push(path)
            return { status: 500, body: null } as never
          },
        },
        ...(withGallery
          ? {
              gallery: {
                deliver: async (
                  _req: Request,
                  session: typeof claims,
                  lessonId: string,
                  blockId: string,
                ) => {
                  delivered.push({ profileId: session.profileId, lessonId, blockId })
                  return Response.json({ submittedAt: '2026-12-06T10:00:00.000Z' })
                },
              },
            }
          : {}),
      })
    const path = `lessons/${AULA.toUpperCase()}/blocks/${BLOCO}/gallery-delivery`
    const post = (routes: ReturnType<typeof build>, session: string) =>
      routes.schoolLearning.POST(
        new Request(`http://kids.test/api/escola/membros/${path}`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-sz-session': session },
          body: JSON.stringify({
            requestId,
            revision: 'r',
            items: [{ itemId: BLOCO, revision: 1 }],
          }),
        }),
        { params: Promise.resolve({ path: path.split('/') }) },
      )
    const response = await post(build(true), SESSAO)
    expect(response.status).toBe(200)
    expect(delivered).toEqual([{ profileId: PERFIL, lessonId: AULA, blockId: BLOCO }])
    // A página de outro aluno não entrega pelo crachá de agora.
    expect((await post(build(true), OUTRA)).status).toBe(409)
    // Sem o transporte da galeria montado, recusa sem ir à borda do player.
    const without = await post(build(false), SESSAO)
    expect([without.status, (await without.json()).error.code]).toEqual([
      503,
      'GALLERY_DELIVERY_FAILED',
    ])
    expect(delivered).toHaveLength(1)
    expect(edge).toEqual([])
  })

  test('a leitura do desenho entregue volta como o desenho; a cópia de outro perfil recusa', async () => {
    const { automapFixture } = await import('../../pinta/src/testing/automapFixture')
    const { prepareMapRegions } = await import('../../pinta/src/tiles/regionMap')
    const { writePintaLessonDocument } = await import('@sistemazero/pinta/assets/lesson')
    const { map, sheet, book } = await automapFixture(),
      region = prepareMapRegions(map)
    if (!region.ok) throw Error(region.reason)
    const file = await writePintaLessonDocument(
      { ...region.map, schema: 9 as const, automapping: book },
      [sheet],
    )
    if (!file.ok) throw Error(file.reason)
    const objects = new Map([[destination, new Uint8Array(gzipSync(file.json))]])
    const expected = JSON.parse(file.json)
    const own = harness({ edge: () => ({ status: 200, body: { asset: snapshot } }), objects })
    const read = await own.call(`lessons/${AULA}/blocks/${BLOCO}/pinta-submission`)
    expect(read.status).toBe(200)
    expect(await read.json()).toEqual({ asset: expected })
    // As vagas de arte: a vaga entregue vira o desenho; a outra fica como veio.
    const art = harness({
      edge: () => ({
        status: 200,
        body: {
          slots: [
            { name: 'nave', mode: 'sprite', replaces: null, asset: snapshot },
            { name: 'fundo', mode: 'background', replaces: null, asset: null },
          ],
        },
      }),
      objects,
    })
    const slots = await (await art.call(`lessons/${AULA}/blocks/${PARTE}/art-slots`)).json()
    expect(slots.slots).toEqual([
      { name: 'nave', mode: 'sprite', replaces: null, asset: expected },
      { name: 'fundo', mode: 'background', replaces: null, asset: null },
    ])
    // A cópia de outro perfil, a que não está guardada e a do modelo da professora: 502.
    const otherKey = pintaLessonDeliveryKey(randomUUID(), BLOCO, requestId, generation)
    for (const [route, body] of [
      [
        'pinta-submission',
        { asset: { ...snapshot, source: { ...snapshot.source, storageKey: otherKey } } },
      ],
      ['pinta-carryover', { asset: { ...snapshot, requestId: randomUUID() } }],
      ['pinta-model', { model: snapshot }],
    ] as const) {
      const h = harness({ edge: () => ({ status: 200, body }), objects })
      expect((await h.call(`lessons/${AULA}/blocks/${BLOCO}/${route}`)).status).toBe(502)
    }
  })
  test('revisão do C2b: uma cópia que não abre deixa só a vaga dela vazia; as outras chegam, sem descompressão síncrona', async () => {
    const { automapFixture } = await import('../../pinta/src/testing/automapFixture')
    const { prepareMapRegions } = await import('../../pinta/src/tiles/regionMap')
    const { writePintaLessonDocument } = await import('@sistemazero/pinta/assets/lesson')
    const { map, sheet, book } = await automapFixture(),
      region = prepareMapRegions(map)
    if (!region.ok) throw Error(region.reason)
    const file = await writePintaLessonDocument(
      { ...region.map, schema: 9 as const, automapping: book },
      [sheet],
    )
    if (!file.ok) throw Error(file.reason)
    const copy = (blockId: string) => {
      const request = randomUUID(),
        generation = randomUUID(),
        storageKey = pintaLessonDeliveryKey(PERFIL, blockId, request, generation)
      return {
        kind: 'pinta-lesson-delivery',
        version: 1,
        requestId: request,
        copyGeneration: generation,
        blockRevision: 'r'.repeat(32),
        source: { itemId: blockId, revision: 1, formatVersion: 8, storageKey },
      }
    }
    const good = copy(randomUUID()),
      missing = copy(randomUUID()),
      broken = copy(randomUUID())
    const objects = new Map([
      [good.source.storageKey, new Uint8Array(gzipSync(file.json))],
      [broken.source.storageKey, new Uint8Array(gzipSync('{"format":"pinta-lesson"'))],
    ])
    const slots = [
      { name: 'nave', mode: 'sprite', replaces: null, asset: good },
      { name: 'fundo', mode: 'background', replaces: null, asset: missing },
      { name: 'chao', mode: 'sprite', replaces: null, asset: broken },
      { name: 'ceu', mode: 'background', replaces: null, asset: null },
    ]
    syncGunzips = 0
    const h = harness({ edge: () => ({ status: 200, body: { slots } }), objects })
    const response = await h.call(`lessons/${AULA}/blocks/${PARTE}/art-slots`)
    expect(response.status).toBe(200)
    expect((await response.json()).slots).toEqual([
      { name: 'nave', mode: 'sprite', replaces: null, asset: JSON.parse(file.json) },
      { name: 'fundo', mode: 'background', replaces: null, asset: null, unavailable: true },
      { name: 'chao', mode: 'sprite', replaces: null, asset: null, unavailable: true },
      { name: 'ceu', mode: 'background', replaces: null, asset: null },
    ])
    expect(syncGunzips).toBe(0)
    // A cópia de outro perfil numa vaga é defeito da origem: a leitura inteira recusa.
    const foreign = {
      ...good,
      source: {
        ...good.source,
        storageKey: pintaLessonDeliveryKey(
          randomUUID(),
          good.source.itemId,
          good.requestId,
          good.copyGeneration,
        ),
      },
    }
    const refused = harness({
      edge: () => ({
        status: 200,
        body: {
          slots: [slots[0], { name: 'outro', mode: 'sprite', replaces: null, asset: foreign }],
        },
      }),
      objects,
    })
    expect((await refused.call(`lessons/${AULA}/blocks/${PARTE}/art-slots`)).status).toBe(502)
  })

  test('revisão do C2b: no máximo duas cópias abertas ao mesmo tempo, também entre leituras', async () => {
    const bytes = new Uint8Array(gzipSync('{}'))
    const objects = new Map<string, Uint8Array<ArrayBuffer>>()
    const slotsFor = (count: number) =>
      Array.from({ length: count }, (_, index) => {
        const request = randomUUID(),
          generation = randomUUID(),
          itemId = randomUUID(),
          storageKey = pintaLessonDeliveryKey(PERFIL, itemId, request, generation)
        objects.set(storageKey, bytes)
        return {
          name: `vaga-${index}`,
          mode: 'sprite',
          replaces: null,
          asset: {
            kind: 'pinta-lesson-delivery',
            version: 1,
            requestId: request,
            copyGeneration: generation,
            blockRevision: 'r'.repeat(32),
            source: { itemId, revision: 1, formatVersion: 8, storageKey },
          },
        }
      })
    let open = 0,
      most = 0
    const first = slotsFor(5),
      second = slotsFor(3)
    const h = harness({
      edge: (call) => ({
        status: 200,
        body: { slots: call.path.includes(PARTE) ? first : second },
      }),
      objects,
      beforeOpen: async () => {
        open++
        most = Math.max(most, open)
        await new Promise((resolve) => setTimeout(resolve, 15))
        open--
      },
    })
    const responses = await Promise.all([
      h.call(`lessons/${AULA}/blocks/${PARTE}/art-slots`),
      h.call(`lessons/${AULA}/blocks/${BLOCO}/art-slots`),
    ])
    expect(responses.map((response) => response.status)).toEqual([200, 200])
    // As vagas leem em paralelo, mas o teto do processo é de duas cópias por vez.
    expect(most).toBe(2)
  })

  test('revisão do C2b: o confirmar tem o prazo próprio, contado do começo dele', async () => {
    const timers: { ms: number; controller: AbortController; after: number }[] = []
    const h = harness({
      timeout: (ms) => {
        const controller = new AbortController()
        timers.push({ ms, controller, after: h.copies.length })
        return controller.signal
      },
      hmac: (call) => {
        if (call.path.endsWith('/prepare')) return { status: 200, body: plan() }
        // O prazo da preparação e da cópia acaba enquanto o Members confirma: o confirmar segue.
        timers[0]?.controller.abort()
        return { status: 200, body: { submittedAt: '2026-12-05T13:00:00.000Z' } }
      },
    })
    const response = await h.call(path, { method: 'POST', body: input })
    expect([response.status, await response.json()]).toEqual([
      200,
      { submittedAt: '2026-12-05T13:00:00.000Z' },
    ])
    // Um prazo para preparar e copiar, outro criado depois da cópia, ao menos o da borda (55 s).
    expect(timers.map((timer) => [timer.ms >= 55_000, timer.after])).toEqual([
      [false, 0],
      [true, 1],
    ])
  })

  test('revisão do C2b: o tempo esgotado depois de enviar o confirmar pede a releitura do recibo', async () => {
    const commit = async (
      answer: (
        call: Upstream & { signal?: AbortSignal; timeoutMs?: number },
        timers: AbortController[],
      ) => unknown,
    ) => {
      const timers: AbortController[] = []
      let timeoutMs: number | undefined
      const h = harness({
        timeout: () => {
          const controller = new AbortController()
          timers.push(controller)
          return controller.signal
        },
        hmac: async (call) => {
          if (call.path.endsWith('/prepare')) return { status: 200, body: plan() }
          timeoutMs = call.timeoutMs
          return (await answer(call, timers)) as never
        },
      })
      const response = await h.call(path, { method: 'POST', body: input })
      return { response, body: await response.json(), timers, timeoutMs }
    }
    // O prazo do confirmar acaba sem resposta do Members.
    const hung = await commit(
      (call, timers) =>
        new Promise((resolve) => {
          call.signal?.addEventListener('abort', () =>
            resolve({ status: 503, body: { error: { code: 'SERVICE_UNAVAILABLE' } } }),
          )
          // O prazo do confirmar (o segundo, criado depois da cópia) acaba agora.
          timers[1]?.abort()
        }),
    )
    expect([hung.response.status, hung.body.error.code]).toEqual([503, 'PINTA_DELIVERY_UNCERTAIN'])
    expect(hung.response.headers.get('retry-after')).toBe('1')
    expect((hung.timeoutMs ?? 0) >= 55_000).toBe(true)
    // A borda desistiu (504) ou o Members ficou indisponível: o recibo pode existir.
    for (const status of [504, 502, 503]) {
      const result = await commit(() => ({
        status,
        body: { error: { code: 'SERVICE_UNAVAILABLE' } },
      }))
      expect([result.response.status, result.body.error.code]).toEqual([
        503,
        'PINTA_DELIVERY_UNCERTAIN',
      ])
    }
    // A recusa do Members segue definitiva.
    const refused = await commit(() => ({
      status: 409,
      body: { error: { code: 'LEARNING_CONFLICT', message: 'Mudou.' } },
    }))
    expect([refused.response.status, refused.body.error.code]).toEqual([409, 'LEARNING_CONFLICT'])
  })
})

describe('C2b: o modelo da professora no bloco do Pinta (achado do C2)', () => {
  test('vai com o endereço assinado do modelo; modelo torto não sai', async () => {
    const sha = 'e'.repeat(64)
    const model = {
      kind: 'pinta-lesson-model',
      version: 1,
      formatVersion: 8,
      sha256: sha,
      bytes: 512,
      root: { id: 'modelo', name: 'Modelo da professora', kind: 'pixel-sprite' },
      contentFingerprint: `v1:${'f'.repeat(64)}`,
      storageRef: `r2priv:admin/pinta-lesson-models/${sha}.pinta-lesson.gz`,
    }
    const h = harness({ edge: () => ({ status: 200, body: { model } }) })
    const response = await h.call(`lessons/${AULA}/blocks/${BLOCO}/pinta-model`)
    expect([response.status, await response.json()]).toEqual([
      200,
      {
        model,
        downloadUrl: `https://privado.test/admin/pinta-lesson-models/${sha}.pinta-lesson.gz?assinado=1`,
      },
    ])
    const torto = harness({
      edge: () => ({ status: 200, body: { model: { ...model, sha256: 'x' } } }),
    })
    expect((await torto.call(`lessons/${AULA}/blocks/${BLOCO}/pinta-model`)).status).toBe(502)
  })
})

describe('C2b: a análise da linguagem Python da aula no tablet', () => {
  const env = {
    NODE_ENV: 'test' as const,
    STUDIO_PYTHON_LANGUAGE_URL: 'https://analysis.internal',
    STUDIO_PYTHON_LANGUAGE_TOKEN: 'private-token-for-language-service-only',
  }
  async function language(decide: (authorization: unknown) => Promise<unknown>) {
    const asked: unknown[] = [],
      container: { url: string; init?: RequestInit }[] = []
    const routes = createSchoolPythonLanguageRoutes({
      tablet: {
        readSession: async () => claims,
        gatewayFetch: async (path: string, opts: { body?: unknown } = {}) => {
          asked.push({ path, body: opts.body })
          return { status: 200, body: await decide(opts.body) } as never
        },
      },
      environment: () => env,
      request: async (url: RequestInfo | URL, init?: RequestInit) => {
        container.push({ url: String(url), init })
        return Response.json({ version: 1, sessionId: 'a'.repeat(32), projectId: 'x' })
      },
    })
    return { routes, asked, container }
  }
  const post = (body: unknown, session: string | null = SESSAO) =>
    new Request('https://kids.test/api/escola/python-language', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(session ? { 'x-sz-session': session } : {}),
      },
      body: JSON.stringify(body),
    })

  test('a análise da aula: decisão conferida contra o crachá e contêiner na chave da sessão', async () => {
    const r = await runtimeFixture()
    const authorization = {
      operation: 'analyze',
      revision: 'a'.repeat(64),
      subject: studioRuntimeSubject(r.project),
      context: { kind: 'lesson', lessonId: AULA, blockId: BLOCO, baselineId: r.baselineId },
    }
    const l = await language(() => r.decide('analyze'))
    const response = await l.routes.schoolPythonLanguage.POST(post({ authorization }))
    expect(response.status).toBe(200)
    const text = await response.text()
    expect(text.includes(env.STUDIO_PYTHON_LANGUAGE_TOKEN)).toBe(false)
    expect(l.asked).toEqual([{ path: '/members/studio/python-analysis', body: authorization }])
    const owner = schoolPythonLanguageOwner(claims)
    expect(l.container[0]?.url).toBe(
      `${env.STUDIO_PYTHON_LANGUAGE_URL}/v1/python-language/${owner}/open`,
    )
    expect(new Headers(l.container[0]?.init?.headers).get('x-studio-python-binding')).toBe(
      await studioPythonAnalysisBinding(owner, authorization as never),
    )
  })

  test('sem a prova da página, outro contexto ou decisão de outro crachá: não analisa', async () => {
    const r = await runtimeFixture()
    const authorization = {
      operation: 'analyze',
      revision: 'a'.repeat(64),
      subject: studioRuntimeSubject(r.project),
      context: { kind: 'lesson', lessonId: AULA, blockId: BLOCO, baselineId: r.baselineId },
    }
    const ok = await language(() => r.decide('analyze'))
    expect((await ok.routes.schoolPythonLanguage.POST(post({ authorization }, null))).status).toBe(
      409,
    )
    expect((await ok.routes.schoolPythonLanguage.POST(post({ authorization }, OUTRA))).status).toBe(
      409,
    )
    const authoring = {
      ...authorization,
      context: {
        kind: 'authoring',
        purpose: 'authoring',
        lessonId: AULA,
        draftRevision: randomUUID(),
        blockId: null,
      },
    }
    expect(
      (await ok.routes.schoolPythonLanguage.POST(post({ authorization: authoring }))).status,
    ).toBe(403)
    expect([ok.asked, ok.container]).toEqual([[], []])
    // A decisão que não é do crachá de agora (outra sessão) não liga o contêiner.
    const forged = await language(async () => {
      const decision = await r.decide('analyze')
      return { ...decision, actor: { ...decision.actor, school: { ...school, sessionId: OUTRA } } }
    })
    const refused = await forged.routes.schoolPythonLanguage.POST(post({ authorization }))
    expect(refused.status).toBe(503)
    expect(forged.container).toEqual([])
  })
})
