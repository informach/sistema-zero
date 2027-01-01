import { describe, expect, mock, test } from 'bun:test'
import { createHash, randomUUID } from 'node:crypto'
import { demoPrivateObjectKey } from '@sistemazero/core/activity-demo-private'
import type { SessionUser } from '../src/lib/types'

mock.module('server-only', () => ({}))
const { createActivityPlayerRoutes, createGuardianLibraryRoutes } = await import(
  '../src/routes/activity-player'
)

const profile = randomUUID(),
  library = randomUUID(),
  activity = randomUUID(),
  revision = randomUUID(),
  suggestion = randomUUID()
const parent: SessionUser = {
  id: randomUUID(),
  email: 'fixture@example.invalid',
  firstName: 'Fixture',
  lastName: '',
  role: 'customer',
  status: 'active',
  regularSessionId: randomUUID(),
}
const student: SessionUser = {
  ...parent,
  id: profile,
  regularSessionId: undefined,
  kids: { kind: 'student', sessionId: randomUUID(), deviceId: randomUUID(), grantId: randomUUID() },
  activeProfile: { accountId: randomUUID() },
}
const view = {
  suggestionId: suggestion,
  profileId: profile,
  libraryId: library,
  activityId: activity,
  revisionId: revision,
  variantId: null,
  activityTitle: 'Atividade',
  state: 'open',
  progress: 'not_started',
  mine: true,
  suggestedAt: '2026-12-05T12:00:00.000Z',
}
const params = <T>(value: T) => ({ params: Promise.resolve(value) })
type Call = { path: string; method: string; body: unknown; query: unknown }

type Stored = { bytes: Uint8Array; contentType: string | null }
/** Bucket privado em memória: guarda o que o BFF grava e devolve o que o teste pôs. */
function memoryStorage(initial: Record<string, string> = {}) {
  const objects = new Map<string, Stored>(
    Object.entries(initial).map(([key, text]) => [
      key,
      { bytes: new TextEncoder().encode(text), contentType: null },
    ]),
  )
  const created: string[] = []
  return {
    objects,
    created,
    async read(key: string) {
      const object = objects.get(key)
      if (!object) throw new Error(`sem objeto ${key}`)
      return object
    },
    async create(key: string, bytes: Uint8Array, contentType: string) {
      created.push(key)
      objects.set(key, { bytes, contentType })
    },
  }
}

function routesFor(
  user: SessionUser | null,
  respond: (call: Call) => unknown,
  status: number | ((call: Call) => number) = 200,
  storage = memoryStorage(),
) {
  const calls: Call[] = []
  const routes = createGuardianLibraryRoutes({
    session: { getSession: async () => user },
    storage,
    gateway: async (path, options) => {
      const call = { path, method: options.method, body: options.body, query: options.query }
      calls.push(call)
      return { status: typeof status === 'number' ? status : status(call), body: respond(call) }
    },
  })
  return { routes, calls, storage }
}

const parentRequest = (url: string, init: RequestInit = {}) => {
  const headers = new Headers(init.headers)
  if (!headers.has('x-sz-viewer')) headers.set('x-sz-viewer', parent.id)
  if (!headers.has('x-sz-session')) headers.set('x-sz-session', parent.regularSessionId!)
  return new Request(url, { ...init, headers })
}

