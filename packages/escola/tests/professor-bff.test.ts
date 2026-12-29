import { beforeEach, describe, expect, jest, mock, test } from 'bun:test'

/**
 * A3: as mutações das telas do professor no BFF (`/api/escola/*`). A sessão e a borda são dublês:
 * aqui se prova o que o BFF decide (quem chama, a escola da sessão, os campos do corpo, o PATCH e o
 * prazo da chamada), não o serviço das escolas, que confere de novo a turma da professora.
 */
const ESCOLA = '11111111-1111-4111-8111-111111111111'
const PESSOA = '22222222-2222-4222-8222-222222222222'
const TURMA = '44444444-4444-4444-8444-000000000003'
const ATIVIDADE = 'aaaaaaaa-aaaa-4aaa-8aaa-000000000012'
const AULA = 'bbbbbbbb-bbbb-4bbb-8bbb-000000000003'
const MATRICULA = 'ffffffff-ffff-4fff-8fff-000000000006'
const SESSAO = 'eeeeeeee-eeee-4eee-8eee-000000000001'

type Verdict = { ok: true; user: unknown } | { ok: false; expired?: boolean }
let verdict: Verdict
const calls: Array<{ path: string; opts: Record<string, unknown> }> = []
let reply: { status: number; body: unknown } = { status: 200, body: { ok: true } }

function user(role: string, app = 'escola') {
  return {
    id: PESSOA,
    app,
    firstName: 'Paula',
    institutions: [{ i: ESCOLA, k: 'escola', r: role }],
  }
}

const shellMock = {
  shell: {
    session: {
      getAccessToken: async () => 'access',
      getRefreshToken: async () => 'refresh',
      verifyAccessTokenLocally: async () => verdict,
    },
    gateway: {
      refreshSession: async () => ({ state: 'invalid' }),
      gatewayFetch: async (path: string, opts: Record<string, unknown>) => {
        calls.push({ path, opts })
        return reply
      },
    },
  },
}
mock.module('server-only', () => ({}))
mock.module('@/server/shell-context', () => shellMock)
mock.module('../src/server/shell-context', () => shellMock)
const { pedagogicalIndicatorsRequest } = await import('../src/server/pedagogical-indicators')
const { dispatchSpaceRoute, matchSpaceRoute } = await import('../src/server/space-routes')
const { createWallPlay, createWallRuntime } = await import('../src/server/school-wall-play')
const { SchoolWallRecordedVoiceError, SchoolWallUnreleasedExtensionError } = await import(
  '@sistemazero/member-shell/server/school-wall-files'
)
const wall = await import('./fixtures/mural-data.mjs')
const { SCHOOL_WALL_RUNTIME_DEADLINES, SCHOOL_WALL_TIMEOUT_CODE, SCHOOL_WALL_TIMEOUT_TEXT } =
  await import('@sistemazero/member-shell/lib/school-wall-runtime-limits')

