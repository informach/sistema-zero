import { afterEach, beforeAll, describe, expect, mock, spyOn, test } from 'bun:test'
import { createHash } from 'node:crypto'
import type { CreatorCapability } from '@sistemazero/core/creator-tools'
import { STUDIO_PRO_TEMPLATE_IDS, type StudioProPublication } from '@sistemazero/core/studio'
import { createBlankProjectSnapshot } from '@sistemazero/studio/blank-project'
import { learnerToolsFixture } from './fixtures/learner-tools'

mock.module('server-only', () => ({}))
process.env.JWT_HS256_SECRET ??= 'publication-test-secret-with-32-characters'
const env = await import('../src/lib/env')
const storage = await import('../src/server/r2')
const optimizer = await import('../src/server/image-optimizer')
const { createStudioRoutes } = await import('../src/routes/studio')
const { StudioPublicationError, studioPublicProject } = await import(
  '../src/server/studio-publication'
)
const originalFetch = globalThis.fetch
afterEach(() => {
  mock.restore()
  globalThis.fetch = originalFetch
})

test('a projeção de publicação recusa o marcador regional antes de retirar dados autorais', () => {
  const project = createBlankProjectSnapshot('publication-region', 'Vila')
  const marker = {
    regional: { dataVersion: 5 as const, sourceId: 'world', sha256: 'f'.repeat(64) },
  }
  const asset = {
    id: 'cover',
    kind: 'image' as const,
    source: 'upload' as const,
    name: 'Vila',
    dataUrl: 'data:image/png;base64,YQ==',
    ...marker,
  }
  expect(() => studioPublicProject({ ...project, assets: [asset] })).toThrow(
    'O original foi preservado',
  )
})

