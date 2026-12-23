import { describe, expect, mock, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import {
  creationPartStorageKey,
  creationStorageKey,
  studioContentFingerprint,
} from '@sistemazero/core/creations'
import { canonicalLearnerLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import { prepareEditableStudioProject } from '@sistemazero/studio/editable-project-validation'
import { AuthorizeMultiplayerRoomRuntimeService } from '../../members/src/application/studio/authorize-multiplayer-room-runtime.service'
import { createStudioRuntimeHosts } from '../../members/src/domain/studio/runtime-hosts'
import { createStudioRuntimePolicy } from '../../members/src/domain/studio/runtime-policy'
import { authoringFixture } from '../../members/tests/fakes/studio-authoring-policy'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'

/**
 * Multiplayer na escola (origem `school-lesson-draft`, aprovada em 23/12/2026): abrir a sala da
 * turma no tablet com o rascunho confirmado do bloco do Estúdio da aula, e o ambiente Python do jogo
 * da sala pelo crachá. Primeiro o que nunca abre (sem sessão, sem prova, rascunho de outro perfil,
 * nada guardado, bytes trocados, voz gravada); depois o caminho que abre, com os endereços assinados
 * só das chaves do próprio rascunho e a prova HMAC junto do Bearer do crachá.
 */
mock.module('server-only', () => ({}))
const { createSchoolMultiplayerRoutes } = await import('../src/routes/school-multiplayer')

const PROFILE = '22222222-2222-4222-8222-222222222222'
const OTHER = '44444444-4444-4444-8444-444444444444'
const SESSION = '33333333-3333-4333-8333-333333333333'
const SCHOOL = '55555555-5555-4555-8555-555555555555'
const LESSON = '88888888-8888-4888-8888-888888888888'
const BLOCK = '99999999-9999-4999-8999-999999999999'
const ROOM = '77777777-7777-4777-8777-777777777777'
const BIRTH = '2026-12-05T12:00:00.123456Z'
const KEY = 'chave-do-pedido-0001'
const claims = {
  profileId: PROFILE,
  sessionId: SESSION,
  deviceId: randomUUID(),
  institutionId: SCHOOL,
  badgeId: randomUUID(),
  expiresAt: '2026-12-05T13:10:00.000Z',
}
const sha = (value: string) => createHash('sha256').update(value).digest('hex')

/** O rascunho do bloco como o C1 guarda: o manifesto selado (versão 2) e as partes. */
async function lessonDraft(
  options: {
    owner?: string
    asset?: Record<string, unknown>
    extensions?: Array<{ id: string; version: string; installedAt: number }>
  } = {},
) {
  const owner = options.owner ?? PROFILE
  const { createBlankProjectSnapshot } = await import('@sistemazero/studio/blank-project')
  const base = createBlankProjectSnapshot(BLOCK, 'Corrida no espaço')
  const asset = options.asset ?? {
    id: 'nave',
    name: 'nave',
    kind: 'image',
    dataUrl:
      'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    width: 1,
    height: 1,
  }
  const assetText = JSON.stringify(asset)
  const program = {
    ...base,
    kind: 'classic',
    assets: [],
    ...(options.extensions ? { installedExtensions: options.extensions } : {}),
  }
  const manifest = JSON.stringify({
    format: 'sz-studio-parts',
    version: 2,
    requirements: { envelopeVersion: 2, projectFormat: program.formatVersion, materials: 'legacy' },
    program,
    assets: [sha(assetText)],
  })
  const fingerprint = await studioContentFingerprint(
    copyStudioProjectJson({ ...program, assets: [asset] }),
  )
  if (!fingerprint) throw new Error('Impressão ausente')
  const revision = 3
  const main = canonicalLearnerLessonCreationObjectKey(
    owner,
    BIRTH,
    creationStorageKey(owner, 'lesson-studio', BLOCK, revision, 'kids'),
  )
  const part = canonicalLearnerLessonCreationObjectKey(
    owner,
    BIRTH,
    creationPartStorageKey(owner, 'lesson-studio', BLOCK, sha(assetText), 2, 'kids'),
  )
  const partGzip = gzipSync(assetText)
  return {
    fingerprint,
    revision,
    main,
    part,
    partHash: sha(assetText),
    partBytes: partGzip.byteLength,
    objects: new Map<string, Uint8Array>([
      [main, gzipSync(manifest)],
      [part, partGzip],
    ]),
    members: {
      item: { revision, contentFingerprint: fingerprint },
      storageRef: main,
      parts: [{ hash: sha(assetText), bytes: partGzip.byteLength, rev: 2 }],
      source: {
        identity: {
          kind: 'learner_profile',
          profileId: owner,
          creatorAccountSnapshotId: null,
          provenance: { kind: 'institution', institutionId: SCHOOL, registrationId: randomUUID() },
        },
        generationCreatedAt: BIRTH,
      },
    },
  }
}

type TabletCall = { path: string; method: string; body: unknown; headers: unknown; signed: boolean }

function harness(
  options: {
    session?: typeof claims | null
    objects?: Map<string, Uint8Array>
    members?: { authorizeMultiplayerRoomRuntime(input: never): Promise<GatewayResponse> }
  } = {},
) {
  const tabletCalls: TabletCall[] = []
  const hmacCalls: Array<{ path: string; body: unknown }> = []
  const signed: string[] = []
  let tabletReply: (path: string) => { status: number; body: unknown } = () => ({
    status: 201,
    body: { room: { roomId: ROOM, generation: 1 } },
  })
  let hmacReply: () => { status: number; body: unknown } = () => ({ status: 404, body: null })
  const objects = options.objects ?? new Map<string, Uint8Array>()
  const routes = createSchoolMultiplayerRoutes({
    tablet: {
      readSession: async () => (options.session === undefined ? claims : options.session),
      gatewayFetch: async <T = unknown>(
        path: string,
        opts: CallOpts = {},
        flags: { signed?: boolean } = {},
      ): Promise<GatewayResponse<T>> => {
        tabletCalls.push({
          path,
          method: opts.method ?? 'GET',
          body: opts.body,
          headers: opts.headers,
          signed: flags.signed === true,
        })
        const reply = tabletReply(path)
        return { status: reply.status, body: reply.body as T }
      },
    } as never,
    socketUrl: () => 'wss://borda.test',
    gateway: {
      gatewayFetchHmac: async (path, opts) => {
        hmacCalls.push({ path, body: opts.body })
        return hmacReply()
      },
    },
    members: (options.members ?? {
      async authorizeMultiplayerRoomRuntime() {
        return { status: 503, body: null }
      },
    }) as never,
    storage: {
      open: async (objectKey) => {
        const bytes = objects.get(objectKey)
        return bytes
          ? {
              body: new Blob([Uint8Array.from(bytes)]).stream(),
              contentType: 'application/gzip',
              contentLength: bytes.byteLength,
            }
          : null
      },
    },
    presignGet: async (key) => {
      signed.push(key)
      return `https://ugc.test/${key}?assinado=1`
    },
  })
  return {
    routes: routes.schoolMultiplayer,
    tabletCalls,
    hmacCalls,
    signed,
    answerTablet(fn: typeof tabletReply) {
      tabletReply = fn
    },
    answerHmac(fn: typeof hmacReply) {
      hmacReply = fn
    },
  }
}

function openRequest(
  body: unknown = { lessonId: LESSON, blockId: BLOCK },
  init: { session?: string | null; key?: string | null } = {},
) {
  const headers = new Headers({ 'content-type': 'application/json' })
  const session = init.session === undefined ? SESSION : init.session
  if (session) headers.set('x-sz-session', session)
  const key = init.key === undefined ? KEY : init.key
  if (key) headers.set('idempotency-key', key)
  return new Request('http://kids.test/api/escola/salas', {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  })
}

async function read(response: Response) {
  return { status: response.status, body: (await response.json()) as Record<string, unknown> }
}
const code = (body: Record<string, unknown>) => (body.error as { code?: string } | undefined)?.code

describe('abrir a sala da turma com o rascunho da aula', () => {
  test('sem o crachá, sem a prova da página ou com o corpo torto, nada sai daqui', async () => {
    const semSessao = harness({ session: null })
    expect((await semSessao.routes.createRoom.POST(openRequest())).status).toBe(401)
    const semProva = harness()
    expect(
      (await semProva.routes.createRoom.POST(openRequest(undefined, { session: null }))).status,
    ).toBe(409)
    const outra = harness()
    expect(
      (await outra.routes.createRoom.POST(openRequest(undefined, { session: randomUUID() })))
        .status,
    ).toBe(409)
    const torto = harness()
    for (const body of [
      { lessonId: LESSON },
      { lessonId: LESSON, blockId: 'nao-e-uuid' },
      { lessonId: LESSON, blockId: BLOCK, profileId: OTHER },
      { lessonId: LESSON, blockId: BLOCK, origin: { kind: 'saved-project', projectId: 'x' } },
    ])
      expect((await torto.routes.createRoom.POST(openRequest(body))).status).toBe(422)
    expect((await torto.routes.createRoom.POST(openRequest(undefined, { key: null }))).status).toBe(
      422,
    )
    for (const h of [semSessao, semProva, outra, torto]) {
      expect(h.hmacCalls.length).toBe(0)
      expect(h.tabletCalls.length).toBe(0)
      expect(h.signed.length).toBe(0)
    }
  })

  test('rascunho de outro perfil, nada guardado ou bytes trocados: nunca assina nem pede a sala', async () => {
    const mine = await lessonDraft()
    // O Members devolve o rascunho de OUTRO perfil: o BFF não confia.
    const other = await lessonDraft({ owner: OTHER })
    const alheio = harness({ objects: other.objects })
    alheio.answerHmac(() => ({ status: 200, body: other.members }))
    expect((await alheio.routes.createRoom.POST(openRequest())).status).toBe(502)
    // Nada confirmado ainda (o rascunho não subiu).
    const vazio = harness()
    vazio.answerHmac(() => ({
      status: 200,
      body: { item: null, storageRef: null, parts: [], source: mine.members.source },
    }))
    const naoGuardado = await read(await vazio.routes.createRoom.POST(openRequest()))
    expect([naoGuardado.status, code(naoGuardado.body)]).toEqual([409, 'SCHOOL_ROOM_NOT_SAVED'])
    // O endereço que o Members indicou não é o do rascunho (outro bloco ou outra revisão).
    const desviado = harness({ objects: mine.objects })
    desviado.answerHmac(() => ({
      status: 200,
      body: { ...mine.members, storageRef: mine.part },
    }))
    const fora = await read(await desviado.routes.createRoom.POST(openRequest()))
    expect([fora.status, code(fora.body)]).toEqual([409, 'SCHOOL_WALL_FILE_INVALID'])
    // A impressão não bate com os bytes: o jogo não é o da versão confirmada.
    const trocado = harness({ objects: mine.objects })
    trocado.answerHmac(() => ({
      status: 200,
      body: {
        ...mine.members,
        item: { revision: mine.revision, contentFingerprint: `v2:${'0'.repeat(64)}` },
      },
    }))
    const impressao = await read(await trocado.routes.createRoom.POST(openRequest()))
    expect([impressao.status, code(impressao.body)]).toEqual([409, 'SCHOOL_WALL_FILE_INVALID'])
    // A recusa interna do transporte nunca vira "outro aluno".
    const interno = harness()
    interno.answerHmac(() => ({ status: 401, body: { error: { code: 'UNAUTHORIZED' } } }))
    expect((await interno.routes.createRoom.POST(openRequest())).status).toBe(502)
    for (const h of [alheio, vazio, desviado, trocado, interno]) {
      expect(h.tabletCalls.length).toBe(0)
      expect(h.signed.length).toBe(0)
    }
  })

  test('a voz gravada da criança não vai à turma', async () => {
    const draft = await lessonDraft({
      asset: {
        id: 'fala',
        name: 'fala',
        kind: 'audio',
        dataUrl: 'data:audio/webm;base64,GkXfow==',
        capture: 'microphone',
      },
    })
    const h = harness({ objects: draft.objects })
    h.answerHmac(() => ({ status: 200, body: draft.members }))
    const voz = await read(await h.routes.createRoom.POST(openRequest()))
    expect(voz.status).toBe(409)
    expect(['SCHOOL_WALL_RECORDED_VOICE', 'SCHOOL_WALL_FILE_INVALID']).toContain(code(voz.body))
    expect(h.tabletCalls.length).toBe(0)
  })

  test('abre: o rascunho do crachá, conferido, com os endereços das chaves dele e a prova HMAC', async () => {
    const draft = await lessonDraft({
      extensions: [
        { id: 'game-2d', version: '1.0.0', installedAt: 1 },
        { id: 'multiplayer', version: '1.0.0', installedAt: 2 },
      ],
    })
    const h = harness({ objects: draft.objects })
    h.answerHmac(() => ({ status: 200, body: draft.members }))
    const aberta = await read(await h.routes.createRoom.POST(openRequest()))
    expect(aberta.status).toBe(201)
    expect(aberta.body).toEqual({ room: { roomId: ROOM, generation: 1 } })
    expect(h.hmacCalls).toEqual([
      {
        path: `/members/internal/school-student/lesson-creations/lesson-studio/${BLOCK}/download`,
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
    // Só as chaves do próprio rascunho são assinadas.
    expect(h.signed).toEqual([draft.main, draft.part])
    const [call] = h.tabletCalls
    expect(call?.path).toBe('/multiplayer/v1/rooms')
    expect(call?.method).toBe('POST')
    expect(call?.signed).toBe(true)
    // A escola e o perfil nunca vão no corpo: são os da sessão do crachá na borda.
    expect(call?.body).toEqual({
      origin: {
        kind: 'school-lesson-draft',
        lessonId: LESSON,
        blockId: BLOCK,
        revision: draft.revision,
        generationCreatedAt: BIRTH,
        source: { url: `https://ugc.test/${draft.main}?assinado=1` },
        parts: [
          {
            hash: draft.partHash,
            bytes: draft.partBytes,
            rev: 2,
            url: `https://ugc.test/${draft.part}?assinado=1`,
          },
        ],
      },
    })
    // A chave de idempotência é presa à revisão e à impressão (outra versão, outra sala).
    const key = (call?.headers as Record<string, string>)['idempotency-key']
    expect(key).toMatch(/^sala-[A-Za-z0-9_-]{43}$/)
    expect(key).not.toContain(KEY)
    // A recusa do serviço de salas (a turma, o combinado, os limites) volta com o código.
    h.answerTablet(() => ({ status: 403, body: { error: { code: 'SPACE_FORBIDDEN' } } }))
    const recusada = await read(await h.routes.createRoom.POST(openRequest()))
    expect([recusada.status, code(recusada.body)]).toEqual([403, 'SPACE_FORBIDDEN'])
  })
})

describe('o ambiente Python do jogo da sala da turma', () => {
  async function python() {
    const f = await authoringFixture('python', 'classic')
    const project = await prepareEditableStudioProject(f.project)
    if (project?.programmingLanguage !== 'python') throw new Error('Python fixture')
    const service = new AuthorizeMultiplayerRoomRuntimeService(
      await createStudioRuntimePolicy(
        f.configuration,
        createStudioRuntimeHosts(f.configuration.catalog, [
          { runtime: project.runtime, origin: 'https://runtime.test' },
        ]),
      ),
    )
    const asked: unknown[] = []
    const h = harness({
      members: {
        async authorizeMultiplayerRoomRuntime(input: never) {
          asked.push(input)
          return { status: 200, body: await service.execute(input) }
        },
      },
    })
    return { project, h, asked }
  }
  const pyRequest = (body: unknown, session: string | null = SESSION) =>
    new Request(`http://kids.test/api/escola/salas/${ROOM}/ambiente-python`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...(session ? { 'x-sz-session': session } : {}),
      },
      body: JSON.stringify(body),
    })
  const ctx = (roomId = ROOM) => ({ params: Promise.resolve({ roomId }) })

  test('sem prova, sem lugar, outra geração ou jogo que não é Python: o Members nem é perguntado', async () => {
    const { project, h, asked } = await python()
    expect((await h.routes.roomPython.POST(pyRequest({ generation: 2 }, null), ctx())).status).toBe(
      409,
    )
    expect((await h.routes.roomPython.POST(pyRequest({ generation: 0 }), ctx())).status).toBe(422)
    expect(
      (await h.routes.roomPython.POST(pyRequest({ generation: 2 }), ctx('nao-e-uuid'))).status,
    ).toBe(422)
    // Sem lugar na sala da turma (de outra turma): a recusa da sala segue como veio.
    h.answerTablet(() => ({ status: 403, body: { error: { code: 'SPACE_FORBIDDEN' } } }))
    const semLugar = await read(await h.routes.roomPython.POST(pyRequest({ generation: 2 }), ctx()))
    expect([semLugar.status, code(semLugar.body)]).toEqual([403, 'SPACE_FORBIDDEN'])
    // A sala foi retomada: a geração da página não vale.
    h.answerTablet(() => ({
      status: 200,
      body: { project, rules: {}, declarationRules: {}, generation: 3 },
    }))
    const velha = await read(await h.routes.roomPython.POST(pyRequest({ generation: 2 }), ctx()))
    expect([velha.status, code(velha.body)]).toEqual([409, 'STALE_GENERATION'])
    expect(asked.length).toBe(0)
  })

  test('com lugar e a geração certa: só rodar e pausar, no contexto da sala, pelo crachá', async () => {
    const { project, h, asked } = await python()
    h.answerTablet(() => ({
      status: 200,
      body: { project, rules: {}, declarationRules: {}, generation: 2 },
    }))
    const ok = await read(await h.routes.roomPython.POST(pyRequest({ generation: 2 }), ctx()))
    expect(ok.status).toBe(200)
    expect(ok.body.context).toEqual({ kind: 'multiplayer-room', roomId: ROOM, generation: 2 })
    const capabilities = ok.body.capabilities as string[]
    expect(capabilities).toContain('execute')
    expect(capabilities.every((c) => c === 'execute' || c === 'pause')).toBe(true)
    // O jogo foi lido pela borda com o crachá (só quem tem lugar o recebe).
    expect(h.tabletCalls.map((c) => [c.method, c.path, c.signed])).toEqual([
      ['GET', `/multiplayer/v1/rooms/${ROOM}/artifact`, false],
    ])
    expect(asked).toHaveLength(1)
  })
})
