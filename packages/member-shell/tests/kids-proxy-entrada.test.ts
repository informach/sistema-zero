import { afterAll, afterEach, describe, expect, mock, test } from 'bun:test'
import { NextRequest } from 'next/server'

mock.module('server-only', () => ({}))

process.env.JWT_HS256_SECRET ??= 'segredo-de-teste-com-32-caracteres!'
process.env.GATEWAY_URL ??= 'http://gateway.test'

const { createMemberProxy } = await import('../src/server/proxy')
const { kidsMayUseBff } = await import('../src/lib/kids-bff-policy')
const { safeStudyDestination } = await import('../src/lib/study-access')

const realFetch = globalThis.fetch
afterEach(() => {
  globalThis.fetch = realFetch
})
afterAll(() => {
  globalThis.fetch = realFetch
})

const proxy = createMemberProxy({
  kidsAccess: true,
  cookies: { accessCookie: 'kids_access', refreshCookie: 'kids_refresh' },
  protectedPrefixes: ['/cursos', '/pais', '/responsavel'],
  isRootProtected: true,
})
const deviceToken = 'a'.repeat(43)

function jwt(payload: Record<string, unknown>): string {
  const part = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url')
  return `${part({ alg: 'none', typ: 'JWT' })}.${part(payload)}.assinatura`
}
const access = (claims: Record<string, unknown>) =>
  jwt({ sub: crypto.randomUUID(), exp: Math.floor(Date.now() / 1000) + 900, ...claims })
const location = (response: Response) => {
  const url = new URL(response.headers.get('location') ?? 'http://sem-destino')
  return `${url.pathname}${url.search}`
}
function recognizes(profiles: unknown[], status = 200) {
  const calls: string[] = []
  globalThis.fetch = Object.assign(
    mock(async (input: RequestInfo | URL) => {
      calls.push(new URL(input instanceof Request ? input.url : String(input)).pathname)
      return Response.json({ profiles }, { status })
    }),
    { preconnect: realFetch.preconnect },
  )
  return calls
}

describe('entrada do Kids pelo proxy', () => {
  test('raiz sem sessão vai para a escolha; navegador de aluno com acesso vivo vai para o aluno', async () => {
    const none = recognizes([])
    expect(location(await proxy(new NextRequest('http://localhost/')))).toBe('/login')
    // Sem cookie do aparelho nem pergunta ao Auth.
    expect(none).toEqual([])
    const withDevice = () =>
      new NextRequest('http://localhost/', { headers: { cookie: `kids_device=${deviceToken}` } })
    const unknown = recognizes([])
    expect(location(await proxy(withDevice()))).toBe('/login')
    expect(unknown).toEqual(['/auth/kids/device'])
    recognizes([{ id: crypto.randomUUID(), name: 'Ana', available: true }])
    expect(location(await proxy(withDevice()))).toBe('/login/aluno')
    recognizes([], 503)
    expect(location(await proxy(withDevice()))).toBe('/login')
  })

  test('sessão antiga sem contexto Kids (inclusive de pais) vai para a escolha, com o destino', async () => {
    const legacy = access({ email: 'pai@example.com' })
    for (const path of ['/cursos/aventura?parte=2', '/pais/acessos']) {
      const response = await proxy(
        new NextRequest(`http://localhost${path}`, {
          headers: { cookie: `kids_access=${legacy}; kids_refresh=r` },
        }),
      )
      const target = new URL(response.headers.get('location') ?? '')
      expect(target.pathname).toBe('/login')
      expect(target.searchParams.get('next')).toBe(path)
    }
  })

  test('área dos pais preserva o next: sem sessão e com sessão de aluno', async () => {
    const none = await proxy(new NextRequest('http://localhost/pais/andre/acessos?aba=1'))
    expect(location(none)).toBe(
      `/login/responsavel?next=${encodeURIComponent('/pais/andre/acessos?aba=1')}`,
    )
    const student = access({
      kids: {
        kind: 'student',
        sessionId: crypto.randomUUID(),
        deviceId: crypto.randomUUID(),
        grantId: crypto.randomUUID(),
      },
      pfl: { accountId: crypto.randomUUID() },
    })
    const fromChild = await proxy(
      new NextRequest('http://localhost/pais/andre', {
        headers: { cookie: `kids_access=${student}; kids_refresh=r` },
      }),
    )
    expect(new URL(fromChild.headers.get('location') ?? '').pathname).toBe('/login/responsavel')
    expect(new URL(fromChild.headers.get('location') ?? '').searchParams.get('next')).toBe(
      '/pais/andre',
    )
  })

  test('beacon de erro do cliente passa sem a prova da sessão', async () => {
    const child = access({
      kids: {
        kind: 'student',
        sessionId: crypto.randomUUID(),
        deviceId: crypto.randomUUID(),
        grantId: crypto.randomUUID(),
      },
    })
    const beacon = (origin: string) =>
      proxy(
        new NextRequest('http://localhost/api/client-error', {
          method: 'POST',
          headers: {
            cookie: `kids_access=${child}; kids_refresh=r`,
            origin,
            host: 'localhost',
          },
        }),
      )
    expect((await beacon('http://localhost')).status).toBe(200)
    // A mesma origem continua obrigatória.
    expect((await beacon('https://outro-site.example')).status).toBe(403)
  })
})