describe('bibliotecas no Família: BFF do responsável (gateway dublê)', () => {
  test('catálogo do filho leva só a navegação e o perfil vai na rota', async () => {
    const { routes, calls } = routesFor(parent, () => ({
      kind: 'activities',
      libraryId: library,
      page: { items: [], nextCursor: null, hasMore: false },
    }))
    const response = await routes.catalogue.GET(
      parentRequest(`http://fixture/api/familia/bibliotecas?libraryId=${library}&limit=10&x=1`),
      params({ profileId: profile }),
    )
    // Campo desconhecido na página é recusado antes de sair do BFF.
    expect(response.status).toBe(400)
    const ok = await routes.catalogue.GET(
      parentRequest(`http://fixture/api/familia/bibliotecas?libraryId=${library}&limit=10`),
      params({ profileId: profile }),
    )
    expect(ok.status).toBe(200)
    expect(calls).toEqual([
      {
        path: `/members/parents/children/${profile}/activity-libraries`,
        method: 'GET',
        body: undefined,
        query: { limit: '10', libraryId: library },
      },
    ])
    // O filtro pela faixa (U2) segue ao members; sem a biblioteca ou só metade dele, 400.
    const filtered = await routes.catalogue.GET(
      parentRequest(
        `http://fixture/api/familia/bibliotecas?libraryId=${library}&limit=10&band=explorador&bandMode=faixa`,
      ),
      params({ profileId: profile }),
    )
    expect(filtered.status).toBe(200)
    expect(calls.at(-1)?.query).toEqual({
      limit: '10',
      libraryId: library,
      band: 'explorador',
      bandMode: 'faixa',
    })
    for (const bad of ['band=explorador', `libraryId=${library}&bandMode=desafio`])
      expect(
        (
          await routes.catalogue.GET(
            parentRequest(`http://fixture/api/familia/bibliotecas?${bad}`),
            params({ profileId: profile }),
          )
        ).status,
      ).toBe(400)
  })

  test('sugerir repassa o corpo e remonta a resposta pelo contrato', async () => {
    const { routes, calls } = routesFor(parent, () => ({ ...view, extra: 'não sai' }))
    const body = { operationId: randomUUID(), revisionId: revision }
    const response = await routes.suggestions.POST(
      parentRequest('http://fixture', { method: 'POST', body: JSON.stringify(body) }),
      params({ profileId: profile }),
    )
    expect(response.status).toBe(503)
    expect(calls[0]).toMatchObject({
      path: `/members/parents/children/${profile}/activity-suggestions`,
      method: 'POST',
      body,
    })
    const clean = routesFor(parent, () => view)
    const accepted = await clean.routes.suggestions.POST(
      parentRequest('http://fixture', { method: 'POST', body: JSON.stringify(body) }),
      params({ profileId: profile }),
    )
    expect(accepted.status).toBe(200)
    expect(await accepted.json()).toEqual(view)
    expect(accepted.headers.get('cache-control')).toBe('private, no-store')
  })

  test('recusas do Members passam com a frase; perfil inválido nem sai do BFF', async () => {
    const { routes } = routesFor(
      parent,
      () => ({ error: { code: 'ACCESS_DENIED', message: 'Esta biblioteca não está liberada.' } }),
      403,
    )
    const refused = await routes.guide.GET(
      parentRequest('http://fixture'),
      params({ profileId: profile, libraryId: library, activityId: activity }),
    )
    expect(refused.status).toBe(403)
    expect(await refused.json()).toEqual({
      error: { code: 'ACCESS_DENIED', message: 'Esta biblioteca não está liberada.' },
    })
    const offline = routesFor(parent, () => {
      throw new Error('não deveria chamar')
    })
    const bad = await offline.routes.withdraw.POST(
      parentRequest('http://fixture', { method: 'POST', body: '{}' }),
      params({ profileId: 'nao-e-uuid', suggestionId: suggestion }),
    )
    expect(bad.status).toBe(404)
    expect(offline.calls).toEqual([])
  })

  test('a sessão da criança e o suporte que escreve são recusados', async () => {
    const asChild = routesFor(student, () => view)
    const response = await asChild.routes.suggestions.GET(
      parentRequest('http://fixture'),
      params({ profileId: profile }),
    )
    expect(response.status).toBe(403)
    expect(asChild.calls).toEqual([])
    const support = routesFor(
      { ...parent, act: { sub: randomUUID(), mode: 'readonly' } },
      (call) =>
        call.method === 'GET' ? { suggestions: [view], nextCursor: null, hasMore: false } : view,
    )
    const write = await support.routes.suggestions.POST(
      parentRequest('http://fixture', { method: 'POST', body: '{}' }),
      params({ profileId: profile }),
    )
    expect(write.status).toBe(403)
    const read = await support.routes.suggestions.GET(
      parentRequest('http://fixture'),
      params({ profileId: profile }),
    )
    expect(read.status).toBe(200)
    const anonymous = routesFor(null, () => view)
    expect(
      (
        await anonymous.routes.catalogue.GET(
          parentRequest('http://fixture'),
          params({ profileId: profile }),
        )
      ).status,
    ).toBe(401)
  })
})

