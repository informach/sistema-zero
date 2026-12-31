import type { AiCreditsView } from './credits'
import type { StudioAiFundingSource } from './studio-ai'

/** Server-to-server contracts. These commands are never accepted directly from a browser. */
export interface StudioAiActor {
  audience?: 'adult' | 'kids'
  accountId: string
  userId: string
  privileged: boolean
  studioGrant?: import('../studio/session-access').StudioGrant
}
export interface StudioAiRunRequest {
  runId: string
  projectId: string
  purpose: 'tutor' | 'builder'
  model: string
  /** UTF-8 bytes of the largest prompt/schema, including repair instructions. */
  inputBytes: number
  maxOutputTokens: number
  maxAttempts: number
}
export interface StudioAiPriceCaps {
  prompt: number
  completion: number
  request: 0
}
export type StudioAiDenial = 'day' | 'month' | 'cost-day' | 'cost-month' | 'busy' | 'connection'
export type StudioAiReservation =
  | { allowed: false; scope: StudioAiDenial; credits: AiCreditsView }
  | {
      allowed: true
      source: StudioAiFundingSource
      priceCaps: StudioAiPriceCaps
      credits: AiCreditsView
      expiresAt: string
    }
export interface StudioAiSettlement {
  attempt: number
  status: 'confirmed' | 'uncertain' | 'rejected'
  actualMicroUsd?: number
  generationId?: string
  promptTokens?: number
  completionTokens?: number
  /** Factual pair with model; both omitted only for historical/unattributed attempts. */
  provider?: StudioAiProvider
  /** Modelo com o nome usado por esse fornecedor (ex.: `gpt-4.1`, `openai/gpt-4.1`). */
  model?: string
}
/** Fornecedores que o serviço de IA usa (OpenAI e Anthropic diretos, OpenRouter). */
export const STUDIO_AI_PROVIDERS = ['openai', 'anthropic', 'openrouter'] as const
export type StudioAiProvider = (typeof STUDIO_AI_PROVIDERS)[number]
/** No inferred direct-provider generation or half-attributed model in a private settlement. */
export function studioAiProviderMetadataValid(
  value: Pick<StudioAiSettlement, 'provider' | 'model' | 'generationId'>,
): boolean {
  if (value.provider === undefined && value.model === undefined) return true
  return (
    value.provider !== undefined &&
    STUDIO_AI_PROVIDERS.includes(value.provider) &&
    typeof value.model === 'string' &&
    /^[a-zA-Z0-9_.:/~-]{1,160}$/.test(value.model) &&
    (value.generationId === undefined || value.provider === 'openrouter')
  )
}
export type StudioAiUsageAction =
  | { operation: 'reserve'; request: StudioAiRunRequest }
  | { operation: 'dispatch'; runId: string; attempt: number }
  | { operation: 'settle'; runId: string; settlement: StudioAiSettlement }
  | { operation: 'finish'; runId: string }

export interface StudioAiCostTotals {
  confirmedMicroUsd: number
  uncertainMicroUsd: number
  reservedMicroUsd: number
  calls: number
}
export interface StudioAiCostView {
  day: string
  month: string
  platform: { today: StudioAiCostTotals; month: StudioAiCostTotals }
  openrouter: { today: StudioAiCostTotals; month: StudioAiCostTotals }
}
export interface StudioAiCostGroup extends StudioAiCostTotals {
  source: StudioAiFundingSource
  model: string
  purpose: 'tutor' | 'builder'
  privileged: boolean
}
