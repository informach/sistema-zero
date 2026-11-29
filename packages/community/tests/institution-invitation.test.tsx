import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { GlobalRegistrator } from '@happy-dom/global-registrator'
import type { InvitationPublicView } from '@sistemazero/core/institutions'

if (typeof document === 'undefined') GlobalRegistrator.register()
;(globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true

/**
 * A página de aceite do convite para trabalhar numa instituição (Famílias e Escolas, lote 11):
 * as réguas, o BFF do aceite e do cadastro (com o shell falso) e as telas de cada caso.
 */

const getSession = mock()
const setSessionCookies = mock(async () => {})
const gatewayFetch = mock()
// O POST público serve a consulta do convite (sem Bearer: o visitante não entrou) e o cadastro.
const lookup = mock()
const register = mock()
// A renovação na hora depois do aceite (lote 19, regra adotada 111).
const refreshSession = mock(async () => 'novo-access')
const LOOKUP = '/institutions/invitations/lookup'
const publicAuthPost = mock(async (path: string, body: unknown) => {
  if (path === LOOKUP) return lookup(body)
  if (path === '/auth/register') return register(body)
  throw new Error(`rota inesperada: ${path}`)
})
mock.module('server-only', () => ({}))
// A régua da conta própria lê a sessão daqui (o mesmo molde de `ambassador-section.test.tsx`).
mock.module('@/server/session', () => ({ getSession, setSessionCookies }))

const lib = await import('../src/lib/institution-invitation')
const { createInvitationBff } = await import('../src/server/institution-invitation-bff')
const { requireOwnAdultAccount } = await import('../src/server/own-account')
// O BFF com a régua de verdade e o gateway falso (sem trocar módulos do member-shell).
const bff = createInvitationBff({
  getSession,
  setSessionCookies,
  gatewayFetch,
  publicAuthPost,
  requireOwnAdultAccount,
  refreshSession,
})
const { act } = await import('react')
const { createRoot } = await import('react-dom/client')
const { InvitationAcceptance } = await import(
  '../src/app/convite/instituicao/invitation-acceptance'
)

const TOKEN = 'a'.repeat(43)
const invitation = (over: Partial<InvitationPublicView> = {}): InvitationPublicView => ({
  institutionName: 'Clínica Girassol',
  institutionKind: 'clinica',
  role: 'profissional',
  emailHint: 'pa***@girassol.com.br',
  state: 'valid',
  ...over,
})
const account = { id: 'u1', email: 'paula@girassol.com.br', firstName: 'Paula', lastName: 'S' }
const UNAVAILABLE_PHRASE = 'Esta instituição não está recebendo pessoas agora.'
const INST_ID = '11111111-1111-4111-8111-111111111111'

function post(url: string, body: unknown) {
  return new Request(`https://comunidade.test${url}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

describe('réguas do convite', () => {
  test('o e-mail da sessão contra a dica mascarada (a régua do core)', () => {
    expect(lib.emailMatchesHint('Paula@Girassol.com.br', 'pa***@girassol.com.br')).toBe(true)
    expect(lib.emailMatchesHint('pedro@girassol.com.br', 'pa***@girassol.com.br')).toBe(false)
    expect(lib.emailMatchesHint('paula@outro.com.br', 'pa***@girassol.com.br')).toBe(false)
    expect(lib.emailMatchesHint('sem-arroba', 'pa***@girassol.com.br')).toBe(false)
  })

  test('o "voltar" do login só aceita o convite, dentro do app', () => {
    const page = lib.invitationPagePath(TOKEN)
    expect(lib.safeReturnPath(page)).toBe(page)
    expect(lib.loginForInvitation(TOKEN)).toBe(`/login?voltar=${encodeURIComponent(page)}`)
    for (const bad of [
      'https://malicioso.test/convite/instituicao?token=x',
      '//malicioso.test/convite/instituicao?token=x',
      '/\\malicioso.test',
      '/impersonar?token=x',
      '/convite/instituicaox',
      '/api/auth/logout',
      null,
      '',
    ]) {
      expect(lib.safeReturnPath(bad)).toBeNull()
    }
  })

  test('forma do token e do convite (com os estados ended e unavailable)', () => {
    expect(lib.isInvitationToken(TOKEN)).toBe(true)
    expect(lib.isInvitationToken('../../auth/login')).toBe(false)
    expect(lib.isInvitationPublicView(invitation())).toBe(true)
    expect(lib.isInvitationPublicView(invitation({ state: 'ended' }))).toBe(true)
    expect(lib.isInvitationPublicView(invitation({ state: 'unavailable' }))).toBe(true)
    expect(lib.isInvitationPublicView({ ...invitation(), state: 'outro' })).toBe(false)
    expect(lib.isInvitationPublicView({ ...invitation(), role: 'aluno' })).toBe(false)
  })
})

describe('BFF: ler e aceitar o convite', () => {
  beforeEach(() => {
    getSession.mockReset()
    gatewayFetch.mockReset()
    lookup.mockReset()
    publicAuthPost.mockClear()
  })

  test('a leitura é um POST público com o token no corpo, nunca no caminho', async () => {
    lookup.mockResolvedValueOnce({ status: 200, body: { invitation: invitation() } })
    expect(await bff.readInvitation(TOKEN)).toEqual({ kind: 'ok', invitation: invitation() })
    expect(publicAuthPost.mock.calls[0]).toEqual([LOOKUP, { token: TOKEN }])
    expect(String(publicAuthPost.mock.calls[0]?.[0])).not.toContain(TOKEN)
    // Sem sessão nenhuma: a consulta não depende de quem está no navegador.
    expect(getSession).not.toHaveBeenCalled()
    expect(gatewayFetch).not.toHaveBeenCalled()
  })

  test('a leitura separa convite inexistente de rota desligada e de limite', async () => {
    lookup.mockResolvedValueOnce({ status: 404, body: { error: { code: 'INVITATION_NOT_FOUND' } } })
    expect((await bff.readInvitation(TOKEN)).kind).toBe('not-found')
    lookup.mockResolvedValueOnce({ status: 404, body: { error: { code: 'NOT_FOUND' } } })
    expect((await bff.readInvitation(TOKEN)).kind).toBe('unavailable')
    lookup.mockResolvedValueOnce({ status: 429, body: null })
    expect((await bff.readInvitation(TOKEN)).kind).toBe('rate-limited')
    // Lixo no token nem vai ao gateway.
    expect((await bff.readInvitation('../x')).kind).toBe('not-found')
    expect(lookup).toHaveBeenCalledTimes(3)
  })

  test('aceite: sem sessão 401 e sessão de suporte 403, antes do gateway', async () => {
    getSession.mockResolvedValueOnce(null)
    expect((await bff.acceptInvitation(post('/a', { token: TOKEN }), {})).status).toBe(401)
    getSession.mockResolvedValueOnce({ ...account, act: { sub: 'admin', mode: 'write' } })
    const res = await bff.acceptInvitation(post('/a', { token: TOKEN }), {})
    expect(res.status).toBe(403)
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe(
      'IMPERSONATION_FORBIDDEN',
    )
    expect(gatewayFetch).not.toHaveBeenCalled()
  })

  test('aceite: repassa o token, renova a sessão na hora e devolve a instituição e o papel', async () => {
    getSession.mockResolvedValue(account)
    refreshSession.mockClear()
    gatewayFetch.mockResolvedValueOnce({
      status: 200,
      body: { institutionId: 'i1', institutionName: 'Clínica Girassol', role: 'profissional' },
    })
    const res = await bff.acceptInvitation(post('/a', { token: TOKEN, extra: 1 }), {})
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({
      institutionId: 'i1',
      institutionName: 'Clínica Girassol',
      role: 'profissional',
    })
    expect(gatewayFetch.mock.calls[0]).toEqual([
      '/institutions/invitations/accept',
      { method: 'POST', body: { token: TOKEN } },
    ])
    // Lote 19: a claim `inst` volta com o vínculo novo sem esperar os 15 minutos do token.
    expect(refreshSession).toHaveBeenCalledTimes(1)
  })

  test('aceite: a renovação que falha não desfaz o aceite; o aceite recusado não renova', async () => {
    getSession.mockResolvedValue(account)
    refreshSession.mockClear()
    refreshSession.mockImplementationOnce(async () => {
      throw new Error('auth fora')
    })
    gatewayFetch.mockResolvedValueOnce({
      status: 200,
      body: { institutionId: 'i1', institutionName: 'Clínica Girassol', role: 'profissional' },
    })
    const res = await bff.acceptInvitation(post('/a', { token: TOKEN }), {})
    expect(res.status).toBe(200)
    gatewayFetch.mockResolvedValueOnce({
      status: 410,
      body: { error: { code: 'INVITATION_EXPIRED', message: 'Venceu.' } },
    })
    expect((await bff.acceptInvitation(post('/a', { token: TOKEN }), {})).status).toBe(410)
    expect(refreshSession).toHaveBeenCalledTimes(1)
  })

  test('aceite: os erros do contrato passam com a frase; falha do auth vira tentar de novo', async () => {
    getSession.mockResolvedValue(account)
    const mismatch =
      'Este convite foi enviado para pa***@girassol.com.br. Entre com esse e-mail para aceitar.'
    gatewayFetch.mockResolvedValueOnce({
      status: 409,
      body: { error: { code: 'INVITATION_EMAIL_MISMATCH', message: mismatch } },
    })
    let res = await bff.acceptInvitation(post('/a', { token: TOKEN }), {})
    expect(res.status).toBe(409)
    expect(await res.json()).toEqual({
      error: { code: 'INVITATION_EMAIL_MISMATCH', message: mismatch },
    })
    gatewayFetch.mockResolvedValueOnce({
      status: 409,
      body: { error: { code: 'INSTITUTION_UNAVAILABLE', message: UNAVAILABLE_PHRASE } },
    })
    res = await bff.acceptInvitation(post('/a', { token: TOKEN }), {})
    expect(res.status).toBe(409)
    expect(await res.json()).toEqual({
      error: { code: 'INSTITUTION_UNAVAILABLE', message: UNAVAILABLE_PHRASE },
    })
    gatewayFetch.mockResolvedValueOnce({
      status: 410,
      body: { error: { code: 'INVITATION_EXPIRED', message: 'Venceu.' } },
    })
    res = await bff.acceptInvitation(post('/a', { token: TOKEN }), {})
    expect(res.status).toBe(410)
    gatewayFetch.mockResolvedValueOnce({
      status: 502,
      body: { error: { code: 'UPSTREAM_ERROR', message: 'stack interno' } },
    })
    res = await bff.acceptInvitation(post('/a', { token: TOKEN }), {})
    expect(res.status).toBe(502)
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe(
      'SERVICE_UNAVAILABLE',
    )
    // Token torto: 404 sem ir ao gateway.
    const calls = gatewayFetch.mock.calls.length
    res = await bff.acceptInvitation(post('/a', { token: 'x' }), {})
    expect(res.status).toBe(404)
    expect(gatewayFetch.mock.calls.length).toBe(calls)
  })
})

describe('BFF: criar a conta pelo convite', () => {
  const body = {
    token: TOKEN,
    firstName: ' Paula ',
    lastName: 'Souza',
    email: 'Paula@Girassol.com.br',
    password: 'senha-com-12',
  }
  beforeEach(() => {
    getSession.mockReset()
    lookup.mockReset()
    register.mockReset()
    setSessionCookies.mockClear()
    getSession.mockResolvedValue(null)
    lookup.mockResolvedValue({ status: 200, body: { invitation: invitation() } })
  })

  test('convite válido e e-mail certo: lê o convite, cadastra pelo gateway e abre a sessão', async () => {
    register.mockResolvedValueOnce({
      status: 201,
      body: { user: { id: 'n' }, tokens: { accessToken: 'a', refreshToken: 'r' } },
    })
    const res = await bff.createInvitedAccount(post('/c', body))
    expect(res.status).toBe(201)
    expect(lookup.mock.calls[0]).toEqual([{ token: TOKEN }])
    expect(register.mock.calls[0]).toEqual([
      {
        email: 'paula@girassol.com.br',
        password: 'senha-com-12',
        firstName: 'Paula',
        lastName: 'Souza',
        source: 'convite-instituicao',
      },
    ])
    expect(setSessionCookies).toHaveBeenCalledWith({ accessToken: 'a', refreshToken: 'r' })
  })

  test('recusa sem cadastrar: alguém logado, vencido, usado, retirado, e-mail de outra pessoa', async () => {
    getSession.mockResolvedValueOnce(account)
    expect((await bff.createInvitedAccount(post('/c', body))).status).toBe(409)
    for (const [state, status, code] of [
      ['expired', 410, 'INVITATION_EXPIRED'],
      ['used', 409, 'INVITATION_UNAVAILABLE'],
      ['ended', 409, 'INVITATION_UNAVAILABLE'],
    ] as const) {
      lookup.mockResolvedValueOnce({ status: 200, body: { invitation: invitation({ state }) } })
      const res = await bff.createInvitedAccount(post('/c', body))
      expect(res.status).toBe(status)
      expect(((await res.json()) as { error: { code: string } }).error.code).toBe(code)
    }
    const res = await bff.createInvitedAccount(post('/c', { ...body, email: 'pedro@outro.com' }))
    expect(res.status).toBe(409)
    expect(((await res.json()) as { error: { code: string; message: string } }).error).toEqual({
      code: 'INVITATION_EMAIL_MISMATCH',
      message: 'Este convite foi enviado para pa***@girassol.com.br. Use esse e-mail.',
    })
    expect(register).not.toHaveBeenCalled()
    expect(setSessionCookies).not.toHaveBeenCalled()
  })

  test('instituição pausada ou encerrada: recusa com a frase, sem cadastrar', async () => {
    lookup.mockResolvedValueOnce({
      status: 200,
      body: { invitation: invitation({ state: 'unavailable' }) },
    })
    const res = await bff.createInvitedAccount(post('/c', body))
    expect(res.status).toBe(409)
    expect(((await res.json()) as { error: unknown }).error).toEqual({
      code: 'INSTITUTION_UNAVAILABLE',
      message: UNAVAILABLE_PHRASE,
    })
    expect(register).not.toHaveBeenCalled()
  })

  test('e-mail que já tem conta e senha curta', async () => {
    register.mockResolvedValueOnce({
      status: 409,
      body: { error: { code: 'EMAIL_ALREADY_IN_USE' } },
    })
    let res = await bff.createInvitedAccount(post('/c', body))
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe(
      'EMAIL_ALREADY_IN_USE',
    )
    res = await bff.createInvitedAccount(post('/c', { ...body, password: 'curta' }))
    expect(res.status).toBe(400)
    expect(register).toHaveBeenCalledTimes(1)
  })
})

describe('as telas do convite', () => {
  type Call = { url: string; body: unknown }
  const originalFetch = globalThis.fetch
  let calls: Call[] = []
  function mockFetch(handle: (call: Call) => Response) {
    calls = []
    globalThis.fetch = (async (url: string | URL | Request, init?: RequestInit) => {
      const call = { url: String(url), body: init?.body ? JSON.parse(String(init.body)) : null }
      calls.push(call)
      return handle(call)
    }) as typeof fetch
  }
  afterEach(() => {
    globalThis.fetch = originalFetch
    document.body.innerHTML = ''
  })

  const flush = () => act(async () => new Promise((r) => setTimeout(r, 0)))
  async function mount(node: React.ReactNode) {
    const container = document.createElement('div')
    document.body.append(container)
    const root = createRoot(container)
    await act(async () => root.render(node))
    await flush()
    return { container, root }
  }
  const text = () => document.body.textContent ?? ''
  const button = (label: string) =>
    [...document.querySelectorAll('button')].find((b) => b.textContent?.trim() === label)
  const click = async (el: Element | undefined) => {
    if (!el) throw new Error('botão não encontrado')
    await act(async () => (el as HTMLElement).click())
    await flush()
    await flush()
  }
  const setValue = (el: Element | null, value: string) =>
    act(async () => {
      if (!el) throw new Error('campo não encontrado')
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, value)
      el.dispatchEvent(new Event('input', { bubbles: true }))
    })

  const ok = { kind: 'ok' as const, invitation: invitation() }

  test('sem sessão: o convite, "Entrar" que volta para cá e "Criar minha conta"', async () => {
    const { root } = await mount(<InvitationAcceptance token={TOKEN} read={ok} viewer={null} />)
    try {
      expect(text()).toContain('Clínica Girassol convidou você para trabalhar no Sistema Zero')
      expect(text()).toContain('Clínica')
      expect(text()).toContain('Profissional')
      expect(text()).toContain('pa***@girassol.com.br')
      const entrar = [...document.querySelectorAll('a')].find((a) => a.textContent === 'Entrar')
      expect(entrar?.getAttribute('href')).toBe(lib.loginForInvitation(TOKEN))
      await click(button('Criar minha conta'))
      expect(document.querySelector('form[aria-labelledby="criar-conta"]') === null).toBe(false)
      expect(text()).toContain('O e-mail que recebeu o convite (pa***@girassol.com.br).')
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('sessão do e-mail certo: aceitar leva à porta da área (clínica)', async () => {
    mockFetch(() =>
      Response.json({
        institutionId: INST_ID,
        institutionName: 'Clínica Girassol',
        role: 'profissional',
      }),
    )
    const { root } = await mount(
      <InvitationAcceptance token={TOKEN} read={ok} viewer={{ email: account.email, own: true }} />,
    )
    try {
      expect(text()).toContain('Você entrou como paula@girassol.com.br.')
      await click(button('Aceitar o convite'))
      expect(calls).toEqual([{ url: '/api/convite/instituicao/aceitar', body: { token: TOKEN } }])
      expect(document.querySelector('h1')?.textContent).toBe('Convite aceito')
      expect(text()).toContain('com o papel Profissional')
      // Lote 19: a frase "sendo preparado" nunca mais; a área já existe.
      expect(text().includes('sendo preparado')).toBe(false)
      const links = [...document.querySelectorAll('a')]
      const open = links.find((a) => a.textContent === 'Abrir a área da instituição')
      expect(open?.getAttribute('href')).toBe(`/instituicao/${INST_ID}`)
      expect(
        links.find((a) => a.textContent === 'Ir para a Comunidade')?.getAttribute('href'),
      ).toBe('/')
      expect(links.some((a) => a.textContent === 'Ir para o Início')).toBe(false)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('escola: o aceite diz só que a pessoa entrou na equipe, com "Ir para o Início"', async () => {
    mockFetch(() =>
      Response.json({
        institutionId: INST_ID,
        institutionName: 'Escola Aurora',
        role: 'professor',
      }),
    )
    const school = {
      kind: 'ok' as const,
      invitation: invitation({
        institutionName: 'Escola Aurora',
        institutionKind: 'escola',
        role: 'professor',
      }),
    }
    const { root } = await mount(
      <InvitationAcceptance
        token={TOKEN}
        read={school}
        viewer={{ email: account.email, own: true }}
      />,
    )
    try {
      await click(button('Aceitar o convite'))
      expect(document.querySelector('h1')?.textContent).toBe('Convite aceito')
      expect(text()).toContain('Você agora faz parte da equipe de Escola Aurora no Sistema Zero')
      const links = [...document.querySelectorAll('a')]
      expect(links.some((a) => a.textContent === 'Abrir a área da instituição')).toBe(false)
      expect(links.find((a) => a.textContent === 'Ir para o Início')?.getAttribute('href')).toBe(
        '/',
      )
      expect(text().includes('sendo preparado')).toBe(false)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('sessão de outro e-mail: explica e oferece sair e entrar com o certo', async () => {
    const { root } = await mount(
      <InvitationAcceptance
        token={TOKEN}
        read={ok}
        viewer={{ email: 'pedro@outro.com', own: true }}
      />,
    )
    try {
      expect(text()).toContain('Este convite é de outro e-mail.')
      expect(text()).toContain(
        'Ele foi enviado para pa***@girassol.com.br, e você entrou como pedro@outro.com.',
      )
      expect(button('Aceitar o convite')).toBeUndefined()
      expect(button('Sair e entrar com o e-mail certo') === undefined).toBe(false)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('o servidor diz que o e-mail é outro (a dica bateu por acaso): a frase dele aparece', async () => {
    mockFetch(() =>
      Response.json(
        {
          error: {
            code: 'INVITATION_EMAIL_MISMATCH',
            message:
              'Este convite foi enviado para pa***@girassol.com.br. Entre com esse e-mail para aceitar.',
          },
        },
        { status: 409 },
      ),
    )
    const { root } = await mount(
      <InvitationAcceptance
        token={TOKEN}
        read={ok}
        viewer={{ email: 'pamela@girassol.com.br', own: true }}
      />,
    )
    try {
      await click(button('Aceitar o convite'))
      expect(text()).toContain('Entre com esse e-mail para aceitar.')
      expect(button('Sair e entrar com o e-mail certo') === undefined).toBe(false)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('vencido, usado, cancelado, retirado, instituição parada, inexistente e sem token têm recado próprio', async () => {
    const cases: [Parameters<typeof InvitationAcceptance>[0], string][] = [
      [
        {
          token: TOKEN,
          read: { kind: 'ok', invitation: invitation({ state: 'expired' }) },
          viewer: null,
        },
        'Este convite venceu',
      ],
      [
        {
          token: TOKEN,
          read: { kind: 'ok', invitation: invitation({ state: 'used' }) },
          viewer: null,
        },
        'Este convite já foi aceito',
      ],
      [
        {
          token: TOKEN,
          read: { kind: 'ok', invitation: invitation({ state: 'revoked' }) },
          viewer: null,
        },
        'Este convite foi cancelado',
      ],
      [
        {
          token: TOKEN,
          read: { kind: 'ok', invitation: invitation({ state: 'ended' }) },
          viewer: { email: account.email, own: true },
        },
        'Este convite não vale mais',
      ],
      [
        {
          token: TOKEN,
          read: { kind: 'ok', invitation: invitation({ state: 'unavailable' }) },
          viewer: null,
        },
        'Este espaço não está recebendo pessoas agora',
      ],
      [{ token: TOKEN, read: { kind: 'not-found' }, viewer: null }, 'Não encontramos este convite'],
      [{ token: '', read: null, viewer: null }, 'Este link está incompleto'],
      [
        { token: TOKEN, read: { kind: 'unavailable' }, viewer: null },
        'Não conseguimos abrir o convite agora',
      ],
    ]
    for (const [props, title] of cases) {
      const { root } = await mount(<InvitationAcceptance {...props} />)
      expect(document.querySelector('h1')?.textContent).toBe(title)
      // Nenhum desses estados promete acesso nem oferece aceitar.
      expect(button('Aceitar o convite')).toBeUndefined()
      if (props.read?.kind === 'ok' && props.read.invitation.state === 'ended') {
        expect(text()).not.toContain('registrado na sua conta')
        expect(text()).toContain('a participação na equipe de Clínica Girassol foi encerrada')
      }
      await act(async () => root.unmount())
      document.body.innerHTML = ''
    }
  })

  test('aceite com a instituição parada mostra a frase do servidor', async () => {
    mockFetch(() =>
      Response.json(
        { error: { code: 'INSTITUTION_UNAVAILABLE', message: UNAVAILABLE_PHRASE } },
        { status: 409 },
      ),
    )
    const { root } = await mount(
      <InvitationAcceptance token={TOKEN} read={ok} viewer={{ email: account.email, own: true }} />,
    )
    try {
      await click(button('Aceitar o convite'))
      expect(document.querySelector('h1')?.textContent).toBe(
        'Este espaço não está recebendo pessoas agora',
      )
      const paragraphs = [...document.querySelectorAll('section p')].map((p) => p.textContent)
      expect(paragraphs[0]).toBe(UNAVAILABLE_PHRASE)
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('aceite que encontra o convite vencido troca para o recado de vencido', async () => {
    mockFetch(() =>
      Response.json({ error: { code: 'INVITATION_EXPIRED', message: 'x' } }, { status: 410 }),
    )
    const { root } = await mount(
      <InvitationAcceptance token={TOKEN} read={ok} viewer={{ email: account.email, own: true }} />,
    )
    try {
      await click(button('Aceitar o convite'))
      expect(document.querySelector('h1')?.textContent).toBe('Este convite venceu')
      expect(text()).toContain('O convite de Clínica Girassol vale por 14 dias.')
    } finally {
      await act(async () => root.unmount())
    }
  })

  test('criar a conta com o e-mail do convite e aceitar em seguida', async () => {
    mockFetch((call) =>
      call.url.endsWith('/conta')
        ? Response.json({ ok: true }, { status: 201 })
        : Response.json({ institutionName: 'Clínica Girassol', role: 'profissional' }),
    )
    const { root } = await mount(<InvitationAcceptance token={TOKEN} read={ok} viewer={null} />)
    try {
      await click(button('Criar minha conta'))
      await setValue(document.querySelector('#nome'), 'Paula')
      await setValue(document.querySelector('#sobrenome'), 'Souza')
      await setValue(document.querySelector('#convite-email'), 'pedro@outro.com')
      await setValue(document.querySelector('#convite-senha'), 'senha-com-12')
      const form = document.querySelector('form[aria-labelledby="criar-conta"]')
      await act(async () =>
        form?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })),
      )
      await flush()
      // E-mail que não é o do convite: fica no campo, sem ir ao servidor.
      expect(text()).toContain(
        'Este convite foi enviado para pa***@girassol.com.br. Use esse e-mail.',
      )
      expect(calls).toHaveLength(0)
      await setValue(document.querySelector('#convite-email'), 'Paula@Girassol.com.br')
      await act(async () =>
        form?.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })),
      )
      await flush()
      await flush()
      expect(calls.map((c) => c.url)).toEqual([
        '/api/convite/instituicao/conta',
        '/api/convite/instituicao/aceitar',
      ])
      expect(calls[0]?.body).toEqual({
        token: TOKEN,
        firstName: 'Paula',
        lastName: 'Souza',
        email: 'Paula@Girassol.com.br',
        password: 'senha-com-12',
      })
      expect(document.querySelector('h1')?.textContent).toBe('Convite aceito')
    } finally {
      await act(async () => root.unmount())
    }
  })
})
