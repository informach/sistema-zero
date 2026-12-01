import { DomainError } from '../shared/errors'

export class ProviderNotificationNotFoundError extends DomainError {
  readonly code = 'PROVIDER_NOTIFICATION_NOT_FOUND'
  constructor() {
    super('Notificação não encontrada.')
  }
}
