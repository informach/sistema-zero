import { describe, expect, mock, test } from 'bun:test'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { afterLoginHref, loginHref, safeLoginNext, signupHref } from '../src/lib/login-next'
import { createAccountSignupRoute } from '../src/server/account-signup'

/**
 * A família que chega das portas do funil: o login e o cadastro voltam só para a assinatura
 * (lista fechada), e criar a conta usa o cadastro público do Auth e depois o login do Família,
 * sem deixar no navegador a sessão do cadastro.
 */
describe('o retorno depois de entrar', () => {
  test('a entrada no Família mantém só o caminho do Meu Computador', () => {
    expect(safeLoginNext('/meu-computador')).toBe('/meu-computador')
    expect(safeLoginNext('/meu-computador?perfil=teste#x')).toBe('/meu-computador')
    expect(safeLoginNext('/meu-computador/extra')).toBeNull()
  })

  test('só a assinatura, remontada, com plano e porta conhecidos', () => {
    expect(safeLoginNext('/conta/assinar?plano=anual&porta=kids')).toBe(
      '/conta/assinar?plano=anual&porta=kids',
    )
    expect(safeLoginNext(['/conta/assinar?porta=pais&plano=mensal'])).toBe(
      '/conta/assinar?plano=mensal&porta=pais',
    )
    expect(safeLoginNext('/conta/assinar?plano=semestral&porta=x&cupom=1')).toBe('/conta/assinar')
    // O aceite do convite de outro responsável volta sem parâmetros (#32).
    expect(safeLoginNext('/minha-familia/responsaveis/convite')).toBe(
      '/minha-familia/responsaveis/convite',
    )
    expect(safeLoginNext('/minha-familia/responsaveis/convite?token=x')).toBe(
      '/minha-familia/responsaveis/convite',
    )
    expect(safeLoginNext('/minha-familia/responsaveis')).toBeNull()
    // Os destinos da área dos pais que saiu do Kids voltam, sem parâmetros.
    expect(safeLoginNext('/conta/compras?x=1')).toBe('/conta/compras')
    expect(safeLoginNext('/cursos/vilao-em-aliado')).toBe('/cursos/vilao-em-aliado')
    expect(safeLoginNext('/cursos/../conta')).toBe('/conta')
    expect(safeLoginNext('/cursos/a/b')).toBeNull()
    for (const bad of [
      '//evil.example/conta/assinar',
      'https://evil.example/conta/assinar',
      '/\\evil.example',
      '/conta/assinar/extra',
      '/minha-familia/criancas/x',
      '/',
      'conta/assinar',
      '',
      null,
      `/conta/assinar?plano=anual&x=${'a'.repeat(300)}`,
    ])
      expect(safeLoginNext(bad)).toBeNull()
    expect(afterLoginHref(null)).toBe('/')
    expect(afterLoginHref('/conta/assinar?plano=anual')).toBe(
      `/boas-vindas?next=${encodeURIComponent('/conta/assinar?plano=anual')}`,
    )
    expect(signupHref(null)).toBe('/criar-conta')
    expect(loginHref('/conta/assinar')).toBe(`/login?next=${encodeURIComponent('/conta/assinar')}`)
  })
})

const tokens = (refreshToken: string) => ({
  accessToken: 'access',
  refreshToken,
  tokenType: 'Bearer' as const,
  expiresIn: 900,
  refreshExpiresIn: 86_400,
})
const input = {
  firstName: 'Mariana',
  lastName: 'Costa',
  email: 'Mariana@Example.invalid ',
  password: 'cafe com bolo as 4',
}
type Result = { status: number; body: unknown }

function setup(
  over: Partial<{
    session: SessionUser | null
    registered: Result
    login: Result
    retired: boolean
    setFails: boolean
  }> = {},
) {
  const register = mock(
    async (_body: Record<string, string>) =>
      over.registered ?? {
        status: 201,
        body: { user: { email: 'mariana@example.invalid' }, tokens: tokens('do-cadastro') },
      },
  )
  const login = mock(
    async (_email: string, _password: string) =>
      over.login ?? { status: 200, body: { user: {}, tokens: tokens('do-familia') } },
  )
  const logout = mock(async (_refresh: string) => over.retired ?? true)
  const setSession = mock(async (_tokens: ReturnType<typeof tokens>) =>
    over.setFails ? Response.json({}, { status: 503 }) : null,
  )
  const logError = mock((_event: string) => {})
  const route = createAccountSignupRoute({
    getSession: async () => over.session ?? null,
    register,
    login,
    logout,
    setSession: setSession as never,
    logError,
  })
  return { route, register, login, logout, setSession, logError }
}