function fixture(
  options: {
    muralPedidos?: import('../src/server/mural-pedido-gate').MuralPedidoGate
    withArt?: boolean
    compiled?: boolean
    entitled?: boolean
    level?: string
    capabilities?: CreatorCapability[]
    missingTools?: boolean
    role?: string
    journeyStatus?: number
    templateId?: string
    hubFirstFailure?: boolean
    hubRejection?: { status: number; body: unknown }
    publicOrigin?: string
  } = {},
) {
  spyOn(optimizer, 'optimizeImage').mockImplementation(async () => ({
    buffer: Buffer.from('cover'),
    contentType: 'image/webp',
    extension: 'webp',
    width: 1,
    height: 1,
    sizeBytes: 5,
  }))
  spyOn(storage, 'r2CreateObject').mockImplementation(async (input) => ({
    key: input.key,
    url: `https://images.test/${input.key}`,
  }))
  spyOn(env, 'getEnv').mockReturnValue({
    ...env.getEnv(),
    STUDIO_PRO_RUNTIME_URL: 'https://runtime.test',
    STUDIO_PRO_RUNTIME_TOKEN: 'runtime-secret-fixture',
    R2_PUBLIC_URL: 'https://images.test',
    APP_PUBLIC_URL: options.publicOrigin,
  })
  const objects = new Map<string, Uint8Array>()
  spyOn(storage, 'r2PutObjectPrivate').mockImplementation(async (input) => {
    objects.set(input.key, new Uint8Array(input.body))
  })
  spyOn(storage, 'r2CreateObjectPrivate').mockImplementation(async (input) => {
    if (objects.has(input.key)) return false
    objects.set(input.key, new Uint8Array(input.body))
    return true
  })
  spyOn(storage, 'r2HeadObjectPrivate').mockImplementation(async (key) =>
    objects.has(key)
      ? { contentType: 'application/json', contentLength: objects.get(key)!.length, etag: 'test' }
      : null,
  )
  spyOn(storage, 'r2GetObjectPrivate').mockImplementation(async (key) => {
    const bytes = objects.get(key)
    if (!bytes) throw new Error('Missing object')
    return {
      body: new Blob([new Uint8Array(bytes)]).stream(),
      contentType: 'application/json',
      contentLength: bytes.length,
    }
  })
  const project = {
    ...createBlankProjectSnapshot('publication-fixture', 'Ilha'),
    ...(options.withArt
      ? {
          assets: [
            {
              id: 'nave',
              name: 'nave',
              kind: 'image',
              source: 'upload',
              width: 20,
              height: 40,
              dataUrl: 'data:image/png;base64,YXJ0ZQ==',
            },
          ],
        }
      : {}),
    kind: 'pro',
    mode: 'code',
    tree: { 'index.html': { kind: 'file', content: '<main>Olá</main>' } },
    proMeta: {
      templateId: options.templateId ?? 'canvas-survival',
      devScript: 'dev',
      assistance: { version: 1, briefing: 'private learner decision' },
      publication: { playId: crypto.randomUUID() },
      origin: { projectId: 'private-original', revision: 1 },
    },
  }
  const owner = crypto.randomUUID(),
    requestId = crypto.randomUUID()
  let viewer = owner
  let state: StudioProPublication | null = null,
    source = '',
    visible = true,
    builds = 0,
    hubCalls = 0
  const artifact = {
    id: 'a'.repeat(64),
    url: `https://runtime.test/v1/artifacts/${'a'.repeat(64)}/index.html`,
    sha256: 'b'.repeat(64),
    expiresAt: Date.now() + 60_000,
  }
  const validation = { profileVersion: 1 as const, runtimeFingerprint: '1'.repeat(64) }
  const parentOrigins: string[] = []
  const fetcher = mock(async (url: RequestInfo | URL, init?: RequestInit) => {
    const input = JSON.parse(String(init?.body))
    if (typeof input.parentOrigin === 'string') parentOrigins.push(input.parentOrigin)
    if (String(url).endsWith('/v1/build')) {
      builds++
      expect(input.validate).toBe(true)
      if (options.compiled === false)
        return Response.json({ ok: false, message: 'Erro no jogo' }, { status: 422 })
      return Response.json({
        ok: true,
        artifact,
        validation,
        evidence: ['types', 'build', 'playtest', 'capture'].map((kind) => ({
          kind,
          status: 'passed',
          detail: 'Verified fixture',
          ...(kind === 'capture'
            ? { artifactUrl: new URL('__studio-proof.png', artifact.url).href }
            : {}),
        })),
      })
    }
    expect(String(url)).toEndWith('/v1/publications')
    if (input.operation === 'cover') return Response.json({ png: 'iVBORw0KGgo=' })
    if (input.operation === 'lookup')
      return Response.json(state && input.requestId === requestId ? state : null)
    if (input.operation === 'get') return Response.json(state)
    if (input.operation === 'resolve')
      return Response.json(state ? { source, publication: state } : null)
    if (input.operation === 'promote') {
      source = input.source
      state = {
        playId: input.playId,
        version: 1,
        activeRevision: 'c'.repeat(64),
        disabled: false,
        revisions: [
          {
            id: 'c'.repeat(64),
            sourceHash: createHash('sha256').update(source).digest('hex'),
            artifactHash: artifact.sha256,
            createdAt: Date.now(),
            validation,
          },
        ],
      }
      return Response.json(state)
    }
    throw new Error(`Unexpected command ${input.operation}`)
  })
  globalThis.fetch = Object.assign(fetcher, { preconnect: originalFetch.preconnect })
  const reservationId = crypto.randomUUID(),
    reservedPlayId = crypto.randomUUID()
  let publishedThread: { id: string; playId: string; status: string } | null = null
  const prepare = async (input: { snapshotHash: string }) => ({
    status: 200,
    body: publishedThread
      ? { state: 'finalized', thread: publishedThread, deduped: true }
      : {
          state: 'reserved',
          reservationId,
          playId: reservedPlayId,
          snapshotHash: input.snapshotHash,
        },
  })
  const createThread = async (input: { playId: string }) => {
    hubCalls++
    expect(state?.playId).toBe(input.playId)
    if (options.hubRejection) return options.hubRejection
    publishedThread = { id: crypto.randomUUID(), playId: input.playId, status: 'visible' }
    return hubCalls === 1 && options.hubFirstFailure
      ? { status: 503, body: null }
      : {
          status: 200,
          body: {
            thread: {
              id: crypto.randomUUID(),
              playId: input.playId,
              status: 'visible',
              coverImageUrl: null,
            },
            deduped: hubCalls > 1,
          },
        }
  }
  const routes = createStudioRoutes({
    muralPedidos: options.muralPedidos,
    media: {
      requireUploadSession: async () => ({
        id: viewer,
        role: options.role ?? 'student',
        activeProfile: { accountId: owner },
      }),
    },
    members: {
      getOwnStudioSubmission: async () => ({ status: 200, body: { project } }),
      getShowcasePayload: async () => ({
        status: 200,
        body: { eligible: true, defaultCoverUrl: null },
      }),
      getGamification: async () => ({
        status: options.journeyStatus ?? 200,
        body: {
          level: { slug: options.level ?? 'god' },
          ...(options.missingTools
            ? {}
            : { tools: learnerToolsFixture(options.capabilities ?? ['studio', 'pro']) }),
        },
      }),
      checkStudioAccess: async () => ({
        status: 200,
        body: { access: { 'estudio-completo': options.entitled !== false } },
      }),
    },
    hub: {
      prepareShowcaseThreadStudio: prepare,
      prepareShowcaseThreadStudioStandalone: prepare,
      createShowcaseThreadStudioStandalone: createThread,
      createShowcaseThreadStudio: createThread,
      resolveStudioPlay: async () => ({ status: 200, body: { visible, authorDisplayName: 'Ana' } }),
    },
  } as never)
  async function publish(lesson = false, familyRequest = false) {
    const form = new FormData()
    if (familyRequest) form.set('familyRequest', '1')
    form.set('title', 'Ilha')
    form.set('description', 'Minha ilha')
    form.set('clientIdempotencyKey', requestId)
    form.set('project', new File([JSON.stringify(project)], 'project.json'))
    if (lesson) {
      form.set('lessonId', crypto.randomUUID())
      form.set('blockId', crypto.randomUUID())
    }
    const request = new Request('https://kids.test/api/studio/publish-standalone', {
      method: 'POST',
      body: form,
    })
    request.headers.set('Content-Length', String((await request.clone().arrayBuffer()).byteLength))
    return lesson
      ? routes.studioPublish.POST(request)
      : routes.studioPublishStandalone.POST(request)
  }
  return {
    routes,
    changeViewer: () => {
      viewer = crypto.randomUUID()
    },
    publish,
    builds: () => builds,
    hubCalls: () => hubCalls,
    objects,
    parentOrigins,
    state: () => state,
    hide: () => {
      visible = false
    },
  }
}

