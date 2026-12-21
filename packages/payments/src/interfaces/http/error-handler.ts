import * as Sentry from '@sentry/bun'
import { DomainError } from '@sistemazero/core/errors'
import type { ErrorEnvelope } from '@sistemazero/core/http'
import {
  envelope,
  ForbiddenError,
  PayloadTooLargeError,
  TooManyRequestsError,
  UnauthorizedError,
} from '@sistemazero/core/http'
import type { Logger } from '@sistemazero/core/logging'
import { ValidationError as ElysiaValidationError } from 'elysia'
import { paymentWasNotCreated } from '../../application/payment-creation-outcome'
import { ParentReauthRequiredError } from '../../domain/family-billing/family-billing'
import { EfiGatewayError } from '../../infrastructure/gateways/efi/efi.errors'
import { ConcurrencyConflictError } from '../../infrastructure/persistence/drizzle/concurrency.error'

export type { ErrorEnvelope }

/** Mapeia o `code` de domínio para o status HTTP apropriado. */
const DOMAIN_STATUS: Record<string, number> = {
  VALIDATION_ERROR: 400,
  // Melhoria do admin, Lote 12: contas de teste.
  METRICS_EXCLUSION_CONFLICT: 409,
  METRICS_EXCLUSION_NOT_FOUND: 404,
  INVALID_STATE_TRANSITION: 409,
  PAYMENT_NOT_FOUND: 404,
  IDEMPOTENCY_CONFLICT: 409,
  IDEMPOTENCY_IN_FLIGHT: 409,
  UNSUPPORTED_PAYMENT_METHOD: 422,
  BOLETO_DATA_INCOMPLETE: 422,
  CARD_DATA_INCOMPLETE: 422,
  SUBSCRIPTION_NOT_FOUND: 404,
  SUBSCRIPTION_DATA_INCOMPLETE: 422,
  PAYMENT_NOT_REFUNDABLE: 409,
  REFUND_NOT_SUPPORTED: 422,
  REFUND_IN_PROGRESS: 409,
  CREDIT_SOURCE_BUSY: 409,
  CREDIT_IN_USE: 409,
  CREDIT_NOT_AVAILABLE: 422,
  CREDIT_RESERVATION_REFUSED: 422,
  CREDIT_APPLICATION_CONFLICT: 409,
  CREDIT_APPLICATION_NOT_FOUND: 404,
  COURSE_CREDIT_NOT_ELIGIBLE: 422,
  COURSE_CREDIT_SOURCE_BUSY: 409,
  COURSE_CREDIT_FAMILY_TAKEN: 409,
  COURSE_CREDIT_CONFLICT: 409,
  COURSE_CREDIT_NOT_FOUND: 404,
  COURSE_CREDIT_IN_USE: 409,
  COURSE_CREDIT_REFUND_ACK_REQUIRED: 409,
  PARTIAL_REFUND_CONFLICT: 409,
  PARTIAL_REFUND_NOT_SUPPORTED: 422,
  // Mudança do valor recorrente (proposta Família): outra em andamento / agora não dá.
  RECURRING_AMOUNT_CONFLICT: 409,
  RECURRING_REVIEW_AUTHORITY_UNAVAILABLE: 503,
  RECURRING_AMOUNT_UNAVAILABLE: 409,
  RECURRING_AMOUNT_LOOKUP_UNAVAILABLE: 503,
  // Ainda sem prova de que as cobranças não foram pagas: o funil repete, nunca libera às cegas.
  COURSE_CREDIT_RELEASE_PENDING: 503,
  SUBSCRIPTION_OPERATION_IN_PROGRESS: 409,
  SUBSCRIPTION_CANCELLATION_PENDING: 409,
  SUBSCRIPTION_PAUSE_UNAVAILABLE: 409,
  RECOVERY_CONFIGURATION_UNAVAILABLE: 409,
  // Cobrança da família (Mesa da família, lote 6).
  FAMILY_BILLING_SCOPE_REQUIRED: 403,
  FAMILY_BILLING_UNAVAILABLE: 503,
  FAMILY_SUBSCRIPTION_ACTION_TAKEN: 409,
  PARENT_REAUTH_REQUIRED: 403,
}

