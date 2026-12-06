import { z } from 'zod'
import {
  AI_PROVIDERS,
  AI_USES,
  type AiProvider,
  type AiUse,
  aiProviderSchema,
  aiUseSchema,
} from './uses'

/** Teto mensal máximo aceito no Admin (proteção contra erro de digitação). */
export const AI_MONTHLY_LIMIT_MAX_USD = 100_000

const modelName = z
  .string()
  .trim()
  .min(1)
  .max(160)
  .regex(/^[a-zA-Z0-9_.:/~-]+$/, 'nome de modelo inválido')

export const aiProviderSettingsSchema = z.object({
  /** Desligado = nunca entra na fila (mesmo com chave). */
  enabled: z.boolean(),
  /** Teto de gasto do mês em USD; nulo = sem teto. */
  monthlyLimitUsd: z.number().nonnegative().max(AI_MONTHLY_LIMIT_MAX_USD).nullable(),
  /** Dia do mês em que o crédito do fornecedor renova (o mês do contador começa nele). */
  creditResetDay: z.number().int().min(1).max(28),
})
export type AiProviderSettings = z.infer<typeof aiProviderSettingsSchema>

export const aiUseSettingsSchema = z.object({
  /** Ordem própria deste uso; nulo = segue a ordem padrão. */
  order: z.array(aiProviderSchema).min(1).max(AI_PROVIDERS.length).nullable(),
  /**
   * Modelos de cada fornecedor neste uso, na ordem de tentativa (o segundo é a reserva dentro do
   * mesmo fornecedor). Nulo = o padrão das variáveis do serviço; lista vazia = não usar.
   */
  models: z.object({
    openai: z.array(modelName).max(2).nullable(),
    anthropic: z.array(modelName).max(2).nullable(),
    openrouter: z.array(modelName).max(2).nullable(),
  }),
})
export type AiUseSettings = z.infer<typeof aiUseSettingsSchema>

/** Preço de um modelo: USD por milhão de tokens; áudio em USD por minuto. */
export const aiModelPriceSchema = z.object({
  input: z.number().nonnegative().max(1000),
  output: z.number().nonnegative().max(1000),
  perMinute: z.number().nonnegative().max(100).optional(),
})
export type AiModelPrice = z.infer<typeof aiModelPriceSchema>

/** Chave da tabela de preços: `provedor:modelo` (ex.: `openai:gpt-4.1`). */
export const aiPriceKeySchema = z
  .string()
  .regex(/^(openai|anthropic|openrouter):[a-zA-Z0-9_.:/~-]{1,160}$/, 'chave de preço inválida')

const providersShape = Object.fromEntries(
  AI_PROVIDERS.map((p) => [p, aiProviderSettingsSchema]),
) as Record<AiProvider, typeof aiProviderSettingsSchema>
const usesShape = Object.fromEntries(AI_USES.map((u) => [u, aiUseSettingsSchema])) as Record<
  AiUse,
  typeof aiUseSettingsSchema
>

/**
 * Forma da configuração SEM as regras cruzadas. É a que aceita `.partial()` (o Zod 4 recusa
 * `.partial()` em objeto com refinamento): a leitura de um documento antigo usa esta.
 */
export const aiSettingsObjectSchema = z.object({
  providers: z.object(providersShape),
  defaultOrder: z.array(aiProviderSchema).min(1).max(AI_PROVIDERS.length),
  uses: z.object(usesShape),
  /** Preços que o Admin acrescentou ou corrigiu (vencem a tabela embutida). */
  prices: z.record(aiPriceKeySchema, aiModelPriceSchema),
})

export const aiSettingsSchema = aiSettingsObjectSchema.superRefine((value, ctx) => {
  const orders: Array<[string, AiProvider[] | null]> = [
    ['defaultOrder', value.defaultOrder],
    ...AI_USES.map((u): [string, AiProvider[] | null] => [`uses.${u}.order`, value.uses[u].order]),
  ]
  for (const [path, order] of orders) {
    if (order && new Set(order).size !== order.length)
      ctx.addIssue({ code: 'custom', message: 'fornecedor repetido na ordem', path: [path] })
  }
  if (Object.keys(value.prices).length > 300)
    ctx.addIssue({ code: 'custom', message: 'tabela de preços grande demais', path: ['prices'] })
})
export type AiSettings = z.infer<typeof aiSettingsSchema>

/** Optimistic CAS: an old form cannot overwrite a newer provider decision. */
export const aiSettingsUpdateRequestSchema = z.strictObject({
  settings: aiSettingsSchema,
  expectedVersion: z.number().int().nonnegative(),
})
export type AiSettingsUpdateRequest = z.infer<typeof aiSettingsUpdateRequestSchema>

/** Resposta de `GET /ai/admin/settings`. */
export interface AiSettingsView {
  /** 0: no persisted override; >=1: exact persisted revision. */
  version: number
  settings: AiSettings
  /** O que vale sem nada salvo (variáveis do serviço) — o botão "Restaurar padrão". */
  defaults: AiSettings
  /** Tabela de preços efetiva (embutida + ajustes), para a lista de modelos da tela. */
  prices: Record<string, AiModelPrice>
  /** Fila que vai valer em cada uso, já cortada pelo que está disponível agora. */
  chains: Record<AiUse, string[]>
  /** Modelos padrão (variáveis do serviço) de cada fornecedor em cada uso: o "Padrão" da tela. */
  envModels: Record<AiUse, Record<AiProvider, string[]>>
  keys: Record<AiProvider, boolean>
  updatedAt: string | null
  updatedBy: string | null
}

export const aiSettingsViewSchema = z.strictObject({
  version: z.number().int().nonnegative(),
  settings: aiSettingsSchema,
  defaults: aiSettingsSchema,
  prices: z.record(aiPriceKeySchema, aiModelPriceSchema),
  chains: z.record(aiUseSchema, z.array(z.string())),
  envModels: z.record(
    aiUseSchema,
    z.object({
      openai: z.array(modelName),
      anthropic: z.array(modelName),
      openrouter: z.array(modelName),
    }),
  ),
  keys: z.object({ openai: z.boolean(), anthropic: z.boolean(), openrouter: z.boolean() }),
  updatedAt: z.iso.datetime().nullable(),
  updatedBy: z.string().nullable(),
}) satisfies z.ZodType<AiSettingsView>

export interface AiProviderSpend {
  provider: AiProvider
  hasKey: boolean
  enabled: boolean
  /** Início e fim (exclusivo) do mês do contador deste fornecedor (ISO). */
  periodStart: string
  periodEnd: string
  confirmedUsd: number
  uncertainUsd: number
  reservedUsd: number
  limitUsd: number | null
  pausedUntil: string | null
  pauseReason: 'quota' | 'auth' | null
  calls: number
  /** Chamadas que podem ter custado sem valor conhecido; entram no gasto como zero. */
  unknownCostCalls: number
}

export interface AiUseSpend {
  use: AiUse
  provider: AiProvider
  model: string
  calls: number
  failures: number
  spentUsd: number
}

/** Resposta de `GET /ai/admin/spend`. */
export interface AiSpendView {
  providers: AiProviderSpend[]
  byUse: AiUseSpend[]
}

/** Resposta de `GET /ai/internal/status`. */
export interface AiStatusView {
  uses: Record<AiUse, { configured: boolean; chain: string[] }>
}

export const aiStatusViewSchema = z.object({
  uses: z.record(aiUseSchema, z.object({ configured: z.boolean(), chain: z.array(z.string()) })),
})
