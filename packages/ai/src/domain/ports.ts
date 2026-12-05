import type {
  AiFailureReason,
  AiMessage,
  AiOutput,
  AiPriceCaps,
  AiProvider,
  AiSettings,
  AiUse,
} from '@sistemazero/ai-contracts'
import type { CurrentAiAdminAuthority } from './current-admin-authority'

// ── Fornecedores ─────────────────────────────────────────────────────────────

export interface ProviderTextCall {
  provider: AiProvider
  model: string
  apiKey: string
  messages: AiMessage[]
  output: AiOutput
  maxOutputTokens: number
  temperature?: number
  /** Só no OpenRouter: vira `provider.max_price` (o próprio OpenRouter recusa rota mais cara). */
  priceCaps?: AiPriceCaps
  signal: AbortSignal
}

export type ProviderTextOutcome =
  | {
      kind: 'ok'
      text: string
      inputTokens: number | null
      outputTokens: number | null
      /** Custo informado pelo fornecedor (só o OpenRouter informa). */
      reportedCostUsd: number | null
      generationId: string | null
    }
  | ProviderFailure

export interface ProviderFailure {
  kind: 'error'
  reason: AiFailureReason
  /** `uncertain` = pode ter cobrado (tempo esgotado depois de enviar, resposta ilegível). */
  certainty: 'uncertain' | 'rejected'
  status?: number
}

export interface ProviderTranscribeCall {
  provider: AiProvider
  model: string
  apiKey: string
  audio: Uint8Array
  format: string
  language: string
  prompt?: string
  keywords?: string[]
  signal: AbortSignal
}

export type ProviderTranscribeOutcome =
  | {
      kind: 'ok'
      text: string
      durationSeconds: number | null
      /** Custo factual informado pelo fornecedor; ausente não significa zero. */
      reportedCostUsd?: number | null
    }
  | ProviderFailure

export type GenerationLookup =
  | {
      found: true
      generationId: string
      costUsd: number | null
      inputTokens: number | null
      outputTokens: number | null
    }
  | { found: false }

export interface ProviderGateway {
  generate(call: ProviderTextCall): Promise<ProviderTextOutcome>
  transcribe(call: ProviderTranscribeCall): Promise<ProviderTranscribeOutcome>
  /** Consulta de custo de uma geração do OpenRouter (conferência do Estúdio). */
  lookupGeneration(generationId: string, apiKey: string): Promise<GenerationLookup>
}

// ── Contador central ─────────────────────────────────────────────────────────

export type CallFunding = 'platform' | 'family'

export interface ReserveInput {
  use: AiUse
  consumer: string
  funding: CallFunding
  provider: AiProvider
  model: string
  estimateMicroUsd: number
  /** Teto do mês em micro-dólares (nulo = sem teto) e a janela do mês do fornecedor. */
  limitMicroUsd: number | null
  periodStart: Date
  periodEnd: Date
  expiresAt: Date
}

export type ReserveResult = { reserved: true; callId: string } | { reserved: false }

export interface SettleInput {
  callId: string
  status: 'confirmed' | 'uncertain' | 'rejected'
  actualMicroUsd: number | null
  estimated: boolean
  inputTokens: number | null
  outputTokens: number | null
  generationId: string | null
  reason: AiFailureReason | null
  durationMs: number
}

export interface ProviderPeriodTotals {
  confirmedMicroUsd: number
  uncertainMicroUsd: number
  reservedMicroUsd: number
  calls: number
  /** Chamadas do período que podem ter custado sem valor conhecido (contam como zero). */
  unknownCostCalls: number
}

export interface UseTotalsRow {
  use: string
  provider: string
  model: string
  calls: number
  failures: number
  spentMicroUsd: number
}

export interface ProviderPeriod {
  provider: AiProvider
  start: Date
  end: Date
}

export interface CallLedger {
  /** Reserva atômica: soma do mês + estimativa ≤ teto, sob trava por fornecedor. */
  reserve(input: ReserveInput): Promise<ReserveResult>
  settle(input: SettleInput): Promise<void>
  totals(
    provider: AiProvider,
    periodStart: Date,
    periodEnd: Date,
    authority?: CurrentAiAdminAuthority,
  ): Promise<ProviderPeriodTotals>
  byUse(
    periods: readonly ProviderPeriod[],
    authority?: CurrentAiAdminAuthority,
  ): Promise<UseTotalsRow[]>
}

// ── Pausas e configuração ────────────────────────────────────────────────────

export interface ProviderPause {
  provider: AiProvider
  until: Date
  reason: 'quota' | 'auth'
}

export interface PauseStore {
  active(now: Date, authority?: CurrentAiAdminAuthority): Promise<ProviderPause[]>
  pause(pause: ProviderPause): Promise<void>
}

export interface SettingsRecord {
  document: Partial<AiSettings>
  updatedAt: Date
  updatedBy: string | null
  version: number
}

export interface SettingsStore {
  read(authority?: CurrentAiAdminAuthority): Promise<SettingsRecord | null>
  write(
    document: AiSettings,
    updatedBy: string,
    expectedVersion: number,
    authority: CurrentAiAdminAuthority,
  ): Promise<SettingsRecord>
}
