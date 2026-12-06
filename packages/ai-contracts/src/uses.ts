import { z } from 'zod'

/**
 * Cada lugar da plataforma que usa IA. A fila de fornecedores, o modelo e o contador são
 * guardados por uso: trocar o modelo do Zappy não mexe no do helpdesk.
 */
export const AI_USES = [
  'zappy',
  'studio-builder',
  'studio-description',
  'pensa',
  'voice',
  'helpdesk',
  'marketing',
] as const
export type AiUse = (typeof AI_USES)[number]
export const aiUseSchema = z.enum(AI_USES)

/** Nome de cada uso na tela do Admin. */
export const AI_USE_LABELS: Record<AiUse, string> = {
  zappy: 'Zappy do Estúdio',
  'studio-builder': 'Montador do Estúdio',
  'studio-description': 'Descrição do projeto no Mural',
  pensa: 'Pensa',
  voice: 'Voz (fala para texto)',
  helpdesk: 'Helpdesk',
  marketing: 'Marketing',
}

/** Usos que descontam dos créditos das famílias: só entra modelo com preço conhecido. */
export const AI_BILLED_USES: ReadonlySet<AiUse> = new Set(['zappy', 'studio-builder'])

/** Usos de transcrição de áudio (os demais são de texto). */
export const AI_AUDIO_USES: ReadonlySet<AiUse> = new Set(['voice'])

export const AI_PROVIDERS = ['openai', 'anthropic', 'openrouter'] as const
export type AiProvider = (typeof AI_PROVIDERS)[number]
export const aiProviderSchema = z.enum(AI_PROVIDERS)

export const AI_PROVIDER_LABELS: Record<AiProvider, string> = {
  openai: 'OpenAI',
  anthropic: 'Claude (Anthropic)',
  openrouter: 'OpenRouter',
}

/** Um elo da fila: o fornecedor e o modelo com o nome que ESSE fornecedor usa. */
export const aiLinkSchema = z.object({
  provider: aiProviderSchema,
  model: z
    .string()
    .trim()
    .min(1)
    .max(160)
    .regex(/^[a-zA-Z0-9_.:/~-]+$/, 'nome de modelo inválido'),
})
export type AiLink = z.infer<typeof aiLinkSchema>

/** `openai:gpt-4.1` — rótulo estável de um elo (logs, avaliação do piloto do helpdesk). */
export function linkLabel(link: AiLink): string {
  return `${link.provider}:${link.model}`
}