test('aula exige o pedido do próprio bloco e o botão de pedir nunca publica', async () => {
  const pedidos: string[] = []
  let aprovado = false
  const f = fixture({
    muralPedidos: {
      exigePedido: async () => true,
      pedidoAprovado: async () => (aprovado ? crypto.randomUUID() : null),
      pedir: async (id) => {
        pedidos.push(id)
      },
      publicado: async () => {},
    },
  })
  const negado = await f.publish(true)
  expect(negado.status).toBe(403)
  expect((await negado.json()).error.code).toBe('MURAL_PEDIDO_DA_ATIVIDADE')
  expect(pedidos).toHaveLength(0)
  aprovado = true
  expect(await (await f.publish(true, true)).json()).toEqual({ familyReview: 'requested' })
  expect(pedidos[0]).toMatch(/^sz_aula_[0-9a-f-]{36}_[0-9a-f-]{36}$/)
  expect(f.hubCalls()).toBe(0)
  expect(f.builds()).toBe(0)
  expect((await f.publish(true)).status).toBe(200)
})
for (const lesson of [false, true])
  test(`Pro ${lesson ? 'lesson' : 'free'} publication binds the public app origin behind an internal proxy`, async () => {
    const f = fixture({ publicOrigin: 'https://public-community.test/' })
    expect((await f.publish(lesson)).status).toBe(200)
    expect(f.parentOrigins.length).toBeGreaterThan(0)
    expect([...new Set(f.parentOrigins)]).toEqual(['https://public-community.test'])
  })