const post = (body: unknown) =>
  new Request('https://familia.test/api/auth/criar-conta', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
const error = async (response: Response) =>
  ((await response.json()) as { error: { code: string; message: string } }).error

describe('criar a conta no Família', () => {
  test('cadastra, encerra a sessão do cadastro e entra pelo login do Família', async () => {
    const { route, register, login, logout, setSession } = setup()
    const response = await route.POST(post(input))
    expect(response.status).toBe(201)
    expect(response.headers.get('cache-control')).toBe('private, no-store')
    expect(register.mock.calls[0]?.[0]).toEqual({
      email: 'mariana@example.invalid',
      password: input.password,
      firstName: 'Mariana',
      lastName: 'Costa',
      source: 'familia',
    })
    expect(logout.mock.calls[0]?.[0]).toBe('do-cadastro')
    expect(login.mock.calls[0]).toEqual(['mariana@example.invalid', input.password])
    expect(setSession.mock.calls[0]?.[0].refreshToken).toBe('do-familia')
  })

  test('e-mail em uso, senha fraca, limite e Auth fora: nada de sessão', async () => {
    const used = setup({ registered: { status: 409, body: null } })
    const usedResponse = await used.route.POST(post(input))
    expect(usedResponse.status).toBe(409)
    expect((await error(usedResponse)).code).toBe('EMAIL_ALREADY_IN_USE')
    expect(used.login).not.toHaveBeenCalled()
    const weak = await setup({
      registered: {
        status: 400,
        body: {
          error: { code: 'VALIDATION_ERROR', message: 'A senha deve ter ao menos 12 caracteres' },
        },
      },
    }).route.POST(post(input))
    expect(await error(weak)).toEqual({
      code: 'INVALID_PASSWORD',
      message: 'A senha deve ter ao menos 12 caracteres.',
    })
    const odd = await setup({
      registered: { status: 400, body: { error: { message: '<script>' } } },
    }).route.POST(post(input))
    expect((await error(odd)).message).toContain('regra de segurança')
    expect(
      (await setup({ registered: { status: 429, body: null } }).route.POST(post(input))).status,
    ).toBe(429)
    const down = setup({ registered: { status: 502, body: null } })
    expect((await down.route.POST(post(input))).status).toBe(503)
    expect(down.setSession).not.toHaveBeenCalled()
  })

  test('conta criada mas sem entrar: avisa para entrar e não grava sessão', async () => {
    for (const over of [
      { login: { status: 401, body: null } },
      { login: { status: 200, body: { tokens: { accessToken: 'x' } } } },
      { setFails: true },
      {
        registered: {
          status: 201,
          body: { user: { email: 'outra@example.invalid' }, tokens: tokens('r') },
        },
      },
    ]) {
      const response = await setup(over).route.POST(post(input))
      expect(response.status).toBe(503)
      expect((await error(response)).code).toBe('ACCOUNT_CREATED')
    }
    const orphan = setup({ retired: false })
    expect((await orphan.route.POST(post(input))).status).toBe(201)
    expect(orphan.logError).toHaveBeenCalledWith('familia.signup.registration_session_not_retired')
  })

  test('suporte, sessão aberta e corpo inválido são recusados antes do Auth', async () => {
    const adult = {
      id: 'u',
      email: 'a@example.invalid',
      firstName: 'A',
      lastName: 'B',
      role: 'customer',
      status: 'active',
    } as SessionUser
    const support = setup({
      session: {
        ...adult,
        act: { sub: 'e', email: 'e@example.invalid', name: 'Equipe' },
      } as SessionUser,
    })
    expect((await support.route.POST(post(input))).status).toBe(403)
    const signed = setup({ session: adult })
    expect((await signed.route.POST(post(input))).status).toBe(409)
    for (const body of [
      { ...input, role: 'admin' },
      { ...input, email: 'sem-arroba' },
      '{',
      'x'.repeat(5000),
      { ...input, firstName: ' ' },
    ]) {
      const { route, register } = setup()
      expect((await route.POST(post(body))).status).toBe(400)
      expect(register).not.toHaveBeenCalled()
    }
    expect(support.register).not.toHaveBeenCalled()
    expect(signed.register).not.toHaveBeenCalled()
  })
})
