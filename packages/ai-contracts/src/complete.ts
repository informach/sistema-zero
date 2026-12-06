import { z } from 'zod'
import { aiLinkSchema, aiProviderSchema, aiUseSchema } from './uses'

/** Teto do corpo de um pedido de texto (prompt + histórico). */
export const AI_COMPLETE_MAX_BYTES = 512 * 1024

export const aiMessageSchema = z.strictObject({
  role: z.enum(['system', 'user', 'assistant']),
  content: z.string().max(AI_COMPLETE_MAX_BYTES),
})
export type AiMessage = z.infer<typeof aiMessageSchema>

/** Preço máximo aceito no pedido, em USD por MILHÃO de tokens (mesma unidade do OpenRouter). */
export const aiPriceCapsSchema = z.strictObject({
  prompt: z.number().nonnegative().max(1000),
  completion: z.number().nonnegative().max(1000),
  /** Preço por requisição aceito (o Estúdio manda 0: nenhum modelo cobrado por chamada). */
  request: z.number().nonnegative().max(1000).optional(),
})
export type AiPriceCaps = z.infer<typeof aiPriceCapsSchema>

export const aiOutputSchema = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('text') }),
  z.strictObject({
    type: z.literal('json'),
    name: z
      .string()
      .regex(/^[a-zA-Z0-9_-]{1,64}$/)
      .default('resposta'),
    /** JSON Schema da resposta (gerado do Zod pelo chamador com `z.toJSONSchema`). */
    schema: z.record(z.string(), z.unknown()),
  }),
])
export type AiOutput = z.infer<typeof aiOutputSchema>

/**
 * Chave própria do responsável (Estúdio, conta do OpenRouter ligada pelos pais). A chamada vai só
 * ao OpenRouter com essa chave, fora da fila e do teto da plataforma: quem paga é a família.
 */
export const aiCredentialSchema = z.strictObject({
  provider: z.literal('openrouter'),
  apiKey: z.string().min(20).max(512).regex(/^\S+$/),
})
export type AiCredential = z.infer<typeof aiCredentialSchema>

export const aiCompleteRequestSchema = z.strictObject({
  use: aiUseSchema,
  messages: z.array(aiMessageSchema).min(1).max(200),
  output: aiOutputSchema.default({ type: 'text' }),
  maxOutputTokens: z.number().int().positive().max(32_000),
  temperature: z.number().min(0).max(2).optional(),
  priceCaps: aiPriceCapsSchema.optional(),
  /**
   * Tempo esgotado DEPOIS de enviar ao fornecedor = talvez ele tenha cobrado. Ligado (padrão), a
   * fila segue para o próximo. O Estúdio desliga: não pode cobrar duas vezes a família.
   */
  fallbackOnUncertain: z.boolean().default(true),
  credential: aiCredentialSchema.optional(),
  /**
   * Usa SÓ este elo da fila do uso (sem reserva). A automação do helpdesk fixa o modelo que foi
   * avaliado: resposta de outro modelo nunca vai ao cliente. Elo fora da fila = não configurado.
   */
  pin: aiLinkSchema.optional(),
  /** Prazo total do pedido (todos os elos), em ms. */
  timeoutMs: z.number().int().min(1_000).max(180_000).default(60_000),
})
export type AiCompleteRequest = z.input<typeof aiCompleteRequestSchema>
export type AiCompleteRequestParsed = z.output<typeof aiCompleteRequestSchema>

/** Por que um elo não deu resposta. */
export const AI_FAILURE_REASONS = [
  'quota',
  'rate_limit',
  'unavailable',
  'auth',
  'timeout',
  'invalid_request',
  'ceiling',
  'paused',
  'disabled',
  'no_key',
  'no_price',
  'price_cap',
  'empty',
] as const
export const aiFailureReasonSchema = z.enum(AI_FAILURE_REASONS)
export type AiFailureReason = z.infer<typeof aiFailureReasonSchema>

/**
 * Certeza da cobrança de um elo:
 * - `confirmed`: o fornecedor respondeu e o custo é conhecido (ou zero, quando nada foi cobrado);
 * - `uncertain`: pode ter sido cobrado e não sabemos quanto (tempo esgotado depois de enviar,
 *   resposta sem uso informado);
 * - `rejected`: nada foi cobrado (erro antes de gerar, elo pulado).
 */
export const aiCertaintySchema = z.enum(['confirmed', 'uncertain', 'rejected'])
export type AiCertainty = z.infer<typeof aiCertaintySchema>

export const aiAttemptSchema = z.object({
  provider: aiProviderSchema,
  model: z.string(),
  outcome: z.enum(['completed', 'failed', 'skipped']),
  reason: aiFailureReasonSchema.nullable(),
  certainty: aiCertaintySchema,
  costUsd: z.number().nonnegative().nullable(),
  /** O custo veio da tabela de preços (não do fornecedor). */
  estimated: z.boolean(),
  inputTokens: z.number().int().nonnegative().nullable(),
  outputTokens: z.number().int().nonnegative().nullable(),
  /** Id da geração no OpenRouter (`gen-…`), usado na conferência; nulo nos diretos. */
  generationId: z.string().nullable(),
  durationMs: z.number().int().nonnegative(),
})
export type AiAttempt = z.infer<typeof aiAttemptSchema>

export const aiCompleteSuccessSchema = z.object({
  ok: z.literal(true),
  text: z.string(),
  provider: aiProviderSchema,
  model: z.string(),
  generationId: z.string().nullable(),
  inputTokens: z.number().int().nonnegative().nullable(),
  outputTokens: z.number().int().nonnegative().nullable(),
  costUsd: z.number().nonnegative().nullable(),
  certainty: z.enum(['confirmed', 'uncertain']),
  attempts: z.array(aiAttemptSchema),
})

export const AI_ERROR_KINDS = ['not_configured', 'unavailable', 'invalid_request'] as const
export const aiErrorKindSchema = z.enum(AI_ERROR_KINDS)
export type AiErrorKind = z.infer<typeof aiErrorKindSchema>

export const aiCompleteFailureSchema = z.object({
  ok: z.literal(false),
  kind: aiErrorKindSchema,
  message: z.string(),
  /** `uncertain` se algum elo pode ter cobrado; senão `rejected`. */
  certainty: z.enum(['uncertain', 'rejected']),
  attempts: z.array(aiAttemptSchema),
})

export const aiCompleteResultSchema = z.discriminatedUnion('ok', [
  aiCompleteSuccessSchema,
  aiCompleteFailureSchema,
])
export type AiCompleteSuccess = z.infer<typeof aiCompleteSuccessSchema>
export type AiCompleteFailure = z.infer<typeof aiCompleteFailureSchema>
export type AiCompleteResult = z.infer<typeof aiCompleteResultSchema>
