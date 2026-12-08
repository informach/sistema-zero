import type {
  ActivityPublicationIssue,
  ActivityPublicationIssueCode,
} from '@sistemazero/core/activity-library'
import { DomainError } from '../shared/errors'

/**
 * Recusa da autoria com o código do contrato (Core `publication-readiness`). `issues` traz cada
 * falta com o caminho no conteúdo, para o Admin apontar o campo.
 */
export class ActivityPublicationRefusedError extends DomainError {
  constructor(
    readonly code: ActivityPublicationIssueCode,
    message: string,
    readonly issues: readonly ActivityPublicationIssue[] = [],
  ) {
    super(message)
  }
}

export class ActivityLibraryNotFoundError extends DomainError {
  readonly code = 'ACTIVITY_LIBRARY_NOT_FOUND'
  constructor(message = 'Não encontramos este item da biblioteca.') {
    super(message)
  }
}

/** Mesmo requestId com outro comando, slug já usado ou estado que não aceita a ação. */
export class ActivityLibraryConflictError extends DomainError {
  readonly code = 'ACTIVITY_LIBRARY_CONFLICT'
}

export class ActivityManifestError extends DomainError {
  constructor(
    readonly code:
      | 'ACTIVITY_MANIFEST_PREVIEW_STALE'
      | 'ACTIVITY_MANIFEST_CONFLICT'
      | 'ACTIVITY_MANIFEST_OPERATION_CONFLICT'
      | 'ACTIVITY_MANIFEST_NOT_PORTABLE',
    message: string,
    readonly issues: readonly Readonly<{
      path: readonly (string | number)[]
      message: string
    }>[] = [],
  ) {
    super(message)
  }
}

/** Não transforma fonte lenta ou indisponível em biblioteca inexistente. */
export class ActivityLibraryCommercialUnavailableError extends DomainError {
  readonly code = 'ACTIVITY_LIBRARY_COMMERCIAL_UNAVAILABLE'
  constructor() {
    super('Não conseguimos conferir as bibliotecas agora. Tente novamente.')
  }
}

/** A criança não tem esta atividade (biblioteca sem acesso, atividade fora do ar). */
export class ActivityAccessDeniedError extends DomainError {
  readonly code = 'ACTIVITY_ACCESS_DENIED'
  constructor(message = 'Esta atividade não está disponível para você.') {
    super(message)
  }
}
/** A decisão de acesso não pôde ser tomada agora: nunca vira liberado nem negado. */
export class ActivityAccessUnavailableError extends DomainError {
  readonly code = 'ACTIVITY_ACCESS_UNAVAILABLE'
  constructor(message = 'Não conseguimos conferir o acesso agora. Tente de novo.') {
    super(message)
  }
}
/** Revisão retirada por segurança: a leitura fixada também para. */
export class ActivityRevisionWithdrawnError extends DomainError {
  readonly code = 'ACTIVITY_REVISION_WITHDRAWN'
  constructor(message = 'Esta versão da atividade foi retirada.') {
    super(message)
  }
}

/** Status HTTP de cada código (lido pelo error-handler). */
export const ACTIVITY_LIBRARY_ERROR_STATUS: Record<string, number> = {
  ACTIVITY_LIBRARY_NOT_FOUND: 404,
  ACTIVITY_LIBRARY_CONFLICT: 409,
  ACTIVITY_MANIFEST_PREVIEW_STALE: 409,
  ACTIVITY_MANIFEST_CONFLICT: 409,
  ACTIVITY_MANIFEST_OPERATION_CONFLICT: 409,
  ACTIVITY_MANIFEST_NOT_PORTABLE: 422,
  ACTIVITY_LIBRARY_COMMERCIAL_UNAVAILABLE: 503,
  ACTIVITY_ACCESS_DENIED: 403,
  ACTIVITY_ACCESS_UNAVAILABLE: 503,
  ACTIVITY_REVISION_WITHDRAWN: 410,
  LEARNER_DOCUMENT_REQUIRED: 422,
  SOLUTION_REQUIRED: 422,
  GUIDE_REQUIRED: 422,
  CURRICULAR_REFERENCE_REQUIRED: 422,
  RULE_REF_UNRESOLVED: 422,
  SCHEMA_INVALID: 422,
  REVIEW_CRITERIA_MISMATCH: 422,
  BASELINE_ALREADY_SATISFIES: 422,
  AUTHORIAL_GAP_MISSING: 422,
  SOLUTION_NOT_MEETING: 422,
  QUALIFICATION_INCONCLUSIVE: 422,
  MATERIAL_UNVERIFIED: 422,
  ASSET_LICENSE_REQUIRED: 422,
  EDITORIAL_APPROVAL_MISSING: 422,
  SELF_REVIEW: 403,
  PREVIEW_STALE: 409,
  VERSION_CONFLICT: 409,
  LIBRARY_NOT_PUBLISHABLE: 409,
}
