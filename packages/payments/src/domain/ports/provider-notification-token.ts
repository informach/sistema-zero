import { ValidationError } from '../shared/errors'

export function validateProviderNotificationToken(token: string): void {
  if (typeof token !== 'string' || !/^[a-zA-Z0-9_-]{1,256}$/.test(token)) {
    throw new ValidationError('Token de notificação inválido')
  }
}
