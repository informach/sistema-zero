import { expect, mock, test } from 'bun:test'

mock.module('server-only', () => ({}))
const { createComoFazerRoutes } = await import('../src/routes/como-fazer')

function rotas(audience: 'kids' | 'adult', resposta: { status: number; body: unknown } | null) {
  const pedidos: string[] = []
  const criadas = createComoFazerRoutes({
    audience,
    gateway: {
      gatewayFetch: async (caminho: string) => {
        pedidos.push(caminho)
        if (!resposta) throw new Error('sem rede')
        return resposta as never
      },
    },
  })
  const assunto = (slug: string) =>
    criadas.comoFazerAssunto.GET(new Request('http://kids.test/'), {
      params: Promise.resolve({ slug }),
    })
  return { pedidos, criadas, assunto }
}

test('repassa a lista e um assunto do público certo, sem guardar em cache', async () => {
  const kids = rotas('kids', { status: 200, body: { tutorials: [] } })
  const lista = await kids.criadas.comoFazerAssuntos.GET()
  expect(lista.status).toBe(200)
  expect(lista.headers.get('cache-control')).toBe('private, no-store')
  expect(await lista.json()).toEqual({ tutorials: [] })
  await kids.assunto('pinta-camada')
  expect(kids.pedidos).toEqual(['/members/help/tutorials', '/members/help/tutorials/pinta-camada'])
  const adulto = rotas('adult', { status: 200, body: {} })
  await adulto.criadas.comoFazerAssuntos.GET()
  expect(adulto.pedidos).toEqual(['/members/adult/help/tutorials'])
})

test('endereço torto não sai daqui; a recusa e a queda chegam com o código delas', async () => {
  const torto = rotas('kids', { status: 200, body: {} })
  expect((await torto.assunto('../admin')).status).toBe(404)
  expect(torto.pedidos).toEqual([])
  expect((await rotas('kids', { status: 401, body: {} }).assunto('a')).status).toBe(401)
  expect((await rotas('kids', null).assunto('a')).status).toBe(503)
})
