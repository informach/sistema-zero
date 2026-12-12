import { DomainError } from '../errors'

/** A bounded reader could not inspect all relevant source; this is never a failed objective. */
export class ProjectStructureAnalysisLimitError extends DomainError {
  readonly code = 'PROJECT_CHECK_ANALYSIS_LIMIT'
  constructor() {
    super(
      'Não consegui conferir todo o código deste projeto. Peça ajuda à equipe; nenhum resultado foi guardado.',
    )
  }
}
