import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import type {
  HostedPlayDecision,
  HostedPlayRequest,
} from '@sistemazero/core/multiplayer/hosted-play'
import { createBlankProjectSnapshot } from '@sistemazero/studio/blank-project'
import { publicationCommand } from '../../studio-runtime/src/publications'
import { memoryArtifactBucket } from '../../studio-runtime/tests/artifact-bucket'

mock.module('server-only', () => ({}))
process.env.JWT_HS256_SECRET ??= 'hosted-play-test-secret-with-32-characters'
const env = await import('../src/lib/env')
const storage = await import('../src/server/r2')
const { createStudioRoutes } = await import('../src/routes/studio')

const originalFetch = globalThis.fetch
const originalEnvironment = process.env.RAILWAY_ENVIRONMENT_NAME
const originalRule = process.env.MULTIPLAYER_HOSTED_PLAY_RULE
afterEach(() => {
  mock.restore()
  globalThis.fetch = originalFetch
  if (originalEnvironment === undefined) delete process.env.RAILWAY_ENVIRONMENT_NAME
  else process.env.RAILWAY_ENVIRONMENT_NAME = originalEnvironment
  if (originalRule === undefined) delete process.env.MULTIPLAYER_HOSTED_PLAY_RULE
  else process.env.MULTIPLAYER_HOSTED_PLAY_RULE = originalRule
})

/** Marcador único dentro do jogo: se aparecer na resposta, o código executável saiu. */
const MARKER = 'executable-game-source'

type Answer = 'playable' | 'tail' | 'dormant' | 'unavailable' | 'down' | 'mismatch'

function decision(request: HostedPlayRequest, answer: Answer): HostedPlayDecision {
  const binding = {
    playId: request.playId,
    audience: request.audience,
    revision: request.revision,
    authorId: '22222222-2222-4222-8222-222222222222',
    accountId: '33333333-3333-4333-8333-333333333333',
    ownership: 'verified' as const,
  }
  const now = Date.now()
  const execution = {
    mode: 'individual' as const,
    state: answer === 'dormant' ? ('dormant' as const) : ('tail' as const),
    rule: 'enforced' as const,
    rightsEnd: new Date(now - 30 * 86_400_000).toISOString(),
    singlePlayerEnd: new Date(now + (answer === 'dormant' ? -1 : 1) * 86_400_000).toISOString(),
    recheckAt: new Date(now + 15_000).toISOString(),
    policyVersion: 7 as const,
    rightsEpoch: 0,
  }
  if (answer === 'unavailable')
    return {
      version: 1,
      allowed: false,
      displayState: 'unavailable',
      binding: null,
      execution: null,
      artifactAccess: null,
    }
  if (answer === 'dormant')
    return {
      version: 1,
      allowed: false,
      displayState: 'dormant',
      binding,
      execution,
      artifactAccess: null,
    }
  return {
    version: 1,
    allowed: true,
    displayState: 'playable',
    binding:
      answer === 'mismatch'
        ? { ...binding, revision: request.revision ? null : 'f'.repeat(64) }
        : binding,
    execution:
      answer === 'playable' ? { ...execution, state: 'covered', singlePlayerEnd: null } : execution,
    artifactAccess: request.revision
      ? { revision: request.revision, expiresAt: now + 20_000 }
      : null,
  }
}

