import { describe, expect, mock, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import {
  canonicalJson,
  creationPartStorageKey,
  creationStorageKey,
  sha256Hex,
  studioContentFingerprint,
} from '@sistemazero/core/creations'
import { canonicalLearnerLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import { StudioSchoolWallRuntimeDecisionSchema } from '@sistemazero/core/studio/runtime-authorization'
import { documentFixture } from '../../studio/src/state/fixtures/projectDocuments'
import { pythonEnvironmentFixture } from '../../studio/src/state/fixtures/pythonEnvironment'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'

/**
 * D2 (Sistema Zero Escola): Python e Pro no mural da escola, no BFF do tablet. Jogar devolve o
 * projeto lido no servidor e a versão do envio; o ambiente do Python pergunta de novo ao serviço
 * das escolas, lê e confere os bytes e só então pede a decisão ao Members (conferida e trocada pela
 * vista do tablet); o Pro compila o projeto lido aqui, nunca o da página. Nenhum endereço do
 * armazenamento nem o perfil vão à página.
 */
mock.module('server-only', () => ({}))
const { createSchoolWallRoutes } = await import('../src/routes/school-wall')

const PROFILE = '22222222-2222-4222-8222-222222222222'
const AUTHOR = '44444444-4444-4444-8444-444444444444'
const SESSION = '33333333-3333-4333-8333-333333333333'
const SCHOOL = '55555555-5555-4555-8555-555555555555'
const LESSON = '88888888-8888-4888-8888-888888888888'
const BLOCK = '99999999-9999-4999-8999-999999999999'
const POST = '77777777-7777-4777-8777-777777777777'
const BIRTH = '2026-12-05T12:00:00.123456Z'
const claims = {
  profileId: PROFILE,
  sessionId: SESSION,
  deviceId: randomUUID(),
  institutionId: SCHOOL,
  badgeId: randomUUID(),
  expiresAt: '2026-12-05T13:10:00.000Z',
}
const sha = (value: string) => createHash('sha256').update(value).digest('hex')
const ASSET = {
  id: 'nave',
  name: 'nave',
  kind: 'image',
  dataUrl:
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  width: 1,
  height: 1,
}

type Kind = 'python' | 'python-pro' | 'pro'

/** O jogo como o C1 guarda (o manifesto selado e as partes), de um documento da versão 3. */
async function sealedGame(
  kind: Kind,
  options: { name?: string; revision?: number; multiplayer?: boolean } = {},
) {
  const python =
    kind === 'pro' ? null : await pythonEnvironmentFixture(kind === 'python' ? 'classic' : 'pro')
  const source = python
    ? python.project
    : {
        ...documentFixture('javascript', 'pro'),
        proMeta: { templateId: 'vanilla-js', devScript: 'dev' },
      }
  const { coverAssetName: _capa, ...document } = source
  const program = {
    ...document,
    id: BLOCK,
    name: options.name ?? 'Meu jogo',
    assets: [],
    // D2: a extensão escondida (o Multiplayer) no programa do manifesto.
    ...(options.multiplayer
      ? { installedExtensions: [{ id: 'multiplayer', version: '0.1.0', installedAt: 1 }] }
      : {}),
  }
  const assetText = JSON.stringify(ASSET)
  const requirements = {
    envelopeVersion: 2,
    projectFormat: 3,
    materials: 'legacy',
    ...(python ? { programmingLanguage: 'python' } : {}),
  }
  const manifest = JSON.stringify({
    format: 'sz-studio-parts',
    version: 2,
    requirements,
    program,
    assets: [sha(assetText)],
  })
  const fingerprint = await studioContentFingerprint(
    copyStudioProjectJson({ ...program, assets: [ASSET] }),
  )
  if (!fingerprint) throw new Error('Impressão ausente')
  const revision = options.revision ?? 3
  const main = canonicalLearnerLessonCreationObjectKey(
    AUTHOR,
    BIRTH,
    creationStorageKey(AUTHOR, 'lesson-studio', BLOCK, revision, 'kids'),
  )
  const part = canonicalLearnerLessonCreationObjectKey(
    AUTHOR,
    BIRTH,
    creationPartStorageKey(AUTHOR, 'lesson-studio', BLOCK, sha(assetText), 2, 'kids'),
  )
  const partGzip = gzipSync(assetText)
  return {
    fingerprint,
    revision,
    catalog: python?.environment.catalog,
    objects: new Map<string, Uint8Array>([
      [main, gzipSync(manifest)],
      [part, partGzip],
    ]),
    download: {
      profileId: AUTHOR,
      lessonId: LESSON,
      blockId: BLOCK,
      item: {
        revision,
        contentFingerprint: fingerprint,
        formatVersion: 3,
        kind: kind === 'python' ? 'classic' : 'pro',
        bytes: 1,
      },
      storageRef: main,
      parts: [{ hash: sha(assetText), bytes: partGzip.byteLength, rev: 2 }],
      generationCreatedAt: BIRTH,
    },
  }
}

const postView = (patch: Record<string, unknown> = {}) => ({
  id: POST,
  title: 'A tartaruga que desenha',
  authorNickname: 'Bruno T.',
  className: '5º ano B',
  mine: false,
  state: 'no_mural',
  createdAt: '2026-12-06T12:00:00.000Z',
  reason: null,
  ...patch,
})

type Reply = { status: number; body: unknown }
type Built = {
  project: { tree?: unknown }
  templateId: string
  executionId: string
  parentOrigin: string
}

function harness(
  game: Awaited<ReturnType<typeof sealedGame>>,
  options: { session?: typeof claims | null; proEnv?: { url?: string; token?: string } } = {},
) {
  const tabletCalls: Array<{ path: string; method: string }> = []
  const hmacCalls: Array<{ path: string; body: unknown }> = []
  const opened: string[] = []
  const built: Built[] = []
  let tabletReply: (path: string) => Reply = () => ({
    status: 200,
    body: { post: postView(), download: game.download },
  })
  let hmacReply: (path: string, body: unknown) => Promise<Reply> = async (_path, body) => ({
    status: 200,
    body: await members(body, game),
  })
  let buildFails: Error | null = null
  const routes = createSchoolWallRoutes({
    tablet: {
      readSession: async () => (options.session === undefined ? claims : options.session),
      gatewayFetch: async <T = unknown>(
        path: string,
        opts: CallOpts = {},
      ): Promise<GatewayResponse<T>> => {
        tabletCalls.push({ path, method: opts.method ?? 'GET' })
        const reply = tabletReply(path)
        return { status: reply.status, body: reply.body as T }
      },
    },
    gateway: {
      gatewayFetchHmac: async (path, opts) => {
        hmacCalls.push({ path, body: opts.body })
        return hmacReply(path, opts.body)
      },
    },
    storage: {
      open: async (objectKey) => {
        opened.push(objectKey)
        const bytes = game.objects.get(objectKey)
        return bytes
          ? {
              body: new Blob([Uint8Array.from(bytes)]).stream(),
              contentType: 'application/gzip',
              contentLength: bytes.byteLength,
            }
          : null
      },
    },
    proEnv: options.proEnv ?? { url: 'https://pro.runtime.test/', token: 'token-de-teste' },
    proBuild: async (input) => {
      if (buildFails) throw buildFails
      built.push({
        project: { tree: input.project.tree },
        templateId: input.templateId,
        executionId: input.executionId,
        parentOrigin: input.parentOrigin,
      })
      const id = 'a'.repeat(64)
      return {
        artifact: {
          id,
          url: `https://pro.runtime.test/v1/artifacts/${id}/index.html`,
          sha256: 'b'.repeat(64),
          expiresAt: 1_900_000_000_000,
        },
      }
    },
  })
  return {
    routes,
    tabletCalls,
    hmacCalls,
    opened,
    built,
    answerTablet(fn: typeof tabletReply) {
      tabletReply = fn
    },
    answerHmac(fn: typeof hmacReply) {
      hmacReply = fn
    },
    failBuild(error: Error) {
      buildFails = error
    },
  }
}

/** O Members de mentira: a decisão do ambiente que ecoa o pedido (o ator é quem joga). */
async function members(raw: unknown, game: Awaited<ReturnType<typeof sealedGame>>) {
  const body = raw as {
    viewer: { profileId: string; institutionId: string; sessionId: string }
    request: {
      subject: { id: string; runtime: unknown }
      revision: string
      context: unknown
    }
  }
  return StudioSchoolWallRuntimeDecisionSchema.parse({
    version: 1,
    actor: {
      userId: body.viewer.profileId,
      accountId: null,
      school: {
        purpose: 'school_learning_scope_v1',
        profileId: body.viewer.profileId,
        institutionId: body.viewer.institutionId,
        sessionId: body.viewer.sessionId,
      },
    },
    context: body.request.context,
    projectId: body.request.subject.id,
    revision: body.request.revision,
    subjectSha256: await sha256Hex(canonicalJson(body.request.subject)),
    runtime: body.request.subject.runtime,
    releaseStatus: 'active',
    operation: 'execute',
    capabilities: ['execute', 'pause'],
    grantedExtensionIds: [],
    catalog: game.catalog,
    blockIds: [],
    curation: { pythonLevel: 3 },
    frame: {
      url: `https://runtime.test/v1/runtimes/${(body.request.subject.runtime as { manifestSha256: string }).manifestSha256}/frame.html`,
      allowedOrigins: ['https://runtime.test'],
    },
    issuedAt: Date.now(),
    expiresAt: Date.now() + 30_000,
  })
}

const req = (path: string, session: string | null = SESSION, body = '{}') =>
  new Request(`http://kids.test/api/escola/mural${path}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...(session ? { 'x-sz-session': session } : {}),
    },
    body,
  })
const ctx = (postId = POST) => ({ params: Promise.resolve({ postId }) })
const code = async (response: Response) =>
  [response.status, ((await response.json()) as { error: { code: string } }).error.code] as const

describe('D2: Python e Pro no mural da escola, no BFF do tablet', () => {
  test('jogar o Python e o Pro: o projeto lido no servidor e a versão do envio, sem endereço', async () => {
    for (const kind of ['python', 'python-pro', 'pro'] as const) {
      const game = await sealedGame(kind)
      const h = harness(game)
      const played = await h.routes.schoolWallPlay.POST(req(`/${POST}/jogar`), ctx())
      expect(played.status).toBe(200)
      const body = (await played.json()) as {
        project: { id: string; programmingLanguage?: string; kind?: string }
        version: unknown
      }
      expect(body.project.id).toBe(BLOCK)
      expect(body.project.programmingLanguage).toBe(kind === 'pro' ? 'javascript' : 'python')
      expect(body.project.kind).toBe(kind === 'python' ? 'classic' : 'pro')
      expect(body.version).toEqual({
        revision: game.revision,
        contentFingerprint: game.fingerprint,
      })
      const text = JSON.stringify(body)
      expect(text.includes('subject-lesson-creations')).toBe(false)
      expect(text.includes(AUTHOR)).toBe(false)
      expect(h.opened.length).toBe(2)
    }
  })

  test('o ambiente do Python: o serviço de novo, os bytes conferidos, o Members e a vista do tablet', async () => {
    for (const kind of ['python', 'python-pro'] as const) {
      const game = await sealedGame(kind)
      const h = harness(game)
      const response = await h.routes.schoolWallRuntime.POST(req(`/${POST}/ambiente`), ctx())
      expect(response.status).toBe(200)
      expect(response.headers.get('cache-control')).toBe('private, no-store')
      // O serviço das escolas confirma o envio para este crachá, agora.
      expect(h.tabletCalls).toEqual([
        { path: `/institutions/school-student/wall/posts/${POST}/play`, method: 'POST' },
      ])
      expect(h.opened.length).toBe(2)
      expect(h.hmacCalls.length).toBe(1)
      expect(h.hmacCalls[0]?.path).toBe('/members/internal/school-wall/runtime')
      expect(h.hmacCalls[0]?.body).toMatchObject({
        viewer: {
          kind: 'school_student',
          profileId: PROFILE,
          institutionId: SCHOOL,
          sessionId: SESSION,
        },
        source: { profileId: AUTHOR, lessonId: LESSON, blockId: BLOCK },
        request: {
          operation: 'execute',
          subject: { id: BLOCK, programmingLanguage: 'python' },
          context: {
            kind: 'school-wall',
            postId: POST,
            revision: game.revision,
            contentFingerprint: game.fingerprint,
          },
        },
      })
      const decision = (await response.json()) as Record<string, unknown>
      // A página recebe só a sessão do crachá no ator: nunca o perfil, a escola ou o autor.
      expect(decision.actor).toEqual({
        userId: SESSION,
        accountId: null,
        school: { purpose: 'school_tablet_session_v1', sessionId: SESSION },
      })
      const text = JSON.stringify(decision)
      for (const secret of [PROFILE, SCHOOL, AUTHOR, 'subject-lesson-creations'])
        expect(text.includes(secret)).toBe(false)
    }
  })

  test('a decisão que não é deste jogo, desta versão ou deste crachá nunca chega à página', async () => {
    const game = await sealedGame('python')
    for (const change of [
      (d: Record<string, unknown>) => ({
        ...d,
        actor: {
          userId: PROFILE,
          accountId: null,
          school: {
            purpose: 'school_learning_scope_v1',
            profileId: PROFILE,
            institutionId: SCHOOL,
            sessionId: randomUUID(),
          },
        },
      }),
      (d: Record<string, unknown>) => ({
        ...d,
        context: { ...(d.context as object), revision: game.revision + 1 },
      }),
      (d: Record<string, unknown>) => ({ ...d, revision: 'f'.repeat(64) }),
      (d: Record<string, unknown>) => ({ ...d, subjectSha256: 'f'.repeat(64) }),
      (d: Record<string, unknown>) => ({ ...d, expiresAt: Date.now() + 60_000 }),
      (d: Record<string, unknown>) => ({ ...d, capabilities: ['pause'] }),
    ]) {
      const h = harness(game)
      h.answerHmac(async (_path, body) => ({
        status: 200,
        body: change((await members(body, game)) as Record<string, unknown>),
      }))
      expect(
        await code(await h.routes.schoolWallRuntime.POST(req(`/${POST}/ambiente`), ctx())),
      ).toEqual([502, 'UPSTREAM_ERROR'])
    }
    // O jogo mudou no Members (editar invalida): 409 com o código; outra recusa vira indisponível.
    const changed = harness(game)
    changed.answerHmac(async () => ({
      status: 409,
      body: { error: { code: 'SCHOOL_WALL_SOURCE_CHANGED', message: 'segredo' } },
    }))
    expect(
      await code(await changed.routes.schoolWallRuntime.POST(req(`/${POST}/ambiente`), ctx())),
    ).toEqual([409, 'SCHOOL_WALL_SOURCE_CHANGED'])
    const down = harness(game)
    down.answerHmac(async () => ({ status: 403, body: { error: { code: 'FORBIDDEN' } } }))
    expect(
      await code(await down.routes.schoolWallRuntime.POST(req(`/${POST}/ambiente`), ctx())),
    ).toEqual([502, 'SCHOOL_WALL_RUNTIME_UNAVAILABLE'])
  })

  test('sem o envio no serviço, com outros bytes ou sem o crachá, nada vai ao Members', async () => {
    const game = await sealedGame('python')
    // Revogado, recusado ou de outra escola: a recusa do serviço, sem ler bytes nem pedir ambiente.
    const gone = harness(game)
    gone.answerTablet(() => ({
      status: 404,
      body: { error: { code: 'SCHOOL_WALL_POST_NOT_FOUND' } },
    }))
    expect(
      await code(await gone.routes.schoolWallRuntime.POST(req(`/${POST}/ambiente`), ctx())),
    ).toEqual([404, 'SCHOOL_WALL_POST_NOT_FOUND'])
    expect([gone.opened.length, gone.hmacCalls.length]).toEqual([0, 0])
    // Os bytes de outra versão (a impressão não confere).
    const other = await sealedGame('python-pro')
    const swapped = harness(other)
    swapped.answerTablet(() => ({
      status: 200,
      body: { post: postView(), download: game.download },
    }))
    expect(
      await code(await swapped.routes.schoolWallRuntime.POST(req(`/${POST}/ambiente`), ctx())),
    ).toEqual([409, 'SCHOOL_WALL_FILE_INVALID'])
    expect(swapped.hmacCalls.length).toBe(0)
    // O jogo de JavaScript não pede ambiente Python.
    const pro = harness(await sealedGame('pro'))
    expect(
      await code(await pro.routes.schoolWallRuntime.POST(req(`/${POST}/ambiente`), ctx())),
    ).toEqual([409, 'SCHOOL_WALL_NOT_PYTHON'])
    expect(pro.hmacCalls.length).toBe(0)
    // A página do colega anterior e o tablet sem crachá.
    const h = harness(game)
    expect(
      (await h.routes.schoolWallRuntime.POST(req(`/${POST}/ambiente`, randomUUID()), ctx())).status,
    ).toBe(409)
    expect(
      (
        await harness(game, { session: null }).routes.schoolWallRuntime.POST(
          req(`/${POST}/ambiente`),
          ctx(),
        )
      ).status,
    ).toBe(401)
    expect((await h.routes.schoolWallRuntime.POST(req('/x/ambiente'), ctx('x'))).status).toBe(400)
    expect(h.tabletCalls.length).toBe(0)
  })

  test('o Pro compila o projeto lido no servidor, nunca o da página, e devolve só o artefato', async () => {
    const game = await sealedGame('pro')
    const h = harness(game)
    // O navegador tenta mandar outro projeto: o BFF ignora o corpo.
    const forged = JSON.stringify({ project: { kind: 'pro', tree: { 'src/main.ts': 'roubado' } } })
    const response = await h.routes.schoolWallPro.POST(req(`/${POST}/pro`, SESSION, forged), ctx())
    expect(response.status).toBe(200)
    const body = (await response.json()) as { artifact: { url: string } }
    expect(Object.keys(body)).toEqual(['artifact'])
    expect(body.artifact.url).toBe(
      `https://pro.runtime.test/v1/artifacts/${'a'.repeat(64)}/index.html`,
    )
    expect(h.built.length).toBe(1)
    expect(h.built[0]?.templateId).toBe('vanilla-js')
    expect(h.built[0]?.parentOrigin).toBe('http://kids.test')
    expect(h.built[0]?.executionId.startsWith('school-wall-')).toBe(true)
    expect(JSON.stringify(h.built[0]?.project.tree).includes('roubado')).toBe(false)
    expect(JSON.stringify(h.built[0]?.project.tree).includes('console.log(42)')).toBe(true)
    expect(h.tabletCalls.at(-1)?.path).toBe(`/institutions/school-student/wall/posts/${POST}/play`)
    expect(JSON.stringify(body).includes('subject-lesson-creations')).toBe(false)
    // O Python não vai ao compilador do Pro; sem o compilador configurado, 503.
    const python = harness(await sealedGame('python'))
    expect(await code(await python.routes.schoolWallPro.POST(req(`/${POST}/pro`), ctx()))).toEqual([
      409,
      'SCHOOL_WALL_NOT_PRO',
    ])
    expect(python.built.length).toBe(0)
    const unset = harness(game, { proEnv: { url: '', token: '' } })
    expect(await code(await unset.routes.schoolWallPro.POST(req(`/${POST}/pro`), ctx()))).toEqual([
      503,
      'SCHOOL_WALL_RUNTIME_UNAVAILABLE',
    ])
    // A falha do compilador volta com o código do mural.
    const failing = harness(game)
    failing.failBuild(new Error('caiu'))
    expect(await code(await failing.routes.schoolWallPro.POST(req(`/${POST}/pro`), ctx()))).toEqual(
      [504, 'SCHOOL_WALL_RUNTIME_UNAVAILABLE'],
    )
  })

  test('mandar o Python e o Pro: a mesma régua do Clássico (os bytes conferidos e o serviço)', async () => {
    for (const kind of ['python', 'pro'] as const) {
      // O rascunho do próprio crachá, guardado no endereço do perfil dele.
      const mine = await sealedGameFor(PROFILE, kind)
      const sentToService: string[] = []
      const routes = createSchoolWallRoutes({
        tablet: {
          readSession: async () => claims,
          gatewayFetch: async <T = unknown>(path: string): Promise<GatewayResponse<T>> => {
            sentToService.push(path)
            return {
              status: 201,
              body: { post: postView({ mine: true, state: 'esperando' }), created: true } as T,
            }
          },
        },
        gateway: { gatewayFetchHmac: async () => ({ status: 200, body: ownDraft(mine) }) },
        storage: { open: async (objectKey) => blob(mine.objects.get(objectKey)) },
      })
      const body = JSON.stringify({ lessonId: LESSON, blockId: BLOCK, requestId: randomUUID() })
      const sent = await routes.schoolWallSubmit.POST(req('/enviar', SESSION, body))
      expect({ kind, status: sent.status }).toEqual({ kind, status: 201 })
      expect(sentToService).toEqual(['/institutions/school-student/wall/posts'])
    }
  })
})

