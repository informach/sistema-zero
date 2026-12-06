import { describe, expect, test } from 'bun:test'
import type { AiProviderSpend } from '@sistemazero/ai-contracts'
import {
  fullOrder,
  knownModels,
  limitFraction,
  missingPriceWarning,
  modelsToText,
  moveProvider,
  parseLimit,
  textToModels,
} from '../src/lib/ai-providers'

const prices = {
  'openai:gpt-4.1': { input: 2, output: 8 },
  'openai:gpt-4o-mini': { input: 0.15, output: 0.6 },
  'anthropic:claude-haiku-4-5': { input: 1, output: 5 },
}

describe('Fornecedores de IA: regras da tela', () => {
  test('setas trocam a ordem sem sair dos limites; a ordem incompleta ganha o resto no fim', () => {
    expect(moveProvider(['openai', 'anthropic', 'openrouter'], 2, -1)).toEqual([
      'openai',
      'openrouter',
      'anthropic',
    ])
    expect(moveProvider(['openai', 'anthropic'], 0, -1)).toEqual(['openai', 'anthropic'])
    expect(fullOrder(['anthropic'])).toEqual(['anthropic', 'openai', 'openrouter'])
  })

  test('sugestões de modelo vêm da tabela de preços de cada fornecedor', () => {
    expect(knownModels(prices, 'openai')).toEqual(['gpt-4.1', 'gpt-4o-mini'])
    expect(knownModels(prices, 'openrouter')).toEqual([])
  })

  test('modelo direto sem preço avisa; no Estúdio, que não será usado', () => {
    expect(missingPriceWarning(prices, 'zappy', 'openai', 'gpt-x')).toContain(
      'não será usado no Estúdio',
    )
    expect(missingPriceWarning(prices, 'marketing', 'openai', 'gpt-x')).toContain('teto')
    expect(missingPriceWarning(prices, 'zappy', 'openai', 'gpt-4.1')).toBeNull()
    expect(missingPriceWarning(prices, 'zappy', 'openrouter', 'qualquer/coisa')).toBeNull()
  })

  test('campo de modelos: vazio = padrão, traço = não usar, até dois nomes', () => {
    expect(textToModels('')).toBeNull()
    expect(textToModels(' - ')).toEqual([])
    expect(textToModels('gpt-4.1, gpt-4o-mini, outro')).toEqual(['gpt-4.1', 'gpt-4o-mini', 'outro'])
    expect(textToModels('gpt-4.1,')).toEqual(['gpt-4.1', ''])
    expect(modelsToText([])).toBe('-')
    expect(modelsToText(textToModels('gpt-4.1,')!)).toBe('gpt-4.1, ')
  })

  test('teto: vazio = sem teto, vírgula aceita, inválido recusado', () => {
    expect(parseLimit('')).toBeNull()
    expect(parseLimit('190,50')).toBe(190.5)
    expect(parseLimit('-1')).toBeUndefined()
    expect(parseLimit('abc')).toBeUndefined()
  })

  test('barra do teto soma o confirmado, o não confirmado e o reservado', () => {
    const spend: AiProviderSpend = {
      provider: 'openai',
      hasKey: true,
      enabled: true,
      periodStart: '2026-12-01T03:00:00.000Z',
      periodEnd: '2027-01-01T03:00:00.000Z',
      confirmedUsd: 100,
      uncertainUsd: 20,
      reservedUsd: 10,
      limitUsd: 200,
      pausedUntil: null,
      pauseReason: null,
      calls: 50,
      unknownCostCalls: 0,
    }
    expect(limitFraction(spend)).toBe(0.65)
    expect(limitFraction({ ...spend, limitUsd: null })).toBeNull()
    expect(limitFraction({ ...spend, limitUsd: 100 })).toBe(1)
  })
})
