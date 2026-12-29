import { expect, mock, test } from 'bun:test'
import { NextRequest } from 'next/server'

mock.module('server-only', () => ({}))
const { proxy } = await import('../src/proxy')

test('o Família conserva as voltas da área dos pais e descarta parâmetros alheios ao login', async () => {
  for (const [path, next] of [
    ['/conta/compras', '/conta/compras'],
    ['/conta', '/conta'],
    ['/aprender/certificados', '/aprender/certificados'],
    ['/recados', '/recados'],
    ['/ajuda', '/ajuda'],
    ['/cursos/para-pais', '/cursos/para-pais'],
    ['/minha-familia/responsaveis/convite?token=x', '/minha-familia/responsaveis/convite'],
    ['/conta/assinar?plano=anual&extra=1', '/conta/assinar?plano=anual'],
    ['/criar?next=/conta', ''],
  ] as const) {
    const response = await proxy(new NextRequest(`http://localhost${path}`))
    const url = new URL(response.headers.get('location') ?? 'http://sem-destino')
    expect(url.pathname + url.search).toBe(
      next ? `/login?next=${encodeURIComponent(next)}` : '/login',
    )
  }
})