test('Pro publication validates before creating the Mural post and resolves a permanent revision for play/remix', async () => {
  const f = fixture()
  const response = await f.publish()
  expect(response.status).toBe(200)
  const body = await response.json()
  expect(body.playUrl).toBe(`/jogar/${body.publicationId}`)
  expect(f.builds()).toBe(1)
  const play = await f.routes.studioPlay.GET(
    new Request(`https://kids.test/api/studio/play/${body.publicationId}`),
    { params: Promise.resolve({ id: body.publicationId }) },
  )
  expect(play.status).toBe(200)
  expect(play.headers.get('X-Studio-Pro-Url')).toBe(
    `https://runtime.test/v1/published/${body.publicationId}/${'c'.repeat(64)}/index.html`,
  )
  const publicProject = await play.json()
  expect(publicProject).toMatchObject({
    kind: 'pro',
    tree: { 'index.html': { content: '<main>Olá</main>' } },
  })
  expect(publicProject.proMeta).toEqual({ templateId: 'canvas-survival', devScript: 'dev' })
  expect(JSON.stringify(publicProject)).not.toContain('private learner')
  f.hide()
  expect(
    (
      await f.routes.studioPlay.GET(new Request('https://kids.test/'), {
        params: Promise.resolve({ id: body.publicationId }),
      })
    ).status,
  ).toBe(404)
})

test('publication mutations reject browser-supplied ownership and oversized envelopes before runtime calls', async () => {
  const f = fixture()
  const request = (body: unknown) =>
    new Request('https://kids.test/api/studio/publication', {
      method: 'POST',
      body: JSON.stringify(body),
    })
  expect(
    (
      await f.routes.studioPublication.POST(
        request({ operation: 'get', playId: crypto.randomUUID(), owner: 'forged' }),
      )
    ).status,
  ).toBe(400)
  expect(
    (
      await f.routes.studioPublication.POST(
        request({
          operation: 'status',
          compare: true,
          context: {
            kind: 'free',
            projectId: 'meu-jogo',
            project: { content: 'x'.repeat(6 * 1024 * 1024 + 32768) },
          },
        }),
      )
    ).status,
  ).toBe(413)
  expect(f.builds()).toBe(0)
  expect(f.state()).toBeNull()
})

test('entitlement and failed validation prevent any post or playable pointer', async () => {
  for (const options of [{ entitled: false }, { compiled: false }]) {
    const f = fixture(options)
    expect((await f.publish()).status).toBe(options.compiled === false ? 422 : 403)
    expect([...f.objects.keys()].every((key) => key.startsWith('studio/publication-owners/'))).toBe(
      true,
    )
    expect(f.hubCalls()).toBe(0)
    expect(f.state()).toBeNull()
    mock.restore()
  }
})

test('a lost Hub response retries the same permanent publication without compiling again', async () => {
  const f = fixture({ hubFirstFailure: true })
  expect((await f.publish()).status).toBe(503)
  expect((await f.publish()).status).toBe(200)
  expect(f.builds()).toBe(1)
  expect([...f.objects.keys()].filter((key) => key.startsWith('studio/play/'))).toHaveLength(1)
  expect(
    [...f.objects.keys()].filter((key) => key.startsWith('studio/publication-owners/')),
  ).toHaveLength(1)
})

test('Pro publication enforces the band tools on the server before compiling or creating a post', async () => {
  for (const options of [
    { level: 'god', capabilities: [] as CreatorCapability[] },
    // O Pro sem o Estúdio por baixo não publica.
    { level: 'god', capabilities: ['pro'] as CreatorCapability[] },
    { level: 'god', capabilities: ['studio'] as CreatorCapability[] },
    { journeyStatus: 503 },
  ]) {
    const f = fixture(options)
    expect((await f.publish()).status).toBe(options.journeyStatus ? 503 : 403)
    expect(f.builds()).toBe(0)
    expect(f.hubCalls()).toBe(0)
    expect(f.objects.size).toBe(0)
    mock.restore()
  }
})

test('an eligible Pro lesson retains its course authorization before the free Studio Pro tier', async () => {
  const f = fixture({ level: 'noob', entitled: false })
  expect((await f.publish(true)).status).toBe(200)
  expect(f.builds()).toBe(1)
  expect(f.hubCalls()).toBe(1)
})

test.each(STUDIO_PRO_TEMPLATE_IDS)('%s publishes without a release flag', async (templateId) => {
  const f = fixture({ templateId })
  expect((await f.publish()).status).toBe(200)
  expect(f.builds()).toBe(1)
})

test('cleanup cannot acknowledge an intent while its authentication secret is missing', async () => {
  const f = fixture()
  spyOn(env, 'getEnv').mockReturnValue({ ...env.getEnv(), GATEWAY_HMAC_SECRET: undefined })
  const response = await f.routes.studioCleanup.POST(
    new Request('https://kids.test/api/studio/cleanup', {
      method: 'POST',
      body: JSON.stringify({ playId: crypto.randomUUID() }),
    }),
  )
  expect(response.status).toBe(503)
  expect(f.objects.size).toBe(0)
})