describe('bibliotecas no Família: quem sugeriu (Mesa da família, lote 3)', () => {
  test('o nome de quem sugeriu passa pela lista e pela sugestão; nulo também', async () => {
    const named = [
      { ...view, suggestedByName: 'Mãe Ana' },
      { ...view, suggestionId: randomUUID(), mine: false, suggestedByName: null },
    ]
    const { routes } = routesFor(parent, (call) =>
      call.method === 'GET' ? { suggestions: named, nextCursor: null, hasMore: false } : named[0],
    )
    const list = await routes.suggestions.GET(
      parentRequest('http://fixture'),
      params({ profileId: profile }),
    )
    expect(list.status).toBe(200)
    expect(await list.json()).toEqual({ suggestions: named, nextCursor: null, hasMore: false })
    const created = await routes.suggestions.POST(
      parentRequest('http://fixture', {
        method: 'POST',
        body: JSON.stringify({ operationId: randomUUID(), revisionId: revision }),
      }),
      params({ profileId: profile }),
    )
    expect(created.status).toBe(200)
    expect(await created.json()).toEqual(named[0])
  })

  test('o Members de antes, sem o campo, continua aceito', async () => {
    const { routes } = routesFor(parent, () => ({
      suggestions: [view],
      nextCursor: null,
      hasMore: false,
    }))
    const list = await routes.suggestions.GET(
      parentRequest('http://fixture'),
      params({ profileId: profile }),
    )
    expect(list.status).toBe(200)
    const body = (await list.json()) as { suggestions: Record<string, unknown>[] }
    expect('suggestedByName' in (body.suggestions[0] ?? {})).toBe(false)
  })
})

describe('"Para fazer" da criança no BFF', () => {
  test('lê as sugestões da própria sessão de estudo; responsável não usa esta rota', async () => {
    const storage = {
      read: async (): Promise<never> => {
        throw new Error('sem bucket')
      },
      create: async (): Promise<never> => {
        throw new Error('sem bucket')
      },
    }
    const item = {
      suggestionId: suggestion,
      libraryId: library,
      activityId: activity,
      revisionId: revision,
      variantId: null,
      activityTitle: 'Atividade',
      suggestedAt: '2026-12-05T12:00:00.000Z',
      attempt: null,
    }
    const paths: string[] = []
    const routes = createActivityPlayerRoutes({
      session: { getSession: async () => student },
      storage,
      gateway: async (path, options) => {
        expect(options.body).toBeUndefined()
        expect(options.query).toEqual({ limit: '20' })
        paths.push(path)
        return { status: 200, body: { suggestions: [item], nextCursor: null, hasMore: false } }
      },
    })
    const response = await routes.suggestions.GET(new Request('http://fixture'))
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({ suggestions: [item], nextCursor: null, hasMore: false })
    expect(paths).toEqual(['/members/activity-suggestions/mine'])
    const adult = createActivityPlayerRoutes({
      session: { getSession: async () => parent },
      storage,
      gateway: async () => {
        throw new Error('não deveria chamar')
      },
    })
    expect((await adult.suggestions.GET(new Request('http://fixture'))).status).toBe(403)
  })
})

test('FAM75: intenção antiga de outro adulto ou sem viewer não chama o Gateway', async () => {
  for (const viewer of [null, randomUUID()]) {
    const f = routesFor(parent, () => view)
    const headers = new Headers()
    if (viewer) headers.set('x-sz-viewer', viewer)
    const request = () =>
      new Request('http://fixture', {
        method: 'POST',
        headers,
        body: JSON.stringify({ operationId: randomUUID(), revisionId: revision }),
      })
    const response = await f.routes.suggestions.POST(request(), params({ profileId: profile }))
    expect(response.status).toBe(403)
    expect(f.calls).toHaveLength(0)
  }
})

test('FAM85: mesma conta com outro SID não reaproveita o documento anterior', async () => {
  const f = routesFor(parent, () => view)
  const response = await f.routes.suggestions.POST(
    new Request('http://fixture', {
      method: 'POST',
      headers: { 'x-sz-viewer': parent.id, 'x-sz-session': randomUUID() },
      body: JSON.stringify({ operationId: randomUUID(), revisionId: revision }),
    }),
    params({ profileId: profile }),
  )
  expect(response.status).toBe(409)
  expect(f.calls).toHaveLength(0)
})

