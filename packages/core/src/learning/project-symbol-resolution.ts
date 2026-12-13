import { DomainError } from '../errors'

/** The model's role cannot yet be identified; this is not evidence of incorrect logic. */
export class ProjectSymbolResolutionError extends DomainError {
  readonly code = 'PROJECT_CHECK_SYMBOL_UNRESOLVED'
  constructor() {
    super(
      'Não consegui identificar com segurança os elementos deste projeto. Nenhum resultado foi guardado.',
    )
  }
}
