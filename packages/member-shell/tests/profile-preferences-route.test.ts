import { describe, expect, mock, test } from 'bun:test'

// `server-only` lança fora do React Server; neutraliza para exercitar o handler real.
mock.module('server-only', () => ({}))

const { createProfilePreferencesRoutes, createSchoolProfilePreferencesRoutes } = await import(
  '../src/routes/profile-preferences'
)
const { PALETTE_COOKIE_MAX_AGE } = await import('../src/lib/palette-cookie')

const COOKIE = 'sz_kids_palette'
const DONO = '11111111-1111-4111-8111-111111111111'
const ALUNO = { id: DONO, email: 'a@b.test', firstName: 'A', lastName: 'B', status: 'active' }

/** O handler com um gateway espião — cada teste vê SE e COM O QUÊ ele foi chamado. */
function montar(opcoes?: { user?: unknown; resposta?: { status: number; body: unknown } }) {
  const chamadas: { path: string; init: { method?: string; body?: unknown } }[] = []
  const rotas = createProfilePreferencesRoutes(
    // ⚠️ `?? ALUNO` transformaria o caso "sem sessão" (null) em sessão válida.
    { getSession: async () => (opcoes && 'user' in opcoes ? opcoes.user : ALUNO) } as never,
    {
      gatewayFetch: async (path: string, init: { method?: string; body?: unknown }) => {
        chamadas.push({ path, init })
        return opcoes?.resposta ?? { status: 200, body: { palette: 'orange' } }
      },
    } as never,
    COOKIE,
  )
  return { rotas, chamadas }
}

const pedido = (metodo: 'GET' | 'PUT', corpo?: unknown, viewer: string = DONO) =>
  new Request('https://kids.test/api/members/preferences', {
    method: metodo,
    headers: { 'x-sz-viewer': viewer, 'content-type': 'application/json' },
    ...(corpo === undefined ? {} : { body: JSON.stringify(corpo) }),
  })

test('BFF encaminha a preferência de plataforma sem aceitar outro dono ou faixa', async () => {
  const { rotas, chamadas } = montar()
  const body = { platform: { version: 1, trackView: 'list', reducedMotion: true } }
  expect((await rotas.PUT(pedido('PUT', body))).status).toBe(200)
  expect(chamadas[0]?.init.body).toEqual(body)
  expect(
    (await rotas.PUT(pedido('PUT', { platform: { version: 1, ageBand: 'realizador' } }))).status,
  ).toBe(400)
  expect((await rotas.PUT(pedido('PUT', body, 'outro'))).status).toBe(409)
  expect(chamadas.length).toBe(1)
})

