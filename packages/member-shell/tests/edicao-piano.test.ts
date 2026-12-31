import { expect, test } from 'bun:test'
import {
  ajustarSalto,
  conflitoDeNotas,
  limitesDoGesto,
} from '../src/components/sonora/edicao-piano'

function nota(id: string, start: number, pitch: number, track = 0) {
  return { id, track, start, pitch, duration: 120, velocity: 96 }
}

test('colar, arrastar e quantizar preservam acordes e não empilham ataques na mesma pista', () => {
  const a = nota('a', 0, 60)
  const outra = nota('b', 0, 60, 1)
  const livres = [a, outra, nota('c', 0, 65), nota('d', 120, 60)]
  const ids = new Set(['a', 'd'])
  expect(conflitoDeNotas(livres, ids, 0)).toBe(false)
  const ocupada = nota('e', 0, 60)
  expect(conflitoDeNotas([...livres, ocupada], ids, 0)).toBe(true)
  expect(conflitoDeNotas([ocupada, ...livres], ids, 0)).toBe(true)
  expect(conflitoDeNotas([ocupada, ...livres], new Set(['d']), 0)).toBe(false)
  expect(conflitoDeNotas([ocupada, a], new Set(['a', 'e']), 0)).toBe(true)
  expect(conflitoDeNotas([nota('a', 1, 0, 2), nota('d', 0, 255, 2)], ids, 2)).toBe(false)
})
test('os extremos do grupo consideram a duração e não misturam notas fora da seleção', () => {
  const notas = [nota('a', 100, 60), nota('b', 240, 71), nota('c', 480, 80)]
  expect(limitesDoGesto(notas, new Set(['a', 'b']))).toEqual({
    inicio: 100,
    fim: 360,
    grave: 60,
    aguda: 71,
  })
  expect(ajustarSalto(1, 0, 1)).toBe(0)
  expect(ajustarSalto(-1, -1, 0)).toBe(0)
  expect(ajustarSalto(1, 0, 2)).toBe(2)
  expect(ajustarSalto(-1, -2, 0)).toBe(-2)
})
test('seleção máxima detecta conflito no fim da parte', () => {
  const lista = Array.from({ length: 8192 }, (_, i) => nota(String(i), i, 60))
  const ids = new Set(lista.map((n) => n.id))
  expect(conflitoDeNotas(lista, ids, 0)).toBe(false)
  lista[8191] = nota('8191', 8190, 60)
  expect(conflitoDeNotas(lista, ids, 0)).toBe(true)
})