const sha = (text: string) => createHash('sha256').update(text).digest('hex')
const demoId = randomUUID(),
  variant = randomUUID(),
  build = randomUUID(),
  play = randomUUID(),
  close = randomUUID(),
  criterion = randomUUID()
const baseline = {
  kind: 'project',
  tool: 'studio',
  materialId: 'baseline-1',
  sha256: 'a'.repeat(64),
  formatVersion: 'p111',
}
const demo = {
  demoId,
  libraryId: library,
  activityId: activity,
  revisionId: revision,
  variantId: variant,
  revisionCurrent: true,
  capabilities: {
    state: 'active',
    canEdit: true,
    canExecute: true,
    canRead: true,
    canExport: true,
    editUntil: null,
    readUntil: null,
    lastCoverageEnd: null,
    retentionEligibleAt: null,
    noticeState: 'not_required',
    noticeDeliveredAt: null,
    cleanupNotBefore: null,
  },
  content: {
    title: 'Regra que muda o jogo',
    variantId: variant,
    variantTitle: 'Construção em casa',
    devices: ['desktop'],
    format: 'complete',
    estimatedMinutes: 25,
    levels: null,
    startingInstructions: 'Abra o projeto base e crie a sua regra.',
    objectives: [{ id: randomUUID(), observableResult: 'O projeto responde à regra.' }],
    criteria: [{ id: criterion, statement: 'A regra muda uma ação do jogo.' }],
    baseline,
    steps: [
      {
        id: build,
        title: 'Construir',
        learnerDocument: { kind: 'learner_document', materialId: 'doc-1', sha256: 'b'.repeat(64) },
        workspace: {
          kind: 'project',
          tool: 'studio',
          start: { kind: 'material', project: baseline },
          importFromSteps: [],
        },
        criterionIds: [criterion],
        assets: [],
      },
      {
        id: play,
        title: 'Jogar',
        learnerDocument: { kind: 'learner_document', materialId: 'doc-2', sha256: 'c'.repeat(64) },
        workspace: { kind: 'playtest', projectStepId: build },
        criterionIds: [],
        assets: [],
      },
      {
        id: close,
        title: 'Contar',
        learnerDocument: { kind: 'learner_document', materialId: 'doc-3', sha256: 'd'.repeat(64) },
        workspace: { kind: 'reflection' },
        criterionIds: [],
        assets: [],
      },
    ],
  },
  steps: [
    { stepId: build, kind: 'project', projectStepId: build, latestRevision: 0 },
    { stepId: play, kind: 'playtest', projectStepId: build, latestRevision: 0 },
    { stepId: close, kind: 'reflection', projectStepId: null, latestRevision: 0 },
  ],
}
const demoPath = `/members/parents/children/${profile}/activity-demos`
const post = (body: unknown) =>
  parentRequest('http://fixture', { method: 'POST', body: JSON.stringify(body) })
const demoPermit = (sha256: string, targetDemo = demoId) => {
  const permit = {
    permitId: randomUUID(),
    accountId: parent.id,
    demoId: targetDemo,
    stepId: build,
    sha256,
  }
  return { ...permit, storageKey: demoPrivateObjectKey(permit) }
}

