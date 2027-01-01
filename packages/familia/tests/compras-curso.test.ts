import { expect, test } from 'bun:test'
import { type CursoComprado, cursosDaCompra, enderecoDaCompra } from '../src/lib/compras-curso'

test('histórico do pagador associa os itens pelo pagamento, inclui pacote e respeita o horário do vencimento', () => {
  const course: CursoComprado = {
    paymentId: 'pago',
    title: 'Curso',
    slug: 'jogo',
    app: 'kids',
    entry: 'abc',
    expiresAt: new Date(1000).toISOString(),
  }
  const list = [course, { ...course, entry: 'def', slug: 'nave', expiresAt: null }]
  const paid = { id: 'pago', status: 'PAID' }
  expect(cursosDaCompra(list, paid, 999)).toHaveLength(2)
  expect(cursosDaCompra(list, paid, 1000).map((c) => c.slug)).toEqual(['nave'])
  expect(cursosDaCompra(list, { ...paid, isMine: false }, 0)).toEqual([])
  expect(cursosDaCompra(list, { ...paid, id: 'outra' }, 0)).toEqual([])
  expect(cursosDaCompra(list, { ...paid, status: 'REFUNDED' }, 0)).toEqual([])
  expect(enderecoDaCompra(course)).toBe('/cursos/jogo/compra?entrada=abc')
})
