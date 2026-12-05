import { timingSafeEqual } from 'node:crypto'
import { ForbiddenError, UnauthorizedError } from '@sistemazero/core/http'

type Headers = Record<string, string | undefined>

/** Consumidores que podem pedir IA (o gateway confere a assinatura HMAC de cada um). */
export const AI_CONSUMERS = new Set(['helpdesk', 'marketing', 'member-shell'])

const STAFF_ROLES = new Set(['superadmin', 'admin', 'staff'])
const ADMIN_ROLES = new Set(['superadmin', 'admin'])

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

/** Equipe ativa (leitura da página IA do Admin). */
export function requireStaff(headers: Headers, enabled: boolean): void {
  if (!enabled) return
  const role = headers['x-auth-user-role']
  if (!role) throw new UnauthorizedError('Autenticação necessária')
  if (headers['x-auth-user-status'] !== 'active') throw new ForbiddenError('Conta inativa')
  if (!STAFF_ROLES.has(role)) throw new ForbiddenError('Permissão insuficiente')
}

/** Só admin muda fornecedor, ordem, modelo e teto. Devolve quem mudou (para o registro). */
export function requireAdmin(headers: Headers, enabled: boolean): string {
  const userId = headers['x-auth-user-id']?.trim()
  if (!enabled) return userId || 'dev'
  if (!userId) throw new UnauthorizedError('Autenticação necessária')
  if (headers['x-auth-user-status'] !== 'active') throw new ForbiddenError('Conta inativa')
  const role = headers['x-auth-user-role']
  if (!role || !ADMIN_ROLES.has(role))
    throw new ForbiddenError('Só admin muda a configuração da IA')
  return userId
}
