import { describe, expect, test } from 'bun:test'
import { SavedWorldMapUnavailable } from '@sistemazero/studio/multiplayer-saved-project'
import { familyProject } from '../../../studio/tests/multiplayer/fixtures'
// O assinador REAL do studio-runtime: o contrato entre os dois pacotes (o formato assinado mora
// duplicado nos dois, e este teste trava a diferença).
import {
  readWorld3dMapRequest,
  world3dMapRequestToken as runtimeRequestToken,
  signWorld3dMap,
  WORLD3D_MAP_LIMITS,
  WORLD3D_MAP_ROUTE,
} from '../../../studio-runtime/src/world3d-map'
import {
  StudioRuntimeWorldMapClient,
  WORLD3D_MAP_TIMEOUT_MS,
  WORLD3D_PRO_MAP_TIMEOUT_MS,
} from '../../src/infrastructure/world3d/studio-runtime-world-map.client'
import {
  World3dMapPreparation,
  type World3dMapSource,
} from '../../src/infrastructure/world3d/world3d-map-preparation'
import {
  verifySignedWorld3dMap,
  world3dMapRequestToken,
} from '../../src/infrastructure/world3d/world3d-map-signature'

const SECRET = 'segredo-da-foto-do-mundo-com-32-caracteres-ou-mais'
const NONCE = '0123456789abcdef0123456789abcdef'
const PROJECT = 'a'.repeat(64)
const DOCUMENT = 'b'.repeat(64)
const MAP = { version: 1, worldSize: 120, colliders: [{ x: 1, z: 2, r: 0.5, ground: 0 }] }
const NOW = new Date('2026-12-23T12:00:00.000Z')
const expected = { projectHash: PROJECT, documentSha256: DOCUMENT, nonce: NONCE }

const signed = (overrides: { secret?: string; now?: Date; map?: string } = {}) =>
  signWorld3dMap(overrides.secret ?? SECRET, {
    ...expected,
    map: overrides.map ?? JSON.stringify(MAP),
    now: overrides.now ?? NOW,
  })

describe('assinatura do mapa do Mundo 3D (contrato com o studio-runtime)', () => {
  test('o token do pedido é o mesmo do runtime e nunca é a chave da assinatura', async () => {
    expect(world3dMapRequestToken(SECRET)).toBe(await runtimeRequestToken(SECRET))
    expect(world3dMapRequestToken(SECRET)).not.toBe(world3dMapRequestToken(`${SECRET}x`))
  })

  test('o mapa assinado pelo runtime confere e devolve o mapa', async () => {
    expect(verifySignedWorld3dMap(SECRET, await signed(), expected, NOW)).toEqual({
      ok: true,
      map: MAP,
      expiresAt: new Date(NOW.getTime() + 10 * 60_000),
    })
  })

  test('assinatura errada, mapa adulterado, projeto diferente, outro pedido e mapa velho são recusados', async () => {
    const good = await signed()
    const cases: [string, unknown, Date?][] = [
      ['signature', await signed({ secret: `${SECRET}-outro` })],
      [
        'signature',
        { ...good, signature: good.signature.replace(/^./, (c) => (c === '0' ? '1' : '0')) },
      ],
      ['tampered', { ...good, map: JSON.stringify({ ...MAP, colliders: [] }) }],
      ['signature', { ...good, envelope: { ...good.envelope, mapSha256: 'c'.repeat(64) } }],
      // Trocar o envelope sem a chave quebra a assinatura antes de tudo.
      ['signature', { ...good, envelope: { ...good.envelope, projectHash: 'd'.repeat(64) } }],
      [
        'project',
        await signWorld3dMap(SECRET, {
          ...expected,
          projectHash: 'd'.repeat(64),
          map: good.map,
          now: NOW,
        }),
      ],
      [
        'document',
        await signWorld3dMap(SECRET, {
          ...expected,
          documentSha256: 'e'.repeat(64),
          map: good.map,
          now: NOW,
        }),
      ],
      [
        'nonce',
        await signWorld3dMap(SECRET, {
          ...expected,
          nonce: 'f'.repeat(32),
          map: good.map,
          now: NOW,
        }),
      ],
      ['expired', good, new Date(NOW.getTime() + 10 * 60_000)],
      ['future', await signed({ now: new Date(NOW.getTime() + 60_000) })],
      ['shape', { ...good, envelope: { ...good.envelope, version: 2 } }],
      ['tampered', { ...good, map: 'não é json' }],
      ['shape', await signed({ map: 'não é json' })],
      ['shape', await signed({ map: '[1, 2]' })],
      ['shape', null],
    ]
    for (const [reason, response, at] of cases)
      expect<unknown>([
        reason,
        verifySignedWorld3dMap(SECRET, response, expected, at ?? NOW),
      ]).toEqual([reason, { ok: false, reason }])
  })
})

