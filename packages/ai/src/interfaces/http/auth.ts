import { timingSafeEqual } from 'node:crypto'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'

type Headers = Record<string, string | undefined>

/** Consumidores que podem pedir IA (o gateway confere a assinatura HMAC de cada um). */
export const AI_CONSUMERS = new Set(['helpdesk', 'marketing', 'member-shell'])

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a)
  const bb = Buffer.from(b)
  return ab.length === bb.length && timingSafeEqual(ab, bb)
}

/** Defesa em profundidade: só o gateway conhece o token interno (injetado em toda rota). */
export function assertInternalCaller(provided: string | undefined, expected: string): void {
  if (!provided || !safeEqual(provided, expected))
    throw new UnauthorizedError('Chamada não autorizada (token interno ausente/inválido)')
}

/** Quem chamou pelo HMAC de consumidor (o gateway re-injeta `x-consumer-id` depois de conferir). */
export function resolveConsumer(headers: Headers): string {
  const consumer = headers['x-consumer-id']
  if (!consumer || !AI_CONSUMERS.has(consumer))
    throw new ForbiddenError('Consumidor de IA não autorizado')
  return consumer
}
