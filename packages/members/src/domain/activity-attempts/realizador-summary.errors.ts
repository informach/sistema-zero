import { DomainError } from '@sistemazero/core/errors'

/** Muitos links vivos para o mesmo resumo (teto `ASSESSMENT_SHARE_LINKS_MAX`). */
export class AssessmentShareLinksLimitError extends DomainError {
  readonly code = 'SHARE_LINKS_LIMIT'
  constructor() {
    super('Você já tem links demais para este resumo. Desfaça um antes de gerar outro.')
  }
}

/** O resumo do Realizador não existe para quem pediu (não é dele, não acabou ou não é do Realizador). */
export class RealizadorSummaryNotFoundError extends DomainError {
  readonly code = 'ASSESSMENT_SUMMARY_NOT_FOUND'
  constructor() {
    super('Não encontramos este resumo.')
  }
}

/**
 * O link público não vale: token desconhecido, vencido, desfeito ou de um perfil que saiu. A
 * resposta é a mesma nos quatro casos (não diz qual).
 */
export class AssessmentShareNotFoundError extends DomainError {
  readonly code = 'ASSESSMENT_SHARE_NOT_FOUND'
  constructor() {
    super('Este link não está mais disponível.')
  }
}

/** A pessoa ainda não fez a sondagem. */
export class RealizadorPlacementNotFoundError extends DomainError {
  readonly code = 'REALIZADOR_PLACEMENT_NOT_FOUND'
  constructor() {
    super('A sondagem ainda não foi feita.')
  }
}