describe('a rota da cor do perfil', () => {
  test('sem sessão responde 401 e NÃO fala com o gateway', async () => {
    const { rotas, chamadas } = montar({ user: null })
    const res = await rotas.PUT(pedido('PUT', { palette: 'pink' }))
    expect(res.status).toBe(401)
    expect(chamadas).toEqual([])
  })

  /**
   * ⚠️ O irmão que entra no meio de um clique em voo. Sem esta conferência a escolha de um perfil
   * cairia no outro — é o mesmo defeito que o dono dentro do cookie fecha do lado do servidor.
   */
  test('viewer diferente da sessão responde 409 e NÃO grava nada', async () => {
    const { rotas, chamadas } = montar()
    const res = await rotas.PUT(pedido('PUT', { palette: 'pink' }, 'outro-perfil'))
    expect(res.status).toBe(409)
    await expect(res.json()).resolves.toMatchObject({ error: { code: 'VIEWER_CHANGED' } })
    expect(chamadas).toEqual([])
  })

  test('cor fora do catálogo é recusada na borda, antes do gateway', async () => {
    const { rotas, chamadas } = montar()
    for (const corpo of [
      { palette: 'roxo-neon' },
      { palette: 3 },
      { palette: 'pink', x: 1 },
      null,
    ]) {
      const res = await rotas.PUT(pedido('PUT', corpo))
      expect({ corpo, status: res.status }).toEqual({ corpo, status: 400 })
    }
    expect(chamadas).toEqual([])
  })

  test('corpo grande demais nem é analisado', async () => {
    const { rotas, chamadas } = montar()
    const res = await rotas.PUT(pedido('PUT', { palette: 'pink', lixo: 'x'.repeat(1200) }))
    expect(res.status).toBe(400)
    expect(chamadas).toEqual([])
  })

  test('PUT válido repassa a cor e espelha no cookie, com a validade de seis horas', async () => {
    const { rotas, chamadas } = montar({ resposta: { status: 200, body: { palette: 'teal' } } })
    const res = await rotas.PUT(pedido('PUT', { palette: 'teal' }))
    expect(res.status).toBe(200)
    expect(chamadas).toEqual([
      { path: '/members/preferences', init: { method: 'PUT', body: { palette: 'teal' } } },
    ])
    const cookie = res.cookies.get(COOKIE)
    // ⚠️ O dono vai DENTRO do valor: é assim que o proxy sabe de quem é a cor.
    expect(cookie?.value).toBe(`${DONO}.teal`)
    expect(cookie?.maxAge).toBe(PALETTE_COOKIE_MAX_AGE)
    expect(cookie?.httpOnly).toBe(true)
  })

  /** "Nunca escolheu" é um estado, e o cookie precisa saber dizê-lo. */
  test('cor nula vira espelho de cor nula, não ausência de cookie', async () => {
    const { rotas } = montar({ resposta: { status: 200, body: { palette: null } } })
    const res = await rotas.PUT(pedido('PUT', { palette: null }))
    expect(res.cookies.get(COOKIE)?.value).toBe(`${DONO}.`)
  })

  /** O GET é o auto-conserto de um espelho atrasado — por isso ele TAMBÉM grava. */
  test('GET não manda corpo e grava o espelho', async () => {
    const { rotas, chamadas } = montar({ resposta: { status: 200, body: { palette: 'purple' } } })
    const res = await rotas.GET(pedido('GET'))
    expect(chamadas).toEqual([{ path: '/members/preferences', init: { method: 'GET' } }])
    expect(res.cookies.get(COOKIE)?.value).toBe(`${DONO}.purple`)
  })

  /**
   * ⚠️⚠️ Espelho só do que o servidor CONFIRMOU. Gravar em cima de uma recusa deixaria o aparelho
   * seis horas pintado com uma cor que o banco não tem.
   */
  test('resposta que não é 2xx NÃO mexe no espelho', async () => {
    const { rotas } = montar({ resposta: { status: 503, body: { error: { code: 'X' } } } })
    const res = await rotas.PUT(pedido('PUT', { palette: 'green' }))
    expect(res.status).toBe(503)
    expect(res.cookies.get(COOKIE)).toBeUndefined()
  })

  test('impersonação somente-leitura lê, mas não grava', async () => {
    const suporte = { ...ALUNO, act: { sub: 'admin-1', mode: 'readonly' as const } }
    const { rotas, chamadas } = montar({ user: suporte })
    expect((await rotas.PUT(pedido('PUT', { palette: 'pink' }))).status).toBe(403)
    expect(chamadas).toEqual([])
    expect((await rotas.GET(pedido('GET'))).status).toBe(200)
    expect(chamadas).toHaveLength(1)
  })
})