test('the runtime visibility callback requires its bearer, checks the Hub and never counts a play', async () => {
  const f = fixture()
  const request = (token: string) =>
    new Request('https://kids.test/api/internal/studio-play', {
      method: 'POST',
      headers: { Authorization: token },
      body: JSON.stringify({ playId: crypto.randomUUID() }),
    })
  expect((await f.routes.studioPublicationAuthorize.POST(request(''))).status).toBe(401)
  expect(
    await (
      await f.routes.studioPublicationAuthorize.POST(request('Bearer runtime-secret-fixture'))
    ).json(),
  ).toEqual({ visible: true, allowed: true, revision: null, expiresAt: null })
  f.hide()
  expect(
    await (
      await f.routes.studioPublicationAuthorize.POST(request('Bearer runtime-secret-fixture'))
    ).json(),
  ).toEqual({ visible: false, allowed: false, revision: null, expiresAt: null })
})

test('Pro publication follows the band tools even at Noob, while a team role cannot bypass missing tools', async () => {
  const lowRank = fixture({ level: 'noob', capabilities: ['studio', 'pro'] })
  expect((await lowRank.publish()).status).toBe(200)
  expect(lowRank.builds()).toBe(1)
  mock.restore()
  const unavailable = fixture({ role: 'staff', missingTools: true })
  const response = await unavailable.publish()
  expect(response.status).toBe(503)
  expect(await response.json()).toMatchObject({ error: { code: 'JOURNEY_UNAVAILABLE' } })
  expect(unavailable.builds()).toBe(0)
  expect(unavailable.hubCalls()).toBe(0)
})

test('a Hub schema rejection reaches the author as a sentence, keeping the code for diagnostics', async () => {
  // Elysia's validator message is a JSON report; it used to land verbatim on the child's screen.
  const raw = JSON.stringify({
    type: 'validation',
    on: 'body',
    property: '/coverImageUrl',
    message: "Expected string to match '^https://'",
  })
  for (const lesson of [false, true]) {
    const f = fixture({
      hubRejection: { status: 400, body: { error: { code: 'VALIDATION_ERROR', message: raw } } },
    })
    const response = await f.publish(lesson)
    expect(response.status).toBe(400)
    const body = await response.json()
    expect(body).toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Não deu para publicar no Mural agora. Tente de novo daqui a pouco.',
      },
    })
    expect(JSON.stringify(body)).not.toContain('coverImageUrl')
    mock.restore()
  }
  // A Hub domain refusal is already written for people and still reaches the author.
  const f = fixture({
    hubRejection: {
      status: 403,
      body: { error: { code: 'FORBIDDEN', message: 'Você ainda não tem o Estúdio Completo.' } },
    },
  })
  expect(await (await f.publish()).json()).toEqual({
    error: { code: 'FORBIDDEN', message: 'Você ainda não tem o Estúdio Completo.' },
  })
})

