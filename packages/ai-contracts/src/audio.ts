import { z } from 'zod'
import { aiAttemptSchema, aiErrorKindSchema } from './complete'
import { aiProviderSchema } from './uses'

/** Teto do áudio em base64 (a rota de voz do BFF aceita até 2 MiB de áudio ≈ 2,8 MB em base64). */
export const AI_TRANSCRIBE_MAX_BASE64 = 3 * 1024 * 1024

export const AI_AUDIO_FORMATS = ['webm', 'ogg', 'mp3', 'mp4', 'm4a', 'wav'] as const

const BASE64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/
export const aiTranscribeRequestSchema = z.strictObject({
  audioBase64: z.string().min(1).max(AI_TRANSCRIBE_MAX_BASE64).regex(BASE64),
  format: z.enum(AI_AUDIO_FORMATS),
  language: z
    .string()
    .regex(/^[a-z]{2}$/)
    .default('pt'),
  /** Contexto curto (assunto da tela) que ajuda a acertar palavras. */
  prompt: z.string().max(2_000).optional(),
  /** Vocabulário que costuma aparecer (nomes de blocos, personagens); vai só ao 1º modelo da fila. */
  keywords: z.array(z.string().min(1).max(60)).max(100).optional(),
  /** Prompt dos modelos de reserva (sem `keywords`, o vocabulário vai no próprio texto). */
  fallbackPrompt: z.string().max(4_000).optional(),
  timeoutMs: z.number().int().min(1_000).max(60_000).default(30_000),
})
export type AiTranscribeRequest = z.input<typeof aiTranscribeRequestSchema>
export type AiTranscribeRequestParsed = z.output<typeof aiTranscribeRequestSchema>

export const aiTranscribeResultSchema = z.discriminatedUnion('ok', [
  z.object({
    ok: z.literal(true),
    text: z.string(),
    provider: aiProviderSchema,
    model: z.string(),
    costUsd: z.number().nonnegative().nullable(),
    attempts: z.array(aiAttemptSchema),
  }),
  z.object({
    ok: z.literal(false),
    kind: aiErrorKindSchema,
    message: z.string(),
    attempts: z.array(aiAttemptSchema),
  }),
])
export type AiTranscribeResult = z.infer<typeof aiTranscribeResultSchema>

/** Consulta de uma geração do OpenRouter (conferência de custo do Estúdio). */
export const aiGenerationLookupRequestSchema = z.strictObject({
  generationId: z.string().regex(/^gen-[0-9A-Za-z-]{1,124}$/),
  /** Chave do responsável, quando a chamada original foi com ela. */
  apiKey: z.string().min(20).max(512).regex(/^\S+$/).optional(),
})
export type AiGenerationLookupRequest = z.infer<typeof aiGenerationLookupRequestSchema>

export const aiGenerationLookupResultSchema = z.discriminatedUnion('found', [
  z.object({
    found: z.literal(true),
    generationId: z.string(),
    costUsd: z.number().nonnegative().nullable(),
    inputTokens: z.number().int().nonnegative().nullable(),
    outputTokens: z.number().int().nonnegative().nullable(),
  }),
  z.object({ found: z.literal(false) }),
])
export type AiGenerationLookupResult = z.infer<typeof aiGenerationLookupResultSchema>