async function fixture(options: { answer: Answer; history?: 'up' | 'down' }) {
  const playId = crypto.randomUUID()
  const project = createBlankProjectSnapshot('jogo-guardado', MARKER)
  project.files['script.js'] = `console.log('${MARKER}')`
  const snapshot = JSON.stringify(project)
  spyOn(env, 'getEnv').mockReturnValue({
    ...env.getEnv(),
    STUDIO_PRO_RUNTIME_URL: 'https://runtime.test',
    STUDIO_PRO_RUNTIME_TOKEN: 'runtime-secret-fixture',
  })
  spyOn(storage, 'r2GetObjectPrivate').mockImplementation(async (key) => {
    if (key !== `studio/play/${playId}.json`) throw new Error(`Objeto inesperado: ${key}`)
    return {
      body: new Blob([snapshot]).stream(),
      contentType: 'application/json',
      contentLength: snapshot.length,
    }
  })
  // O serviço de versões de verdade (Worker), com duas revisões: a ativa é a segunda.
  const runtime = memoryArtifactBucket()
  const base = {
    operation: 'promote-classic',
    playId,
    owner: 'a'.repeat(64),
    projectId: project.id,
    parentOrigin: 'https://kids.test',
  }
  await publicationCommand(
    runtime.bucket,
    { ...base, source: snapshot, expectedVersion: 0, requestId: crypto.randomUUID() },
    200,
  )
  const second = JSON.stringify({ ...project, updatedAt: project.updatedAt + 1 })
  const active = (await publicationCommand(
    runtime.bucket,
    { ...base, source: second, expectedVersion: 1, requestId: crypto.randomUUID() },
    200,
  )) as { activeRevision: string }
  const { currentPublishedSource, publishedStatus } = await import(
    '../../studio-runtime/src/publications'
  )
  const fetcher = mock(async (url: RequestInfo | URL, init?: RequestInit) => {
    if (options.history === 'down') throw new TypeError('serviço de versões fora do ar')
    expect(String(url)).toBe('https://runtime.test/v1/publications')
    const body = JSON.parse(String(init?.body))
    if (body.operation === 'resolve')
      return Response.json(await currentPublishedSource(runtime.bucket, body.playId))
    if (body.operation === 'resolve-status')
      return Response.json(await publishedStatus(runtime.bucket, body.playId))
    throw new Error(`Comando inesperado: ${body.operation}`)
  })
  globalThis.fetch = Object.assign(fetcher, { preconnect: originalFetch.preconnect })
  const asked: HostedPlayRequest[] = []
  const counted: boolean[] = []
  const routes = createStudioRoutes({
    media: {
      requireUploadSession: async () => ({
        id: crypto.randomUUID(),
        role: 'student',
        activeProfile: { accountId: crypto.randomUUID() },
      }),
    },
    members: {
      authorizeHostedPlay: async (request: HostedPlayRequest) => {
        asked.push(request)
        if (options.answer === 'down') throw new Error('members fora do ar')
        return { status: 200, body: decision(request, options.answer) }
      },
    },
    hub: {
      resolveStudioPlay: async (_id: string, count?: boolean) => {
        counted.push(count === true)
        return { status: 200, body: { visible: true, authorDisplayName: 'Ana' } }
      },
    },
  } as never)
  const play = (query = '') =>
    routes.studioPlay.GET(
      new Request(`https://kids.test/api/studio/play/${playId}${query}`, {
        headers: { 'x-forwarded-for': `10.0.0.${Math.floor(Math.random() * 250)}` },
      }),
      { params: Promise.resolve({ id: playId }) },
    )
  return { playId, routes, asked, counted, play, activeRevision: active.activeRevision }
}

describe('MP-26 no /jogar: negativos primeiro', () => {
  test('falha de versões não executa snapshot sem direito', async () => {
    process.env.RAILWAY_ENVIRONMENT_NAME = 'staging'
    process.env.MULTIPLAYER_HOSTED_PLAY_RULE = 'enforced'
    const f = await fixture({ answer: 'dormant', history: 'down' })
    const response = await f.play()
    const body = await response.text()
    expect(response.status).toBe(403)
    expect(body).not.toContain(MARKER)
    expect(body).toContain('guardado')
    expect(JSON.parse(body).error.code).toBe('STUDIO_PLAY_DORMANT')
    // Sem histórico, o primeiro retrato não tem revisão; a pergunta diz isso.
    expect(f.asked).toEqual([
      { version: 1, playId: f.playId, audience: 'kids', revision: null, surface: 'play' },
    ])
    // A jogada não conta.
    expect(f.counted).toEqual([false])
  })

  test('link com histórico: a pergunta leva a revisão ativa exata e o guardado não sai', async () => {
    process.env.RAILWAY_ENVIRONMENT_NAME = 'staging'
    process.env.MULTIPLAYER_HOSTED_PLAY_RULE = 'enforced'
    const f = await fixture({ answer: 'dormant' })
    const response = await f.play()
    expect(response.status).toBe(403)
    expect(await response.text()).not.toContain(MARKER)
    expect(f.asked[0]?.revision).toBe(f.activeRevision)
    expect(f.counted).toEqual([false])
  })

  test('remix (cópia para outra pessoa) do jogo guardado também é recusado', async () => {
    process.env.RAILWAY_ENVIRONMENT_NAME = 'staging'
    process.env.MULTIPLAYER_HOSTED_PLAY_RULE = 'enforced'
    const f = await fixture({ answer: 'dormant' })
    const response = await f.play('?remix=1')
    expect(response.status).toBe(403)
    expect(await response.text()).not.toContain(MARKER)
    expect(f.asked[0]?.surface).toBe('remix')
  })

  test('com a regra ligada, Members fora do ar recusa com 503 e nada executável', async () => {
    process.env.RAILWAY_ENVIRONMENT_NAME = 'staging'
    process.env.MULTIPLAYER_HOSTED_PLAY_RULE = 'enforced'
    const f = await fixture({ answer: 'down' })
    const response = await f.play()
    expect(response.status).toBe(503)
    expect(await response.text()).not.toContain(MARKER)
    expect(f.counted).toEqual([false])
  })

  test('resposta do Members de outra revisão não vale', async () => {
    process.env.RAILWAY_ENVIRONMENT_NAME = 'staging'
    process.env.MULTIPLAYER_HOSTED_PLAY_RULE = 'enforced'
    const f = await fixture({ answer: 'mismatch' })
    const response = await f.play()
    expect(response.status).toBe(503)
    expect(await response.text()).not.toContain(MARKER)
  })

  test('fora do Mural para o Members: 404, como link sem jogo', async () => {
    process.env.RAILWAY_ENVIRONMENT_NAME = 'staging'
    process.env.MULTIPLAYER_HOSTED_PLAY_RULE = 'enforced'
    const f = await fixture({ answer: 'unavailable' })
    const response = await f.play()
    expect(response.status).toBe(404)
    expect(await response.text()).not.toContain(MARKER)
  })
})

