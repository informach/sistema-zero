import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { createEmptyProject } from '@sistemazero/studio/project'

// Famílias e Escolas, lote 17 (contrato `docs/familias-e-escolas/contratos/lote-17-mural.md`,
// seções 4.5 e 16.6): o BFF publica no mural escolhido. Sem `wall`, o pedido ao hub é o de hoje
// (os cursos gravados publicam como antes); com o mural da escola, o `spaceSlug` dele e sem a tag
// do desafio; `wall` torto = 400; o adulto ignora o campo; na troca, tudo o que recusa sem efeito
// vem antes do `move` (o jogo mudado sem o serviço de versões não move nada), com o jogo igual não
// há `SHOWCASE_UNCHANGED` e o post só é atualizado se o texto ou a capa mudaram, e a falha depois
// de mover responde `moved` com o aviso; o `status` traz o mural do post e o `muralUrl` dele.
// Projeto clássico sem o serviço de versões: nada de rede externa.

mock.module('server-only', () => ({}))
process.env.JWT_HS256_SECRET ??= 'wall-publish-test-secret-with-32-characters!'
const env = await import('../src/lib/env')
const storage = await import('../src/server/r2')
const { createStudioRoutes } = await import('../src/routes/studio')

afterEach(() => {
  mock.restore()
})

const SCHOOL = '0b6f2c1e-8d4a-4c3b-9a71-2f5e8d9c1a00'
const SCHOOL_SLUG = `mural-${SCHOOL}`
const CREATORS = 'mural-dos-criadores'

type Body = Record<string, unknown>

