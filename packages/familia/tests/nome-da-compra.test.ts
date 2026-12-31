import { expect, test } from 'bun:test'
import { nomeDaCompra } from '../src/lib/nome-da-compra'

test('o resumo, a confirmação e o histórico mostram o mesmo nome do plano', () => {
  expect(nomeDaCompra('Assinatura familiar — mensal')).toBe('Assinatura mensal da família')
  expect(nomeDaCompra('Assinatura familiar — 12 meses')).toBe('Assinatura da família por 12 meses')
  expect(nomeDaCompra('Transformando o vilão em aliado')).toBe('Transformando o vilão em aliado')
})
