import { expect, test } from 'bun:test'
import {
  alternativasCompridas,
  lotesDaEntrega,
} from '../src/components/activity-library/explorador-simulado/modelo'

const indices = Array.from({ length: 30 }, (_, i) => i)

test('a prova inteira vai num pedido só', () => {
  expect(lotesDaEntrega(indices, () => ({ kind: 'choice', choiceId: 'blank' }))).toEqual([indices])
  expect(lotesDaEntrega([], () => null)).toEqual([])
})

test('explicações muito compridas dividem a entrega sem perder nem repetir questão', () => {
  const texto = '漢'.repeat(4000)
  const lotes = lotesDaEntrega(indices, () => ({ kind: 'justification', answer: texto }))
  expect(lotes.length).toBeGreaterThan(1)
  expect(lotes.flat()).toEqual(indices)
  for (const lote of lotes) expect(lote.length * 12_000).toBeLessThan(128 * 1024)
})

test('uma alternativa comprida vale para a letra de todas as da questão', () => {
  const com = (...labels: string[]) => ({
    alternativas: labels.map((label, i) => ({ id: `${i}`, letra: 'ABCDE'[i] as string, label })),
  })
  expect(alternativasCompridas(com('A meta da Selic.', 'O valor da primeira parcela.'))).toBe(true)
  expect(alternativasCompridas(com('R$ 200', 'R$ 130'))).toBe(false)
})
