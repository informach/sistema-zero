import type { ProviderNotificationQueue } from '../../domain/ports/provider-notification-queue.port'
import { validateProviderNotificationToken } from '../../domain/ports/provider-notification-token'
import { validateProviderPixBatch } from '../../domain/ports/provider-pix-receipt'
import { DomainError } from '../../domain/shared/errors'

export class ProviderNotificationReceiptUnavailableError extends DomainError {
  readonly code = 'PROVIDER_NOTIFICATION_RECEIPT_UNAVAILABLE'
  constructor() {
    super('Não foi possível guardar a notificação. Tente novamente.')
  }
}

/** Resolve only after the database commit. The provider GET belongs exclusively to the worker. */
export class ReceiveProviderNotificationService {
  constructor(private readonly queue: Pick<ProviderNotificationQueue, 'enqueue' | 'enqueuePix'>) {}

  async execute(input: { token: string }): Promise<void> {
    validateProviderNotificationToken(input.token)
    try {
      await this.queue.enqueue(input.token)
    } catch {
      // SQL errors can contain parameters. Do not pass the receipt token to HTTP logs/Sentry.
      throw new ProviderNotificationReceiptUnavailableError()
    }
  }

  async executePix(input: { txids: readonly string[] }): Promise<void> {
    validateProviderPixBatch(input.txids)
    try {
      await this.queue.enqueuePix(input.txids)
    } catch {
      throw new ProviderNotificationReceiptUnavailableError()
    }
  }
}