function fixture(audience: 'kids' | 'adult' = 'kids') {
  const objects = new Map<string, Uint8Array>()
  spyOn(env, 'getEnv').mockReturnValue({
    ...env.getEnv(),
    STUDIO_PRO_RUNTIME_URL: undefined,
    STUDIO_PRO_RUNTIME_TOKEN: undefined,
  })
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
      ? { contentType: 'application/json', contentLength: objects.get(key)!.length, etag: 'x' }
      : null,
  )
  spyOn(storage, 'r2GetObjectPrivate').mockImplementation(async (key) => {
    const bytes = objects.get(key)
    if (!bytes) throw new storage.PrivateObjectNotFoundError(key)
    return {
      body: new Blob([new Uint8Array(bytes)]).stream(),
      contentType: 'application/json',
      contentLength: bytes.length,
    }
  })

  const calls: Array<[string, Body]> = []
  const project = createEmptyProject('wall-game', 'Jogo do mural')
  const state = {
    existing: null as {
      id: string
      playId: string
      wall?: { slug: string }
      title?: string
      body?: string
      coverImageUrl?: string | null
    } | null,
    moveStatus: 200,
    updateStatus: 200,
    sourceWall: null as { slug: string } | null,
    // O projeto que vai no formulário (Estúdio livre) e na entrega (aula).
    project: JSON.parse(JSON.stringify(project)) as Record<string, unknown>,
  }
  const lessonId = crypto.randomUUID()
  const blockId = crypto.randomUUID()
  const reservation = (input: Body) => {
    if (state.existing)
      return {
        status: 200,
        body: {
          state: 'existing',
          playId: state.existing.playId,
          thread: {
            id: state.existing.id,
            playId: state.existing.playId,
            status: 'visible',
            title: state.existing.title ?? 'Pula pula',
            body: state.existing.body ?? 'Um jogo de pular.',
            coverImageUrl: state.existing.coverImageUrl ?? null,
          },
          ...(state.existing.wall ? { wall: state.existing.wall } : {}),
        },
      }
    return {
      status: 200,
      body: {
        state: 'reserved',
        reservationId: crypto.randomUUID(),
        playId: crypto.randomUUID(),
        snapshotHash: input.snapshotHash,
      },
    }
  }
  const created = (input: Body) => ({
    status: 200,
    body: {
      thread: {
        id: 'thread-1',
        playId: input.playId,
        status: 'visible',
        coverImageUrl: null,
      },
      deduped: false,
    },
  })
  const updated = (input: Body) =>
    state.updateStatus !== 200
      ? { status: state.updateStatus, body: null }
      : {
          status: 200,
          body: {
            thread: {
              id: 'thread-moved',
              playId: input.playId,
              status: 'visible',
              coverImageUrl: input.coverImageUrl ?? null,
            },
            previousCoverUrl: null,
            updated: true,
          },
        }
  const hub = {
    prepareShowcaseThreadStudio: async (input: Body) => {
      calls.push(['prepare', structuredClone(input)])
      return reservation(input)
    },
    prepareShowcaseThreadStudioStandalone: async (input: Body) => {
      calls.push(['prepare', structuredClone(input)])
      return reservation(input)
    },
    createShowcaseThreadStudio: async (input: Body) => {
      calls.push(['create', structuredClone(input)])
      return created(input)
    },
    createShowcaseThreadStudioStandalone: async (input: Body) => {
      calls.push(['create', structuredClone(input)])
      return created(input)
    },
    updateShowcaseThreadStudio: async (input: Body) => {
      calls.push(['update', structuredClone(input)])
      return updated(input)
    },
    updateShowcaseThreadStudioStandalone: async (input: Body) => {
      calls.push(['update', structuredClone(input)])
      return updated(input)
    },
    moveShowcase: async (input: Body) => {
      calls.push(['move', structuredClone(input)])
      if (state.moveStatus !== 200)
        return {
          status: state.moveStatus,
          body: {
            error: {
              code: 'WALL_CLOSED',
              message: 'Este mural não está aberto para publicar agora.',
            },
          },
        }
      return {
        status: 200,
        body: {
          moved: true,
          thread: { id: 'thread-moved', playId: input.playId, status: 'visible' },
          wall: { slug: input.spaceSlug },
        },
      }
    },
    showcaseSource: async (input: Body) => {
      calls.push(['source', structuredClone(input)])
      return {
        status: 200,
        body: {
          thread: {
            id: 'thread-9',
            playId: '11111111-1111-4111-8111-111111111111',
            title: 'Jogo',
            body: 'Resumo',
            coverImageUrl: null,
            status: 'visible',
          },
          ...(state.sourceWall ? { wall: state.sourceWall } : {}),
        },
      }
    },
  }
  const members = {
    getShowcasePayload: async () => ({
      status: 200,
      body: {
        eligible: true,
        title: 'Aula',
        summary: 'Resumo',
        defaultCoverUrl: 'https://media.test/capa-da-aula.webp',
        chain: null,
        courseId: crypto.randomUUID(),
        audience,
      },
    }),
    getOwnStudioSubmission: async () => ({ status: 200, body: { project: state.project } }),
  }
  const routes = createStudioRoutes({
    audience,
    hub: hub as never,
    members: members as never,
    media: {
      requireUploadSession: async () => ({
        id: crypto.randomUUID(),
        role: audience === 'adult' ? 'admin' : 'student',
        activeProfile: audience === 'kids' ? { accountId: crypto.randomUUID() } : undefined,
      }),
    } as never,
  })

  const form = (fields: Record<string, string>) => {
    const data = new FormData()
    data.set('clientIdempotencyKey', crypto.randomUUID())
    data.set('description', 'Um jogo de pular.')
    data.set(
      'project',
      new File([JSON.stringify(state.project)], 'project.json', { type: 'application/json' }),
    )
    for (const [key, value] of Object.entries(fields)) data.set(key, value)
    return data
  }
  // O upload exige o Content-Length (`rejectOversizedRequest`), como o navegador manda.
  const multipart = async (path: string, body: FormData) => {
    const request = new Request(`https://kids.test${path}`, { method: 'POST', body })
    request.headers.set('Content-Length', String((await request.clone().arrayBuffer()).byteLength))
    return request
  }
  const publishFree = async (fields: Record<string, string> = {}) =>
    routes.studioPublishStandalone.POST(
      await multipart('/api/studio/publish-standalone', form({ title: 'Pula pula', ...fields })),
    )
  const publishLesson = async (fields: Record<string, string> = {}) =>
    routes.studioPublish.POST(
      await multipart('/api/studio/publish', form({ lessonId, blockId, title: 'Aula', ...fields })),
    )
  const status = () =>
    routes.studioPublication.POST(
      new Request('https://kids.test/api/studio/publication', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          operation: 'status',
          context: { kind: 'lesson', lessonId, blockId },
        }),
      }),
    )
  const bodiesOf = (kind: string) => calls.filter(([name]) => name === kind).map(([, body]) => body)
  return { routes, calls, state, project, publishFree, publishLesson, status, bodiesOf }
}

