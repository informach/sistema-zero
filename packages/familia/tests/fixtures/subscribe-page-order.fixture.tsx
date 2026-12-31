import { afterAll, beforeEach, expect, mock, test } from 'bun:test'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { renderToStaticMarkup } from 'react-dom/server'

/** Página e componentes reais, só sessão/me controlados. SSR não deve chamar finanças/família. */
const adult: SessionUser = {
  id: '11111111-1111-4111-8111-111111111111',
  firstName: 'Pessoa',
  lastName: 'Sintética',
  email: 'synthetic@example.invalid',
  role: 'customer',
  status: 'active',
  regularSessionId: '22222222-2222-4222-8222-222222222222',
}
const orderId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
let session: SessionUser | null = adult,
  meReads = 0,
  meUnavailable = false
const network: string[] = []
const originalFetch = globalThis.fetch
globalThis.fetch = Object.assign(
  mock(async (input: RequestInfo | URL) => {
    network.push(String(input))
    throw new Error('SSR não deve consultar ou mutar família/finanças.')
  }),
  { preconnect: originalFetch.preconnect },
)
afterAll(() => {
  globalThis.fetch = originalFetch
})
beforeEach(() => {
  session = adult
  meReads = 0
  meUnavailable = false
  network.length = 0
})
let originSignal: AbortSignal | undefined
let originReads = 0
let unavailableOrigin = false
let originResponse: { status: number; retryAfter?: string; body?: { code: unknown } } | undefined
let holdPayer: Promise<void> | undefined
beforeEach(() => {
  originSignal = undefined
  originReads = 0
  unavailableOrigin = false
  originResponse = undefined
  holdPayer = undefined
})
mock.module('@/server/shell-context', () => ({
  shell: {
    gateway: {
      gatewayFetchReadonly: async (
        path: string,
        options: { method: string; signal: AbortSignal; timeoutMs: number },
      ) => {
        expect(path).toBe('/referrals/me/family-origin')
        expect(options.method).toBe('GET')
        expect(options.timeoutMs).toBe(3000)
        expect(options.signal).toBeInstanceOf(AbortSignal)
        if (unavailableOrigin && originSignal) expect(options.signal).toBe(originSignal)
        originSignal = options.signal
        originReads++
        if (originResponse) return originResponse
        return unavailableOrigin ? { status: 503 } : { status: 200, body: { code: 'origem-qa' } }
      },
    },
  },
}))
mock.module('server-only', () => ({}))
mock.module('@/server/session', () => ({ getSession: async () => session }))
mock.module('@/server/auth', () => ({
  getMeReadonly: async () => {
    meReads++
    if (holdPayer) await holdPayer
    if (meUnavailable) throw new Error('Leitura própria indisponível.')
    return {
      status: 200,
      body: { user: { firstName: adult.firstName, lastName: adult.lastName, phone: null } },
    }
  },
}))
let cabecalhos: Record<string, string> = {}
mock.module('next/headers', () => ({ headers: async () => new Headers(cabecalhos) }))
const page = (await import('../../src/app/(checkout)/conta/assinar/page')).default
const renderPage = async (pedido?: string | string[], de?: string, indicacao?: string) =>
  renderToStaticMarkup(
    await page({
      searchParams: Promise.resolve({
        ...(pedido === undefined ? {} : { pedido }),
        ...(de === undefined ? {} : { de }),
        plano: 'anual',
        porta: 'pais',
        indicacao,
      }),
    }),
  )

test('pedido válido abre acompanhamento sem preparar família, inclusive sem leitura me', async () => {
  for (const unavailable of [false, true]) {
    meUnavailable = unavailable
    const html = await renderPage(orderId.toUpperCase())
    expect(html).toContain('Conferindo o seu pedido…')
    expect(html).not.toContain('Voltar sem assinar')
    expect(html).not.toContain('Preparar sua família')
    expect(html).not.toContain('synthetic@example.invalid')
    expect(html).not.toContain(orderId)
    expect(network).toEqual([])
  }
  expect(originReads).toBe(0)
  expect(meReads).toBe(2)
})
test('novo pedido ou identificador inválido continua exigindo setup explícito, sem mutação SSR', async () => {
  for (const query of [undefined, '', 'inválido', '../../outra-conta', ['inválido', orderId]]) {
    const html = await renderPage(query)
    expect(html).toContain('Preparar sua família')
    expect(html).not.toContain('Conferindo o seu pedido…')
    expect(network).toEqual([])
  }
})
test('pedido na URL não ultrapassa a guarda regular própria da página', async () => {
  const denied: (SessionUser | null)[] = [
    null,
    { ...adult, regularSessionId: undefined },
    {
      ...adult,
      act: { sub: orderId, email: 'team@example.invalid', name: 'Equipe', mode: 'readonly' },
    },
    {
      ...adult,
      kids: {
        kind: 'student',
        sessionId: adult.regularSessionId ?? orderId,
        deviceId: orderId,
        grantId: orderId,
      },
    },
  ]
  for (const viewer of denied) {
    session = viewer
    await renderPage()
    const html = await renderPage(orderId)
    expect(html).toContain('A assinatura é feita na conta do próprio adulto')
    expect(html).not.toContain('Conferindo o seu pedido…')
    expect(html).not.toContain('Preparar sua família')
    expect(originReads).toBe(0)
    expect(meReads).toBe(0)
    expect(network).toEqual([])
  }
})

test('fora da moldura: "Voltar" vai ao `de`, ao Referer da mesma origem ou a Compras', async () => {
  cabecalhos = {}
  let html = await renderPage()
  expect(html).toContain('Voltar')
  expect(html).toContain('href="/conta/compras"')
  expect(html).not.toContain('Partes da conta')
  html = await renderPage(undefined, '/pacote?curso=curso-x')
  expect(html).toContain('href="/pacote?curso=curso-x"')
  cabecalhos = {
    host: 'familia.example',
    'x-forwarded-proto': 'https',
    referer: 'https://familia.example/aprender',
  }
  html = await renderPage()
  expect(html).toContain('href="/aprender"')
  cabecalhos = { host: 'familia.example', referer: 'https://outro.example/aprender' }
  html = await renderPage(undefined, 'https://outro.example/x')
  expect(html).toContain('href="/conta/compras"')
  cabecalhos = {}
})

test('só consulta a origem para um pedido novo sem link e não perde a indicação se o serviço não responder', async () => {
  await renderPage(undefined, undefined, 'link-qa')
  expect(originReads).toBe(0)
  await renderPage()
  expect(originReads).toBe(1)
  originSignal = undefined
  unavailableOrigin = true
  expect(await renderPage()).toContain('Atualize a página')
  expect(originReads).toBe(3)
  expect(network).toEqual([])
})

test('a origem começa sem esperar os dados do pagador e aceita ausência explícita', async () => {
  let release!: () => void
  holdPayer = new Promise<void>((resolve) => {
    release = resolve
  })
  originResponse = { status: 200, body: { code: null } }
  const pending = renderPage()
  await Bun.sleep(0)
  release()
  expect(meReads).toBe(1)
  expect(originReads).toBe(1)
  expect(await pending).toContain('Preparar sua família')
})

test('não repete recusas, pausas nem respostas inválidas e não descarta a indicação', async () => {
  for (const response of [
    { status: 401 },
    { status: 403 },
    { status: 429 },
    { status: 503, retryAfter: '2' },
    { status: 200, body: { code: 5 } },
    { status: 200, body: { code: '../inválido' } },
  ]) {
    originResponse = response
    originReads = 0
    expect(await renderPage()).toContain('Atualize a página')
    expect(originReads).toBe(1)
  }
})