function pedido(method: string, body?: unknown) {
  return new Request('http://escola.local/api/escola/x', {
    method,
    headers: { 'content-type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  })
}

const espaco = (rest: string) => `/institutions/space/${ESCOLA}/school${rest}`

beforeEach(() => {
  verdict = { ok: true, user: user('professor') }
  calls.length = 0
  reply = { status: 200, body: { ok: true } }
})

describe('A3: as mutações do professor no BFF do Escola', () => {
  test('atribuir: a escola da sessão, o conteúdo da régua, a lista de alunos e o prazo da chamada', async () => {
    reply = { status: 201, body: { activity: { id: ATIVIDADE } } }
    const res = await dispatchSpaceRoute(
      pedido('POST', {
        requestId: 'F0F0F0F0-F0F0-4F0F-8F0F-F0F0F0F0F0F0',
        classId: TURMA,
        content: { kind: 'jornada_aula', lessonId: AULA, revisionId: 'tentativa' },
        instruction: 'Teste o farol com e sem a chave.',
        dueOn: '2027-03-16',
        mayContinueAtHome: true,
        audience: 'alunos',
        enrollmentIds: [MATRICULA.toUpperCase()],
        open: true,
        institutionId: 'outra',
      }),
      ['atividades'],
    )
    expect(res.status).toBe(201)
    expect(calls).toEqual([
      {
        path: espaco('/activities'),
        opts: {
          method: 'POST',
          body: {
            requestId: 'f0f0f0f0-f0f0-4f0f-8f0f-f0f0f0f0f0f0',
            classId: TURMA,
            content: { kind: 'jornada_aula', lessonId: AULA },
            instruction: 'Teste o farol com e sem a chave.',
            dueOn: '2027-03-16',
            mayContinueAtHome: true,
            audience: 'alunos',
            enrollmentIds: [MATRICULA],
            open: true,
          },
          timeoutMs: 25_000,
        },
      },
    ])
  })

  test('atribuir: conteúdo torto, turma torta, prazo torto e alunos demais dão 400 sem ir ao serviço', async () => {
    for (const body of [
      { classId: TURMA, content: { kind: 'plano', lessonId: AULA } },
      { classId: 'turma', content: { kind: 'jornada_aula', lessonId: AULA } },
      { classId: TURMA, content: { kind: 'jornada_aula', lessonId: AULA }, dueOn: '16/03/2027' },
      {
        classId: TURMA,
        content: { kind: 'biblioteca_atividade', activityId: AULA },
        enrollmentIds: Array.from({ length: 41 }, () => MATRICULA),
      },
      { classId: TURMA, content: { kind: 'jornada_aula', lessonId: AULA }, open: 'sim' },
    ]) {
      const res = await dispatchSpaceRoute(pedido('POST', body), ['atividades'])
      expect(res.status).toBe(400)
    }
    expect(calls).toEqual([])
  })

  test('mudar o prazo (PATCH): tirar o prazo vai como null; o resto do corpo cai', async () => {
    expect(matchSpaceRoute('PATCH', ['atividades', ATIVIDADE])?.route.method).toBe('PATCH')
    await dispatchSpaceRoute(pedido('PATCH', { dueOn: null, content: { kind: 'x' } }), [
      'atividades',
      ATIVIDADE,
    ])
    await dispatchSpaceRoute(pedido('PATCH', { instruction: 'Nova instrução.' }), [
      'atividades',
      ATIVIDADE,
    ])
    expect(calls.map((c) => c.opts.body)).toEqual([
      { dueOn: null },
      { instruction: 'Nova instrução.' },
    ])
    expect(calls[0]?.opts.method).toBe('PATCH')
    expect(calls[0]?.path).toBe(espaco(`/activities/${ATIVIDADE}`))
  })

  test('atribuir o rascunho, encerrar, quem entrou, o recado e o lido: cada um no caminho do serviço', async () => {
    const pedidos: [string[], unknown, string][] = [
      [['atividades', ATIVIDADE, 'atribuir'], undefined, `/activities/${ATIVIDADE}/open`],
      [['atividades', ATIVIDADE, 'encerrar'], undefined, `/activities/${ATIVIDADE}/close`],
      [
        ['atividades', ATIVIDADE, 'quem-entrou'],
        { enrollmentIds: [MATRICULA] },
        `/activities/${ATIVIDADE}/students`,
      ],
      [
        ['atividades', ATIVIDADE, 'recados', MATRICULA],
        { body: 'Testa sem a chave e me conta.', autor: 'aluno' },
        `/activities/${ATIVIDADE}/threads/${MATRICULA}/messages`,
      ],
      [
        ['atividades', ATIVIDADE, 'recados', MATRICULA, 'lidos'],
        undefined,
        `/activities/${ATIVIDADE}/threads/${MATRICULA}/read`,
      ],
    ]
    for (const [segments, body] of pedidos) await dispatchSpaceRoute(pedido('POST', body), segments)
    expect(calls.map((c) => c.path)).toEqual(pedidos.map(([, , path]) => espaco(path)))
    expect(calls[2]?.opts.body).toEqual({ enrollmentIds: [MATRICULA] })
    expect(calls[3]?.opts.body).toEqual({ body: 'Testa sem a chave e me conta.' })
    // Sem corpo, vai o objeto vazio (o serviço lê o corpo vazio).
    expect(calls[0]?.opts.body).toEqual({})
  })

  test('a aula em sala: começar, ligar o Zappy (PATCH) e encerrar', async () => {
    await dispatchSpaceRoute(
      pedido('POST', { durationMinutes: 50, zappyWindow: true, assignmentId: ATIVIDADE, x: 1 }),
      ['turmas', TURMA, 'aula'],
    )
    await dispatchSpaceRoute(pedido('PATCH', { zappyWindow: false }), ['aulas', SESSAO])
    await dispatchSpaceRoute(pedido('POST'), ['aulas', SESSAO, 'encerrar'])
    expect(calls.map((c) => [c.opts.method, c.path, c.opts.body])).toEqual([
      [
        'POST',
        espaco(`/classes/${TURMA}/session`),
        { durationMinutes: 50, zappyWindow: true, assignmentId: ATIVIDADE },
      ],
      ['PATCH', espaco(`/sessions/${SESSAO}`), { zappyWindow: false }],
      ['POST', espaco(`/sessions/${SESSAO}/close`), {}],
    ])
    // O Zappy sem o booleano e a duração quebrada não vão.
    expect((await dispatchSpaceRoute(pedido('PATCH', {}), ['aulas', SESSAO])).status).toBe(400)
    expect(
      (
        await dispatchSpaceRoute(pedido('POST', { durationMinutes: 12.5 }), [
          'turmas',
          TURMA,
          'aula',
        ])
      ).status,
    ).toBe(400)
  })

  test('o professor chama as rotas dele, mas não as da gestão; a sessão de outro app não chama nada', async () => {
    expect((await dispatchSpaceRoute(pedido('POST'), ['turmas', TURMA, 'encerrar'])).status).toBe(
      403,
    )
    expect(
      (await dispatchSpaceRoute(pedido('POST', { label: 'Tablet 13' }), ['tablets', 'codigo']))
        .status,
    ).toBe(403)
    expect(calls).toEqual([])
    verdict = { ok: true, user: user('professor', 'familia') }
    expect((await dispatchSpaceRoute(pedido('POST'), ['aulas', SESSAO, 'encerrar'])).status).toBe(
      403,
    )
    verdict = { ok: true, user: user('coordenacao') }
    expect((await dispatchSpaceRoute(pedido('POST'), ['aulas', SESSAO, 'encerrar'])).status).toBe(
      200,
    )
    // Um caminho que não está na tabela (o GET não é mutação) dá 404.
    expect((await dispatchSpaceRoute(pedido('GET'), ['atividades'])).status).toBe(404)
  })
})

describe('C4: o mural da turma no BFF do Escola', () => {
  const POST = wall.POST_FAROL
  const versao = { revision: 3, contentFingerprint: wall.FP_FAROL }

  test('a decisão: a escola da sessão, a versão que a pessoa viu e o motivo; o resto do corpo cai', async () => {
    expect(matchSpaceRoute('POST', ['mural', POST, 'decisao'])?.route.roles).toEqual([
      'gestao',
      'coordenacao',
      'professor',
    ])
    const res = await dispatchSpaceRoute(
      pedido('POST', {
        decision: 'recusar',
        ...versao,
        reason: 'Falta o farol apagar.',
        profileId: PESSOA,
        institutionId: crypto.randomUUID(),
      }),
      ['mural', POST.toUpperCase(), 'decisao'],
    )
    expect(res.status).toBe(200)
    expect(calls).toEqual([
      {
        path: espaco(`/wall/posts/${POST}/decision`),
        opts: {
          method: 'POST',
          body: { decision: 'recusar', ...versao, reason: 'Falta o farol apagar.' },
          timeoutMs: 20_000,
        },
      },
    ])
  })

  test('a decisão torta não vai ao serviço: sem a versão, decisão de fora e motivo longo', async () => {
    for (const body of [
      { decision: 'aprovar' },
      { decision: 'publicar', ...versao },
      { decision: 'aprovar', revision: 0, contentFingerprint: wall.FP_FAROL },
      { decision: 'aprovar', revision: 3, contentFingerprint: 'v2:curto' },
      { decision: 'recusar', ...versao, reason: 'x'.repeat(301) },
    ])
      expect(
        (await dispatchSpaceRoute(pedido('POST', body), ['mural', POST, 'decisao'])).status,
      ).toBe(400)
    expect(calls).toEqual([])
    // A sessão de outro app não decide nada.
    verdict = { ok: true, user: user('professor', 'familia') }
    const other = await dispatchSpaceRoute(pedido('POST', { decision: 'aprovar', ...versao }), [
      'mural',
      POST,
      'decisao',
    ])
    expect(other.status).toBe(403)
    expect(calls).toEqual([])
  })

  test('jogar: a versão do envio prende a leitura dos bytes; a recusa do serviço volta com o código', async () => {
    const reads: unknown[] = []
    const play = createWallPlay({
      storage: { open: async () => null },
      read: (async (input: { raw: unknown; expected?: unknown }) => {
        reads.push({ raw: input.raw, expected: input.expected })
        return {
          project: wall.GAME,
          revision: 3,
          contentFingerprint: wall.FP_FAROL,
          source: { profileId: PESSOA, lessonId: wall.LESSON, blockId: wall.FAROL.blockId },
        }
      }) as never,
    })
    reply = { status: 200, body: { post: wall.FAROL, download: { qualquer: 'coisa' } } }
    const res = await play(pedido('POST', {}), POST.toUpperCase())
    expect(res.status).toBe(200)
    expect(((await res.json()) as { project: { id: string } }).project.id).toBe(wall.GAME.id)
    // Revisão do D2: o sinal do pedido vai junto (a página que fecha cancela a chamada).
    expect(calls.at(-1)).toEqual({
      path: espaco(`/wall/posts/${POST}/play`),
      opts: { method: 'POST', body: {}, timeoutMs: 20_000, signal: expect.any(AbortSignal) },
    })
    expect(reads).toEqual([
      {
        raw: { qualquer: 'coisa' },
        expected: {
          lessonId: wall.FAROL.lessonId,
          blockId: wall.FAROL.blockId,
          revision: 3,
          contentFingerprint: wall.FP_FAROL,
        },
      },
    ])
    // O serviço devolve outro envio: 502, sem ler nada.
    reply = { status: 200, body: { post: wall.PIZZA, download: {} } }
    expect((await play(pedido('POST', {}), POST)).status).toBe(502)
    expect(reads.length).toBe(1)
    // A recusa do serviço passa com o código e a frase dele.
    reply = {
      status: 404,
      body: {
        error: {
          code: 'SCHOOL_WALL_POST_NOT_FOUND',
          message: 'Este jogo não está no mural que você alcança.',
        },
      },
    }
    const refused = await play(pedido('POST', {}), POST)
    const refusal = (await refused.json()) as { error: { code: string } }
    expect([refused.status, refusal.error.code]).toEqual([404, 'SCHOOL_WALL_POST_NOT_FOUND'])
    // O id torto nem chega ao serviço.
    const before = calls.length
    expect((await play(pedido('POST', {}), 'nao-e-uuid')).status).toBe(404)
    expect(calls.length).toBe(before)
  })

  test('jogar: o arquivo que não confere é 409 em texto (a leitura de verdade, sem armazenamento)', async () => {
    const play = createWallPlay({ storage: { open: async () => null } })
    reply = {
      status: 200,
      body: {
        post: wall.FAROL,
        download: {
          profileId: PESSOA,
          lessonId: wall.FAROL.lessonId,
          blockId: wall.FAROL.blockId,
          // A revisão do arquivo não é a do envio: nunca abre no lugar dele.
          item: { revision: 2, contentFingerprint: wall.FP_FAROL },
          storageRef: 'qualquer',
          parts: [],
          generationCreatedAt: '2027-03-01T12:00:00.000Z',
        },
      },
    }
    const res = await play(pedido('POST', {}), POST)
    const body = (await res.json()) as { error: { code: string; message: string } }
    expect([res.status, body.error.code]).toEqual([409, 'SCHOOL_WALL_FILE_INVALID'])
    expect(body.error.message.length > 0).toBe(true)
  })
})

describe('D2: o Python e o Pro do mural da turma no BFF do Escola', () => {
  const SOURCE = { profileId: MATRICULA, lessonId: wall.LESSON, blockId: wall.TARTARUGA.blockId }

  async function pythonGame() {
    const { pythonEnvironmentFixture } = await import(
      '../../studio/src/state/fixtures/pythonEnvironment'
    )
    const { project, environment } = await pythonEnvironmentFixture('classic')
    return { project: { ...project, id: wall.TARTARUGA.blockId }, catalog: environment.catalog }
  }

  /** O Members de mentira: a decisão que ecoa o pedido, com a conta de quem joga no ator. */
  async function decisionFor(raw: unknown, catalog: unknown) {
    const { canonicalJson, sha256Hex } = await import('@sistemazero/core/creations')
    const body = raw as {
      viewer: { userId: string }
      request: {
        subject: { id: string; runtime: { manifestSha256: string } }
        revision: string
        context: unknown
      }
    }
    // Os 30 segundos contam de uma só leitura do relógio, como no Members.
    const issuedAt = Date.now()
    return {
      version: 1,
      actor: { userId: body.viewer.userId, accountId: body.viewer.userId },
      context: body.request.context,
      projectId: body.request.subject.id,
      revision: body.request.revision,
      subjectSha256: await sha256Hex(canonicalJson(body.request.subject)),
      runtime: body.request.subject.runtime,
      releaseStatus: 'active',
      operation: 'execute',
      capabilities: ['execute', 'pause'],
      grantedExtensionIds: [],
      catalog,
      blockIds: [],
      curation: { pythonLevel: 3 },
      frame: {
        url: `https://runtime.test/v1/runtimes/${body.request.subject.runtime.manifestSha256}/frame.html`,
        allowedOrigins: ['https://runtime.test'],
      },
      issuedAt,
      expiresAt: issuedAt + 30_000,
    }
  }

  test('o ambiente do Python: o envio de novo no serviço, a conta da pessoa e a versão da linha', async () => {
    const { project, catalog } = await pythonGame()
    const hmac: Array<{ path: string; body: unknown }> = []
    let forge = false
    const runtime = createWallRuntime({
      storage: { open: async () => null },
      read: async () => ({
        project,
        revision: 3,
        contentFingerprint: wall.FP_FAROL,
        source: SOURCE,
      }),
      gateway: {
        gatewayFetchHmac: async (path, opts) => {
          hmac.push({ path, body: opts.body })
          const decision = await decisionFor(opts.body, catalog)
          return {
            status: 200,
            body: forge
              ? { ...decision, actor: { userId: MATRICULA, accountId: MATRICULA } }
              : decision,
          }
        },
      },
    })
    reply = { status: 200, body: { post: wall.TARTARUGA, download: {} } }
    const res = await runtime.environment(pedido('POST', {}), wall.POST_TARTARUGA)
    expect(res.status).toBe(200)
    expect(calls.at(-1)?.path).toBe(espaco(`/wall/posts/${wall.POST_TARTARUGA}/play`))
    // Revisão do D2: a rota da equipe, que a borda limita pela pessoa que joga.
    expect(hmac[0]?.path).toBe('/members/internal/school-wall/runtime/staff')
    expect(hmac[0]?.body).toMatchObject({
      viewer: { kind: 'school_staff', userId: PESSOA },
      source: SOURCE,
      request: {
        operation: 'execute',
        context: {
          kind: 'school-wall',
          postId: wall.POST_TARTARUGA,
          revision: 3,
          contentFingerprint: wall.FP_FAROL,
        },
      },
    })
    const decision = (await res.json()) as { actor: unknown }
    expect(decision.actor).toEqual({ userId: PESSOA, accountId: PESSOA })
    // A decisão de outra pessoa nunca chega à página.
    forge = true
    expect((await runtime.environment(pedido('POST', {}), wall.POST_TARTARUGA)).status).toBe(502)
    // O jogo de JavaScript não pede ambiente; o id torto nem sai daqui.
    const js = createWallRuntime({
      storage: { open: async () => null },
      read: async () =>
        ({
          project: wall.GAME,
          revision: 3,
          contentFingerprint: wall.FP_FAROL,
          source: SOURCE,
        }) as never,
      gateway: { gatewayFetchHmac: async () => ({ status: 500, body: null }) },
    })
    const notPython = await js.environment(pedido('POST', {}), wall.POST_TARTARUGA)
    expect([
      notPython.status,
      ((await notPython.json()) as { error: { code: string } }).error.code,
    ]).toEqual([409, 'SCHOOL_WALL_NOT_PYTHON'])
    expect((await js.environment(pedido('POST', {}), 'nao-e-uuid')).status).toBe(404)
  })

  test('o Pro: compila o projeto lido no servidor e devolve só o artefato', async () => {
    const { documentFixture } = await import('../../studio/src/state/fixtures/projectDocuments')
    const pro = {
      ...documentFixture('javascript', 'pro'),
      id: wall.CORRIDA.blockId,
      proMeta: { templateId: 'vanilla-js', devScript: 'dev' },
    }
    const builds: Array<{ templateId: string; executionId: string }> = []
    const runtime = createWallRuntime({
      storage: { open: async () => null },
      read: async () =>
        ({ project: pro, revision: 3, contentFingerprint: wall.FP_FAROL, source: SOURCE }) as never,
      proEnv: { url: 'https://pro.runtime.test', token: 'token-de-teste' },
      proBuild: async (input) => {
        builds.push({ templateId: input.templateId, executionId: input.executionId })
        return { artifact: wall.proArtifact('https://pro.runtime.test') }
      },
    })
    reply = { status: 200, body: { post: wall.CORRIDA, download: {} } }
    const res = await runtime.pro(pedido('POST', {}), wall.POST_CORRIDA)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ artifact: wall.proArtifact('https://pro.runtime.test') })
    expect(builds[0]?.templateId).toBe('vanilla-js')
    expect(builds[0]?.executionId.startsWith('school-wall-')).toBe(true)
    // Sem o compilador configurado, 503 com a frase da equipe.
    const unset = createWallRuntime({
      storage: { open: async () => null },
      read: async () =>
        ({ project: pro, revision: 3, contentFingerprint: wall.FP_FAROL, source: SOURCE }) as never,
      proEnv: { url: '', token: '' },
    })
    expect((await unset.pro(pedido('POST', {}), wall.POST_CORRIDA)).status).toBe(503)
  })

  test('revisão do D2: a extensão que o Members achou no bloco chega com o código e a frase', async () => {
    const { STUDIO_UNRELEASED_EXTENSION_REFUSAL } = await import(
      '@sistemazero/core/studio/unreleased-extensions'
    )
    const { project } = await pythonGame()
    const runtime = createWallRuntime({
      storage: { open: async () => null },
      read: async () => ({
        project,
        revision: 3,
        contentFingerprint: wall.FP_FAROL,
        source: SOURCE,
      }),
      gateway: {
        gatewayFetchHmac: async () => ({
          status: 409,
          body: {
            error: { code: 'SCHOOL_WALL_UNRELEASED_EXTENSION', message: 'texto do Members' },
          },
        }),
      },
    })
    reply = { status: 200, body: { post: wall.TARTARUGA, download: {} } }
    const res = await runtime.environment(pedido('POST', {}), wall.POST_TARTARUGA)
    const body = (await res.json()) as { error: { code: string; message: string } }
    expect([res.status, body.error.code, body.error.message]).toEqual([
      409,
      'SCHOOL_WALL_UNRELEASED_EXTENSION',
      STUDIO_UNRELEASED_EXTENSION_REFUSAL,
    ])
  })

  test('revisão do D2: um prazo só para a cadeia inteira; no fim dele, 504 com "tente de novo"', async () => {
    jest.useFakeTimers()
    try {
      for (const operation of ['environment', 'pro'] as const) {
        // A leitura dos bytes não termina (e nem olha o sinal): o prazo é da cadeia.
        const runtime = createWallRuntime({
          storage: { open: async () => null },
          read: () => new Promise<never>(() => {}),
          proEnv: { url: 'https://pro.runtime.test', token: 'token-de-teste' },
        })
        reply = { status: 200, body: { post: wall.TARTARUGA, download: {} } }
        let answered: Response | null = null
        void runtime[operation](pedido('POST', {}), wall.POST_TARTARUGA).then((res) => {
          answered = res
        })
        for (let turn = 0; turn < 200; turn += 1) await Promise.resolve()
        const ms = SCHOOL_WALL_RUNTIME_DEADLINES[operation === 'pro' ? 'pro' : 'ambiente'].serverMs
        jest.advanceTimersByTime(ms - 1)
        for (let turn = 0; turn < 200; turn += 1) await Promise.resolve()
        expect(answered === null).toBe(true)
        jest.advanceTimersByTime(1)
        for (let turn = 0; turn < 200; turn += 1) await Promise.resolve()
        const res = answered as Response | null
        expect(res === null).toBe(false)
        if (!res) return
        const body = (await res.json()) as { error: { code: string; message: string } }
        expect([res.status, body.error.code, body.error.message]).toEqual([
          504,
          SCHOOL_WALL_TIMEOUT_CODE,
          SCHOOL_WALL_TIMEOUT_TEXT,
        ])
      }
    } finally {
      jest.useRealTimers()
    }
  })

  test('revisão do D2: reiniciar o Python só pede ao Members; o Pro do mesmo envio compila uma vez', async () => {
    const { project, catalog } = await pythonGame()
    let reads = 0
    const hmac: string[] = []
    const runtime = createWallRuntime({
      storage: { open: async () => null },
      read: async () => {
        reads += 1
        return { project, revision: 3, contentFingerprint: wall.FP_FAROL, source: SOURCE }
      },
      gateway: {
        gatewayFetchHmac: async (path, opts) => {
          hmac.push(path)
          return { status: 200, body: await decisionFor(opts.body, catalog) }
        },
      },
    })
    reply = { status: 200, body: { post: wall.TARTARUGA, download: {} } }
    for (let turn = 0; turn < 3; turn += 1)
      expect((await runtime.environment(pedido('POST', {}), wall.POST_TARTARUGA)).status).toBe(200)
    // O serviço das escolas e os bytes uma vez; o Members a cada início.
    expect([calls.length, reads, hmac.length]).toEqual([1, 1, 3])

    const { documentFixture } = await import('../../studio/src/state/fixtures/projectDocuments')
    const { prepareEditableStudioProject } = await import(
      '../../studio/src/state/editableProjectValidation'
    )
    const { coverAssetName: _capa, ...document } = documentFixture('javascript', 'pro')
    const pro = await prepareEditableStudioProject({
      ...document,
      id: wall.CORRIDA.blockId,
      assets: [],
      proMeta: { templateId: 'vanilla-js', devScript: 'dev' },
    })
    if (!pro) throw new Error('O projeto do Pro deveria abrir')
    let builds = 0
    const proRuntime = createWallRuntime({
      storage: { open: async () => null },
      read: async () => ({
        project: pro,
        revision: 3,
        contentFingerprint: wall.FP_FAROL,
        source: SOURCE,
      }),
      proEnv: { url: 'https://pro.runtime.test', token: 'token-de-teste' },
      proBuild: async () => {
        builds += 1
        return { artifact: wall.proArtifact('https://pro.runtime.test') }
      },
    })
    calls.length = 0
    reply = { status: 200, body: { post: wall.CORRIDA, download: {} } }
    for (let turn = 0; turn < 2; turn += 1)
      expect((await proRuntime.pro(pedido('POST', {}), wall.POST_CORRIDA)).status).toBe(200)
    // O envio é confirmado nas duas vezes; a compilação, só uma.
    expect([calls.length, builds]).toEqual([2, 1])
  })

  test('a extensão em construção (o Multiplayer escondido): jogar recusa com o código e a frase', async () => {
    const { STUDIO_UNRELEASED_EXTENSION_REFUSAL } = await import(
      '@sistemazero/core/studio/unreleased-extensions'
    )
    const play = createWallPlay({
      storage: { open: async () => null },
      read: async () => {
        throw new SchoolWallUnreleasedExtensionError()
      },
    })
    reply = { status: 200, body: { post: wall.FAROL, download: {} } }
    const res = await play(pedido('POST', {}), wall.POST_FAROL)
    const body = (await res.json()) as { error: { code: string; message: string } }
    expect([res.status, body.error.code, body.error.message]).toEqual([
      409,
      'SCHOOL_WALL_UNRELEASED_EXTENSION',
      STUDIO_UNRELEASED_EXTENSION_REFUSAL,
    ])
  })

  test('proteção do menor: o jogo com a voz gravada da criança não abre para a turma, com o código e a frase', async () => {
    const { STUDIO_RECORDED_VOICE_VIEWER_REFUSAL } = await import(
      '@sistemazero/core/studio/recorded-voice'
    )
    const play = createWallPlay({
      storage: { open: async () => null },
      read: async () => {
        throw new SchoolWallRecordedVoiceError()
      },
    })
    reply = { status: 200, body: { post: wall.FAROL, download: {} } }
    const res = await play(pedido('POST', {}), wall.POST_FAROL)
    const body = (await res.json()) as { error: { code: string; message: string } }
    expect([res.status, body.error.code, body.error.message]).toEqual([
      409,
      'SCHOOL_WALL_RECORDED_VOICE',
      // A professora só vê o jogo: a frase neutra, nunca "a sua voz".
      STUDIO_RECORDED_VOICE_VIEWER_REFUSAL,
    ])
  })
})

describe('indicadores pedagógicos da turma no BFF', () => {
  const report = {
    version: 1,
    scope: 'class',
    generatedAt: '2026-12-11T15:00:00Z',
    window: { from: '2026-12-01', to: '2026-12-11', timeZone: 'America/Sao_Paulo' },
    groups: [],
    stock: null,
    coverage: { testExclusions: 'institution_context', notes: [] },
  }
  const request = (extra = '') =>
    new Request(
      'http://escola.local/api/escola/pedagogia/' +
        TURMA +
        '?from=2026-12-01&to=2026-12-11' +
        extra,
    )
  test('usa a escola da sessão e repassa somente o contrato agregado', async () => {
    reply = { status: 200, body: report }
    const result = await pedagogicalIndicatorsRequest(request(), TURMA.toUpperCase())
    expect(result.status).toBe(200)
    expect(result.headers.get('cache-control')).toBe('private, no-store')
    expect(calls[0]?.path).toBe(espaco(`/classes/${TURMA}/pedagogical-indicators`))
    expect((calls[0]?.opts.query as Record<string, string>).bandBasis).toBe('effective')
    expect(
      (await pedagogicalIndicatorsRequest(request(`&institutionId=${ATIVIDADE}`), TURMA)).status,
    ).toBe(400)
    expect(
      (await pedagogicalIndicatorsRequest(request(`&profileId=${PESSOA}`), TURMA)).status,
    ).toBe(400)
  })
  test('recusa sessão de outro app e turma inválida antes de ler', async () => {
    verdict = { ok: true, user: user('professor', 'community') }
    expect((await pedagogicalIndicatorsRequest(request(), TURMA)).status).toBe(403)
    verdict = { ok: true, user: user('professor') }
    expect((await pedagogicalIndicatorsRequest(request(), 'outra/turma')).status).toBe(400)
    expect(calls).toHaveLength(0)
  })
  test('a negativa do serviço se mantém; resposta individual não vira um relatório', async () => {
    reply = { status: 404, body: { error: { code: 'SCHOOL_NOT_FOUND' } } }
    expect((await pedagogicalIndicatorsRequest(request(), TURMA)).status).toBe(404)
    reply = { status: 200, body: { people: [{ name: 'Não deve sair' }] } }
    const res = await pedagogicalIndicatorsRequest(request(), TURMA)
    expect(res.status).toBe(502)
    expect(JSON.stringify(await res.json())).not.toContain('Não deve sair')
  })
  test('catálogo usa a mesma turma e a mesma autoridade, sem critérios individuais', async () => {
    reply = { status: 200, body: { items: [], hasMore: false } }
    const result = await pedagogicalIndicatorsRequest(
      new Request('http://escola.local/?q=farol'),
      TURMA,
      true,
    )
    expect(result.status).toBe(200)
    expect(calls[0]?.path).toBe(espaco(`/classes/${TURMA}/pedagogical-contents`))
  })
})