const LESSON_PREPARE_KEYS = [
  'blockId',
  'clientIdempotencyKey',
  'description',
  'lessonId',
  'publisher',
  'snapshotHash',
  'spaceSlug',
  'studioMeta',
]
const FREE_PREPARE_KEYS = [
  'challengeKey',
  'clientIdempotencyKey',
  'description',
  'publisher',
  'snapshotHash',
  'sourceProjectId',
  'spaceSlug',
  'studioMeta',
  'title',
]

describe('publicar no mural escolhido (lote 17)', () => {
  test('sem wall, o pedido ao hub é o de hoje (aula e Estúdio livre)', async () => {
    const f = fixture()
    const lesson = await f.publishLesson()
    expect(lesson.status).toBe(200)
    const free = await f.publishFree({ challengeKey: 'm:2026-11' })
    expect(free.status).toBe(200)
    const [lessonPrepare, freePrepare] = f.bodiesOf('prepare')
    expect(Object.keys(lessonPrepare ?? {}).sort()).toEqual(LESSON_PREPARE_KEYS)
    expect(Object.keys(freePrepare ?? {}).sort()).toEqual(FREE_PREPARE_KEYS)
    expect(lessonPrepare?.spaceSlug).toBe(CREATORS)
    expect(freePrepare).toMatchObject({ spaceSlug: CREATORS, challengeKey: 'm:2026-11' })
    for (const body of f.bodiesOf('create')) expect(body.spaceSlug).toBe(CREATORS)
    expect(await lesson.json()).toMatchObject({ muralUrl: '/mural-dos-criadores?thread=thread-1' })
    expect(f.bodiesOf('move')).toEqual([])
  })

  test('com o mural da escola: o spaceSlug dele, sem a tag do desafio e o muralUrl dele', async () => {
    const f = fixture()
    const free = await f.publishFree({ wall: SCHOOL_SLUG, challengeKey: 'm:2026-11' })
    expect(free.status).toBe(200)
    expect(await free.json()).toMatchObject({ muralUrl: `/murais/${SCHOOL}?thread=thread-1` })
    expect(f.bodiesOf('prepare')[0]).toMatchObject({ spaceSlug: SCHOOL_SLUG, challengeKey: null })
    expect(f.bodiesOf('create')[0]).toMatchObject({ spaceSlug: SCHOOL_SLUG, challengeKey: null })
    const lesson = await f.publishLesson({ wall: SCHOOL_SLUG })
    expect(lesson.status).toBe(200)
    expect(f.bodiesOf('prepare')[1]).toMatchObject({ spaceSlug: SCHOOL_SLUG })
    expect(f.bodiesOf('create')[1]).toMatchObject({ spaceSlug: SCHOOL_SLUG })
  })

  test('wall fora do vocabulário: 400, sem ir ao hub', async () => {
    const f = fixture()
    for (const wall of ['clube-dos-criadores', 'mural-123', `mural-${SCHOOL.toUpperCase()}`]) {
      expect((await f.publishFree({ wall })).status).toBe(400)
      expect((await f.publishLesson({ wall })).status).toBe(400)
    }
    expect(f.calls).toEqual([])
  })

  test('o adulto ignora o campo', async () => {
    const f = fixture('adult')
    const free = await f.publishFree({ wall: SCHOOL_SLUG })
    expect(free.status).toBe(200)
    expect(f.bodiesOf('prepare')[0]).toMatchObject({ spaceSlug: 'mural-dos-criadores-adulto' })
    expect(await free.json()).toMatchObject({
      muralUrl: '/mural-dos-criadores-adulto?thread=thread-1',
    })
  })

  test('a troca com o jogo e o texto iguais: move, sem SHOWCASE_UNCHANGED nem update', async () => {
    const f = fixture()
    // A primeira publicação guarda o jogo (o retrato do link), nos Criadores.
    const first = await f.publishFree()
    expect(first.status).toBe(200)
    const playId = String(f.bodiesOf('create')[0]?.playId)
    f.state.existing = { id: 'thread-1', playId, wall: { slug: CREATORS } }

    const moved = await f.publishFree({ wall: SCHOOL_SLUG })
    expect(moved.status).toBe(200)
    expect(await moved.json()).toEqual({
      muralUrl: `/murais/${SCHOOL}?thread=thread-moved`,
      playUrl: `/jogar/${playId}`,
      publicationId: playId,
      updated: true,
      moved: true,
    })
    const order = f.calls.map(([name]) => name)
    expect(order.slice(order.lastIndexOf('prepare'))).toEqual(['prepare', 'move'])
    expect(f.bodiesOf('move')).toEqual([{ playId, spaceSlug: SCHOOL_SLUG }])
    // Jogo igual: nem a revisão nem o update do hub.
    expect(f.bodiesOf('update')).toEqual([])
  })

  test('a troca com o jogo igual e o texto e a capa novos atualiza o post no mural novo', async () => {
    const f = fixture()
    expect((await f.publishLesson()).status).toBe(200)
    const playId = String(f.bodiesOf('create')[0]?.playId)
    f.state.existing = { id: 'thread-1', playId, wall: { slug: CREATORS } }

    const moved = await f.publishLesson({
      wall: SCHOOL_SLUG,
      description: 'Agora com fases novas.',
      useDefaultCover: '1',
    })
    expect(moved.status).toBe(200)
    expect(await moved.json()).toEqual({
      muralUrl: `/murais/${SCHOOL}?thread=thread-moved`,
      playUrl: `/jogar/${playId}`,
      publicationId: playId,
      updated: true,
      moved: true,
    })
    const order = f.calls.map(([name]) => name)
    expect(order.slice(order.lastIndexOf('prepare'))).toEqual(['prepare', 'move', 'update'])
    expect(f.bodiesOf('update')[0]).toMatchObject({
      spaceSlug: SCHOOL_SLUG,
      description: 'Agora com fases novas.',
      coverImageUrl: 'https://media.test/capa-da-aula.webp',
      playId,
    })
  })

  test('no Estúdio livre, o título novo também atualiza o post na troca', async () => {
    const f = fixture()
    await f.publishFree()
    const playId = String(f.bodiesOf('create')[0]?.playId)
    f.state.existing = { id: 'thread-1', playId, wall: { slug: CREATORS } }
    const moved = await f.publishFree({ wall: SCHOOL_SLUG, title: 'Pula pula 2' })
    expect(moved.status).toBe(200)
    expect(f.bodiesOf('update')[0]).toMatchObject({ spaceSlug: SCHOOL_SLUG, title: 'Pula pula 2' })
  })

  test('sem o serviço de versões e com o jogo mudado, nada é movido e a resposta diz por quê', async () => {
    const f = fixture()
    await f.publishFree()
    const playId = String(f.bodiesOf('create')[0]?.playId)
    f.state.existing = { id: 'thread-1', playId, wall: { slug: CREATORS } }
    f.state.project = {
      ...f.project,
      files: { ...f.project.files, 'style.css': 'body { background: gold; }' },
    }
    const refused = await f.publishFree({ wall: SCHOOL_SLUG })
    expect(refused.status).toBe(503)
    expect(await refused.json()).toMatchObject({
      error: { message: 'Atualizar o jogo publicado ainda não está disponível neste ambiente.' },
    })
    expect(f.bodiesOf('move')).toEqual([])
    expect(f.bodiesOf('update')).toEqual([])
  })

  test('a atualização que falha depois de mover responde moved, com o aviso', async () => {
    const f = fixture()
    await f.publishLesson()
    const playId = String(f.bodiesOf('create')[0]?.playId)
    f.state.existing = { id: 'thread-1', playId, wall: { slug: CREATORS } }
    f.state.updateStatus = 500
    const moved = await f.publishLesson({ wall: SCHOOL_SLUG, description: 'Texto novo.' })
    expect(moved.status).toBe(200)
    expect(await moved.json()).toEqual({
      muralUrl: `/murais/${SCHOOL}?thread=thread-moved`,
      playUrl: `/jogar/${playId}`,
      publicationId: playId,
      updated: true,
      moved: true,
      notice:
        'Seu jogo mudou de mural, mas a descrição e a capa novas não entraram agora. Tente de novo mais tarde.',
    })
    expect(f.bodiesOf('move')).toHaveLength(1)
    expect(f.bodiesOf('update')).toHaveLength(1)
  })

  test('no mesmo mural não há troca: o caminho de atualizar de hoje (sem move)', async () => {
    const f = fixture()
    await f.publishFree()
    const playId = String(f.bodiesOf('create')[0]?.playId)
    f.state.existing = { id: 'thread-1', playId, wall: { slug: CREATORS } }
    const same = await f.publishFree()
    // Sem o serviço de versões, atualizar o mesmo mural responde como hoje.
    expect(same.status).toBe(503)
    expect(f.bodiesOf('move')).toEqual([])
  })

  test('o hub de antes (existing sem wall) nunca troca', async () => {
    const f = fixture()
    await f.publishFree()
    const playId = String(f.bodiesOf('create')[0]?.playId)
    f.state.existing = { id: 'thread-1', playId }
    await f.publishFree({ wall: SCHOOL_SLUG })
    expect(f.bodiesOf('move')).toEqual([])
  })

  test('a recusa do move passa com o código e a frase do hub', async () => {
    const f = fixture()
    await f.publishFree()
    const playId = String(f.bodiesOf('create')[0]?.playId)
    f.state.existing = { id: 'thread-1', playId, wall: { slug: CREATORS } }
    f.state.moveStatus = 403
    const refused = await f.publishLesson({ wall: SCHOOL_SLUG })
    expect(refused.status).toBe(403)
    expect(await refused.json()).toEqual({
      error: { code: 'WALL_CLOSED', message: 'Este mural não está aberto para publicar agora.' },
    })
    expect(f.bodiesOf('update')).toEqual([])
  })

  test('o status traz o mural do post e o muralUrl dele', async () => {
    const f = fixture()
    f.state.sourceWall = { slug: SCHOOL_SLUG }
    const school = await f.status()
    expect(school.status).toBe(200)
    expect(await school.json()).toMatchObject({
      published: true,
      wall: SCHOOL_SLUG,
      muralUrl: `/murais/${SCHOOL}?thread=thread-9`,
    })
    f.state.sourceWall = null
    const legacy = await f.status()
    expect(await legacy.json()).toMatchObject({
      wall: null,
      muralUrl: '/mural-dos-criadores?thread=thread-9',
    })
  })
})

