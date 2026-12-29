import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { createElement } from 'react'
import { WelcomeClient } from '../src/app/boas-vindas/welcome-client'
import { createWelcomeRoute, welcomeDestination } from '../src/server/welcome'

/**
 * Boas-vindas do adulto (proposta Família, 1.8): o nome do certificado e o apelido são gravados
 * no Auth pela conta própria; a pergunta "para quem é" é opcional e só decide o próximo passo.
 */
const userId = '22222222-aaaa-4222-8222-222222222222'
const adult: SessionUser = {
  id: userId,
  email: 'adulto@example.invalid',
  firstName: 'Mariana',
  lastName: 'Costa',
  role: 'customer',
  status: 'active',
}
const identity = {
  nickname: 'Lua Criadora',
  welcomeAudience: null,
  nicknameModerated: false,
  version: 1,
}

function setup(
  over: Partial<{
    session: SessionUser | null
    named: { status: number; body: unknown }
    saved: { status: number; body: unknown }
  }> = {},
) {
  const updateName = mock(async () => over.named ?? { status: 200, body: { user: {} } })
  const saveIdentity = mock(async () => over.saved ?? { status: 200, body: identity })
  const route = createWelcomeRoute({
    getSession: async () => (over.session === undefined ? adult : over.session),
    updateName,
    saveIdentity,
  })
  return { route, updateName, saveIdentity }
}

function request(body: Record<string, unknown>, viewer: string | null = userId) {
  return new Request('https://familia.test/api/familia/boas-vindas', {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(viewer ? { 'x-sz-viewer': viewer } : {}) },
    body: JSON.stringify({
      firstName: 'Mariana',
      lastName: 'Costa',
      nickname: 'Lua Criadora',
      welcomeAudience: null,
      expectedVersion: 0,
      requestId: '77777777-aaaa-4777-8777-777777777777',
      ...body,
    }),
  })
}

