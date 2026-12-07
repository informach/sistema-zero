import { describe, expect, mock, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { gzipSync } from 'node:zlib'
import {
  creationPartStorageKey,
  creationStorageKey,
  studioContentFingerprint,
} from '@sistemazero/core/creations'
import { canonicalLearnerLessonCreationObjectKey } from '@sistemazero/core/creations/lesson-creation-intent'
import { normalizeSchoolWallQuery } from '@sistemazero/core/institutions'
import { copyStudioProjectJson } from '@sistemazero/core/studio/project-json'
import type { CallOpts, GatewayResponse } from '../src/server/gateway'

/**
 * C4 (Sistema Zero Escola, S03): o BFF do mural da escola no tablet. A sessão do crachá e a prova da
 * página em toda chamada (também nas leituras); jogar lê os bytes da versão aprovada no servidor,
 * deriva os endereços e confere a impressão (nenhum endereço assinado vai ao navegador); mandar lê
 * a versão confirmada do rascunho da aula pelo C1, confere os bytes e manda a revisão e a impressão.
 * D2: Python e Pro em `school-wall-runtime-bff.test.ts`. A recusa da borda volta só com o status e o código.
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

/** O jogo guardado como o C1 guarda: o manifesto selado (versão 2) e as partes. */
async function studioGame(
  owner: string,
  options: { name?: string; revision?: number; asset?: Record<string, unknown> } = {},
) {
  const { createBlankProjectSnapshot } = await import('@sistemazero/studio/blank-project')
  const base = createBlankProjectSnapshot(BLOCK, options.name ?? 'Meu jogo')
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
  }
  const requirements = {
    envelopeVersion: 2,
    projectFormat: program.formatVersion,
    materials: 'legacy',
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
    fingerprint: fingerprint,
    revision,
    objects: new Map<string, Uint8Array>([
      [main, gzipSync(manifest)],
      [part, partGzip],
    ]),
    download: {
      profileId: owner,
      lessonId: LESSON,
      blockId: BLOCK,
      item: {
        revision,
        contentFingerprint: fingerprint,
        formatVersion: 2,
        kind: 'classic',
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
  title: 'O farol que pisca',
  authorNickname: 'Bruno T.',
  className: '5º ano B',
  mine: false,
  state: 'no_mural',
  createdAt: '2026-12-06T12:00:00.000Z',
  reason: null,
  ...patch,
})

function harness(
  options: { session?: typeof claims | null; objects?: Map<string, Uint8Array> } = {},
) {
  const tabletCalls: Array<{ path: string; method: string; body: unknown; query: unknown }> = []
  const hmacCalls: Array<{ path: string; body: unknown }> = []
  const opened: string[] = []
  let tabletReply: (path: string) => { status: number; body: unknown } = () => ({
    status: 200,
    body: {},
  })
  let hmacReply: (path: string) => { status: number; body: unknown } = () => ({
    status: 200,
    body: {},
  })
  const objects = options.objects ?? new Map<string, Uint8Array>()
  const routes = createSchoolWallRoutes({
    tablet: {
      readSession: async () => (options.session === undefined ? claims : options.session),
      gatewayFetch: async <T = unknown>(
        path: string,
        opts: CallOpts = {},
      ): Promise<GatewayResponse<T>> => {
        tabletCalls.push({
          path,
          method: opts.method ?? 'GET',
          body: opts.body,
          query: opts.query,
        })
        const reply = tabletReply(path)
        return { status: reply.status, body: reply.body as T }
      },
    },
    gateway: {
      gatewayFetchHmac: async (path, opts) => {
        hmacCalls.push({ path, body: opts.body })
        return hmacReply(path)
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
    },
  })
  return {
    routes,
    tabletCalls,
    hmacCalls,
    opened,
    answerTablet(fn: typeof tabletReply) {
      tabletReply = fn
    },
    answerHmac(fn: typeof hmacReply) {
      hmacReply = fn
    },
  }
}

const req = (path: string, init: RequestInit = {}, session: string | null = SESSION) =>
  new Request(`http://kids.test/api/escola/mural${path}`, {
    ...init,
    headers: {
      'content-type': 'application/json',
      ...(session ? { 'x-sz-session': session } : {}),
      ...(init.headers ?? {}),
    },
  })
const ctx = (postId = POST) => ({ params: Promise.resolve({ postId }) })

describe('C4: o BFF do mural da escola no tablet', () => {
  test('toda chamada pede a sessão do crachá de agora e a prova da página, também a leitura', async () => {
    const h = harness()
    h.answerTablet(() => ({
      status: 200,
      body: {
        schoolName: 'Escola Ipê Amarelo',
        canPublish: true,
        paused: false,
        view: 'todos',
        items: [postView()],
        nextCursor: null,
      },
    }))
    expect((await h.routes.schoolWall.GET(req('', {}, null))).status).toBe(409)
    expect((await h.routes.schoolWall.GET(req('', {}, randomUUID()))).status).toBe(409)
    expect((await harness({ session: null }).routes.schoolWall.GET(req(''))).status).toBe(401)
    expect(h.tabletCalls.length).toBe(0)
    const list = await h.routes.schoolWall.GET(req('?visao=turma&q=farol'))
    expect(list.status).toBe(200)
    expect(list.headers.get('cache-control')).toBe('private, no-store')
    expect(h.tabletCalls[0]).toMatchObject({
      path: '/institutions/school-student/wall',
      query: { view: 'turma', q: 'farol' },
    })
    // A forma torta do serviço não chega à página.
    h.answerTablet(() => ({ status: 200, body: { items: [{ nome: 'Bruno Tavares' }] } }))
    expect((await h.routes.schoolWall.GET(req(''))).status).toBe(502)
    // A recusa volta só com o status e o código.
    h.answerTablet(() => ({
      status: 403,
      body: { error: { code: 'SCHOOL_WALL_CLOSED', message: 'segredo' } },
    }))
    const closed = await h.routes.schoolWall.GET(req(''))
    expect(closed.status).toBe(403)
    expect(await closed.json()).toEqual({ error: { code: 'SCHOOL_WALL_CLOSED' } })
  })

  test('revisão final: a busca longa vai cortada como no serviço, nunca some da consulta', async () => {
    const h = harness()
    h.answerTablet(() => ({
      status: 200,
      body: {
        schoolName: 'Escola Ipê Amarelo',
        canPublish: true,
        paused: false,
        view: 'todos',
        items: [],
        nextCursor: null,
      },
    }))
    // 130 letras (passa do teto antigo de 120): vai a busca normalizada e cortada em 60.
    const long = `  farol ${'á'.repeat(122)}  `
    expect((await h.routes.schoolWall.GET(req(`?q=${encodeURIComponent(long)}`))).status).toBe(200)
    const sent = (h.tabletCalls.at(-1)?.query as { q?: string } | undefined)?.q
    expect(sent).toBe(normalizeSchoolWallQuery(long) ?? 'ausente')
    expect([...(sent ?? '')].length).toBe(60)
    expect(sent?.startsWith('farol ')).toBe(true)
    // Só espaços: sem busca.
    await h.routes.schoolWall.GET(req(`?q=${encodeURIComponent('   ')}`))
    expect((h.tabletCalls.at(-1)?.query as { q?: string } | undefined)?.q).toBeUndefined()
  })

  test('revisão do C4: o "Ver mais" leva o cursor ao serviço e traz o próximo; o torto é 400', async () => {
    const h = harness()
    const cursor = `2026-12-06T12:00:00.123456Z|${POST}`
    const next = `2026-12-06T11:00:00.000001Z|${AUTHOR}`
    h.answerTablet(() => ({
      status: 200,
      body: {
        schoolName: 'Escola Ipê Amarelo',
        canPublish: true,
        paused: false,
        view: 'todos',
        items: [postView()],
        nextCursor: next,
      },
    }))
    const page = await h.routes.schoolWall.GET(
      req(`?visao=todos&cursor=${encodeURIComponent(cursor)}`),
    )
    expect(page.status).toBe(200)
    expect(((await page.json()) as { nextCursor: string | null }).nextCursor).toBe(next)
    expect(h.tabletCalls.at(-1)).toMatchObject({ query: { view: 'todos', cursor } })
    // O cursor torto não vira "sem cursor" (a primeira página de novo): 400 sem chamar o serviço.
    const calls = h.tabletCalls.length
    for (const bad of ['torto', `2026-12-06T12:00:00Z|${POST}`, 'x'.repeat(300)]) {
      const refused = await h.routes.schoolWall.GET(req(`?cursor=${encodeURIComponent(bad)}`))
      expect(refused.status).toBe(400)
      expect(await refused.json()).toEqual({ error: { code: 'VALIDATION_ERROR' } })
    }
    expect(h.tabletCalls.length).toBe(calls)
    // O serviço que devolve um cursor torto não chega à página.
    h.answerTablet(() => ({
      status: 200,
      body: {
        schoolName: 'Escola Ipê Amarelo',
        canPublish: true,
        paused: false,
        view: 'todos',
        items: [],
        nextCursor: 'torto',
      },
    }))
    expect((await h.routes.schoolWall.GET(req(''))).status).toBe(502)
  })

  test('jogar: os bytes da versão aprovada lidos no servidor, os endereços derivados aqui', async () => {
    const game = await studioGame(AUTHOR)
    const h = harness({ objects: game.objects })
    h.answerTablet(() => ({ status: 200, body: { post: postView(), download: game.download } }))
    const played = await h.routes.schoolWallPlay.POST(
      req(`/${POST}/jogar`, { method: 'POST' }),
      ctx(),
    )
    expect(played.status).toBe(200)
    const body = (await played.json()) as {
      post: { authorNickname: string }
      project: { id: string }
    }
    expect(body.post.authorNickname).toBe('Bruno T.')
    expect(body.project.id).toBe(BLOCK)
    // Nenhum endereço do armazenamento vai à página.
    expect(JSON.stringify(body).includes('subject-lesson-creations')).toBe(false)
    expect(h.opened.length).toBe(2)
    // Um endereço que não é o derivado da geração do autor: nada é lido.
    const forged = harness({ objects: game.objects })
    forged.answerTablet(() => ({
      status: 200,
      body: {
        post: postView(),
        download: { ...game.download, storageRef: `${game.download.storageRef}x` },
      },
    }))
    const refused = await forged.routes.schoolWallPlay.POST(
      req(`/${POST}/jogar`, { method: 'POST' }),
      ctx(),
    )
    expect([
      refused.status,
      ((await refused.json()) as { error: { code: string } }).error.code,
    ]).toEqual([409, 'SCHOOL_WALL_FILE_INVALID'])
    expect(forged.opened.length).toBe(0)
    // Os bytes de outra versão (a impressão não confere): recusa.
    const other = await studioGame(AUTHOR, { name: 'Outro jogo' })
    const swapped = harness({ objects: other.objects })
    swapped.answerTablet(() => ({
      status: 200,
      body: { post: postView(), download: game.download },
    }))
    expect(
      (await swapped.routes.schoolWallPlay.POST(req(`/${POST}/jogar`, { method: 'POST' }), ctx()))
        .status,
    ).toBe(409)
    // Revogado ou mudado no serviço: a recusa dele, sem ler nada.
    const revoked = harness({ objects: game.objects })
    revoked.answerTablet(() => ({
      status: 404,
      body: { error: { code: 'SCHOOL_WALL_POST_NOT_FOUND' } },
    }))
    expect(
      (await revoked.routes.schoolWallPlay.POST(req(`/${POST}/jogar`, { method: 'POST' }), ctx()))
        .status,
    ).toBe(404)
    expect(revoked.opened.length).toBe(0)
  })

  test('mandar: a versão confirmada do C1 do próprio crachá, conferida, e só então o serviço', async () => {
    const game = await studioGame(PROFILE)
    const h = harness({ objects: game.objects })
    const requestId = randomUUID()
    h.answerHmac(() => ({
      status: 200,
      body: {
        item: { revision: game.revision, contentFingerprint: game.fingerprint },
        storageRef: game.download.storageRef,
        parts: game.download.parts,
        source: {
          identity: {
            kind: 'learner_profile',
            profileId: PROFILE,
            creatorAccountSnapshotId: null,
            provenance: {
              kind: 'institution',
              institutionId: SCHOOL,
              registrationId: randomUUID(),
            },
          },
          generationCreatedAt: BIRTH,
        },
      },
    }))
    h.answerTablet(() => ({
      status: 201,
      body: { post: postView({ mine: true, state: 'esperando' }), created: true },
    }))
    const body = JSON.stringify({ lessonId: LESSON, blockId: BLOCK, requestId })
    const sent = await h.routes.schoolWallSubmit.POST(req('/enviar', { method: 'POST', body }))
    expect(sent.status).toBe(201)
    expect(h.hmacCalls[0]?.path).toBe(
      `/members/internal/school-student/lesson-creations/lesson-studio/${BLOCK}/download`,
    )
    expect(h.hmacCalls[0]?.body).toMatchObject({
      lessonId: LESSON,
      actor: { kind: 'school_student', school: { profileId: PROFILE, sessionId: SESSION } },
    })
    expect(h.tabletCalls.at(-1)).toMatchObject({
      path: '/institutions/school-student/wall/posts',
      method: 'POST',
      body: {
        lessonId: LESSON,
        blockId: BLOCK,
        revision: game.revision,
        contentFingerprint: game.fingerprint,
        requestId,
      },
    })
    // Nada guardado: não manda.
    const empty = harness()
    empty.answerHmac(() => ({
      status: 200,
      body: {
        item: null,
        storageRef: null,
        parts: [],
        source: { identity: {}, generationCreatedAt: BIRTH },
      },
    }))
    const notSaved = await empty.routes.schoolWallSubmit.POST(
      req('/enviar', { method: 'POST', body }),
    )
    expect([
      notSaved.status,
      ((await notSaved.json()) as { error: { code: string } }).error.code,
    ]).toEqual([409, 'SCHOOL_WALL_NOT_SAVED'])
    expect(empty.tabletCalls.length).toBe(0)
    // A fonte de outro perfil: nunca manda (o jogo é do crachá de agora).
    const other = harness({ objects: game.objects })
    other.answerHmac(() => ({
      status: 200,
      body: {
        item: { revision: game.revision, contentFingerprint: game.fingerprint },
        storageRef: game.download.storageRef,
        parts: game.download.parts,
        source: {
          identity: {
            kind: 'learner_profile',
            profileId: AUTHOR,
            creatorAccountSnapshotId: randomUUID(),
          },
          generationCreatedAt: BIRTH,
        },
      },
    }))
    expect(
      (await other.routes.schoolWallSubmit.POST(req('/enviar', { method: 'POST', body }))).status,
    ).toBe(502)
    expect(other.tabletCalls.length).toBe(0)
    // O 401 do token interno nunca chega como "outro aluno".
    const internal = harness()
    internal.answerHmac(() => ({ status: 401, body: { error: { code: 'UNAUTHORIZED' } } }))
    expect(
      (await internal.routes.schoolWallSubmit.POST(req('/enviar', { method: 'POST', body })))
        .status,
    ).toBe(502)
    // Corpo torto: 400.
    expect(
      (
        await h.routes.schoolWallSubmit.POST(
          req('/enviar', { method: 'POST', body: '{"lessonId":"x"}' }),
        )
      ).status,
    ).toBe(400)
  })

  test('proteção do menor: o jogo com a voz gravada da criança não vai à turma nem abre nela', async () => {
    const voices = [
      {
        id: 'fala-3',
        name: 'fala-3',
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
    for (const asset of voices) {
      // Quem manda lê a frase com "a sua voz"; o colega que só joga, a frase neutra.
      const toAuthor = [
        409,
        'SCHOOL_WALL_RECORDED_VOICE',
        'Este projeto tem a sua voz gravada. Para mostrar para todo mundo, tire as falas gravadas antes.',
      ]
      const toViewer = [409, 'SCHOOL_WALL_RECORDED_VOICE', 'Este jogo não pode ser aberto aqui.']
      const read = async (response: Response) => {
        const body = (await response.json()) as { error: { code: string; message?: string } }
        return [response.status, body.error.code, body.error.message]
      }
      // Jogar: os bytes da versão aprovada são conferidos e o jogo não abre.
      const game = await studioGame(AUTHOR, { asset })
      const played = harness({ objects: game.objects })
      played.answerTablet(() => ({
        status: 200,
        body: { post: postView(), download: game.download },
      }))
      expect(
        await read(
          await played.routes.schoolWallPlay.POST(req(`/${POST}/jogar`, { method: 'POST' }), ctx()),
        ),
      ).toEqual(toViewer)
      // Mandar: o serviço das escolas nem é chamado.
      const mine = await studioGame(PROFILE, { asset })
      const h = harness({ objects: mine.objects })
      h.answerHmac(() => ({
        status: 200,
        body: {
          item: { revision: mine.revision, contentFingerprint: mine.fingerprint },
          storageRef: mine.download.storageRef,
          parts: mine.download.parts,
          source: {
            identity: {
              kind: 'learner_profile',
              profileId: PROFILE,
              creatorAccountSnapshotId: null,
              provenance: {
                kind: 'institution',
                institutionId: SCHOOL,
                registrationId: randomUUID(),
              },
            },
            generationCreatedAt: BIRTH,
          },
        },
      }))
      const body = JSON.stringify({ lessonId: LESSON, blockId: BLOCK, requestId: randomUUID() })
      expect(
        await read(await h.routes.schoolWallSubmit.POST(req('/enviar', { method: 'POST', body }))),
      ).toEqual(toAuthor)
      expect(h.tabletCalls).toEqual([])
    }
    // O som `fala-1` enviado do computador, sem a marca, é um som qualquer: o jogo abre.
    const plain = await studioGame(AUTHOR, {
      asset: {
        id: 'fala-1',
        name: 'fala-1',
        kind: 'audio',
        dataUrl: 'data:audio/mpeg;base64,CCCC',
      },
    })
    const opened = harness({ objects: plain.objects })
    opened.answerTablet(() => ({
      status: 200,
      body: { post: postView(), download: plain.download },
    }))
    expect(
      (await opened.routes.schoolWallPlay.POST(req(`/${POST}/jogar`, { method: 'POST' }), ctx()))
        .status,
    ).toBe(200)
  })

  test('tirar o envio e o jogo do mural pelo serviço', async () => {
    const h = harness()
    h.answerTablet((path) =>
      path.endsWith('/withdraw')
        ? { status: 200, body: { withdrawn: true } }
        : { status: 200, body: postView({ mine: true, state: 'mudou', reason: null }) },
    )
    const withdrawn = await h.routes.schoolWallWithdraw.POST(
      req(`/${POST}/cancelar`, { method: 'POST' }),
      ctx(),
    )
    expect(await withdrawn.json()).toEqual({ withdrawn: true })
    const post = await h.routes.schoolWallPost.GET(req(`/${POST}`), ctx())
    expect(((await post.json()) as { state: string }).state).toBe('mudou')
    expect((await h.routes.schoolWallPost.GET(req('/x'), ctx('x'))).status).toBe(400)
  })
})
