import { DomainError } from '../shared/errors'

export class KidsJourneyInitializingError extends DomainError {
  readonly code = 'KIDS_JOURNEY_INITIALIZING'
  constructor() {
    super('A jornada está sendo preparada. Tente novamente em instantes.')
  }
}

export class KidsJourneyUnavailableError extends DomainError {
  readonly code = 'KIDS_JOURNEY_UNAVAILABLE'
  constructor(cause?: unknown) {
    // Lote FK: também o perfil não admitido ou de outra conta (o código fica, os apps o tratam).
    super('Não conseguimos abrir este perfil agora. Tente de novo em instantes.')
    if (cause !== undefined) this.cause = cause
  }
}

/** Explicit retry by the author; no automatic transaction/background retry. */
export class KidsJourneyCatalogBusyError extends DomainError {
  readonly code = 'KIDS_JOURNEY_CATALOG_BUSY'
  constructor() {
    super('O catálogo está sendo atualizado. Aguarde a edição terminar e tente publicar novamente.')
  }
}

export class KidsJourneyConflictError extends DomainError {
  readonly code = 'KIDS_JOURNEY_CONFLICT'
  constructor() {
    super('A jornada mudou. Atualize a configuração e prepare a publicação novamente.')
  }
}

export class KidsJourneyPreparationMissingError extends DomainError {
  readonly code = 'KIDS_JOURNEY_PREPARATION_MISSING'
  constructor() {
    super('Esta preparação da jornada não está disponível.')
  }
}

/**
 * Revisão do C3: a admissão pela CONTA (`/members/internal/kids-journey/admission`) de um perfil que
 * tem a origem da escola (registro canônico institucional ou marcador `creation_profile_origins`).
 * Recusada antes de qualquer escrita: um Auth antigo numa implantação dividida gravaria a Jornada na
 * conta da família. O Auth trata como "use a rota institucional", nunca como sucesso.
 */
export class ProfileAdmissionInstitutionalOriginError extends DomainError {
  readonly code = 'PROFILE_ADMISSION_INSTITUTIONAL_ORIGIN'
  constructor() {
    super('Este perfil veio da escola e só é admitido pela origem da matrícula.')
  }
}