describe('D2: a extensão em construção (o Multiplayer escondido) não vai ao mural', () => {
  test('mandar, jogar, o ambiente e o Pro recusam com o código e a frase, sem ler as partes', async () => {
    for (const kind of ['python', 'pro'] as const) {
      const game = await sealedGame(kind, { multiplayer: true })
      const h = harness(game)
      for (const [route, path] of [
        [h.routes.schoolWallPlay, 'jogar'],
        [h.routes.schoolWallRuntime, 'ambiente'],
        [h.routes.schoolWallPro, 'pro'],
      ] as const) {
        expect(await code(await route.POST(req(`/${POST}/${path}`), ctx()))).toEqual([
          409,
          'SCHOOL_WALL_UNRELEASED_EXTENSION',
        ])
      }
      // Só o manifesto foi lido (as partes nunca), e nada foi ao Members nem ao compilador.
      expect(h.opened.every((key) => key === game.download.storageRef)).toBe(true)
      expect([h.hmacCalls.length, h.built.length]).toEqual([0, 0])
      // Mandar o próprio jogo: o serviço das escolas não é chamado.
      const mine = await sealedGameFor(PROFILE, kind, { multiplayer: true })
      const tabletCalls: string[] = []
      const routes = createSchoolWallRoutes({
        tablet: {
          readSession: async () => claims,
          gatewayFetch: async <T = unknown>(path: string): Promise<GatewayResponse<T>> => {
            tabletCalls.push(path)
            return { status: 201, body: {} as T }
          },
        },
        gateway: {
          gatewayFetchHmac: async () => ({ status: 200, body: ownDraft(mine) }),
        },
        storage: { open: async (objectKey) => blob(mine.objects.get(objectKey)) },
      })
      const body = JSON.stringify({ lessonId: LESSON, blockId: BLOCK, requestId: randomUUID() })
      const sent = await routes.schoolWallSubmit.POST(req('/enviar', SESSION, body))
      expect(await code(sent)).toEqual([409, 'SCHOOL_WALL_UNRELEASED_EXTENSION'])
      expect(tabletCalls).toEqual([])
    }
  })
})