/** O studio-runtime de mentira: responde como a rota real, com o assinador real. */
function fakeRuntime(
  answer: (body: {
    nonce: string
    projectHash: string
    document: string
    proBuild?: string
  }) => Promise<Response>,
) {
  const calls: { url: string; authorization: string | null; body: Record<string, string> }[] = []
  const request = (async (url: string | URL | Request, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body)) as Record<string, string>
    calls.push({
      url: String(url),
      authorization: new Headers(init?.headers).get('authorization'),
      body,
    })
    return answer(body as never)
  }) as typeof fetch
  return { calls, request }
}

const sha256 = async (text: string) =>
  Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))).toString('hex')

async function signedFor(
  body: { nonce: string; projectHash: string; document: string; proBuild?: string },
  now = new Date(),
) {
  return Response.json(
    await signWorld3dMap(SECRET, {
      projectHash: body.projectHash,
      // MP-44: com a árvore do Pro, o runtime assina o texto `proBuild` que recebeu.
      documentSha256: await sha256(body.proBuild ?? body.document),
      nonce: body.nonce,
      map: JSON.stringify(MAP),
      now,
    }),
  )
}

const worldProject = () => familyProject('cooperative', 'world-3d')

describe('cliente do studio-runtime no serviço de salas', () => {
  test('manda o documento da foto com o token próprio e confere a resposta', async () => {
    const runtime = fakeRuntime((body) => signedFor(body))
    const client = new StudioRuntimeWorldMapClient({
      baseUrl: new URL('https://runtime.test/'),
      secret: SECRET,
      request: runtime.request,
    })
    const result = await client.capture(worldProject(), AbortSignal.timeout(30_000))
    expect(result).toMatchObject({ kind: 'map', map: MAP })
    expect(runtime.calls).toHaveLength(1)
    const [call] = runtime.calls
    expect(call?.url).toBe(`https://runtime.test${WORLD3D_MAP_ROUTE}`)
    expect(call?.authorization).toBe(`Bearer ${world3dMapRequestToken(SECRET)}`)
    expect(call?.body.document).toContain(JSON.stringify(call?.body.nonce))
    expect(call?.body.document).toContain('SZWorld3D')
  })

  test('resposta de outro pedido (repetida), de outro projeto ou adulterada não vira mapa', async () => {
    const old = await signWorld3dMap(SECRET, {
      projectHash: PROJECT,
      documentSha256: DOCUMENT,
      nonce: NONCE,
      map: JSON.stringify(MAP),
      now: new Date(),
    })
    const answers: ((body: {
      nonce: string
      projectHash: string
      document: string
    }) => Promise<Response>)[] = [
      async () => Response.json(old),
      async (body) => signedFor({ ...body, projectHash: 'd'.repeat(64) }),
      async (body) => signedFor({ ...body, document: `${body.document} ` }),
      async (body) => {
        const good = await (await signedFor(body)).json()
        return Response.json({ ...good, map: JSON.stringify({ ...MAP, colliders: [] }) })
      },
      async (body) => signedFor(body, new Date(Date.now() - 11 * 60_000)),
    ]
    for (const answer of answers) {
      const client = new StudioRuntimeWorldMapClient({
        baseUrl: new URL('https://runtime.test/'),
        secret: SECRET,
        request: fakeRuntime(answer).request,
      })
      const failure = await client.capture(worldProject(), AbortSignal.timeout(30_000)).then(
        () => null,
        (error: unknown) => error,
      )
      expect(failure).toBeInstanceOf(SavedWorldMapUnavailable)
      expect((failure as SavedWorldMapUnavailable).state).toBe('unavailable')
    }
  })

  test('runtime fora do ar, recusando o token ou com falha própria: indisponível, sem mapa', async () => {
    const answers = [
      async () => {
        throw new TypeError('fetch failed')
      },
      async () => Response.json({ ok: false, code: 'INVALID_REQUEST' }, { status: 401 }),
      async () => Response.json({ ok: false, code: 'WORLD_MAP_FAILED' }, { status: 500 }),
      async () => Response.json({ ok: false, code: 'UNAVAILABLE' }, { status: 503 }),
      async () => new Response('x'.repeat(5 * 1024 * 1024 + 10)),
    ]
    for (const answer of answers) {
      const client = new StudioRuntimeWorldMapClient({
        baseUrl: new URL('https://runtime.test/'),
        secret: SECRET,
        request: fakeRuntime(answer as never).request,
      })
      const failure = await client
        .capture(worldProject(), AbortSignal.timeout(30_000))
        .catch((error: unknown) => error)
      expect(failure).toBeInstanceOf(SavedWorldMapUnavailable)
      expect((failure as SavedWorldMapUnavailable).state).toBe('unavailable')
    }
  })

  test('as recusas do mundo voltam com a dica para a tela', async () => {
    for (const [code, hint] of [
      ['WORLD_PENDING', 'world-pending'],
      ['WORLD_WEBGL', 'world'],
      ['WORLD_ENGINE', 'world'],
    ] as const) {
      const client = new StudioRuntimeWorldMapClient({
        baseUrl: new URL('https://runtime.test/'),
        secret: SECRET,
        request: fakeRuntime(async () => Response.json({ ok: false, code }, { status: 422 }))
          .request,
      })
      expect(await client.capture(worldProject(), AbortSignal.timeout(30_000))).toEqual({
        kind: 'world',
        hint,
      })
    }
  })

  test('código na página é recusado antes de ir ao runtime', async () => {
    const runtime = fakeRuntime((body) => signedFor(body))
    const client = new StudioRuntimeWorldMapClient({
      baseUrl: new URL('https://runtime.test/'),
      secret: SECRET,
      request: runtime.request,
    })
    const project = worldProject()
    project.files['index.html'] = '<body onload="antes()"></body>'
    expect(await client.capture(project, AbortSignal.timeout(30_000))).toEqual({
      kind: 'world',
      hint: 'page',
    })
    expect(runtime.calls).toHaveLength(0)
  })

  test('MP-44: o Mundo 3D do Pro manda a árvore do Pro (o nonce em texto); com biblioteca a mais, a árvore do Pro da foto para o Vite do runtime', async () => {
    const classic = worldProject()
    const { convertClassicToProTree } = await import('../../../studio/src/state/convertToPro')
    const tree = await convertClassicToProTree({ ...classic, extraFiles: [] } as never)
    const pro = {
      ...classic,
      kind: 'pro',
      mode: 'code',
      tree,
      proMeta: { templateId: 'vanilla-vite', devScript: 'dev' },
      files: { 'index.html': '', 'style.css': '', 'script.js': '' },
      extraFiles: [],
    }
    const runtime = fakeRuntime((body) => signedFor(body))
    const client = new StudioRuntimeWorldMapClient({
      baseUrl: new URL('https://runtime.test/'),
      secret: SECRET,
      request: runtime.request,
    })
    expect(await client.capture(pro, AbortSignal.timeout(30_000))).toMatchObject({
      kind: 'map',
      map: MAP,
    })
    const [call] = runtime.calls
    // A regra do runtime: o documento leva o nonce em texto (o script da foto depois do motor).
    expect(call?.body.document).toContain(JSON.stringify(call?.body.nonce))
    expect(call?.body.document).toContain("Object.defineProperty(window, 'mp'")
    const manifest = tree['package.json']
    if (manifest?.kind !== 'file') throw new Error('Sem o package.json.')
    const withLibrary = {
      ...pro,
      tree: {
        ...tree,
        'package.json': {
          kind: 'file',
          content: manifest.content.replace('"three"', '"phaser": "3.90.0",\n    "three"'),
        },
      },
    }
    // Antes (29/12): a dica `pro-host`, sem chamar o runtime. Agora a árvore do Pro da foto vai
    // ao runtime, que a compila com o Vite: a cópia do motor intacta (a da plataforma, fora do
    // orçamento do autor), o script da foto (com o nonce) num módulo depois dela e o `mp` local.
    const compiled = fakeRuntime((body) => signedFor(body))
    const second = new StudioRuntimeWorldMapClient({
      baseUrl: new URL('https://runtime.test/'),
      secret: SECRET,
      request: compiled.request,
    })
    expect(await second.capture(withLibrary, AbortSignal.timeout(30_000))).toMatchObject({
      kind: 'map',
      map: MAP,
    })
    expect(compiled.calls).toHaveLength(1)
    const sent = compiled.calls[0]?.body ?? {}
    expect(sent.document).toBeUndefined()
    const build = JSON.parse(sent.proBuild ?? 'null') as {
      templateId: string
      files: Record<string, string>
    }
    expect(build.templateId).toBe('vanilla-vite')
    expect(build.files['package.json']).toContain('"phaser": "3.90.0"')
    expect(build.files['src/converted/sz-ext/world-3d.js']).toBe(
      (tree['src/converted/sz-ext/world-3d.js'] as { content: string }).content,
    )
    expect(build.files['src/converted/sz-world-photo.js']).toContain(JSON.stringify(sent.nonce))
    expect(build.files['src/converted/sz-ext/multiplayer.js']).toContain(
      "Object.defineProperty(window, 'mp'",
    )
    // O contrato com o runtime: o parser REAL da rota aceita o pedido (as cópias da plataforma
    // conferidas pelos bytes, o orçamento do autor, as dependências do catálogo e o nonce).
    const parsed = await readWorld3dMapRequest(sent)
    expect(parsed.kind).toBe('pro')
    if (parsed.kind !== 'pro') throw new Error('O pedido deveria ser do Pro.')
    expect(parsed.build.dependencies.dependencies.phaser).toBe('3.90.0')
  }, 60_000)

  test('o prazo de cada pedido ao runtime cabe na preparação', () => {
    expect(WORLD3D_MAP_TIMEOUT_MS).toBeGreaterThanOrEqual(WORLD3D_MAP_LIMITS.totalBudgetMs)
    expect(WORLD3D_PRO_MAP_TIMEOUT_MS).toBeGreaterThanOrEqual(WORLD3D_MAP_LIMITS.proTotalBudgetMs)
  })
})

