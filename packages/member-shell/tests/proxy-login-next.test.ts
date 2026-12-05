import { describe, expect, mock, test } from 'bun:test'
import { NextRequest } from 'next/server'

mock.module('server-only', () => ({}))

const { createMemberProxy } = await import('../src/server/proxy')

const config = {
  cookies: { accessCookie: 'app_access', refreshCookie: 'app_refresh' },
  protectedPrefixes: ['/turmas', '/equipe'],
  isRootProtected: true,
}
const location = (response: Response) => {
  const url = new URL(response.headers.get('location') ?? 'http://sem-destino')
  return { pathname: url.pathname, next: url.searchParams.get('next'), search: url.search }
}

/**
 * Fora do Kids, o app com `loginNext` (o Escola) manda a página pedida em `next` ao `/login`; o
 * Família, sem a opção, segue indo ao `/login` como antes.
 */
describe('proxy: o destino pedido no login dos apps adultos', () => {
  test('com loginNext, a página protegida sem sessão leva o caminho e a busca em next', async () => {
    const proxy = createMemberProxy({ ...config, loginNext: true })
    const target = location(await proxy(new NextRequest('http://localhost/turmas?aba=alunos')))
    expect(target.pathname).toBe('/login')
    expect(target.next).toBe('/turmas?aba=alunos')
    // A raiz não vira next.
    const root = location(await proxy(new NextRequest('http://localhost/')))
    expect(root).toEqual({ pathname: '/login', next: null, search: '' })
  })

  test('sem loginNext (Família), o login não recebe next', async () => {
    const proxy = createMemberProxy(config)
    const target = location(await proxy(new NextRequest('http://localhost/equipe')))
    expect(target.pathname).toBe('/login')
    expect(target.next).toBeNull()
  })
})
