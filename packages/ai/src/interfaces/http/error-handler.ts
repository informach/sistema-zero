import * as Sentry from '@sentry/bun'
import { DomainError } from '@sistemazero/core/errors'
import {
  type ErrorEnvelope,
  envelope,
  ForbiddenError,
  PayloadTooLargeError,
  UnauthorizedError,
} from '@sistemazero/core/http'
import type { Logger } from '@sistemazero/core/logging'

const DOMAIN_STATUS: Record<string, number> = {
  VALIDATION_ERROR: 400,
  AI_SETTINGS_INVALID: 400,
  AI_SETTINGS_CONFLICT: 409,
  AI_ADMIN_AUTHORITY_UNAVAILABLE: 503,
}

/** Traduz qualquer erro num par status + corpo padronizado (nunca ecoa conteúdo do pedido). */
export function buildErrorResponse(input: {
  code: string | number
  error: unknown
  logger: Logger
}): { status: number; body: ErrorEnvelope } {
  const { error, code } = input
  if (error instanceof UnauthorizedError)
    return { status: 401, body: envelope('UNAUTHORIZED', error.message) }
  if (error instanceof ForbiddenError)
    return { status: 403, body: envelope('FORBIDDEN', error.message) }
  if (error instanceof PayloadTooLargeError)
    return { status: 413, body: envelope('PAYLOAD_TOO_LARGE', error.message) }
  if (error instanceof DomainError)
    return { status: DOMAIN_STATUS[error.code] ?? 400, body: envelope(error.code, error.message) }
  if (code === 'VALIDATION' || code === 'PARSE')
    return { status: 400, body: envelope('VALIDATION_ERROR', 'Requisição inválida') }
  if (code === 'NOT_FOUND')
    return { status: 404, body: envelope('NOT_FOUND', 'Recurso não encontrado') }

  // Erros de driver podem conter SQL e prompt: só a classe da falha vai ao Sentry/log.
  const safeError = new Error('Falha inesperada no serviço de IA')
  safeError.name = error instanceof Error ? error.name : 'UnknownError'
  Sentry.captureException(safeError)
  input.logger.error('unhandled.error', { kind: safeError.name })
  return { status: 500, body: envelope('INTERNAL_ERROR', 'Erro interno') }
}
