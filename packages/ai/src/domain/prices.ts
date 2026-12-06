import {
  type AiModelPrice,
  type AiProvider,
  aiModelPriceSchema,
  aiPriceKeySchema,
} from '@sistemazero/ai-contracts'
import { z } from 'zod'

/**
 * Tabela embutida de preços públicos (USD por MILHÃO de tokens; áudio por minuto). Serve para
 * calcular o custo das chamadas diretas (a OpenAI e a Anthropic devolvem só tokens) e para o teto.
 * ⚠️ Preço muda: o Admin corrige ou acrescenta sem mexer no código (aba Preços).
 * No OpenRouter o custo real vem da própria resposta (`usage.cost`); aqui é só a estimativa.
 */
export const BUILTIN_PRICES: Readonly<Record<string, AiModelPrice>> = {
  'openai:gpt-4o-mini': { input: 0.15, output: 0.6 },
  'openai:gpt-4o': { input: 2.5, output: 10 },
  'openai:gpt-4.1': { input: 2, output: 8 },
  'openai:gpt-4.1-mini': { input: 0.4, output: 1.6 },
  'openai:gpt-4.1-nano': { input: 0.1, output: 0.4 },
  'openai:gpt-5': { input: 1.25, output: 10 },
  'openai:gpt-5-mini': { input: 0.25, output: 2 },
  'openai:gpt-5-nano': { input: 0.05, output: 0.4 },
  // gpt-transcribe: cobrado só por minuto (US$ 0,0045, tabela da OpenAI de 12/2026).
  'openai:gpt-transcribe': { input: 0, output: 0, perMinute: 0.0045 },
  'openai:gpt-4o-mini-transcribe': { input: 1.25, output: 5, perMinute: 0.003 },
  'openai:gpt-4o-transcribe': { input: 2.5, output: 10, perMinute: 0.006 },
  'anthropic:claude-haiku-4-5': { input: 1, output: 5 },
  'anthropic:claude-sonnet-4-5': { input: 3, output: 15 },
  'anthropic:claude-opus-4-5': { input: 5, output: 25 },
  'openrouter:openai/gpt-4o-mini': { input: 0.15, output: 0.6 },
  'openrouter:openai/gpt-4.1': { input: 2, output: 8 },
  'openrouter:openai/gpt-4.1-mini': { input: 0.4, output: 1.6 },
  'openrouter:openai/gpt-5': { input: 1.25, output: 10 },
  'openrouter:openai/gpt-5-mini': { input: 0.25, output: 2 },
  'openrouter:anthropic/claude-haiku-4.5': { input: 1, output: 5 },
  'openrouter:anthropic/claude-sonnet-4.5': { input: 3, output: 15 },
}

/** Lê o `AI_MODEL_PRICES` (JSON). Inválido → erro no boot, para não cobrar errado em silêncio. */
export function parsePriceOverrides(raw: string | undefined): Record<string, AiModelPrice> {
  if (!raw?.trim()) return {}
  let json: unknown
  try {
    json = JSON.parse(raw)
  } catch {
    throw new Error('AI_MODEL_PRICES não é um JSON válido')
  }
  const parsed = z.record(aiPriceKeySchema, aiModelPriceSchema).safeParse(json)
  if (!parsed.success)
    throw new Error('AI_MODEL_PRICES fora do formato { "provedor:modelo": {...} }')
  return parsed.data
}

export function priceKey(provider: AiProvider, model: string): string {
  return `${provider}:${model}`
}

/** Tokens estimados de um texto (≈ 3 bytes por token: estimativa conservadora para português). */
export function estimateTokens(bytes: number): number {
  return Math.ceil(bytes / 3)
}

/** Custo em micro-dólares, sempre arredondado para cima (nunca subcobra). */
export function costMicroUsd(
  price: AiModelPrice,
  inputTokens: number,
  outputTokens: number,
): number {
  assertMicroUsd(inputTokens)
  assertMicroUsd(outputTokens)
  const cost = Math.ceil(inputTokens * price.input + outputTokens * price.output)
  assertMicroUsd(cost)
  return cost
}

export function microToUsd(micro: number): number {
  return micro / 1_000_000
}

export function usdToMicro(usd: number): number {
  if (!Number.isFinite(usd) || usd < 0) throw new Error('Custo de IA inválido')
  const micro = Math.ceil(usd * 1_000_000)
  assertMicroUsd(micro)
  return micro
}

export function assertMicroUsd(value: number): void {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error('Valor monetário de IA inválido')
}
