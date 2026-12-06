import { describe, expect, test } from 'bun:test'
import { settingsEnvFrom } from '../src/composition-root'
import { creditPeriod } from '../src/domain/period'
import { costMicroUsd, parsePriceOverrides } from '../src/domain/prices'
import {
  configuredChain,
  defaultSettings,
  directModel,
  mergeSettings,
} from '../src/domain/settings'
import { loadEnv } from '../src/infrastructure/config/env'
import { baseEnv } from './fakes'

describe('nome do modelo no fornecedor direto', () => {
  test('OpenAI tira o prefixo; Anthropic troca o ponto da versão por hífen', () => {
    expect(directModel('openai/gpt-4.1', 'openai')).toBe('gpt-4.1')
    expect(directModel('anthropic/claude-sonnet-4.5', 'anthropic')).toBe('claude-sonnet-4-5')
    expect(directModel('anthropic/claude-haiku-4', 'anthropic')).toBe('claude-haiku-4')
    expect(directModel('openai/gpt-4.1', 'anthropic')).toBeNull()
    expect(directModel('~anthropic/claude-sonnet-latest', 'anthropic')).toBeNull()
    expect(directModel('google/gemini-2.5', 'openai')).toBeNull()
  })
})

describe('fila configurada', () => {
  test('padrão: direto no dono do modelo e depois o OpenRouter', () => {
    const env = baseEnv()
    expect(configuredChain(defaultSettings(env), env, 'marketing')).toEqual([
      { provider: 'openai', model: 'gpt-4.1' },
      { provider: 'openrouter', model: 'openai/gpt-4.1' },
    ])
    expect(configuredChain(defaultSettings(env), env, 'voice')).toEqual([
      { provider: 'openai', model: 'gpt-transcribe' },
      { provider: 'openai', model: 'gpt-4o-mini-transcribe' },
      { provider: 'openrouter', model: 'openai/gpt-transcribe' },
      { provider: 'openrouter', model: 'openai/gpt-4o-mini-transcribe' },
    ])
  })

  test('lista vazia no Admin = não usar aquele fornecedor no uso', () => {
    const env = baseEnv()
    const settings = defaultSettings(env)
    settings.uses.marketing.models.openrouter = []
    expect(configuredChain(settings, env, 'marketing')).toEqual([
      { provider: 'openai', model: 'gpt-4.1' },
    ])
  })

  test('salvo antigo sem um uso novo cai no padrão daquele uso', () => {
    const env = baseEnv()
    const defaults = defaultSettings(env)
    const merged = mergeSettings(defaults, { defaultOrder: ['openrouter'], uses: {} as never })
    expect(merged.defaultOrder).toEqual(['openrouter'])
    expect(merged.uses.zappy).toEqual(defaults.uses.zappy)
  })
})

describe('variáveis', () => {
  const base = { DATABASE_URL: 'postgres://x', INTERNAL_API_TOKEN: 'token-interno-1234567' }

  test('mesmo encadeamento de antes: Zappy → Pensa → padrão', () => {
    const env = loadEnv({ ...base, AI_MODEL_PENSA: 'openai/gpt-4.1' })
    const s = settingsEnvFrom(env)
    expect(s.slugs.zappy).toEqual(['openai/gpt-4.1'])
    expect(s.slugs['studio-builder']).toEqual(['openai/gpt-4.1'])
    expect(s.slugs['studio-description']).toEqual(['openai/gpt-4o-mini'])
    expect(s.slugs.voice).toEqual(['openai/gpt-transcribe', 'openai/gpt-4o-mini-transcribe'])
    expect(s.defaultOrder).toEqual(['openai', 'anthropic', 'openrouter'])
  })

  test('chave vazia no painel conta como ausente; ordem inválida falha no boot', () => {
    expect(loadEnv({ ...base, OPENAI_API_KEY: '  ' }).OPENAI_API_KEY).toBeUndefined()
    expect(loadEnv({ ...base, ANTHROPIC_API_KEY: 'Pendente' }).ANTHROPIC_API_KEY).toBeUndefined()
    expect(() => loadEnv({ ...base, AI_DEFAULT_ORDER: 'openai,openai' })).toThrow(
      'lista de fornecedores',
    )
    expect(() => loadEnv({ ...base, AI_MODEL_ZAPPY: 'gpt-4.1' })).toThrow('slug do OpenRouter')
  })

  test('AI_MODEL_PRICES inválido derruba o boot (não cobra errado em silêncio)', () => {
    expect(parsePriceOverrides('{"openai:gpt-x":{"input":1,"output":2}}')).toEqual({
      'openai:gpt-x': { input: 1, output: 2 },
    })
    expect(() => parsePriceOverrides('{"x":1}')).toThrow()
    expect(() => parsePriceOverrides('não é json')).toThrow()
  })
})

describe('custo e mês do contador', () => {
  test('custo sempre arredondado para cima em micro-dólares', () => {
    expect(costMicroUsd({ input: 0.15, output: 0.6 }, 1, 1)).toBe(1)
    expect(costMicroUsd({ input: 2, output: 8 }, 1000, 500)).toBe(6000)
  })

  test('mês começa no dia de renovação, à meia-noite de São Paulo', () => {
    // 04/12/2026 23h30 em São Paulo = 05/12 02h30 UTC: ainda é o mês que começou em 01/12.
    const p = creditPeriod(new Date('2026-12-05T02:30:00Z'), 1)
    expect(p.start.toISOString()).toBe('2026-12-01T03:00:00.000Z')
    expect(p.end.toISOString()).toBe('2027-01-01T03:00:00.000Z')
    const r = creditPeriod(new Date('2026-12-05T12:00:00Z'), 10)
    expect(r.start.toISOString()).toBe('2026-11-10T03:00:00.000Z')
    expect(r.end.toISOString()).toBe('2026-12-10T03:00:00.000Z')
    const jan = creditPeriod(new Date('2027-01-03T12:00:00Z'), 5)
    expect(jan.start.toISOString()).toBe('2026-12-05T03:00:00.000Z')
  })
})
