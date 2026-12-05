import { DomainError } from '../shared/errors'

// Sistema Zero Escola, lote E6: as vagas, as licenças e o aluno no tablet da escola.

/** 400 `SCHOOL_ACCESS_INVALID`: o pedido do serviço das escolas fora da forma do fio. */
export class SchoolAccessInvalidError extends DomainError {
  readonly code = 'SCHOOL_ACCESS_INVALID'
  constructor(message = 'Confira o pedido das vagas da escola.') {
    super(message)
  }
}

/** 403 `SCHOOL_SEAT_REQUIRED`: o aluno não tem vaga vigente nesta escola para este conteúdo. */
export class SchoolSeatRequiredError extends DomainError {
  readonly code = 'SCHOOL_SEAT_REQUIRED'
  constructor(message = 'Esta aula ainda não está liberada para você na escola.') {
    super(message)
  }
}

/**
 * 409 `SCHOOL_LESSON_GATED`: a aula tem partes que pedem projeto, quiz ou entrega. No tablet da
 * escola, sem conta, essas partes ainda não guardam o que a criança fez.
 */
export class SchoolLessonGatedError extends DomainError {
  readonly code = 'SCHOOL_LESSON_GATED'
  constructor(message = 'Esta aula tem partes que ainda não abrem no tablet da escola.') {
    super(message)
  }
}

/**
 * Lote K: 404 `SCHOOL_ACTIVITY_NOT_FOUND`: o aluno do tablet não recebeu esta atividade da biblioteca
 * nesta escola (ou ela não está aberta). Não diz qual.
 */
export class SchoolActivityNotFoundError extends DomainError {
  readonly code = 'SCHOOL_ACTIVITY_NOT_FOUND'
  constructor(message = 'Não encontramos esta atividade para você no tablet da escola.') {
    super(message)
  }
}

/**
 * Lote K: 409 `SCHOOL_ACTIVITY_UNAVAILABLE`: a atividade da biblioteca não tem a versão para o aluno
 * fazer, ou o perfil já tem esta atividade aberta por outro caminho (em casa, pela família).
 */
export class SchoolActivityUnavailableError extends DomainError {
  readonly code = 'SCHOOL_ACTIVITY_UNAVAILABLE'
  constructor(message = 'Esta atividade não abre no tablet da escola agora.') {
    super(message)
  }
}

/** 503 `SCHOOL_ACCESS_UNAVAILABLE`: não deu para conferir a escola agora (nunca libera). */
export class SchoolAccessUnavailableError extends DomainError {
  readonly code = 'SCHOOL_ACCESS_UNAVAILABLE'
  constructor(message = 'Não deu para conferir a escola agora. Tente de novo daqui a pouco.') {
    super(message)
  }
}
