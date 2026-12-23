import { describe, expect, mock, test } from 'bun:test'
import { NextRequest } from 'next/server'

mock.module('server-only', () => ({}))

process.env.JWT_HS256_SECRET ??= 'segredo-de-teste-com-32-caracteres!'
process.env.GATEWAY_URL ??= 'http://gateway.test'

const { createMemberProxy } = await import('../src/server/proxy')
const { safeStudyDestination } = await import('../src/lib/study-access')

// MP-45: a página do convite (`/sala`) abre sem login; a sala (`/sala/<id>`) continua protegida.
const proxy = createMemberProxy({
  cookies: { accessCookie: 'sz_member_access', refreshCookie: 'sz_member_refresh' },
  protectedPrefixes: ['/sala'],
  publicExactPaths: ['/sala'],
  isRootProtected: true,
})

describe('público exato dentro de um prefixo protegido', () => {
  test('só o caminho exato abre sem sessão; as subrotas pedem o login', async () => {
    const convite = await proxy(new NextRequest('http://localhost/sala'))
    expect(convite.headers.get('location')).toBeNull()
    for (const path of ['/sala/a0000000-0000-4000-8000-0000000000aa', '/sala/x', '/salax'])
      expect(
        (await proxy(new NextRequest(`http://localhost${path}`))).headers.get('location') !==
          null || path === '/salax',
      ).toBe(true)
  })

  test('depois do login, a criança volta ao convite (o código fica no aparelho)', () => {
    expect(safeStudyDestination('/sala')).toBe('/sala')
    expect(safeStudyDestination('/sala/a0000000-0000-4000-8000-0000000000aa')).toBe('/')
  })
})