describe('fala gravada pela criança (proteção do menor, 07/12/2026)', () => {
  const REFUSAL =
    'Este projeto tem a sua voz gravada. Para mostrar para todo mundo, tire as falas gravadas antes.'
  const sound = (name: string, extra: Record<string, unknown> = {}) => ({
    id: name,
    name,
    kind: 'audio' as const,
    source: 'upload' as const,
    dataUrl: 'data:audio/mpeg;base64,CCCC',
    ...extra,
  })
  const withSounds = (...assets: ReturnType<typeof sound>[]) => ({
    ...createBlankProjectSnapshot('voz-da-crianca', 'Cena'),
    assets,
  })
  const voice = (name = 'fala-2') => sound(name, { capture: 'microphone' })
  // O validador do projeto carrega módulos sob demanda na primeira leitura (mais de 1 s numa máquina
  // lenta): carrega antes, para o prazo de cada teste medir só o caminho dele.
  beforeAll(async () => {
    const { prepareEditableStudioProject } = await import(
      '@sistemazero/studio/editable-project-validation'
    )
    await prepareEditableStudioProject({ forma: 'torta' }).catch(() => null)
  }, 30_000)

  test('a projeção pública recusa a fala marcada pelo microfone, com o código próprio', () => {
    for (const project of [withSounds(voice('fala-1')), withSounds(voice('oi-gato'))]) {
      let caught: unknown
      try {
        studioPublicProject(project)
      } catch (error) {
        caught = error
      }
      expect(caught).toBeInstanceOf(StudioPublicationError)
      expect(caught).toMatchObject({ status: 409, code: 'STUDIO_RECORDED_VOICE', message: REFUSAL })
    }
    expect(studioPublicProject(withSounds(sound('musica'))).assets).toHaveLength(1)
    // O nome sozinho não é fala gravada: o som `fala-1` enviado do computador publica.
    expect(studioPublicProject(withSounds(sound('fala-1'))).assets).toHaveLength(1)
  })

  const playId = '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d'
  const revision = 'c'.repeat(64)
  const classicState = {
    publicationVersion: 1,
    programmingLanguage: 'javascript',
    kind: 'classic',
    playId,
    version: 2,
    activeRevision: revision,
    disabled: false,
    revisions: [
      {
        id: revision,
        sourceHash: 'd'.repeat(64),
        artifactHash: 'e'.repeat(64),
        createdAt: 1,
        classic: true,
      },
    ],
  }

  function runtime(source: string | null) {
    spyOn(env, 'getEnv').mockReturnValue({
      ...env.getEnv(),
      STUDIO_PRO_RUNTIME_URL: 'https://runtime.test',
      STUDIO_PRO_RUNTIME_TOKEN: 'runtime-secret-fixture',
    })
    const operations: string[] = []
    const fetcher = mock(async (_url: RequestInfo | URL, init?: RequestInit) => {
      const input = JSON.parse(String(init?.body))
      operations.push(input.operation)
      if (input.operation === 'source' || input.operation === 'resolve')
        return Response.json(source === null ? null : { source, publication: classicState })
      if (input.operation === 'activate') return Response.json(classicState)
      throw new Error(`Unexpected command ${input.operation}`)
    })
    globalThis.fetch = Object.assign(fetcher, { preconnect: originalFetch.preconnect })
    const owner = crypto.randomUUID()
    const touched: string[] = []
    const routes = createStudioRoutes({
      media: {
        requireUploadSession: async () => ({
          id: owner,
          role: 'student',
          activeProfile: { accountId: owner },
        }),
      },
      members: {},
      hub: {
        touchShowcase: async (id: string) => {
          touched.push(id)
          return { status: 200, body: null }
        },
        resolveStudioPlay: async () => ({ status: 200, body: { visible: true } }),
      },
    } as never)
    const activate = (disabled = false) =>
      routes.studioPublication.POST(
        new Request('https://kids.test/api/studio/publication', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            operation: 'activate',
            playId,
            requestId: crypto.randomUUID(),
            expectedVersion: 2,
            revision,
            disabled,
          }),
        }),
      )
    return { routes, operations, touched, activate }
  }

  test('reativar uma versão com a voz da criança é recusado antes de mudar o link', async () => {
    const r = runtime(JSON.stringify(withSounds(voice())))
    const response = await r.activate()
    expect(response.status).toBe(409)
    expect(((await response.json()) as { error: unknown }).error).toEqual({
      code: 'STUDIO_RECORDED_VOICE',
      message: REFUSAL,
    })
    expect(r.operations).toEqual(['source'])
    expect(r.touched).toEqual([])
  })

  for (const [label, source] of [
    ['sem a fonte', null],
    ['fonte que não é JSON', 'não é json'],
    ['fonte que não abre como projeto', JSON.stringify({ forma: 'torta' })],
  ] as const)
    test(`a versão que não dá para conferir (${label}) também não é reativada`, async () => {
      const r = runtime(source)
      const response = await r.activate()
      expect(response.status).toBe(409)
      expect(((await response.json()) as { error: { message: string } }).error.message).toBe(
        'Não deu para conferir esta versão, então ela não foi reativada.',
      )
      expect(r.operations).toEqual(['source'])
    }, 15_000)

  test('desativar não torna nada público: segue sem ler a fonte', async () => {
    const off = runtime(JSON.stringify(withSounds(voice())))
    expect((await off.activate(true)).status).toBe(200)
    expect(off.operations).toEqual(['activate'])
  })

  test('reativar uma versão sem fala gravada segue como antes', async () => {
    const r = runtime(JSON.stringify(withSounds(sound('musica'))))
    expect((await r.activate()).status).toBe(200)
    expect(r.operations).toEqual(['source', 'activate'])
    expect(r.touched).toEqual([playId])
  })

  test('jogar e remixar: a versão ativa com a voz da criança não sai, mesmo com o retrato limpo', async () => {
    const objects = new Map<string, string>([
      [`studio/play/${playId}.json`, JSON.stringify(withSounds(sound('musica')))],
    ])
    spyOn(storage, 'r2GetObjectPrivate').mockImplementation(async (key) => {
      const text = objects.get(key)
      if (!text) throw new Error('Missing object')
      return {
        body: new Blob([text]).stream(),
        contentType: 'application/json',
        contentLength: text.length,
      }
    })
    const play = async (source: string) => {
      const r = runtime(source)
      return r.routes.studioPlay.GET(new Request(`https://kids.test/api/studio/play/${playId}`), {
        params: Promise.resolve({ id: playId }),
      })
    }
    const refused = await play(JSON.stringify(withSounds(voice('falou'))))
    expect(refused.status).toBe(409)
    // Quem abre o link (o visitante, o remix) só vê o jogo: a frase neutra, nunca "a sua voz".
    expect(((await refused.json()) as { error: unknown }).error).toEqual({
      code: 'STUDIO_RECORDED_VOICE',
      message: 'Este jogo não pode ser aberto aqui.',
    })
    expect((await play(JSON.stringify(withSounds(sound('musica'))))).status).toBe(200)
  })
})