describe('Estúdio da equipe no Kids', () => {
  // O Estúdio (livre e Pro) é área de aprender: só abre num PERFIL. A prévia da equipe acontece
  // num perfil da própria conta — o mesmo que o Members já admite. O responsável não tem mais
  // sessão no Kids (corte da área dos pais, camada 3): a claim antiga dele não vale como contexto.
  const studio = createMemberProxy({
    kidsAccess: true,
    cookies: { accessCookie: 'kids_access', refreshCookie: 'kids_refresh' },
    protectedPrefixes: ['/estudio', '/pais'],
    isRootProtected: true,
  })
  const legacyAccountSession = (role: string) =>
    access({
      role,
      kids: { kind: 'parent', sessionId: crypto.randomUUID(), authenticatedAt: 1_800_000_000 },
    })
  const profileSession = (role: string) =>
    access({
      role,
      kids: {
        kind: 'student',
        sessionId: crypto.randomUUID(),
        deviceId: crypto.randomUUID(),
        grantId: crypto.randomUUID(),
      },
      pfl: { accountId: crypto.randomUUID() },
    })
  const open = (path: string, token: string) =>
    studio(
      new NextRequest(`http://localhost${path}`, {
        headers: { cookie: `kids_access=${token}; kids_refresh=r` },
      }),
    )

  test('a claim antiga do responsável, de cliente ou da equipe, vai para a escolha', async () => {
    for (const role of ['customer', 'staff', 'admin', 'superadmin'])
      for (const path of ['/estudio', '/estudio/pro/01ABC']) {
        const target = new URL(
          (await open(path, legacyAccountSession(role))).headers.get('location') ?? '',
        )
        expect(target.pathname).toBe('/login')
        expect(target.searchParams.get('next')).toBe(path)
      }
  })

  test('perfil (da equipe ou da criança) chega ao Estúdio e ao Pro; as regras ficam na página', async () => {
    for (const role of ['customer', 'staff', 'admin'])
      for (const path of ['/estudio', '/estudio/pro/01ABC']) {
        const response = await open(path, profileSession(role))
        expect(response.headers.get('location')).toBeNull()
        expect(response.status).toBe(200)
      }
  })
})