describe('extensão ainda em construção (Multiplayer, decisão de 06/12/2026)', () => {
  function withMultiplayer(f: ReturnType<typeof fixture>) {
    f.state.project.installedExtensions = [
      { id: 'game-2d', version: '2.1.0', installedAt: 1 },
      { id: 'multiplayer', version: '1.0.0', installedAt: 1 },
    ]
  }

  test('o Estúdio livre e a aula recusam publicar, sem tocar no hub', async () => {
    for (const publish of ['publishFree', 'publishLesson'] as const) {
      const f = fixture()
      withMultiplayer(f)
      const response = await f[publish]()
      expect(response.status).toBe(409)
      const body = (await response.json()) as { error: { code: string; message: string } }
      expect(body.error.code).toBe('STUDIO_UNRELEASED_EXTENSION')
      expect(body.error.message).toContain('ainda está em construção')
      expect(f.calls).toEqual([])
    }
  })

  test('sem a extensão, a mesma publicação segue como antes', async () => {
    const f = fixture()
    f.state.project.installedExtensions = [{ id: 'game-2d', version: '2.1.0', installedAt: 1 }]
    expect((await f.publishFree()).status).toBe(200)
  })
})

describe('fala gravada pela criança (proteção do menor, 07/12/2026)', () => {
  const MP3 = 'data:audio/mpeg;base64,CCCC'
  const sound = (name: string, extra: Record<string, unknown> = {}) => ({
    id: name,
    name,
    kind: 'audio',
    source: 'upload',
    dataUrl: MP3,
    ...extra,
  })

  test('o Estúdio livre e a aula recusam publicar a voz (a marca do microfone), sem tocar no hub', async () => {
    for (const asset of [
      sound('fala-1', { capture: 'microphone' }),
      sound('oi-gato', { capture: 'microphone' }),
    ])
      for (const publish of ['publishFree', 'publishLesson'] as const) {
        const f = fixture()
        f.state.project.assets = [sound('musica'), asset]
        const response = await f[publish]()
        expect(response.status).toBe(409)
        const body = (await response.json()) as { error: { code: string; message: string } }
        expect(body.error).toEqual({
          code: 'STUDIO_RECORDED_VOICE',
          message:
            'Este projeto tem a sua voz gravada. Para mostrar para todo mundo, tire as falas gravadas antes.',
        })
        expect(f.calls).toEqual([])
      }
  })

  test('sem as falas gravadas, a mesma publicação segue como antes', async () => {
    const f = fixture()
    f.state.project.assets = [sound('musica')]
    expect((await f.publishFree()).status).toBe(200)
  })

  test('o som `fala-1` enviado do computador, sem a marca, publica normalmente (criança e adulto)', async () => {
    for (const audience of ['kids', 'adult'] as const) {
      const f = fixture(audience)
      f.state.project.assets = [sound('fala-1')]
      expect((await f.publishFree()).status).toBe(200)
    }
  })
})