function blob(bytes: Uint8Array | undefined) {
  return bytes
    ? {
        body: new Blob([Uint8Array.from(bytes)]).stream(),
        contentType: 'application/gzip',
        contentLength: bytes.byteLength,
      }
    : null
}

/** A versão confirmada do rascunho do próprio crachá, como o transporte do C1 devolve. */
function ownDraft(game: Awaited<ReturnType<typeof sealedGame>>) {
  return {
    item: { revision: game.revision, contentFingerprint: game.fingerprint },
    storageRef: game.download.storageRef,
    parts: game.download.parts,
    source: {
      identity: {
        kind: 'learner_profile',
        profileId: PROFILE,
        creatorAccountSnapshotId: null,
        provenance: { kind: 'institution', institutionId: SCHOOL, registrationId: randomUUID() },
      },
      generationCreatedAt: BIRTH,
    },
  }
}

/** O mesmo jogo guardado no endereço de outro perfil (o próprio crachá, ao mandar). */
async function sealedGameFor(owner: string, kind: Kind, options: { multiplayer?: boolean } = {}) {
  const game = await sealedGame(kind, options)
  const objects = new Map<string, Uint8Array>()
  const rename = (key: string) => key.replaceAll(AUTHOR, owner)
  for (const [key, bytes] of game.objects) objects.set(rename(key), bytes)
  return {
    ...game,
    objects,
    download: { ...game.download, profileId: owner, storageRef: rename(game.download.storageRef) },
  }
}
