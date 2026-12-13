import { describe, expect, test } from 'bun:test'
import {
  EXECUTION_OBSERVED_MAX,
  isProjectCheckResponse,
  observedExecutionValue,
  type SectionExecutionRule,
} from '../src/learning'

// A coluna "Aconteceu" da lista de conferência do Construtor (11/12/2026): o que o jogo mostrou
// no fim, só o OBSERVADO (nunca o esperado), e sem mexer no veredito.
const pontos: SectionExecutionRule = {
  type: 'behavior',
  steps: [],
  expect: { target: { kind: 'value', path: 'pontos' }, compare: 'equals', value: 3 },
}
const leitura = (value: unknown, extra = {}) => ({
  id: 'o',
  type: 'behavior' as const,
  final: { found: true, value },
  ...extra,
})

describe('o que o jogo mostrou no fim', () => {
  test('número, booleano, texto e objeto em texto curto para a criança', () => {
    expect(observedExecutionValue(pontos, leitura(2))).toBe('2')
    expect(observedExecutionValue(pontos, leitura(true))).toBe('true')
    expect(observedExecutionValue(pontos, leitura('  Fase\n  2 '))).toBe('Fase 2')
    expect(observedExecutionValue(pontos, leitura({ x: 1, y: 2 }))).toBe('{"x":1,"y":2}')
    expect(observedExecutionValue(pontos, leitura({ $sz: 'undefined' }))).toBe('nada')
  })

  test('texto longo é cortado no teto', () => {
    const texto = observedExecutionValue(pontos, leitura('a'.repeat(300)))
    expect(texto?.length).toBe(EXECUTION_OBSERVED_MAX)
    expect(texto?.endsWith('…')).toBe(true)
  })

  test('sem leitura que sirva, nada', () => {
    expect(observedExecutionValue(pontos, undefined)).toBeUndefined()
    expect(observedExecutionValue(pontos, { id: 'o', type: 'behavior' })).toBeUndefined()
    expect(
      observedExecutionValue(pontos, { id: 'o', type: 'behavior', final: { found: false } }),
    ).toBeUndefined()
    expect(observedExecutionValue(pontos, leitura(1, { error: 'caiu' }))).toBeUndefined()
    expect(observedExecutionValue(pontos, leitura({ $sz: 'function' }))).toBeUndefined()
  })

  test('regra em JavaScript e retorno de função não leem um valor do jogo', () => {
    const regra: SectionExecutionRule = {
      type: 'script',
      steps: [{ action: 'wait', ms: 100 }],
      code: 'return true',
    }
    expect(observedExecutionValue(regra, leitura(1))).toBeUndefined()
  })

  test('a resposta do executor aceita o campo novo e a antiga continua valendo', () => {
    expect(
      isProjectCheckResponse({ ok: true, results: [{ id: 'o', passed: true, observado: '3' }] }),
    ).toBe(true)
    expect(isProjectCheckResponse({ ok: true, results: [{ id: 'o', passed: true }] })).toBe(true)
    expect(
      isProjectCheckResponse({ ok: true, results: [{ id: 'o', passed: true, observado: 3 }] }),
    ).toBe(false)
  })
})
