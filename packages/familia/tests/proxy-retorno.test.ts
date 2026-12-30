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
    // O retorno agora inclui Criar. Nunca use outro destino trazido dentro do link.
    ['/criar?next=/conta', '/criar'],
    ['/criar?ideia=vivi&next=//outro.example', '/criar?ideia=vivi'],
    ['/mais?next=/conta', '/mais'],
    ['/aprender?acesso=liberados&q=texto', '/aprender?acesso=liberados'],
    ['/recados?de=voce&assunto=lesson_section&texto=x', '/recados?de=voce&assunto=lesson_section'],
    ['/criar/desconhecido?next=/conta', ''],
  ] as const) {
    const response = await proxy(new NextRequest(`http://localhost${path}`))
    const url = new URL(response.headers.get('location') ?? 'http://sem-destino')
    expect(url.pathname + url.search).toBe(
      next ? `/login?next=${encodeURIComponent(next)}` : '/login',
    )
  }
})