describe('"Experimentar como adulto" no BFF do responsável', () => {
  test('retomar por revisão é uma leitura privada com conta, revisão e variante conferidas', async () => {
    const { routes, calls } = routesFor(parent, () => ({ demo }))
    const read = (query: string) =>
      routes.demoList.GET(
        parentRequest(`http://fixture/demonstracoes?${query}`),
        params({ profileId: profile }),
      )
    const paramsBusca = `resume=${revision}&variantId=${variant}`
    const res = await read(paramsBusca)
    expect(await res.json()).toEqual({ demo })
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(calls).toEqual([
      {
        path: demoPath,
        method: 'GET',
        body: undefined,
        query: { resume: revision, variantId: variant },
      },
    ])
    expect((await read(`${paramsBusca}&limit=1`)).status).toBe(400)
    expect((await read(`${paramsBusca}&resume=${revision}`)).status).toBe(400)
    expect(calls).toHaveLength(1)
    expect((await read(`resume=${randomUUID()}`)).status).toBe(503)
    expect((await read(`resume=${revision}&variantId=${randomUUID()}`)).status).toBe(503)
    const support = routesFor({ ...parent, act: { sub: randomUUID() } } as SessionUser, () => ({
      demo,
    }))
    expect(
      (
        await support.routes.demoList.GET(
          parentRequest(`http://fixture?${paramsBusca}`),
          params({ profileId: profile }),
        )
      ).status,
    ).toBe(403)
    expect(support.calls).toHaveLength(0)
  })

  test('abrir: corpo estrito pelo Core, resposta remontada e ids conferidos sem rede', async () => {
    const { routes, calls } = routesFor(parent, () => demo)
    const command = { operationId: randomUUID(), revisionId: revision }
    const opened = await routes.demoOpen.POST(post(command), params({ profileId: profile }))
    expect(opened.status).toBe(200)
    expect(await opened.json()).toEqual(demo)
    expect(opened.headers.get('cache-control')).toBe('private, no-store')
    // O Core completa a variante ausente com `null` antes de sair.
    expect(calls).toEqual([
      { path: demoPath, method: 'POST', body: { ...command, variantId: null }, query: undefined },
    ])

    const extra = await routes.demoOpen.POST(
      post({ ...command, profileId: profile }),
      params({ profileId: profile }),
    )
    expect(extra.status).toBe(400)
    const badProfile = await routes.demoOpen.POST(post(command), params({ profileId: 'x' }))
    expect(badProfile.status).toBe(404)
    const badDemo = await routes.demo.GET(
      parentRequest('http://fixture'),
      params({ profileId: profile, demoId: 'nao-e-uuid' }),
    )
    expect(badDemo.status).toBe(404)
    expect(calls).toHaveLength(1)
  })

  test('reabre após um 503 com a mesma operação e uma nova conferência da conta', async () => {
    let checks = 0
    const attempts: { body: unknown; timeoutMs: number }[] = []
    const routes = createGuardianLibraryRoutes({
      session: {
        getSession: async () => {
          checks++
          return parent
        },
      },
      storage: memoryStorage(),
      gateway: async (path, options) => {
        expect(path).toBe(demoPath)
        attempts.push({ body: options.body, timeoutMs: options.timeoutMs })
        return attempts.length === 1 ? { status: 503, body: null } : { status: 200, body: demo }
      },
    })
    const command = { operationId: randomUUID(), revisionId: revision }
    const result = await routes.demoOpen.POST(post(command), params({ profileId: profile }))
    expect(result.status).toBe(200)
    expect(await result.json()).toEqual(demo)
    expect(checks).toBe(2)
    expect(attempts).toHaveLength(2)
    expect(attempts[0]?.body).toEqual({ ...command, variantId: null })
    expect(attempts[1]?.body).toEqual(attempts[0]?.body)
    expect(attempts[1]!.timeoutMs).toBeLessThan(attempts[0]!.timeoutMs)
  })

  test('interrompe na troca de sessão, na saída ou numa pausa pedida pelo serviço', async () => {
    for (const reason of ['session', 'abort', 'pause'] as const) {
      const controller = new AbortController()
      let checks = 0
      let sent = 0
      const routes = createGuardianLibraryRoutes({
        session: {
          getSession: async () =>
            ++checks === 1 ? parent : { ...parent, regularSessionId: randomUUID() },
        },
        storage: memoryStorage(),
        gateway: async () => {
          sent++
          if (reason === 'abort') controller.abort()
          return { status: 503, body: null, ...(reason === 'pause' ? { retryAfter: '15' } : {}) }
        },
      })
      const req = parentRequest('http://fixture', {
        method: 'POST',
        signal: controller.signal,
        body: JSON.stringify({ operationId: randomUUID(), revisionId: revision }),
      })
      const open = routes.demoOpen.POST(req, params({ profileId: profile }))
      if (reason === 'abort') await expect(open).rejects.toThrow()
      else {
        const result = await open
        expect(result.status).toBe(reason === 'pause' ? 503 : 409)
        if (reason === 'pause') expect(result.headers.get('retry-after')).toBe('15')
      }
      expect(sent).toBe(1)
    }
  })

  test('não repete uma recusa nem permite que o cliente duplique uma segunda falha', async () => {
    for (const status of [403, 429, 503]) {
      const { routes, calls } = routesFor(
        parent,
        () => ({ error: { code: 'BLOQUEADO', message: 'Indisponível' } }),
        status,
      )
      const result = await routes.demoOpen.POST(
        post({ operationId: randomUUID(), revisionId: revision }),
        params({ profileId: profile }),
      )
      expect(result.status).toBe(status)
      expect(calls).toHaveLength(status === 503 ? 2 : 1)
      if (status === 503) expect((await result.json()).error.code).toBe('ACTIVITY_DEMO_UNAVAILABLE')
    }
  })

  test('resposta fora do contrato ou de outra demonstração = indisponível', async () => {
    const leaky = routesFor(parent, () => ({ ...demo, solution: 'nunca' }))
    const opened = await leaky.routes.demoOpen.POST(
      post({ operationId: randomUUID(), revisionId: revision }),
      params({ profileId: profile }),
    )
    expect(opened.status).toBe(503)
    const other = routesFor(parent, () => ({ ...demo, demoId: randomUUID() }))
    const read = await other.routes.demo.GET(
      parentRequest('http://fixture'),
      params({ profileId: profile, demoId }),
    )
    expect(read.status).toBe(503)
    expect(other.calls[0]?.path).toBe(`${demoPath}/${demoId}`)
  })

  test('projeto: lê o ponto de partida pelo hash e salva pela chave que o Members deu', async () => {
    const start = JSON.stringify({ blocks: [] })
    const storage = memoryStorage({ [`activity-materials/${sha(start)}`]: start })
    const project = { blocks: ['quando começar'] }
    const text = JSON.stringify(project)
    const permit = demoPermit(sha(text)),
      key = permit.storageKey
    const { routes, calls } = routesFor(
      parent,
      (call) => {
        if (call.method === 'GET' && call.path.includes('/key/')) return permit
        if (call.method === 'GET')
          return { kind: 'material', materialId: 'baseline-1', sha256: sha(start), revision: 0 }
        return { stepId: build, revision: 1, sha256: sha(text) }
      },
      200,
      storage,
    )
    const read = await routes.demoProject.GET(
      parentRequest('http://fixture'),
      params({ profileId: profile, demoId, stepId: build }),
    )
    expect(read.status).toBe(200)
    expect(await read.json()).toEqual({ revision: 0, project: { blocks: [] }, text: start })

    const operationId = randomUUID()
    const saved = await routes.demoProject.POST(
      post({ operationId, expectedRevision: 0, project }),
      params({ profileId: profile, demoId, stepId: build }),
    )
    expect(saved.status).toBe(200)
    expect(await saved.json()).toEqual({ stepId: build, revision: 1, sha256: sha(text), text })
    expect(storage.created).toEqual([key])
    expect(new TextDecoder().decode(storage.objects.get(key)?.bytes)).toBe(text)
    expect(calls.map((call) => `${call.method} ${call.path}`)).toEqual([
      `GET ${demoPath}/${demoId}/projects/${build}`,
      `GET ${demoPath}/${demoId}/projects/${build}/key/${sha(text)}`,
      `POST ${demoPath}/${demoId}/projects/${build}`,
    ])
    expect(calls[2]?.body).toEqual({
      operationId,
      expectedRevision: 0,
      sha256: sha(text),
      bytes: new TextEncoder().encode(text).byteLength,
      permit,
    })
  })

  test('projeto: hash divergente no bucket, commit de outra etapa e conflito do Members', async () => {
    const storage = memoryStorage({ [`activity-materials/${'e'.repeat(64)}`]: '{"mexido":1}' })
    const tampered = routesFor(
      parent,
      () => ({ kind: 'material', materialId: 'baseline-1', sha256: 'e'.repeat(64), revision: 0 }),
      200,
      storage,
    )
    const read = await tampered.routes.demoProject.GET(
      parentRequest('http://fixture'),
      params({ profileId: profile, demoId, stepId: build }),
    )
    expect(read.status).toBe(503)

    const project = { blocks: [] }
    const wrongStep = routesFor(parent, (call) =>
      call.path.includes('/key/')
        ? demoPermit(sha(JSON.stringify(project)))
        : { stepId: play, revision: 1, sha256: sha(JSON.stringify(project)) },
    )
    const saved = await wrongStep.routes.demoProject.POST(
      post({ operationId: randomUUID(), expectedRevision: 0, project }),
      params({ profileId: profile, demoId, stepId: build }),
    )
    expect(saved.status).toBe(503)

    const conflict = routesFor(
      parent,
      (call) =>
        call.path.includes('/key/')
          ? demoPermit(sha(JSON.stringify(project)))
          : { error: { code: 'ATTEMPT_PROJECT_CONFLICT', message: 'Outra aba salvou antes.' } },
      (call) => (call.method === 'POST' ? 409 : 200),
    )
    const stale = await conflict.routes.demoProject.POST(
      post({ operationId: randomUUID(), expectedRevision: 0, project }),
      params({ profileId: profile, demoId, stepId: build }),
    )
    expect(stale.status).toBe(409)
    expect(await stale.json()).toEqual({
      error: { code: 'ATTEMPT_PROJECT_CONFLICT', message: 'Outra aba salvou antes.' },
    })

    const invalid = routesFor(parent, () => {
      throw new Error('não deveria chamar')
    })
    const body = await invalid.routes.demoProject.POST(
      post({ operationId: randomUUID(), expectedRevision: 0 }),
      params({ profileId: profile, demoId, stepId: build }),
    )
    expect(body.status).toBe(400)
    expect(invalid.calls).toEqual([])
  })

  test('permissão de outra demo ou hash não chega ao PUT nem ao commit; prova privada não vai ao browser', async () => {
    const project = { blocks: [] },
      digest = sha(JSON.stringify(project))
    for (const permit of [demoPermit(digest, randomUUID()), demoPermit('f'.repeat(64))]) {
      const fixture = routesFor(parent, () => permit)
      const response = await fixture.routes.demoProject.POST(
        post({ operationId: randomUUID(), expectedRevision: 0, project }),
        params({ profileId: profile, demoId, stepId: build }),
      )
      expect(response.status).toBe(503)
      expect(fixture.storage.created).toEqual([])
      expect(fixture.calls.map((call) => call.method)).toEqual(['GET'])
    }
  })

  test('material: só pelo hash que o Members confirmou, servido sem execução', async () => {
    const doc = '<p>Passo a passo</p>'
    const storage = memoryStorage({ [`activity-materials/${sha(doc)}`]: doc })
    const { routes, calls } = routesFor(
      parent,
      () => ({
        materialId: 'doc-1',
        sha256: sha(doc),
        mime: 'text/html',
        bytes: doc.length,
        title: 'Guia da criança',
      }),
      200,
      storage,
    )
    const response = await routes.demoMaterial.GET(
      parentRequest('http://fixture'),
      params({ profileId: profile, demoId, materialId: 'doc-1' }),
    )
    expect(response.status).toBe(200)
    expect(await response.text()).toBe(doc)
    expect(response.headers.get('content-security-policy')).toContain('sandbox')
    expect(calls[0]?.path).toBe(`${demoPath}/${demoId}/materials/doc-1`)
  })

  test('suporte lê mas não abre nem salva; a criança não alcança', async () => {
    const support = routesFor({ ...parent, act: { sub: randomUUID() } } as SessionUser, () => demo)
    const open = await support.routes.demoOpen.POST(
      post({ operationId: randomUUID(), revisionId: revision }),
      params({ profileId: profile }),
    )
    expect(open.status).toBe(403)
    const save = await support.routes.demoProject.POST(
      post({ operationId: randomUUID(), expectedRevision: 0, project: {} }),
      params({ profileId: profile, demoId, stepId: build }),
    )
    expect(save.status).toBe(403)
    const read = await support.routes.demo.GET(
      parentRequest('http://fixture'),
      params({ profileId: profile, demoId }),
    )
    expect(read.status).toBe(200)
    expect(support.calls.map((call) => call.method)).toEqual(['GET'])

    const asChild = routesFor(student, () => demo)
    const childRead = await asChild.routes.demo.GET(
      parentRequest('http://fixture', { headers: { 'x-sz-viewer': student.id } }),
      params({ profileId: profile, demoId }),
    )
    expect(childRead.status).toBe(403)
    expect(asChild.calls).toEqual([])
  })

  test('a página de outra conta ou de outra sessão não abre, lê nem salva', async () => {
    const { routes, calls } = routesFor(parent, () => demo)
    const command = { operationId: randomUUID(), revisionId: revision }
    const withoutViewer = await routes.demoOpen.POST(
      new Request('http://fixture', {
        method: 'POST',
        headers: { 'x-sz-session': parent.regularSessionId! },
        body: JSON.stringify(command),
      }),
      params({ profileId: profile }),
    )
    expect(withoutViewer.status).toBe(403)
    expect(((await withoutViewer.json()) as { error: { code: string } }).error.code).toBe(
      'VIEWER_CHANGED',
    )
    const otherSession = await routes.demoProject.GET(
      parentRequest('http://fixture', { headers: { 'x-sz-session': randomUUID() } }),
      params({ profileId: profile, demoId, stepId: build }),
    )
    expect(otherSession.status).toBe(409)
    const material = await routes.demoMaterial.GET(
      parentRequest('http://fixture', { headers: { 'x-sz-viewer': randomUUID() } }),
      params({ profileId: profile, demoId, materialId: 'doc-1' }),
    )
    expect(material.status).toBe(403)
    expect(calls).toEqual([])
  })
})

