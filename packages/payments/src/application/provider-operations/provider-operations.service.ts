import {
  type ProviderNotificationRecheck,
  ProviderNotificationRecheckSchema,
  type ProviderOperationsQuery,
  ProviderOperationsQuerySchema,
} from '@sistemazero/core/billing'
import { z } from 'zod'
import type { ProviderOperationsRepository } from '../../domain/ports/provider-operations.port'
import { ValidationError } from '../../domain/shared/errors'

export class ProviderOperationsService {
  constructor(private readonly repository: ProviderOperationsRepository) {}
  list(query: ProviderOperationsQuery) {
    const parsed = ProviderOperationsQuerySchema.safeParse(query)
    if (!parsed.success) throw new ValidationError('Consulta de conferências inválida.')
    return this.repository.list(parsed.data)
  }
  requestNotificationRecheck(
    input: ProviderNotificationRecheck & { receiptId: string; actorId: string },
  ) {
    const parsed = ProviderNotificationRecheckSchema.safeParse({
      expectedVersion: input.expectedVersion,
      requestId: input.requestId,
    })
    if (
      !parsed.success ||
      !z.uuid().safeParse(input.receiptId).success ||
      !/^[!-~]{1,128}$/.test(input.actorId)
    ) {
      throw new ValidationError('Pedido de conferência inválido.')
    }
    return this.repository.requestNotificationRecheck({
      ...parsed.data,
      receiptId: input.receiptId,
      actorId: input.actorId,
    })
  }
}
