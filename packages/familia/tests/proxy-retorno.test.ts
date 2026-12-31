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

test('o Meu Computador renova a sessão sem recarregar a página ao ler e salvar', async () => {
  const { ACCESS_COOKIE, REFRESH_COOKIE } = await import('../src/lib/cookies')
  const anterior = globalThis.fetch
  const gateway = process.env.GATEWAY_URL
  const segredo = process.env.JWT_HS256_SECRET
  process.env.JWT_HS256_SECRET ??= crypto.randomUUID()
  process.env.GATEWAY_URL ??= 'http://gateway.test'
  try {
    for (const method of ['GET', 'PUT']) {
      const tokens = {
        accessToken: crypto.randomUUID(),
        refreshToken: crypto.randomUUID(),
        tokenType: 'Bearer',
        expiresIn: 900,
        refreshExpiresIn: 1209600,
      }
      const chamadas: string[] = []
      globalThis.fetch = (async (input: string | URL | Request) => {
        chamadas.push(new URL(input instanceof Request ? input.url : input).pathname)
        return Response.json({ tokens })
      }) as unknown as typeof fetch
      const req = new NextRequest('http://localhost/api/meu-computador', {
        method,
        headers: {
          'sec-fetch-site': 'same-origin',
        },
      })
      req.cookies.set(REFRESH_COOKIE, crypto.randomUUID())
      expect(req.method).toBe(method)
      const res = await proxy(req)
      expect(chamadas).toEqual(['/auth/refresh'])
      expect(res.headers.get('location')).toBeNull()
      expect(req.cookies.get(ACCESS_COOKIE)?.value).toBe(tokens.accessToken)
      expect(res.cookies.get(REFRESH_COOKIE)?.value).toBe(tokens.refreshToken)
      expect(res.cookies.get(ACCESS_COOKIE)?.value).toBe(tokens.accessToken)
    }
  } finally {
    globalThis.fetch = anterior
    if (segredo === undefined) delete process.env.JWT_HS256_SECRET
    if (gateway === undefined) delete process.env.GATEWAY_URL
    else process.env.GATEWAY_URL = gateway
  }
})
