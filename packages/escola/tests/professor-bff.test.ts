import { beforeEach, describe, expect, mock, test } from 'bun:test'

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
mock.module('@/server/shell', () => shellMock)
mock.module('../src/server/shell', () => shellMock)
const { dispatchSpaceRoute, matchSpaceRoute } = await import('../src/server/space-routes')
const { createWallPlay } = await import('../src/server/school-wall-play')
const wall = await import('./fixtures/mural-data.mjs')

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
        return { project: wall.GAME, revision: 3, contentFingerprint: wall.FP_FAROL }
      }) as never,
    })
    reply = { status: 200, body: { post: wall.FAROL, download: { qualquer: 'coisa' } } }
    const res = await play(pedido('POST', {}), POST.toUpperCase())
    expect(res.status).toBe(200)
    expect(((await res.json()) as { project: { id: string } }).project.id).toBe(wall.GAME.id)
    expect(calls.at(-1)).toEqual({
      path: espaco(`/wall/posts/${POST}/play`),
      opts: { method: 'POST', body: {}, timeoutMs: 20_000 },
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
