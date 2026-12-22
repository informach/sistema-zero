import { expect, test } from 'bun:test'
import { reconcile } from './reconciliar'

const scene = (...ids: string[]) => ({
  artboards: [{ production: { source: 's', overrides: [] } }],
  nodes: ids.map((id) => ({ id, x: 0 })),
})

test('Uma camada inserida atrás da professora continua atrás ao reposicionar a professora', () => {
  const base = scene('fundo', 'professora')
  const edit = scene('fundo', 'quadro', 'professora')
  const next = structuredClone(base)
  next.nodes[1]!.x = 20
  const expected = [edit.nodes[0], edit.nodes[1], next.nodes[1]]
  expect(reconcile(base, edit, next).nodes).toEqual(expected)
  expect(reconcile(base, next, edit).nodes).toEqual(expected)
})

test('Inserções independentes mantêm os vizinhos mesmo quando outra camada sai', () => {
  const base = scene('a', 'b', 'c')
  const edit = scene('x', 'y', 'a', 'b', 'c', 'w')
  const next = scene('a', 'z', 'c')
  expect(reconcile(base, edit, next)).toEqual(scene('x', 'y', 'a', 'z', 'c', 'w'))
})

test('Posições incompatíveis para a mesma camada pedem revisão', () => {
  const base = scene('a', 'b')
  expect(() => reconcile(base, scene('a', 'x', 'b'), scene('x', 'a', 'b'))).toThrow(/ordem/)
})

test('Reordenação preserva a nova posição e a edição de conteúdo da outra versão', () => {
  const base = scene('a', 'b', 'c')
  const next = structuredClone(base)
  next.nodes[0]!.x = 8
  expect(reconcile(base, scene('b', 'a', 'c'), next).nodes).toEqual([
    base.nodes[1],
    next.nodes[0],
    base.nodes[2],
  ])
  expect(() => reconcile(base, scene('b', 'c'), next)).toThrow(/Conflito/)
  expect(() => reconcile(base, scene('b', 'a', 'c'), scene('a', 'c', 'b'))).toThrow(/ordem/)
})
