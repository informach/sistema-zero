import 'server-only'
import {
  type AiClient,
  createAiClient,
  createGatewaySender,
} from '@sistemazero/ai-contracts/client'
import { getEnv } from '../lib/env'

let cached: { key: string; client: AiClient } | null = null

/**
 * Cliente do serviço de IA (@sistemazero/ai) pelo gateway, assinado como o consumidor
 * `member-shell`. É o ÚNICO caminho de IA do BFF (Zappy, montador, descrição, Pensa e voz):
 * chaves, fornecedor, modelo e teto ficam no serviço de IA e na página IA do Admin.
 * Sem `MEMBER_SHELL_HMAC_SECRET`, nulo (a IA fica indisponível, nada quebra).
 */
export function aiClient(): AiClient | null {
  const env = getEnv()
  const secret = env.MEMBER_SHELL_HMAC_SECRET
  if (!secret) return null
  const key = `${env.GATEWAY_URL}|${secret}`
  if (cached?.key !== key)
    cached = {
      key,
      client: createAiClient(
        createGatewaySender({
          gatewayUrl: env.GATEWAY_URL,
          consumerId: 'member-shell',
          hmacSecret: secret,
        }),
      ),
    }
  return cached.client
}

/** Rótulo da reserva de créditos do Estúdio por uso (o modelo real vem no settle). */
export const STUDIO_AI_RUN_MODEL = {
  zappy: 'ai:zappy',
  builder: 'ai:studio-builder',
  description: 'ai:studio-description',
} as const
