import * as Sentry from '@sentry/bun'
import { DomainError } from '@sistemazero/core/errors'
import {
  type ErrorEnvelope,
  envelope,
  ForbiddenError,
  HUB_REPORT_HISTORY_PLANNED_PAUSE,
  PayloadTooLargeError,
  PLANNED_PAUSE_HEADER,
  TooManyRequestsError,
  UnauthorizedError,
} from '@sistemazero/core/http'
import { type Logger, serializeError } from '@sistemazero/core/logging'
import { LegacyReportHistoryHeldError } from '../../domain/moderation/legacy-report-history-held'

export type { ErrorEnvelope }

/** Mapeia o `code` de domínio para o status HTTP apropriado. */
const DOMAIN_STATUS: Record<string, number> = {
  COMMUNITY_AGREEMENT_REQUIRED: 409,
  COMMUNITY_AGREEMENT_CONFLICT: 409,
  FAMILY_SHOWCASE_CHANGED: 409,
  HUB_LEGACY_REPORT_HISTORY_HELD: 503,
  PROTECTED_REPORT_UNAVAILABLE: 503,
  HUB_ACTOR_IDENTITY_DENIED: 403,
  HUB_LEGACY_OPERATION_RETIRED: 409,
  HUB_ACTOR_IDENTITY_UNAVAILABLE: 503,
  HUB_SUBJECT_CLASSIFICATION_REQUIRED: 409,
  HUB_GENERAL_STORAGE_UNAVAILABLE: 503,
  HUB_INSTITUTION_AUTHORITY_UNAVAILABLE: 503,
  VALIDATION_ERROR: 400,
  ATTACHMENT_TOO_LARGE: 400,
  ATTACHMENT_TYPE_NOT_ALLOWED: 400,
  TOO_MANY_ATTACHMENTS: 400,
  EMOJI_NOT_ALLOWED: 400,
  ACCESS_DENIED: 403,
  ACCESS_UNAVAILABLE: 503,
  LEARNING_PUBLICATION_CLASSIFICATION_REQUIRED: 409,
  ADULT_REMOVAL_PURPOSE_UNAVAILABLE: 503,
  ADULT_REMOVAL_PEER_CONFLICT: 409,
  ADULT_REMOVAL_PEER_NOT_CONFIRMED: 409,
  LEARNER_REMOVAL_PURPOSE_UNAVAILABLE: 503,
  // Lote M: a junção do perfil da escola no da família.
  PROFILE_MERGE_CHANGED: 409,
  PROFILE_MERGE_PURPOSE_MISMATCH: 409,
  PROFILE_MERGE_PURPOSE_UNAVAILABLE: 503,
  PROFILE_MERGE_TOO_MANY_ITEMS: 409,
  LEARNER_REMOVAL_PEER_CONFLICT: 409,
  LEARNER_REMOVAL_NOT_CONFIRMED: 409,
  POSTING_NOT_ALLOWED: 403,
  USER_MUTED: 403,
  USER_BANNED: 403,
  SPACE_NOT_FOUND: 404,
  CHANNEL_NOT_FOUND: 404,
  THREAD_NOT_FOUND: 404,
  COMMENT_NOT_FOUND: 404,
  ATTACHMENT_NOT_FOUND: 404,
  REPORT_NOT_FOUND: 404,
  APPEAL_NOT_FOUND: 404,
  ADULT_NICKNAME_REQUIRED: 409,
  APPEAL_EXISTS: 409,
  APPEAL_NOT_ALLOWED: 409,
  INVALID_STATE_TRANSITION: 409,
  INVALID_MODERATION_STATE: 409,
  DUPLICATE_SLUG: 409,
  CONCURRENCY_CONFLICT: 409,
  MURAL_BAND_CHANGED: 409,
  // O mural de cada instituição (lote 17).
  WALL_CLOSED: 403,
  // P1-14: escolha do responsável sobre publicar criações nos espaços do Sistema Zero.
  SOCIAL_PUBLICATION_REFUSED: 403,
  PUBLICATION_CONSENT_UNAVAILABLE: 503,
  WALL_GRADE_MISSING: 403,
  NOT_WALL_STAFF: 403,
  KIDS_ONLY: 403,
  SHOWCASE_NOT_FOUND: 404,
  SHOWCASE_OTHER_WALL: 409,
  SHOWCASE_MOVE_NOT_ALLOWED: 409,
  INSTITUTION_WALL_MANAGED: 409,
  // C4: o mural da escola.
  SCHOOL_WALL_POST_NOT_FOUND: 404,
  SCHOOL_WALL_ALREADY_DECIDED: 409,
  SCHOOL_WALL_SOURCE_CHANGED: 409,
  SCHOOL_WALL_REQUEST_CONFLICT: 409,
}

/** Traduz qualquer erro num par status + corpo padronizado. */
export function buildErrorResponse(input: {
  code: string | number
  error: unknown
  logger: Logger
}): { status: number; body: ErrorEnvelope; headers?: Record<string, string> } {
  const { error, code } = input

  if (error instanceof UnauthorizedError)
    return { status: 401, body: envelope('UNAUTHORIZED', error.message) }
  if (error instanceof ForbiddenError)
    return { status: 403, body: envelope('FORBIDDEN', error.message) }
  if (error instanceof TooManyRequestsError)
    return { status: 429, body: envelope('TOO_MANY_REQUESTS', error.message) }
  if (error instanceof PayloadTooLargeError)
    return { status: 413, body: envelope('PAYLOAD_TOO_LARGE', error.message) }

  if (error instanceof LegacyReportHistoryHeldError)
    return {
      status: 503,
      body: envelope(error.code, error.message),
      headers: {
        [PLANNED_PAUSE_HEADER]: HUB_REPORT_HISTORY_PLANNED_PAUSE,
        'cache-control': 'private, no-store',
      },
    }

  if (error instanceof DomainError) {
    const status = DOMAIN_STATUS[error.code] ?? 400
    // Dependências e armazenamento podem falhar com um erro de domínio previsto.
    // Registra só a classificação pública; o erro pode conter dados privados.
    if (status >= 500) input.logger.warn('domain.unavailable', { code: error.code, status })
    return { status, body: envelope(error.code, error.message) }
  }

  if (code === 'VALIDATION') {
    return {
      status: 400,
      body: envelope(
        'VALIDATION_ERROR',
        error instanceof Error ? error.message : 'Requisição inválida',
      ),
    }
  }
  if (code === 'PARSE')
    return { status: 400, body: envelope('PARSE_ERROR', 'Corpo da requisição inválido') }
  if (code === 'NOT_FOUND')
    return { status: 404, body: envelope('NOT_FOUND', 'Recurso não encontrado') }

  // Erro inesperado: loga com stack + Sentry (o espelho de log pula 'unhandled.error').
  Sentry.captureException(error)
  input.logger.error('unhandled.error', { error: serializeError(error) })
  return { status: 500, body: envelope('INTERNAL_ERROR', 'Erro interno') }
}
