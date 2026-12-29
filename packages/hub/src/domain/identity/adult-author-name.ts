import { DomainError } from '../shared/errors'

/** Nome público neutro de quem não tem apelido (ou teve o apelido moderado). */
export const NEUTRAL_AUTHOR_LABEL = 'Criador(a)'
/**
 * Assinatura da equipe sem apelido próprio. O apelido de família não pode imitá-la (régua
 * `reserved` do core), então só a publicação da equipe grava este rótulo.
 */
export const TEAM_AUTHOR_LABEL = 'Equipe Sistema Zero'

export class AdultNicknameRequiredError extends DomainError {
  readonly code = 'ADULT_NICKNAME_REQUIRED'
  constructor() {
    super('Escolha seu apelido em Minha família antes de publicar.')
  }
}
