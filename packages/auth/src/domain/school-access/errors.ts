import { DomainError } from '@sistemazero/core/errors'

// E5 (Sistema Zero Escola): os erros do acesso da escola. As frases vão para a tela do tablet, do
// app Escola e do Família; nunca dizem de quem é o código, o crachá ou o bilhete.

/** O tablet não está preparado (token do aparelho ausente, desligado ou vencido). */
export class SchoolDeviceRequiredError extends DomainError {
  readonly code = 'SCHOOL_DEVICE_REQUIRED'
  constructor() {
    super('Este tablet não está preparado. Peça à escola um código para preparar o tablet.')
  }
}

/** Código de preparar o tablet errado, usado ou vencido. */
export class SchoolDeviceCodeInvalidError extends DomainError {
  readonly code = 'SCHOOL_DEVICE_CODE_INVALID'
  constructor() {
    super('Este código não vale mais. Peça um código novo à escola.')
  }
}

/** Crachá errado, trocado, vencido ou de outra escola: a mesma frase para todos. */
export class SchoolBadgeInvalidError extends DomainError {
  readonly code = 'SCHOOL_BADGE_INVALID'
  constructor() {
    super('Não encontramos este crachá neste tablet. Confira o código ou chame a professora.')
  }
}

/** A sessão do crachá acabou (saiu, parado 10 minutos, outro aluno entrou, tablet desligado). */
export class SchoolSessionInvalidError extends DomainError {
  readonly code = 'SCHOOL_SESSION_INVALID'
  constructor() {
    super('Entre de novo com o seu crachá.')
  }
}

/** Código do bilhete ou nascimento que não conferem (ou bilhete trocado, vencido). */
export class SchoolTicketInvalidError extends DomainError {
  readonly code = 'SCHOOL_TICKET_INVALID'
  constructor() {
    super('O código e a data de nascimento não conferem. Confira o bilhete.')
  }
}

/** O bilhete travou depois de muitas datas de nascimento erradas. */
export class SchoolTicketLockedError extends DomainError {
  readonly code = 'SCHOOL_TICKET_LOCKED'
  constructor() {
    super(
      'Este bilhete foi travado depois de muitas tentativas. Peça um novo bilhete à secretaria da escola.',
    )
  }
}

/** O bilhete já foi usado por outro adulto. */
export class SchoolTicketUsedError extends DomainError {
  readonly code = 'SCHOOL_TICKET_USED'
  constructor() {
    super('Este bilhete já foi usado. Fale com a secretaria da escola.')
  }
}

/** O perfil escolhido pela família já representa outro aluno nesta escola. */
export class SchoolLinkConflictError extends DomainError {
  readonly code = 'SCHOOL_LINK_CONFLICT'
  constructor() {
    super('Este perfil já está nesta escola com outro bilhete. Escolha outro perfil.')
  }
}

/**
 * Revisão final: o perfil que a escola criou já tem trabalho da escola (rascunhos, progresso,
 * conclusões, jogos no mural ou atividades da biblioteca). Ligar o perfil da família deixaria esse
 * trabalho preso ao perfil arquivado, então a família usa o perfil da escola. Juntar os dois perfis
 * fica para depois do corte global da fonte das criações (README da Escola, "Revisão final").
 */
export class SchoolProvisionalHasWorkError extends DomainError {
  readonly code = 'SCHOOL_PROVISIONAL_HAS_WORK'
  constructor() {
    super(
      'O perfil da escola já tem atividades feitas na escola. Para não perder nada, use o perfil da escola.',
    )
  }
}

/** O perfil escolhido pela família não pode ser usado (de outra família, arquivado, da escola). */
export class SchoolLinkProfileUnavailableError extends DomainError {
  readonly code = 'SCHOOL_LINK_PROFILE_UNAVAILABLE'
  constructor() {
    super('Não foi possível usar este perfil. Escolha outro perfil da sua família.')
  }
}

/** A conferência do adulto venceu durante o resgate: o pedido pode ser repetido. */
export class SchoolAccessUnavailableError extends DomainError {
  readonly code = 'SCHOOL_ACCESS_UNAVAILABLE'
  constructor() {
    super('Não foi possível conferir o acesso agora. Tente novamente.')
  }
}
