import {
  FamilyRenewalInspectionSchema,
  FamilyRenewalRetryReceiptSchema,
  FamilyRenewalReviewPageSchema,
  FamilyRenewalReviewQuerySchema,
  InspectFamilyRenewalSchema,
  RetryFamilyRenewalSchema,
} from '@sistemazero/core/commerce/family-renewal-review'
import type { z } from 'zod'
import type { FamilyOperationsAuthoritySource } from './family-operations-authority'
import { handleFamilyOperationsAction } from './family-operations-http'
import { FamilyOrderInventoryUnavailableError } from './ports'
import type { createFamilyRenewalReviewStore } from './renewal-review-store'

function checkedReply<T>(schema: z.ZodType<T>, raw: unknown): T {
  const parsed = schema.safeParse(raw)
  if (!parsed.success) throw new FamilyOrderInventoryUnavailableError('Conferência indisponível.')
  return parsed.data
}

export function handleRenewalReviewAction(
  request: Request,
  action: string,
  deps: Readonly<{
    internalToken: string
    authority: FamilyOperationsAuthoritySource
    reviews: ReturnType<typeof createFamilyRenewalReviewStore>
  }>,
) {
  return handleFamilyOperationsAction(request, action, {
    ...deps,
    operations: {
      'renewal-reviews': {
        action: 'renewal-reviews',
        prepare(raw) {
          const command = FamilyRenewalReviewQuerySchema.parse(raw)
          return {
            command,
            execute: async (authority) =>
              checkedReply(
                FamilyRenewalReviewPageSchema,
                await deps.reviews.list(command, authority),
              ),
          }
        },
      },
      'renewal-inspect': {
        action: 'renewal-inspect',
        prepare(raw) {
          const command = InspectFamilyRenewalSchema.parse(raw)
          return {
            command,
            execute: async (authority) =>
              checkedReply(
                FamilyRenewalInspectionSchema,
                await deps.reviews.inspect(command, authority),
              ),
          }
        },
      },
      'renewal-retry': {
        action: 'renewal-retry',
        prepare(raw) {
          const command = RetryFamilyRenewalSchema.parse(raw)
          return {
            command,
            execute: async (authority) =>
              checkedReply(
                FamilyRenewalRetryReceiptSchema,
                await deps.reviews.retry(command, authority),
              ),
          }
        },
      },
    },
  })
}