describe('boas-vindas do adulto', () => {
  test('aba aberta pela conta anterior não muda nome nem apelido de quem entrou depois', async () => {
    const { route, updateName, saveIdentity } = setup({
      session: { ...adult, id: '33333333-aaaa-4333-8333-333333333333', firstName: 'João' },
    })
    const response = await route.POST(request({}))
    expect(updateName).not.toHaveBeenCalled()
    expect(saveIdentity).not.toHaveBeenCalled()
    expect(response.status).toBe(409)
    expect(await response.json()).toEqual({ error: { code: 'SESSION_CHANGED' } })
  })

  test('sem identidade da página o envio é recusado antes de qualquer alteração', async () => {
    const { route, updateName, saveIdentity } = setup()
    const response = await route.POST(request({ firstName: 'Mari' }, null))
    expect(updateName).not.toHaveBeenCalled()
    expect(saveIdentity).not.toHaveBeenCalled()
    expect(response.status).toBe(409)
  })

  test('nome igual ao da sessão: só o apelido vai ao Auth; quem pulou a pergunta vai ao Início', async () => {
    const { route, updateName, saveIdentity } = setup()
    const response = await route.POST(request({}))
    expect(response.status).toBe(200)
    expect(((await response.json()) as { next: string }).next).toBe('/')
    expect(updateName).not.toHaveBeenCalled()
    expect(saveIdentity).toHaveBeenCalledWith({
      nickname: 'Lua Criadora',
      expectedVersion: 0,
      requestId: '77777777-aaaa-4777-8777-777777777777',
    })
  })

  test('nome novo vai antes do apelido; quem marca acompanhar uma criança segue para o cadastro', async () => {
    const order: string[] = []
    const route = createWelcomeRoute({
      getSession: async () => adult,
      updateName: async (name) => {
        order.push(`nome:${name.firstName} ${name.lastName}`)
        return { status: 200, body: {} }
      },
      saveIdentity: async (body) => {
        order.push(`apelido:${body.welcomeAudience}`)
        return { status: 200, body: { ...identity, welcomeAudience: 'me_and_child_now' } }
      },
    })
    const response = await route.POST(
      request({ lastName: 'Almeida Costa', welcomeAudience: 'me_and_child_now' }),
    )
    expect(((await response.json()) as { next: string }).next).toBe('/minha-familia/criancas/nova')
    expect(order).toEqual(['nome:Mariana Almeida Costa', 'apelido:me_and_child_now'])
  })

  test('apelido recusado pelo Auth volta com o código e a frase dele, nunca o corpo cru', async () => {
    const { route } = setup({
      saved: {
        status: 400,
        body: {
          error: {
            code: 'ADULT_NICKNAME_REFUSED',
            message: 'Escolha um apelido diferente do seu e-mail.',
          },
          stack: 'x',
        },
      },
    })
    const response = await route.POST(request({ nickname: 'adulto' }))
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({
      error: {
        code: 'ADULT_NICKNAME_REFUSED',
        message: 'Escolha um apelido diferente do seu e-mail.',
      },
    })
  })

  test('o nome não foi salvo: o apelido nem é tentado', async () => {
    const { route, saveIdentity } = setup({ named: { status: 503, body: null } })
    const response = await route.POST(request({ firstName: 'Mari' }))
    expect(response.status).toBe(503)
    expect(saveIdentity).not.toHaveBeenCalled()
  })

  test('sem sessão 401; suporte, perfil e Kids 403; corpo torto 400; nada vai ao Auth', async () => {
    const cases: [SessionUser | null, Request, number][] = [
      [null, request({}), 401],
      [{ ...adult, act: { sub: userId, mode: 'write' } }, request({}), 403],
      [{ ...adult, activeProfile: { accountId: userId } }, request({}), 403],
      [adult, request({ welcomeAudience: 'todo_mundo' }), 400],
      [adult, request({ extra: true }), 400],
      [adult, request({ firstName: '   ' }), 400],
    ]
    for (const [session, req, status] of cases) {
      const { route, updateName, saveIdentity } = setup({ session })
      expect((await route.POST(req)).status).toBe(status)
      expect(updateName).not.toHaveBeenCalled()
      expect(saveIdentity).not.toHaveBeenCalled()
    }
  })

  test('lote 6: as marcações vão ao Auth na ordem marcada, com a resposta derivada delas', async () => {
    const bodies: unknown[] = []
    const route = createWelcomeRoute({
      getSession: async () => adult,
      updateName: async () => ({ status: 200, body: {} }),
      saveIdentity: async (body) => {
        bodies.push(body)
        return {
          status: 200,
          body: {
            ...identity,
            welcomeAudience: 'me_and_child_now',
            welcomePurposes: ['criar', 'acompanhar'],
          },
        }
      },
    })
    const response = await route.POST(
      request({ welcomeAudience: 'me_and_child_now', welcomePurposes: ['criar', 'acompanhar'] }),
    )
    expect(response.status).toBe(200)
    expect(((await response.json()) as { next: string }).next).toBe('/minha-familia/criancas/nova')
    expect(bodies).toEqual([
      {
        nickname: 'Lua Criadora',
        welcomeAudience: 'me_and_child_now',
        welcomePurposes: ['criar', 'acompanhar'],
        expectedVersion: 0,
        requestId: '77777777-aaaa-4777-8777-777777777777',
      },
    ])
    for (const welcomePurposes of [['criar', 'criar'], ['jogar'], []]) {
      const { route: refused, saveIdentity } = setup()
      expect((await refused.POST(request({ welcomePurposes }))).status).toBe(400)
      expect(saveIdentity).not.toHaveBeenCalled()
    }
  })

  test('adiar mantém a ordem e abre o primeiro interesse pessoal sem exigir cadastro', async () => {
    const { route, saveIdentity } = setup()
    const choices = { welcomeAudience: 'child_later', welcomePurposes: ['criar', 'acompanhar'] }
    const result = await route.POST(request(choices))
    expect(await result.json()).toMatchObject({ next: '/criar' })
    expect(saveIdentity).toHaveBeenCalledWith(expect.objectContaining(choices))
  })

  test('o próximo passo segue só a resposta', () => {
    expect(welcomeDestination('just_me')).toBe('/')
    expect(welcomeDestination('just_me', ['aprender', 'criar'])).toBe('/aprender')
    expect(welcomeDestination('child_later', ['acompanhar', 'criar'])).toBe('/criar')
    expect(welcomeDestination('child_later', ['acompanhar'])).toBe('/')
    expect(welcomeDestination('child_later')).toBe('/')
    expect(welcomeDestination(null)).toBe('/')
    expect(welcomeDestination('me_and_child_now')).toBe('/minha-familia/criancas/nova')
  })
})

