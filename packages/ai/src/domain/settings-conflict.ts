import { DomainError } from '@sistemazero/core/errors'

export class AiSettingsConflictError extends DomainError {
  readonly code = 'AI_SETTINGS_CONFLICT'
}
