import { describe, expect, mock, test } from 'bun:test'
import { NextRequest } from 'next/server'

mock.module('server-only', () => ({}))

process.env.JWT_HS256_SECRET ??= 'segredo-de-teste-com-32-caracteres!'
process.env.GATEWAY_URL ??= 'http://gateway.test'

const { createMemberProxy } = await import('../src/server/proxy')

/**
 * Sem sessão, a página protegida vai para `/login`; os caminhos com retorno levam o destino em
 * `next` (a entrada das portas do funil no Família). O resto continua sem `next`.
 */
const proxy = createMemberProxy({
  cookies: { accessCookie: 'sz_member_access', refreshCookie: 'sz_member_refresh' },
  protectedPrefixes: ['/conta', '/aprender'],
  isRootProtected: true,
  loginReturnPaths: ['/conta/assinar'],
})
const location = (response: Response) => {
  const url = new URL(response.headers.get('location') ?? 'http://sem-destino')
  return `${url.pathname}${url.search}`
}

describe('retorno depois do login (adulto)', () => {
  test('o caminho com retorno leva o destino; os outros vão ao login puro', async () => {
    const back = await proxy(
      new NextRequest('http://localhost/conta/assinar?plano=anual&porta=kids'),
    )
    expect(location(back)).toBe(
      `/login?next=${encodeURIComponent('/conta/assinar?plano=anual&porta=kids')}`,
    )
    expect(location(await proxy(new NextRequest('http://localhost/conta/compras')))).toBe('/login')
    expect(location(await proxy(new NextRequest('http://localhost/conta/assinarx')))).toBe('/login')
    expect(location(await proxy(new NextRequest('http://localhost/aprender')))).toBe('/login')
    expect(location(await proxy(new NextRequest('http://localhost/')))).toBe('/login')
  })
})