describe('a Cena Viva liberada (C7b-a): vai ao Mural sem fala, nunca com a voz da criança', () => {
  const cena = [{ id: 'cena-viva', version: '0.1.0', installedAt: 1 }]
  const fala = {
    id: 'fala-1',
    name: 'fala-1',
    kind: 'audio',
    source: 'upload',
    dataUrl: 'data:audio/webm;base64,CCCC',
    capture: 'microphone',
  }

  test('sem fala gravada, o Estúdio livre e a aula publicam o projeto da Cena Viva', async () => {
    for (const publish of ['publishFree', 'publishLesson'] as const) {
      const f = fixture()
      f.state.project.installedExtensions = cena
      const response = await f[publish]()
      expect(response.status).toBe(200)
      expect(f.calls.length).toBeGreaterThan(0)
    }
  })

  test('com a fala gravada, recusa com STUDIO_RECORDED_VOICE, sem tocar no hub', async () => {
    for (const publish of ['publishFree', 'publishLesson'] as const) {
      const f = fixture()
      f.state.project.installedExtensions = cena
      f.state.project.assets = [fala]
      const response = await f[publish]()
      expect(response.status).toBe(409)
      const body = (await response.json()) as { error: { code: string } }
      expect(body.error.code).toBe('STUDIO_RECORDED_VOICE')
      expect(f.calls).toEqual([])
    }
  })
})