describe('preferências de apresentação por ferramenta', () => {
  const preference = {
    presetRef: { id: 'studio-cena-viva-entry', version: 1 },
    detail: 'expanded',
    supports: { words: true, narration: false, largeControls: true, reducedMotion: false },
  }

  test('encaminha apenas a ferramenta escolhida e preserva o espelho da cor confirmada', async () => {
    const snapshot = {
      palette: 'teal',
      creatorTools: { version: 1, tools: { studio: preference } },
    }
    const { rotas, chamadas } = montar({ resposta: { status: 200, body: snapshot } })
    const body = { tool: 'studio', preference }
    const res = await rotas.PUT(pedido('PUT', body))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual(snapshot)
    expect(chamadas).toEqual([{ path: '/members/preferences', init: { method: 'PUT', body } }])
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    expect(res.cookies.get(COOKIE)?.value).toBe(`${DONO}.teal`)
  })

  test('null encaminha remoção de uma ferramenta, sem reset de cor ou de documento', async () => {
    const { rotas, chamadas } = montar()
    expect((await rotas.PUT(pedido('PUT', { tool: 'pinta', preference: null }))).status).toBe(200)
    expect(chamadas[0]).toEqual({
      path: '/members/preferences',
      init: { method: 'PUT', body: { tool: 'pinta', preference: null } },
    })
  })

  test('não aceita união ambígua, dono, permissão, ferramenta desconhecida ou apoio inválido', async () => {
    const { rotas, chamadas } = montar()
    for (const body of [
      { tool: 'studio', preference, palette: 'pink' },
      { tool: 'studio', preference, profileId: DONO },
      { tool: 'studio', preference: { ...preference, capabilities: ['studio.ai'] } },
      { tool: 'studio', preference: { ...preference, supports: { narration: 'true' } } },
      {
        tool: 'studio',
        preference: { ...preference, presetRef: { id: 'studio-safe-entry', version: 0 } },
      },
      { tool: 'unknown', preference },
      { tool: 'studio' },
      { creatorTools: { version: 1, tools: {} } },
    ]) {
      const response = await rotas.PUT(pedido('PUT', body))
      expect({ body, status: response.status }).toEqual({ body, status: 400 })
      expect(await response.json()).toMatchObject({ error: { code: 'VALIDATION_ERROR' } })
    }
    expect(chamadas).toEqual([])
  })

  test('troca de viewer, conta inativa e readonly não encaminham preferências', async () => {
    const body = { tool: 'studio', preference },
      changed = montar(),
      inactive = montar({ user: { ...ALUNO, status: 'suspended' } }),
      readonly = montar({ user: { ...ALUNO, act: { sub: 'admin-1', mode: 'readonly' } } })
    expect((await changed.rotas.PUT(pedido('PUT', body, 'outro-perfil'))).status).toBe(409)
    expect((await inactive.rotas.PUT(pedido('PUT', body))).status).toBe(403)
    expect((await readonly.rotas.PUT(pedido('PUT', body))).status).toBe(403)
    expect([...changed.chamadas, ...inactive.chamadas, ...readonly.chamadas]).toEqual([])
  })
})