/**
 * Mesa da família, lote 7 (prancha `BoasVindas`): o passo 3, "Leitura e vídeos". O nome e o
 * apelido gravam primeiro; depois vão só as preferências mexidas (`PUT /api/members/preferences`,
 * o mesmo corpo da Conta), aplicadas na hora. A falha não prende: a tela avisa que dá para ajustar
 * em Conta e segue para o mesmo destino.
 */
describe('boas-vindas: o passo 3', () => {
  const originalFetch = globalThis.fetch
  const originalAssign = window.location.assign
  let assigned: string[] = []
  let calls: { method: string; path: string; body: unknown; viewer: string | null }[] = []

  function install(preferences: () => Response) {
    globalThis.fetch = Object.assign(
      mock(async (input: RequestInfo | URL, init?: RequestInit) => {
        const path = String(input)
        const method = init?.method ?? 'GET'
        calls.push({
          method,
          path,
          body: typeof init?.body === 'string' ? JSON.parse(init.body) : null,
          viewer: new Headers(init?.headers).get('x-sz-viewer'),
        })
        if (path === '/api/familia/boas-vindas') {
          const body = JSON.parse(String(init?.body))
          return Response.json({
            ok: true,
            next: welcomeDestination(body.welcomeAudience, body.welcomePurposes),
          })
        }
        if (path === '/api/members/preferences' && method === 'GET')
          return Response.json({ platform: { version: 1, captions: true } })
        return preferences()
      }),
      { preconnect: originalFetch.preconnect },
    )
  }

  beforeEach(() => {
    assigned = []
    calls = []
    window.location.assign = ((url: string | URL) => {
      assigned.push(String(url))
    }) as typeof window.location.assign
  })
  afterEach(() => {
    globalThis.fetch = originalFetch
    window.location.assign = originalAssign
    delete document.documentElement.dataset.szTextoMaior
  })

  function renderWelcome() {
    return render(
      createElement(WelcomeClient, {
        viewerId: userId,
        firstName: 'Mariana',
        lastName: 'Costa',
        identity: { nickname: null, welcomeAudience: null, nicknameModerated: false, version: 0 },
        esperaDoAviso: 10,
      }),
    )
  }

  test('editar uma escolha existente não reinicia o cadastro no Kids', async () => {
    install(() => Response.json({}))
    render(
      createElement(WelcomeClient, {
        viewerId: userId,
        firstName: 'Mariana',
        lastName: 'Costa',
        identity: {
          ...identity,
          welcomeAudience: 'me_and_child_now',
          welcomePurposes: ['acompanhar'],
        },
      }),
    )
    expect(screen.getByRole('radio', { name: 'Agora' }).getAttribute('name')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Salvar alterações' }))
    await waitFor(() => expect(assigned).toEqual(['/']))
  })

  test('acompanhar mais tarde aparece após marcar e permite mudar de ideia', async () => {
    install(() => Response.json({}))
    renderWelcome()
    fireEvent.click(screen.getByText('Acompanhar no Kids'))
    fireEvent.click(screen.getByRole('radio', { name: /Mais tarde/ }))
    expect(screen.queryByText(/Na próxima tela, você pode conferir o acesso ao Kids/)).toBeNull()
    expect(screen.getByText(/Quando quiser, crie o perfil/)).toBeTruthy()
    fireEvent.click(screen.getByRole('radio', { name: 'Agora' }))
    expect(screen.getByText(/Na próxima tela, você pode conferir o acesso ao Kids/)).toBeTruthy()
    await waitFor(() => expect(calls.length).toBeGreaterThan(0))
  })

  test('os três passos à vista; a preferência mexida vale na hora e grava depois do nome', async () => {
    install(() => Response.json({ platform: { version: 1, largeText: true } }))
    renderWelcome()
    expect(screen.getByRole('heading', { name: /Seu nome e seu apelido/ })).toBeTruthy()
    expect(screen.getByRole('heading', { name: /Por onde você quer começar\?/ })).toBeTruthy()
    expect(screen.getByRole('heading', { name: /Leitura e vídeos/ })).toBeTruthy()
    // A leitura da conta chega: "Legendas nos vídeos" já vem ligada.
    await waitFor(() =>
      expect(
        screen.getByRole('switch', { name: 'Legendas nos vídeos' }).getAttribute('aria-checked'),
      ).toBe('true'),
    )
    fireEvent.click(screen.getByRole('switch', { name: 'Texto maior' }))
    expect(document.documentElement.dataset.szTextoMaior).toBe('true')
    fireEvent.change(screen.getByLabelText('Apelido público'), {
      target: { value: 'Lua Criadora' },
    })
    expect(screen.getByText(/Prévia na Comunidade/)).toBeTruthy()
    fireEvent.click(screen.getByText('Acompanhar no Kids'))
    expect(screen.getByText(/Na próxima tela, você pode conferir o acesso ao Kids/)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Ir para o cadastro no Kids' }))
    await waitFor(() => expect(assigned).toEqual(['/minha-familia/criancas/nova']))
    const writes = calls.filter((call) => call.method !== 'GET')
    expect(writes.map((call) => `${call.method} ${call.path}`)).toEqual([
      'POST /api/familia/boas-vindas',
      'PUT /api/members/preferences',
    ])
    // Só o que mudou aqui vai: as legendas lidas da conta não são regravadas.
    expect(writes[1]?.body).toEqual({ platform: { version: 1, largeText: true } })
    expect(writes[1]?.viewer).toBe(userId)
  })

  test('a falha das preferências não prende: avisa que dá para ajustar em Conta e segue', async () => {
    install(() => Response.json({ error: { code: 'UNAVAILABLE' } }, { status: 503 }))
    renderWelcome()
    await waitFor(() =>
      expect(
        (screen.getByRole('switch', { name: 'Menos movimento' }) as HTMLButtonElement).disabled,
      ).toBe(false),
    )
    fireEvent.click(screen.getByRole('switch', { name: 'Menos movimento' }))
    fireEvent.change(screen.getByLabelText('Apelido público'), {
      target: { value: 'Lua Criadora' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Ir para o Início' }))
    await screen.findByText(/Dá para ajustar depois, em Conta/)
    await waitFor(() => expect(assigned).toEqual(['/']))
  })

  test('sem mexer nas preferências, nada vai além do nome e do apelido', async () => {
    install(() => Response.json({ platform: { version: 1 } }))
    renderWelcome()
    fireEvent.change(screen.getByLabelText('Apelido público'), {
      target: { value: 'Lua Criadora' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Ir para o Início' }))
    await waitFor(() => expect(assigned).toHaveLength(1))
    expect(calls.filter((call) => call.method === 'PUT')).toHaveLength(0)
    // Sem "Acompanhar", a frase do próximo passo não aparece.
    expect(
      screen.queryByText(/Na próxima tela, você pode conferir o acesso ao Kids/) === null,
    ).toBe(true)
  })
})
