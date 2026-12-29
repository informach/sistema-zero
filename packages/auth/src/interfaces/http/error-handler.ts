import * as Sentry from '@sentry/bun'
import { DomainError } from '@sistemazero/core/errors'
import {
  type ErrorEnvelope,
  envelope,
  ForbiddenError,
  PayloadTooLargeError,
  TooManyRequestsError,
  UnauthorizedError,
} from '@sistemazero/core/http'
import { type Logger, serializeError } from '@sistemazero/core/logging'

export type { ErrorEnvelope }

/** Mapeia o `code` de domínio para o status HTTP apropriado. */
const DOMAIN_STATUS: Record<string, number> = {
  FAMILY_COMMERCE_AUTHORITY_UNAVAILABLE: 503,
  GUARDED_PROFILE_DISCOVERY_UNAVAILABLE: 503,
  VALIDATION_ERROR: 400,
  EMAIL_ALREADY_IN_USE: 409,
  INVALID_CREDENTIALS: 401,
  USER_NOT_FOUND: 404,
  USER_NOT_ACTIVE: 403,
  PASSWORD_NOT_SET: 403,
  SCHOOL_STAFF_REQUIRED: 403,
  SCHOOL_SESSION_PROFILE: 403,
  INVALID_REFRESH_TOKEN: 401,
  INVALID_RESET_TOKEN: 401,
  RESET_TOKEN_EXPIRED: 401,
  INVALID_OTP: 401,
  VERSION_CONFLICT: 409,
  FAMILY_STATE_CONFLICT: 409,
  CONSENT_VERSION_CONFLICT: 409,
  CONSENT_POLICY_DRAFT_CONFLICT: 409,
  CONSENT_POLICY_PUBLICATION_CONFLICT: 409,
  CONSENT_POLICY_REVIEW_REQUIRED: 409,
  CONSENT_POLICY_NOT_FOUND: 404,
  ASSURANCE_POLICY_NOT_FOUND: 404,
  ASSURANCE_POLICY_CONFLICT: 409,
  ASSURANCE_POLICY_REVIEW_REQUIRED: 409,
  ASSURANCE_POLICY_INTEGRITY_ERROR: 503,
  AGE_ASSESSMENT_CONFLICT: 409,
  PROFILE_AGE_NOT_COVERED: 409,
  AGE_ASSESSMENT_SUBJECT_NOT_FOUND: 404,
  AGE_ASSESSMENT_UNAVAILABLE: 503,
  CONSENT_POLICY_UNAVAILABLE: 409,
  CONSENT_WITHDRAW_REQUIRED: 409,
  CONSENT_IDEMPOTENCY_CONFLICT: 409,
  CONSENT_SUPPORT_ALLOW_FORBIDDEN: 403,
  GUARDIAN_VERSION_CONFLICT: 409,
  GUARDIANSHIP_POLICY_NOT_FOUND: 404,
  GUARDIANSHIP_POLICY_CONFLICT: 409,
  GUARDIANSHIP_POLICY_REVIEW_REQUIRED: 409,
  GUARDIANSHIP_POLICY_INTEGRITY_ERROR: 503,
  ACCOUNT_REMOVAL_REQUIRED: 409,
  ACCOUNT_DELETION_IN_PROGRESS: 409,
  // Impersonação (admin "entra como" um usuário na community).
  IMPERSONATION_FORBIDDEN: 403,
  SUPPORT_CHILD_VIEW_NOT_ALLOWED: 403,
  TARGET_NOT_IMPERSONABLE: 409,
  INVALID_IMPERSONATION_TOKEN: 401,
  // Perfis (estilo Netflix).
  PROFILE_NOT_FOUND: 404,
  FAMILY_NOT_FOUND: 404,
  PROFILE_LIMIT_REACHED: 409,
  PROFILE_CREATION_CONFLICT: 409,
  PROFILE_DETAILS_VERSION_CONFLICT: 409,
  PROFILE_DETAILS_REQUEST_CONFLICT: 409,
  PROFILE_AGE_RESTRICTED: 400,
  // Guarda do agregado (a régua da aplicação já responde FORBIDDEN antes).
  VOICE_INPUT_SUPPORT_CANNOT_ENABLE: 403,
  STUDY_PIN_REQUIRED: 403,
  STUDY_PIN_INVALID: 403,
  STUDY_ACCESS_REQUIRED: 403,
  STUDY_AUTHORITY_UNAVAILABLE: 503,
  FAMILY_AUTHORITY_UNAVAILABLE: 503,
  STAFF_AUTHORITY_UNAVAILABLE: 503,
  TEAM_OPERATION_AUTHORITY_UNAVAILABLE: 503,
  OWN_REGULAR_SESSION_UNAVAILABLE: 503,
  OWN_PARENT_SESSION_UNAVAILABLE: 503,
  CONVERSATION_DELIVERY_LIFECYCLE_UNAVAILABLE: 503,
  LEARNING_EVENT_DELIVERY_LIFECYCLE_UNAVAILABLE: 503,
  PENSA_PARTICIPANT_FACTS_UNAVAILABLE: 503,
  GUARDIAN_SUBJECT_CONTEXT_UNAVAILABLE: 503,
  RANKING_COHORT_FACTS_UNAVAILABLE: 503,
  PARENT_REPORT_DELIVERY_UNAVAILABLE: 503,
  PROFILE_HELP_AFFILIATIONS_UNAVAILABLE: 503,
  ADULT_REMOVAL_PREFLIGHT_UNAVAILABLE: 503,
  ADULT_REMOVAL_CASE_CONFLICT: 409,
  ADULT_REMOVAL_CASE_REVIEW_REQUIRED: 409,
  ADULT_REMOVAL_CASE_NOT_FOUND: 404,
  ADULT_REMOVAL_CASE_UNAVAILABLE: 503,
  ADULT_REMOVAL_PAUSED: 409,
  ADULT_REMOVAL_SOLE_GUARDIAN: 409,
  ADULT_REMOVAL_PURPOSE_UNAVAILABLE: 503,
  LEARNER_REMOVAL_PRINCIPAL_REQUIRED: 403,
  LEARNER_REMOVAL_CONFLICT: 409,
  LEARNER_REMOVAL_SCHOOL_LINKED: 409,
  LEARNER_REMOVAL_PURPOSE_UNAVAILABLE: 503,
  ADULT_AUTH_DETACHMENT_UNAVAILABLE: 503,
  ADULT_AUTH_DETACHMENT_REVIEW_REQUIRED: 409,
  ADULT_REMOVAL_FINALIZATION_PENDING: 409,
  ADULT_REMOVAL_DESTINATION_REVIEW_REQUIRED: 409,
  STUDY_GRANT_CLOSED: 409,
  PARENT_REAUTH_REQUIRED: 403,
  // Confirmação de identidade fora da sessão regular própria (perfil, suporte, Kids, desktop).
  STEP_UP_SESSION_REQUIRED: 403,
  // Navegador preso a OUTRA família com acesso vivo (a interface explica "use outro navegador").
  DEVICE_OTHER_FAMILY: 409,
  KIDS_CONTEXT_FORBIDDEN: 403,
  KIDS_SESSION_INVALID: 401,
  // Vínculos com instituições (rotas internas, lote 10).
  INSTITUTION_LINK_NOT_FOUND: 404,
  // E5 (Sistema Zero Escola): o aluno da escola, o bilhete, o tablet e o crachá.
  SCHOOL_DEVICE_REQUIRED: 401,
  SCHOOL_DEVICE_CODE_INVALID: 403,
  SCHOOL_BADGE_INVALID: 403,
  SCHOOL_SESSION_INVALID: 401,
  SCHOOL_TICKET_INVALID: 403,
  SCHOOL_TICKET_LOCKED: 409,
  SCHOOL_TICKET_USED: 409,
  SCHOOL_LINK_CONFLICT: 409,
  SCHOOL_PROVISIONAL_HAS_WORK: 409,
  // Lote M: a junção do perfil da escola no da família.
  PROFILE_MERGE_NOT_ALLOWED: 409,
  PROFILE_MERGE_CONFLICT: 409,
  PROFILE_MERGE_NOT_FOUND: 404,
  PROFILE_MERGE_CONSENT_MISMATCH: 409,
  SCHOOL_LINK_PROFILE_UNAVAILABLE: 403,
  SCHOOL_ACCESS_UNAVAILABLE: 503,
  // Pertença adulta à família, apelido e saídas (proposta Família, 1.5).
  FAMILY_INVITATION_REFUSED: 409,
  FAMILY_INVITATION_UNAVAILABLE: 403,
  FAMILY_MEMBERSHIP_NOT_FOUND: 404,
  FAMILY_PRINCIPAL_EXIT: 409,
  ADULT_NICKNAME_REFUSED: 400,
  ADULT_PUBLIC_IDENTITY_CONFLICT: 409,
  // Convidados gratuitos do Multiplayer (5.4).
  SPONSORED_GUEST_LIMIT_REACHED: 409,
  SPONSORED_GUEST_NOT_FOUND: 404,
  GUEST_CODE_INVALID: 401,
  GUEST_SESSION_INVALID: 401,
}

/**
 * Traduz qualquer erro (domínio, borda, validação do Elysia, inesperado) em um
 * par status + corpo padronizado. Centraliza a política de erros num só lugar.
 */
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
  if (error instanceof TooManyRequestsError)
    return { status: 429, body: envelope('TOO_MANY_REQUESTS', error.message) }
  if (error instanceof PayloadTooLargeError)
    return { status: 413, body: envelope('PAYLOAD_TOO_LARGE', error.message) }

  if (error instanceof DomainError) {
    return { status: DOMAIN_STATUS[error.code] ?? 400, body: envelope(error.code, error.message) }
  }

  // Códigos internos do Elysia (validação de schema, parse, rota inexistente).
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

  // serializeError inclui o stack (aninhado) — sem ele, um 500 em produção vira
  // só uma mensagem solta, impossível de rastrear.
  input.logger.error('unhandled.error', { error: serializeError(error) })
  // Exceção inesperada (500) → Sentry com stack (o espelho pula 'unhandled.error').
  Sentry.captureException(error)
  return { status: 500, body: envelope('INTERNAL_ERROR', 'Erro interno') }
}