// Construtor (11/12/2026): o "De onde veio" vai ao hub como dado do post, não colado no texto.
describe('o "De onde veio" da publicação', () => {
  test('vai normalizado no prepare e na criação (Estúdio livre e aula)', async () => {
    const f = fixture()
    const origem = JSON.stringify([
      { tipo: 'recorded', quantidade: 1 },
      { tipo: 'pinta', quantidade: 2 },
    ])
    expect((await f.publishFree({ origem })).status).toBe(200)
    expect((await f.publishLesson({ origem: '[]' })).status).toBe(200)
    const esperado = [
      { tipo: 'pinta', quantidade: 2 },
      { tipo: 'recorded', quantidade: 1 },
    ]
    expect(f.bodiesOf('prepare').map((body) => body.origem)).toEqual([esperado, []])
    expect(f.bodiesOf('create').map((body) => body.origem)).toEqual([esperado, []])
    // A descrição segue só a da criança.
    expect(f.bodiesOf('create')[0]?.description).toBe('Um jogo de pular.')
  })

  test('ausente ou torta: publica como antes, sem o campo', async () => {
    const f = fixture()
    for (const origem of [undefined, 'não é json', '[{"tipo":"internet","quantidade":1}]']) {
      const res = await f.publishFree(origem === undefined ? {} : { origem })
      expect(res.status).toBe(200)
    }
    for (const body of [...f.bodiesOf('prepare'), ...f.bodiesOf('create')])
      expect('origem' in body).toBe(false)
  })

  test('na troca com jogo e texto iguais, a origem nova também atualiza o post', async () => {
    const f = fixture()
    await f.publishFree()
    const playId = String(f.bodiesOf('create')[0]?.playId)
    f.state.existing = { id: 'thread-1', playId, wall: { slug: CREATORS } }
    const res = await f.publishFree({
      wall: SCHOOL_SLUG,
      origem: '[{"tipo":"molda","quantidade":3}]',
    })
    expect(res.status).toBe(200)
    expect(f.bodiesOf('update')[0]?.origem).toEqual([{ tipo: 'molda', quantidade: 3 }])
  })
})
