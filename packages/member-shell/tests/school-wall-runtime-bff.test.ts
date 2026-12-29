import { describe, expect, jest, mock, test } from 'bun:test'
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
import {
  STUDIO_RECORDED_VOICE_REFUSAL,
  STUDIO_RECORDED_VOICE_VIEWER_REFUSAL,
} from '@sistemazero/core/studio/recorded-voice'
import { StudioSchoolWallRuntimeDecisionSchema } from '@sistemazero/core/studio/runtime-authorization'
import { STUDIO_UNRELEASED_EXTENSION_REFUSAL } from '@sistemazero/core/studio/unreleased-extensions'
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
const { SCHOOL_WALL_PRO_CACHE, SCHOOL_WALL_PYTHON_CACHE, SchoolWallMemo } = await import(
  '../src/server/school-wall-runtime'
)
const { SCHOOL_WALL_RUNTIME_DEADLINES, SCHOOL_WALL_TIMEOUT_CODE, SCHOOL_WALL_TIMEOUT_TEXT } =
  await import('../src/lib/school-wall-runtime-limits')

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
  options: {
    name?: string
    revision?: number
    multiplayer?: boolean
    code?: string
    /** O material guardado no lugar da nave (a fala gravada da criança, por exemplo). */
    asset?: Record<string, unknown>
  } = {},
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
  const base = {
    ...document,
    id: BLOCK,
    name: options.name ?? 'Meu jogo',
    assets: [],
    // D2: a extensão escondida (o Multiplayer) no programa do manifesto.
    ...(options.multiplayer
      ? { installedExtensions: [{ id: 'multiplayer', version: '0.1.0', installedAt: 1 }] }
      : {}),
  }
  // Revisão do D2: outro código do Pro (outra impressão), para o cache do artefato.
  const program: typeof base = options.code
    ? JSON.parse(JSON.stringify(base).replaceAll('console.log(42)', options.code))
    : base
  const asset = options.asset ?? ASSET
  const assetText = JSON.stringify(asset)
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
    copyStudioProjectJson({ ...program, assets: [asset] }),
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
  first: Awaited<ReturnType<typeof sealedGame>>,
  options: {
    session?: typeof claims | null
    proEnv?: { url?: string; token?: string }
    now?: () => number
  } = {},
) {
  let game = first
  let session = options.session === undefined ? claims : options.session
  const tabletCalls: Array<{ path: string; method: string }> = []
  const hmacCalls: Array<{ path: string; body: unknown }> = []
  const opened: string[] = []
  const built: Built[] = []
  let tabletReply: (path: string) => Reply | Promise<Reply> = () => ({
    status: 200,
    body: { post: postView(), download: game.download },
  })
  const membersReply = async (_path: string, body: unknown): Promise<Reply> => ({
    status: 200,
    body: await members(body, game),
  })
  let hmacReply: (path: string, body: unknown) => Promise<Reply> = membersReply
  let buildFails: Error | null = null
  let held: Promise<void> | null = null
  const routes = createSchoolWallRoutes({
    tablet: {
      readSession: async () => session,
      gatewayFetch: async <T = unknown>(
        path: string,
        opts: CallOpts = {},
      ): Promise<GatewayResponse<T>> => {
        tabletCalls.push({ path, method: opts.method ?? 'GET' })
        const reply = await tabletReply(path)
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
    ...(options.now ? { now: options.now } : {}),
    proBuild: async (input) => {
      if (held) await held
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
    answerMembers() {
      hmacReply = membersReply
    },
    failBuild(error: Error | null) {
      buildFails = error
    },
    /** O jogo guardado agora (outra versão do mesmo envio, para o cache do Pro). */
    useGame(next: Awaited<ReturnType<typeof sealedGame>>) {
      game = next
    },
    /** Outro crachá no mesmo tablet (a página nova manda a sessão dele). */
    useSession(next: typeof claims) {
      session = next
    },
    /** Segura o compilador até `release()`. */
    holdBuilds() {
      let release: () => void = () => {}
      held = new Promise<void>((resolve) => {
        release = () => {
          held = null
          resolve()
        }
      })
      return release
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
  const subjectSha256 = await sha256Hex(canonicalJson(body.request.subject))
  // A janela máxima é de 30 s. Duas leituras podem cair em milissegundos diferentes.
  const issuedAt = Date.now()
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
    subjectSha256,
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
    issuedAt,
    expiresAt: issuedAt + 30_000,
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
      // Revisão do D2: a rota do crachá, que a borda limita pela sessão de quem joga.
      expect(h.hmacCalls[0]?.path).toBe('/members/internal/school-wall/runtime/student')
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
      (d: Record<string, unknown>) => ({ ...d, expiresAt: Number(d.issuedAt) + 30_001 }),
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

describe('a voz gravada da criança não vai ao mural da escola (proteção do menor, 07/12/2026)', () => {
  const voices = [
    {
      id: 'fala-1',
      name: 'fala-1',
      kind: 'audio',
      dataUrl: 'data:audio/mpeg;base64,CCCC',
      capture: 'microphone',
    },
    {
      id: 'oi',
      name: 'oi-gato',
      kind: 'audio',
      dataUrl: 'data:audio/mpeg;base64,CCCC',
      capture: 'microphone',
    },
  ]
  test('mandar, jogar, o ambiente e o Pro recusam com o código e a frase, sem ir ao Members', async () => {
    // Quem só joga (o colega) lê a frase neutra; quem manda, a frase com "a sua voz" (abaixo).
    for (const kind of ['python', 'pro'] as const)
      for (const asset of voices) {
        const game = await sealedGame(kind, { asset })
        const h = harness(game)
        for (const [route, path] of [
          [h.routes.schoolWallPlay, 'jogar'],
          [h.routes.schoolWallRuntime, 'ambiente'],
          [h.routes.schoolWallPro, 'pro'],
        ] as const) {
          const response = await route.POST(req(`/${POST}/${path}`), ctx())
          const body = (await response.json()) as { error: { code: string; message?: string } }
          expect([response.status, body.error.code, body.error.message]).toEqual([
            409,
            'SCHOOL_WALL_RECORDED_VOICE',
            STUDIO_RECORDED_VOICE_VIEWER_REFUSAL,
          ])
        }
        expect([h.hmacCalls.length, h.built.length]).toEqual([0, 0])
        // Mandar o próprio jogo: o serviço das escolas não é chamado.
        const mine = await sealedGameFor(PROFILE, kind, { asset })
        const tabletCalls: string[] = []
        const routes = createSchoolWallRoutes({
          tablet: {
            readSession: async () => claims,
            gatewayFetch: async <T = unknown>(path: string): Promise<GatewayResponse<T>> => {
              tabletCalls.push(path)
              return { status: 201, body: {} as T }
            },
          },
          gateway: { gatewayFetchHmac: async () => ({ status: 200, body: ownDraft(mine) }) },
          storage: { open: async (objectKey) => blob(mine.objects.get(objectKey)) },
        })
        const body = JSON.stringify({ lessonId: LESSON, blockId: BLOCK, requestId: randomUUID() })
        const sent = await routes.schoolWallSubmit.POST(req('/enviar', SESSION, body))
        const refusal = (await sent.json()) as { error: { code: string; message?: string } }
        expect([sent.status, refusal.error.code, refusal.error.message]).toEqual([
          409,
          'SCHOOL_WALL_RECORDED_VOICE',
          STUDIO_RECORDED_VOICE_REFUSAL,
        ])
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
async function sealedGameFor(
  owner: string,
  kind: Kind,
  options: { multiplayer?: boolean; asset?: Record<string, unknown> } = {},
) {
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

/** Deixa as promessas já resolvidas andarem (sem relógio). */
async function settle(turns = 200) {
  for (let turn = 0; turn < turns; turn += 1) await Promise.resolve()
}

/** Deixa o laço de eventos andar (o `setImmediate` anda também com o relógio falso). */
async function turns(count: number) {
  for (let turn = 0; turn < count; turn += 1)
    await new Promise<void>((resolve) => setImmediate(resolve))
}

/** Espera a condição valer (a leitura dos bytes usa o hash e o gzip de verdade). */
async function until(condition: () => boolean) {
  for (let turn = 0; turn < 20_000 && !condition(); turn += 1)
    await new Promise<void>((resolve) => setImmediate(resolve))
}

const runtimeCall = (h: ReturnType<typeof harness>, session = SESSION) =>
  h.routes.schoolWallRuntime.POST(req(`/${POST}/ambiente`, session), ctx())
const proCall = (h: ReturnType<typeof harness>) =>
  h.routes.schoolWallPro.POST(req(`/${POST}/pro`), ctx())

describe('Revisão do D2: o mural da escola no BFF do tablet', () => {
  test('a extensão em construção que o Members achou no bloco chega à página com o código e a frase', async () => {
    const h = harness(await sealedGame('python'))
    h.answerHmac(async () => ({
      status: 409,
      body: { error: { code: 'SCHOOL_WALL_UNRELEASED_EXTENSION', message: 'texto do Members' } },
    }))
    const response = await runtimeCall(h)
    const body = (await response.json()) as { error: { code: string; message?: string } }
    // Nunca "indisponível" (502): a recusa tipada, com a frase da regra (a do core, não a do Members).
    expect([response.status, body.error.code, body.error.message]).toEqual([
      409,
      'SCHOOL_WALL_UNRELEASED_EXTENSION',
      STUDIO_UNRELEASED_EXTENSION_REFUSAL,
    ])
  })

  test('proteção do menor: a voz gravada que o Members recusou chega com o código e a frase de quem só vê', async () => {
    const h = harness(await sealedGame('python'))
    h.answerHmac(async () => ({
      status: 409,
      body: { error: { code: 'SCHOOL_WALL_RECORDED_VOICE', message: 'texto do Members' } },
    }))
    const response = await runtimeCall(h)
    const body = (await response.json()) as { error: { code: string; message?: string } }
    expect([response.status, body.error.code, body.error.message]).toEqual([
      409,
      'SCHOOL_WALL_RECORDED_VOICE',
      STUDIO_RECORDED_VOICE_VIEWER_REFUSAL,
    ])
  })

  test('um prazo só para a cadeia inteira do ambiente: 504 tipado antes do prazo da página', async () => {
    const { ambiente } = SCHOOL_WALL_RUNTIME_DEADLINES
    expect(ambiente.serverMs < ambiente.clientMs).toBe(true)
    jest.useFakeTimers()
    try {
      const h = harness(await sealedGame('python'))
      // O serviço das escolas não responde (e nem olha o sinal): o prazo é da cadeia, não da chamada.
      h.answerTablet(() => new Promise<Reply>(() => {}))
      const pending = runtimeCall(h)
      let answered: Response | null = null
      void pending.then((response) => {
        answered = response
      })
      await settle()
      jest.advanceTimersByTime(ambiente.serverMs - 1)
      await settle()
      expect(answered === null).toBe(true)
      jest.advanceTimersByTime(1)
      await settle()
      const response = answered as Response | null
      expect(response === null).toBe(false)
      if (!response) return
      const body = (await response.json()) as { error: { code: string; message?: string } }
      expect([response.status, body.error.code, body.error.message]).toEqual([
        504,
        SCHOOL_WALL_TIMEOUT_CODE,
        SCHOOL_WALL_TIMEOUT_TEXT,
      ])
      expect(h.hmacCalls.length).toBe(0)
    } finally {
      jest.useRealTimers()
    }
  })

  test('o prazo do Pro conta da chegada do pedido e cobre o compilador', async () => {
    const { pro } = SCHOOL_WALL_RUNTIME_DEADLINES
    expect(pro.serverMs < pro.clientMs).toBe(true)
    const game = await sealedGame('pro')
    const h = harness(game)
    const release = h.holdBuilds()
    jest.useFakeTimers()
    try {
      const pending = proCall(h)
      let answered: Response | null = null
      void pending.then((response) => {
        answered = response
      })
      // O compilador segurado: a leitura termina e o pedido fica esperando a compilação.
      await until(() => h.opened.length === 2)
      await turns(50)
      expect(answered === null).toBe(true)
      jest.advanceTimersByTime(pro.serverMs)
      await settle()
      const response = answered as Response | null
      expect(response === null).toBe(false)
      if (response) expect(await code(response)).toEqual([504, SCHOOL_WALL_TIMEOUT_CODE])
    } finally {
      jest.useRealTimers()
      release()
    }
  })

  test('reiniciar o Python: só o Members confere a fonte; o serviço e os bytes ficam na primeira leitura', async () => {
    const game = await sealedGame('python')
    let clock = 1_000_000
    const h = harness(game, { now: () => clock })
    expect((await runtimeCall(h)).status).toBe(200)
    expect([h.tabletCalls.length, h.opened.length, h.hmacCalls.length]).toEqual([1, 2, 1])
    // Três reinícios: nenhum pedido novo ao serviço das escolas nem ao armazenamento.
    for (let turn = 0; turn < 3; turn += 1) {
      const restarted = await runtimeCall(h)
      expect(restarted.status).toBe(200)
      const decision = (await restarted.json()) as { actor: unknown; context: unknown }
      expect(decision.actor).toEqual({
        userId: SESSION,
        accountId: null,
        school: { purpose: 'school_tablet_session_v1', sessionId: SESSION },
      })
    }
    expect([h.tabletCalls.length, h.opened.length, h.hmacCalls.length]).toEqual([1, 2, 4])
    // O Members confere a mesma versão a cada início (a revisão e a impressão do envio).
    for (const call of h.hmacCalls)
      expect(call.body).toMatchObject({
        request: { context: { postId: POST, contentFingerprint: game.fingerprint } },
      })
    // Jogar segue o caminho inteiro.
    expect((await h.routes.schoolWallPlay.POST(req(`/${POST}/jogar`), ctx())).status).toBe(200)
    expect([h.tabletCalls.length, h.opened.length]).toEqual([2, 4])
    // O jogo mudou no Members: 409, e o próximo início volta ao caminho inteiro.
    h.answerHmac(async () => ({
      status: 409,
      body: { error: { code: 'SCHOOL_WALL_SOURCE_CHANGED' } },
    }))
    expect(await code(await runtimeCall(h))).toEqual([409, 'SCHOOL_WALL_SOURCE_CHANGED'])
    h.answerMembers()
    expect((await runtimeCall(h)).status).toBe(200)
    expect(h.tabletCalls.length).toBe(3)
    // Outro crachá no mesmo tablet não usa a leitura do colega.
    const other = { ...claims, sessionId: randomUUID(), profileId: randomUUID() }
    h.useSession(other)
    expect((await runtimeCall(h, other.sessionId)).status).toBe(200)
    expect(h.tabletCalls.length).toBe(4)
    // Passado o prazo curto, o início volta ao caminho inteiro.
    h.useSession(claims)
    expect((await runtimeCall(h)).status).toBe(200)
    expect(h.tabletCalls.length).toBe(4)
    clock += SCHOOL_WALL_PYTHON_CACHE.ttlMs
    expect((await runtimeCall(h)).status).toBe(200)
    expect(h.tabletCalls.length).toBe(5)
  })

  test('o Pro: o mesmo envio e a mesma impressão compilam uma vez; abrir junto espera a mesma compilação', async () => {
    const game = await sealedGame('pro')
    let clock = 1_000_000
    const h = harness(game, { now: () => clock })
    const release = h.holdBuilds()
    const first = proCall(h)
    const second = proCall(h)
    // As duas leituras terminam antes de o compilador responder.
    await until(() => h.opened.length === 4)
    await turns(50)
    release()
    const answers = await Promise.all([first, second])
    expect(answers.map((answer) => answer.status)).toEqual([200, 200])
    expect(h.built.length).toBe(1)
    // Abrir de novo confirma o envio e os bytes, mas não compila outra vez.
    expect((await proCall(h)).status).toBe(200)
    expect([h.built.length, h.tabletCalls.length]).toEqual([1, 3])
    // Outra versão do jogo (outra impressão) compila de novo.
    const other = await sealedGame('pro', { code: 'console.log(7)' })
    expect(other.fingerprint === game.fingerprint).toBe(false)
    h.useGame(other)
    expect((await proCall(h)).status).toBe(200)
    expect(h.built.length).toBe(2)
    // Passado o prazo curto, compila de novo.
    clock += SCHOOL_WALL_PRO_CACHE.ttlMs
    expect((await proCall(h)).status).toBe(200)
    expect(h.built.length).toBe(3)
  })

  test('o Pro que falhou não fica guardado', async () => {
    const h = harness(await sealedGame('pro'))
    h.failBuild(new Error('caiu'))
    expect(await code(await proCall(h))).toEqual([504, 'SCHOOL_WALL_RUNTIME_UNAVAILABLE'])
    h.failBuild(null)
    expect((await proCall(h)).status).toBe(200)
    expect((await proCall(h)).status).toBe(200)
    expect(h.built.length).toBe(1)
  })

  test('o cache do mural: uma execução por chave ao mesmo tempo, com prazo e teto de entradas', async () => {
    let clock = 0
    const memo = new SchoolWallMemo<string>({ maxEntries: 2, ttlMs: 1_000, now: () => clock })
    let runs = 0
    let open: (value: string) => void = () => {}
    const work = () => {
      runs += 1
      return new Promise<string>((resolve) => {
        open = resolve
      })
    }
    const a = memo.shared('a', work)
    const b = memo.shared('a', work)
    expect(runs).toBe(1)
    open('feito')
    expect(await Promise.all([a, b])).toEqual(['feito', 'feito'])
    expect(memo.get('a')).toBe('feito')
    // A falha não fica guardada.
    const failing = memo.shared('b', async () => {
      throw new Error('caiu')
    })
    expect(await failing.catch((error: Error) => error.message)).toBe('caiu')
    expect(memo.get('b')).toBeUndefined()
    // O teto de entradas tira a mais antiga; o prazo tira a vencida.
    memo.set('b', 'b')
    memo.set('c', 'c')
    expect([memo.get('a'), memo.get('b'), memo.get('c')]).toEqual([undefined, 'b', 'c'])
    clock += 1_000
    expect(memo.get('b')).toBeUndefined()
    // O prazo pedido nunca passa do prazo do cache (e o vencido nem entra).
    memo.set('d', 'd', 10_000)
    clock += 999
    expect(memo.get('d')).toBe('d')
    clock += 1
    expect(memo.get('d')).toBeUndefined()
    memo.set('e', 'e', 0)
    expect(memo.get('e')).toBeUndefined()
  })
})