describe('preparação do mapa fora da criação da sala', () => {
  function source(outcomes: (() => Promise<Awaited<ReturnType<World3dMapSource['capture']>>>)[]) {
    const calls: string[] = []
    const pending: { resolve: () => void }[] = []
    return {
      calls,
      pending,
      source: {
        async capture(project: unknown) {
          calls.push((project as { id: string }).id)
          const next = outcomes.shift()
          if (!next) throw new Error('chamada a mais')
          return next()
        },
      } satisfies World3dMapSource,
    }
  }
  const map = (expiresAt: Date) => ({ kind: 'map' as const, map: MAP, expiresAt })
  const failure = (error: unknown) => (error instanceof SavedWorldMapUnavailable ? error : null)

  test('sem mapa pronto, começa em segundo plano e pede para tentar de novo; pronto, devolve o mapa', async () => {
    let now = NOW.getTime()
    let release = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    const s = source([
      async () => {
        await gate
        return map(new Date(now + 600_000))
      },
      // A preparação nova (depois da validade) ainda não terminou quando a criação pergunta.
      () => new Promise(() => {}),
    ])
    const preparation = new World3dMapPreparation({
      source: s.source,
      clock: () => new Date(now),
      waitMs: 10,
    })
    const port = preparation.port()
    const first = failure(await port(worldProject(), AbortSignal.timeout(5_000)).catch((e) => e))
    expect(first?.state).toBe('preparing')
    expect(first?.retryAfterMs).toBeGreaterThan(0)
    // O mesmo projeto não começa outra preparação.
    expect(
      failure(await port(worldProject(), AbortSignal.timeout(5_000)).catch((e) => e))?.state,
    ).toBe('preparing')
    release()
    await preparation.settled()
    expect<unknown>(await port(worldProject(), AbortSignal.timeout(5_000))).toEqual(MAP)
    expect(s.calls).toHaveLength(1)
    // Mapa velho: depois da validade, uma preparação nova.
    now += 600_001
    expect(
      failure(await port(worldProject(), AbortSignal.timeout(5_000)).catch((e) => e))?.state,
    ).toBe('preparing')
  })

  test('a preparação rápida responde na mesma criação', async () => {
    const s = source([async () => map(new Date(Date.now() + 600_000))])
    const preparation = new World3dMapPreparation({ source: s.source, waitMs: 2_000 })
    expect<unknown>(await preparation.port()(worldProject(), AbortSignal.timeout(5_000))).toEqual(
      MAP,
    )
  })

  test('falha da preparação fecha a sala e espera antes de tentar de novo', async () => {
    let now = NOW.getTime()
    const s = source([
      async () => {
        throw new SavedWorldMapUnavailable('unavailable')
      },
      async () => map(new Date(now + 600_000)),
    ])
    const preparation = new World3dMapPreparation({
      source: s.source,
      clock: () => new Date(now),
      waitMs: 50,
    })
    const port = preparation.port()
    expect(
      failure(await port(worldProject(), AbortSignal.timeout(5_000)).catch((e) => e))?.state,
    ).toBe('unavailable')
    expect(
      failure(await port(worldProject(), AbortSignal.timeout(5_000)).catch((e) => e))?.state,
    ).toBe('unavailable')
    expect(s.calls).toHaveLength(1)
    now += 30_001
    expect<unknown>(await port(worldProject(), AbortSignal.timeout(5_000))).toEqual(MAP)
  })

  test('o mundo recusado volta com a dica e não vira mapa', async () => {
    const s = source([async () => ({ kind: 'world', hint: 'world-pending' })])
    const preparation = new World3dMapPreparation({ source: s.source, waitMs: 1_000 })
    const error = failure(
      await preparation
        .port()(worldProject(), AbortSignal.timeout(5_000))
        .catch((e) => e),
    )
    expect(error?.state).toBe('world')
    expect(error?.hint).toBe('world-pending')
  })

  test('no máximo quatro preparações ao mesmo tempo; a quinta espera a vez sem chamar o runtime', async () => {
    const gates: (() => void)[] = []
    const outcomes = Array.from({ length: 4 }, () => async () => {
      await new Promise<void>((resolve) => gates.push(resolve))
      return map(new Date(Date.now() + 600_000))
    })
    const s = source(outcomes)
    const preparation = new World3dMapPreparation({ source: s.source, waitMs: 5 })
    const port = preparation.port()
    for (let index = 0; index < 5; index++) {
      const project = { ...worldProject(), id: `01JF8ZQ2V3X4Y5Z6A7B8C9D0E${index}` }
      const error = failure(await port(project, AbortSignal.timeout(5_000)).catch((e) => e))
      expect(error?.state).toBe('preparing')
    }
    expect(s.calls).toHaveLength(4)
    for (const open of gates) open()
    await preparation.settled()
  })
})