describe('preferências da sessão de crachá', () => {
  const SID = '22222222-2222-4222-8222-222222222222',
    profileId = '33333333-3333-4333-8333-333333333333',
    claims = {
      sessionId: SID,
      profileId,
      institutionId: '44444444-4444-4444-8444-444444444444',
      deviceId: '55555555-5555-4555-8555-555555555555',
      badgeId: '66666666-6666-4666-8666-666666666666',
      expiresAt: '2027-01-01T00:00:00.000Z',
    },
    preference = { presetRef: { id: 'studio-faisca-entry', version: 1 }, detail: 'initial' },
    snapshot = { palette: 'pink', creatorTools: { version: 1, tools: { studio: preference } } }
  function school(options: { missing?: boolean; unavailable?: boolean; status?: number } = {}) {
    const calls: { path: string; method: string; body?: unknown }[] = []
    const routes = createSchoolProfilePreferencesRoutes({
      readSession: async () => {
        if (options.unavailable) throw new Error('Verificação indisponível.')
        return options.missing ? null : claims
      },
      gatewayFetch: async (path: string, init: { method: string; body?: unknown }) => {
        calls.push({ path, method: init.method, ...(init.body ? { body: init.body } : {}) })
        return {
          status: options.status ?? 200,
          body: options.status ? { error: { code: 'SCHOOL_DENIED' } } : snapshot,
        }
      },
    } as never)
    return { routes, calls }
  }
  const request = (method: 'GET' | 'PUT', body?: unknown, proofs: Record<string, string> = {}) =>
    new Request('https://kids.test/api/escola/membros/preferences', {
      method,
      headers: {
        'content-type': 'application/json',
        'x-sz-session': SID,
        'x-sz-viewer': SID,
        ...proofs,
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })

  test('GET e PUT usam o Bearer escolar e não gravam cookie da sessão familiar', async () => {
    const h = school(),
      body = { tool: 'studio', preference }
    const get = await h.routes.GET(request('GET')),
      put = await h.routes.PUT(request('PUT', body))
    expect(await get.json()).toEqual(snapshot)
    expect(await put.json()).toEqual(snapshot)
    expect(h.calls).toEqual([
      { path: '/members/preferences', method: 'GET' },
      { path: '/members/preferences', method: 'PUT', body },
    ])
    expect(get.headers.get('cache-control')).toBe('private, no-store')
    expect(get.headers.get('set-cookie')).toBeNull()
    expect(put.headers.get('set-cookie')).toBeNull()
    expect((await h.routes.PUT(request('PUT', { palette: 'green' }))).status).toBe(200)
    expect(h.calls[2]?.body).toEqual({ palette: 'green' })
  })

  test('crachá ausente ou vencido e verificação indisponível falham antes do transporte', async () => {
    for (const [options, status] of [
      [{ missing: true }, 401],
      [{ unavailable: true }, 503],
    ] as const) {
      const h = school(options)
      expect((await h.routes.GET(request('GET'))).status).toBe(status)
      expect((await h.routes.PUT(request('PUT', { tool: 'studio', preference }))).status).toBe(
        status,
      )
      expect(h.calls).toEqual([])
    }
    expect((await createSchoolProfilePreferencesRoutes().GET(request('GET'))).status).toBe(401)
  })

  test('as duas provas pertencem à sessão do documento; perfil ou SID de colega não servem', async () => {
    const cases: Record<string, string>[] = [
      { 'x-sz-session': '' },
      { 'x-sz-viewer': '' },
      { 'x-sz-session': DONO },
      { 'x-sz-viewer': DONO },
      { 'x-sz-viewer': profileId },
    ]
    for (const proofs of cases) {
      const h = school()
      expect((await h.routes.GET(request('GET', undefined, proofs))).status).toBe(409)
      const put = await h.routes.PUT(request('PUT', { tool: 'studio', preference }, proofs))
      expect(put.status).toBe(409)
      expect(await put.json()).toMatchObject({ error: { code: 'SESSION_CHANGED' } })
      expect(h.calls).toEqual([])
    }
  })

  test('recusa atual do Auth/gateway é propagada sem fallback familiar nem cookie', async () => {
    for (const status of [401, 403, 503]) {
      const h = school({ status })
      const response = await h.routes.PUT(request('PUT', { tool: 'studio', preference }))
      expect(response.status).toBe(status)
      expect(await response.json()).toMatchObject({ error: { code: 'SCHOOL_DENIED' } })
      expect(response.headers.get('set-cookie')).toBeNull()
      expect(h.calls).toHaveLength(1)
    }
  })

  test('o mesmo contrato estrito protege o endpoint escolar de dono ou autorização injetados', async () => {
    const h = school()
    for (const body of [
      { tool: 'studio', preference, profileId },
      { tool: 'studio', preference, sessionId: SID },
      { tool: 'studio', preference, palette: 'pink' },
      { tool: 'studio', preference: { ...preference, capabilities: ['studio.ai'] } },
      { palette: 'pink', extra: 'x'.repeat(1200) },
    ])
      expect((await h.routes.PUT(request('PUT', body))).status).toBe(400)
    expect(h.calls).toEqual([])
  })
})