describe('owned adult demos: native BFF document identity and bounded navigation', () => {
  const cursor = {
    purpose: 'activity_demo_owned_v1',
    scopeHash: 'a'.repeat(64),
    createdAt: '2026-12-05T12:00:00.123456Z',
    id: randomUUID(),
  }
  const page = {
    items: [
      {
        demoId: randomUUID(),
        libraryId: library,
        activityId: activity,
        revisionId: revision,
        variantId: randomUUID(),
        title: 'Meu experimento',
        createdAt: cursor.createdAt,
        originState: 'recorded',
      },
    ],
    nextCursor: null,
    hasMore: false,
  }
  test('forwards only the original exact cursor and returns a private strictly shaped page', async () => {
    const { routes, calls } = routesFor(parent, () => page)
    const search = new URLSearchParams({ limit: '20', after: JSON.stringify(cursor) })
    const response = await routes.demoList.GET(
      parentRequest(`http://fixture/demonstracoes?${search}`),
      params({ profileId: profile }),
    )
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(await response.json()).toEqual(page)
    expect(calls).toEqual([
      {
        path: `/members/parents/children/${profile}/activity-demos`,
        method: 'GET',
        body: undefined,
        query: { limit: '20', after: JSON.stringify(cursor) },
      },
    ])
  })
  test('invalid, unknown or duplicated query fields never reach the gateway', async () => {
    const { routes, calls } = routesFor(parent, () => page)
    for (const query of [
      'limit=21',
      'limit=1&limit=2',
      'owner=other',
      'after=invalid-json',
      'after=%7B%7D',
    ])
      expect(
        (
          await routes.demoList.GET(
            parentRequest(`http://fixture/demonstracoes?${query}`),
            params({ profileId: profile }),
          )
        ).status,
      ).toBe(400)
    expect(calls).toHaveLength(0)
  })
  test('a student or another parent document cannot read the list', async () => {
    for (const user of [null, student]) {
      const { routes, calls } = routesFor(user, () => page)
      expect(
        (await routes.demoList.GET(parentRequest('http://fixture'), params({ profileId: profile })))
          .status,
      ).toBeGreaterThanOrEqual(400)
      expect(calls).toHaveLength(0)
    }
    const { routes, calls } = routesFor(parent, () => page)
    const response = await routes.demoList.GET(
      parentRequest('http://fixture', { headers: { 'x-sz-session': randomUUID() } }),
      params({ profileId: profile }),
    )
    expect(response.status).toBe(409)
    expect(calls).toHaveLength(0)
  })
  test('unexpected private fields in a dependency reply are withheld', async () => {
    const marker = 'private-source-field-must-not-leave'
    const { routes } = routesFor(parent, () => ({ ...page, privateField: marker }))
    const response = await routes.demoList.GET(
      parentRequest('http://fixture'),
      params({ profileId: profile }),
    )
    expect(response.status).toBe(503)
    expect(await response.text()).not.toContain(marker)
  })
})