describe('MP-26 no /jogar: jogo no ar', () => {
  test('visitante joga e a jogada conta só depois de autorizar', async () => {
    process.env.RAILWAY_ENVIRONMENT_NAME = 'staging'
    process.env.MULTIPLAYER_HOSTED_PLAY_RULE = 'enforced'
    const f = await fixture({ answer: 'playable' })
    const response = await f.play()
    expect(response.status).toBe(200)
    expect(await response.text()).toContain(MARKER)
    expect(f.counted).toEqual([false, true])
    expect(response.headers.get('X-Studio-Hosting-Until')).toBeNull()
  })

  test('na cauda dos 12 meses o player recebe até quando reconferir', async () => {
    process.env.RAILWAY_ENVIRONMENT_NAME = 'staging'
    process.env.MULTIPLAYER_HOSTED_PLAY_RULE = 'enforced'
    const f = await fixture({ answer: 'tail' })
    const response = await f.play()
    expect(response.status).toBe(200)
    const until = Date.parse(response.headers.get('X-Studio-Hosting-Until') ?? '')
    expect(until).toBeGreaterThan(Date.now())
  })

  test('staging sem a chave ligada só observa: Members fora do ar não muda o que o jogo fazia', async () => {
    process.env.RAILWAY_ENVIRONMENT_NAME = 'staging'
    delete process.env.MULTIPLAYER_HOSTED_PLAY_RULE
    const f = await fixture({ answer: 'down' })
    const response = await f.play()
    expect(response.status).toBe(200)
    expect(await response.text()).toContain(MARKER)
  })

  test('regra observada (fora da staging): Members fora do ar não muda o que o jogo fazia', async () => {
    delete process.env.RAILWAY_ENVIRONMENT_NAME
    const f = await fixture({ answer: 'down' })
    const response = await f.play()
    expect(response.status).toBe(200)
    expect(await response.text()).toContain(MARKER)
  })
})

describe('MP-26/27 na URL direta dos arquivos Pro (o Worker pergunta ao host)', () => {
  const ask = async (
    answer: Answer,
    body: unknown,
    environment: string | undefined = 'staging',
  ) => {
    if (environment === undefined) delete process.env.RAILWAY_ENVIRONMENT_NAME
    else process.env.RAILWAY_ENVIRONMENT_NAME = environment
    process.env.MULTIPLAYER_HOSTED_PLAY_RULE = 'enforced'
    const f = await fixture({ answer })
    const response = await f.routes.studioPublicationAuthorize.POST(
      new Request('https://kids.test/api/internal/studio-play', {
        method: 'POST',
        headers: { Authorization: 'Bearer runtime-secret-fixture' },
        body: JSON.stringify(typeof body === 'function' ? body(f.playId) : body),
      }),
    )
    return { response, f }
  }
  const typed = (revision: string) => (playId: string) => ({
    version: 1,
    context: {
      capability: 'public-play',
      playId,
      revision,
      roomId: null,
      generation: null,
      rightsEpoch: null,
    },
  })

  test('contexto tipado: decide a revisão exata e devolve a janela curta', async () => {
    const { response, f } = await ask('playable', typed('b'.repeat(64)))
    expect(response.status).toBe(200)
    const reply = await response.json()
    expect(reply).toMatchObject({ visible: true, allowed: true, revision: 'b'.repeat(64) })
    expect(reply.expiresAt - Date.now()).toBeLessThanOrEqual(30_000)
    expect(f.asked[0]).toMatchObject({ surface: 'pro-artifact', revision: 'b'.repeat(64) })
    // Autorizar arquivo não é jogada.
    expect(f.counted).toEqual([false])
  })

  test('jogo guardado: o Worker não serve, nem pela URL direta', async () => {
    const { response } = await ask('dormant', typed('b'.repeat(64)))
    expect(await response.json()).toEqual({
      visible: false,
      allowed: false,
      revision: 'b'.repeat(64),
      expiresAt: null,
    })
  })

  test('Members fora com a regra ligada: 503', async () => {
    const { response } = await ask('down', typed('b'.repeat(64)))
    expect(response.status).toBe(503)
    expect((await response.json()).allowed).toBe(false)
  })

  test('o Worker antigo ({ playId }) continua atendido durante a onda de publicação', async () => {
    const { response, f } = await ask('playable', (playId: string) => ({ playId }))
    expect(await response.json()).toEqual({
      visible: true,
      allowed: true,
      revision: null,
      expiresAt: null,
    })
    expect(f.asked[0]?.revision).toBeNull()
  })

  test('contexto de sala não passa por aqui', async () => {
    const { response } = await ask('playable', (playId: string) => ({
      version: 1,
      context: {
        capability: 'room-source',
        playId,
        revision: 'b'.repeat(64),
        roomId: crypto.randomUUID(),
        generation: 1,
        rightsEpoch: 0,
      },
    }))
    expect(response.status).toBe(400)
  })
})