describe('regras puras do BFF Kids', () => {
  const child = { kind: 'student', sessionId: 's', deviceId: 'd', grantId: 'g' } as const

  test('beacon de erro vale para a criança; caminho torto não muda de área', () => {
    expect(kidsMayUseBff(child, '/api/client-error', 'POST', 'ana')).toBe(true)
    for (const path of ['/api//parents/children-stats', '/api/%70arents/x', '/api/x/../parents'])
      expect(kidsMayUseBff(child, path, 'GET', 'ana')).toBe(false)
  })

  test('certificados e recados da criança mantêm só o caminho ao entrar', () => {
    for (const path of [
      '/certificados',
      '/recados',
      '/recados/11111111-aaaa-4111-8111-111111111111',
    ])
      expect(safeStudyDestination(`${path}?token=descartar`)).toBe(path)
    for (const path of ['/certificados/extra', '/recados/abc', '/pais/recados'])
      expect(safeStudyDestination(path)).toBe('/')
  })

  test('o login do Kids volta ao Meu Computador sem trocar a faixa do perfil', () => {
    expect(safeStudyDestination('/meu-computador')).toBe('/meu-computador')
    expect(safeStudyDestination('/meu-computador?faixa=realizador#teste')).toBe('/meu-computador')
    expect(safeStudyDestination('/meu-computador/extra')).toBe('/')
  })

  test('o login do Kids volta ao Sonora e conserva apenas a música escolhida', () => {
    expect(safeStudyDestination('/sonora')).toBe('/sonora')
    expect(safeStudyDestination('/sonora?musica=teste-123&faixa=realizador')).toBe(
      '/sonora?musica=teste-123',
    )
    expect(safeStudyDestination('/sonora?musica=')).toBe('/sonora')
    expect(safeStudyDestination('/sonora/outro')).toBe('/')
  })

  test('destino do aluno é resolvido antes de conferir', () => {
    expect(safeStudyDestination('/cursos/aventura/aulas/1?parte=2#x')).toBe(
      '/cursos/aventura/aulas/1?parte=2#x',
    )
    for (const value of [
      '/cursos/../pais',
      '/cursos/%2e%2e/pais',
      '/cursos/..%2fpais',
      '//outro-site.example/cursos',
      '/\\outro-site.example/cursos',
      'https://outro-site.example/cursos',
      '/pais',
      '/api/cursos',
      '/cursos\n/x',
      null,
    ])
      expect(safeStudyDestination(value)).toBe('/')
  })
})

describe('o tablet da escola no proxy (lote K)', () => {
  test('/escola não pede a sessão do Kids; /api/escola não usa a prova da sessão do Kids', async () => {
    recognizes([])
    // A página do tablet passa sem sessão do Kids (ela confere a sessão do crachá sozinha).
    const pagina = await proxy(new NextRequest('http://localhost/escola/entrar'))
    expect(pagina.headers.get('location')).toBeNull()
    // Com uma sessão de aluno do Kids esquecida no navegador, a prova da página do tablet (a sessão do
    // crachá, outra) não vira 409 nem 403 no proxy: quem confere é o handler do tablet.
    const sessionId = crypto.randomUUID()
    const aluno = access({
      kids: {
        kind: 'student',
        sessionId,
        deviceId: crypto.randomUUID(),
        grantId: crypto.randomUUID(),
      },
      pfl: { accountId: crypto.randomUUID(), name: 'Ana' },
    })
    const api = await proxy(
      new NextRequest('http://localhost/api/escola/atividades/x/ajuda', {
        method: 'POST',
        headers: {
          cookie: `kids_access=${aluno}; kids_refresh=r`,
          origin: 'http://localhost',
          'sec-fetch-site': 'same-origin',
          'x-sz-session': crypto.randomUUID(),
        },
      }),
    )
    expect(api.status).toBe(200)
    // A outra origem continua barrada (anti-CSRF de sempre).
    const csrf = await proxy(
      new NextRequest('http://localhost/api/escola/sair', {
        method: 'POST',
        headers: { origin: 'http://outro.site', 'sec-fetch-site': 'cross-site' },
      }),
    )
    expect(csrf.status).toBe(403)
  })
})