test('jogar e criar versão própria preservam a arte. Outro perfil da mesma conta recebe formas sem o compilado', async () => {
  const f = fixture({ withArt: true })
  const publication = await f.publish()
  expect(publication.status).toBe(200)
  const { publicationId: id } = await publication.json()
  const read = (query: string) =>
    f.routes.studioPlay.GET(new Request(`https://kids.test/api/studio/play/${id}${query}`), {
      params: Promise.resolve({ id }),
    })
  const art = 'data:image/png;base64,YXJ0ZQ=='
  expect(await (await read('?remix=1')).text()).toContain(art)
  f.changeViewer()
  const other = await read('?remix=1')
  expect(other.status).toBe(200)
  expect(other.headers.get('X-Studio-Remix')).toBe('substituted')
  expect(other.headers.has('X-Studio-Pro-Url')).toBe(false)
  expect(await other.text()).not.toContain(art)
  expect(await (await read('')).text()).toContain(art)
  f.hide()
  expect((await read('?remix=1')).status).toBe(404)
})

test('pedido do piloto vale para a versão exata e não toca no jogo antes da família', async () => {
  const prev = [process.env.RAILWAY_ENVIRONMENT_ID, process.env.RAILWAY_PROJECT_ID]
  try {
    process.env.RAILWAY_ENVIRONMENT_ID = 'f634cff6-aafb-4804-8b69-172fad4e946e'
    process.env.RAILWAY_PROJECT_ID = '415d5a1c-5f75-432c-8445-b395d0977ce3'
    let versao = ''
    let idade = 12
    const f = fixture({
      muralPedidos: {
        idade: async () => idade,
        exigePedido: async () => true,
        pedidoAprovado: async (_id, _signal, v) => (v === versao ? crypto.randomUUID() : null),
        pedir: async (_id, _titulo, _signal, r) => {
          versao = r?.versao ?? ''
        },
        publicado: async () => {},
      },
    })
    expect((await f.publish(false)).status).toBe(403)
    expect((await (await f.publish(false, true)).json()).familyReview).toBe('requested')
    expect(versao).toHaveLength(64)
    expect(f.hubCalls()).toBe(0)
    expect(f.builds()).toBe(0)
    idade = 16
    const salvo = versao
    versao = '0'.repeat(64)
    expect((await f.publish(false)).status).toBe(403)
    versao = salvo
    expect((await f.publish(false)).status).toBe(200)
  } finally {
    const keys = ['RAILWAY_ENVIRONMENT_ID', 'RAILWAY_PROJECT_ID']
    keys.forEach((key, i) => {
      if (prev[i]) process.env[key] = prev[i]
      else delete process.env[key]
    })
  }
})