/**
 * Traduz qualquer erro (domínio, gateway, validação da borda, inesperado) em um
 * par status + corpo padronizado. Centraliza a política de erros num só lugar.
 */
export function buildErrorResponse(input: {
  code: string | number
  error: unknown
  logger: Logger
}): {
  status: number
  body: ErrorEnvelope & {
    error: ErrorEnvelope['error'] & { maxAgeSeconds?: number }
    paymentCreation?: 'not_started'
  }
} {
  const { error, code } = input

  if (error instanceof UnauthorizedError)
    return { status: 401, body: envelope('UNAUTHORIZED', error.message) }
  if (error instanceof ForbiddenError)
    return { status: 403, body: envelope('FORBIDDEN', error.message) }
  if (error instanceof TooManyRequestsError) {
    return { status: 429, body: envelope('TOO_MANY_REQUESTS', error.message) }
  }
  if (error instanceof PayloadTooLargeError) {
    return { status: 413, body: envelope('PAYLOAD_TOO_LARGE', error.message) }
  }

  // "Confirmar que é você": o Família lê o `maxAgeSeconds` junto do código (modelo do funil).
  if (error instanceof ParentReauthRequiredError)
    return {
      status: 403,
      body: {
        error: { code: error.code, message: error.message, maxAgeSeconds: error.maxAgeSeconds },
      },
    }

  if (error instanceof DomainError) {
    return {
      status: DOMAIN_STATUS[error.code] ?? 400,
      body: {
        ...envelope(error.code, error.message),
        ...(paymentWasNotCreated(error) ? { paymentCreation: 'not_started' as const } : {}),
      },
    }
  }

  if (error instanceof ConcurrencyConflictError)
    return {
      status: 409,
      body: envelope(
        'CONCURRENCY_CONFLICT',
        'Este registro mudou. Recarregue antes de tentar novamente.',
      ),
    }

  if (error instanceof EfiGatewayError) {
    input.logger.error('gateway.error', {
      message: error.message,
      providerCode: error.providerCode,
    })
    // Exceção (com stack) no Sentry — o espelho de logs PULA 'gateway.error'
    // de propósito (este capture é o evento canônico). No-op sem DSN.
    Sentry.captureException(error, (scope) => {
      scope.setFingerprint(['efi-gateway-error', error.providerCode ?? 'unknown'])
      return scope
    })
    return {
      status: 502,
      body: envelope('PROVIDER_ERROR', 'Falha ao comunicar com o provedor de pagamento'),
    }
  }

  // Códigos internos do Elysia (validação de schema, parse, rota inexistente).
  if (code === 'VALIDATION') {
    return {
      status: 400,
      body: {
        ...envelope(
          'VALIDATION_ERROR',
          error instanceof Error ? error.message : 'Requisição inválida',
        ),
        ...(error instanceof ElysiaValidationError && error.type !== 'response'
          ? { paymentCreation: 'not_started' as const }
          : {}),
      },
    }
  }
  if (code === 'PARSE')
    return {
      status: 400,
      body: {
        ...envelope('PARSE_ERROR', 'Corpo da requisição inválido'),
        paymentCreation: 'not_started',
      },
    }
  if (code === 'NOT_FOUND')
    return { status: 404, body: envelope('NOT_FOUND', 'Recurso não encontrado') }

  input.logger.error('unhandled.error', {
    message: error instanceof Error ? error.message : String(error),
  })
  // Exceção inesperada (500) → Sentry com stack (o espelho pula 'unhandled.error').
  Sentry.captureException(error)
  return { status: 500, body: envelope('INTERNAL_ERROR', 'Erro interno') }
}
