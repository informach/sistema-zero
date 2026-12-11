import {
  FamilyOwnedRenewalPageSchema,
  FamilyOwnedRenewalQuerySchema,
  FamilyRenewalCancelRequestSchema,
  FamilyRenewalFamiliesPageSchema,
  FamilyRenewalFamiliesQuerySchema,
  FamilyRenewalPageRequestSchema,
  FamilyRenewalPageSchema,
  FamilyRenewalReceiptSchema,
  sameFamilyRenewalTarget,
} from '@sistemazero/core/commerce/family-renewal'
import type { SessionUser } from '@sistemazero/member-shell/lib/types'
import { familyAccountAction } from './family-subscribe'

type Action =
  | 'renewal-families'
  | 'renewal-contracts'
  | 'renewal-owned-contracts'
  | 'renewal-cancel'
export type FamilyRenewalRoutesDeps = {
  getSession(): Promise<SessionUser | null>
  run(
    action: Action,
    body: unknown,
    signal: AbortSignal,
  ): Promise<{ status: number; body: unknown }>
}
const UNAVAILABLE = 'Não conseguimos conferir a renovação agora. Tente novamente.'
export function createFamilyRenewalRoutes(deps: FamilyRenewalRoutesDeps) {
  return {
    owned: {
      POST: familyAccountAction(
        deps,
        FamilyOwnedRenewalQuerySchema,
        FamilyOwnedRenewalPageSchema,
        (body, request) => deps.run('renewal-owned-contracts', body, request.signal),
        UNAVAILABLE,
        { maxBodyBytes: 2048, matches: (input, page) => page.items.length <= input.limit },
      ),
    },
    families: {
      POST: familyAccountAction(
        deps,
        FamilyRenewalFamiliesQuerySchema,
        FamilyRenewalFamiliesPageSchema,
        (body, request) => deps.run('renewal-families', body, request.signal),
        UNAVAILABLE,
        {
          maxBodyBytes: 2048,
          matches: (input, page) =>
            page.families.length <= input.limit &&
            page.families.every((family) => !input.cursor || family.familyId > input.cursor) &&
            (page.nextCursor === null || page.nextCursor === page.families.at(-1)?.familyId),
        },
      ),
    },
    contracts: {
      POST: familyAccountAction(
        deps,
        FamilyRenewalPageRequestSchema,
        FamilyRenewalPageSchema,
        (body, request) => deps.run('renewal-contracts', body, request.signal),
        UNAVAILABLE,
        {
          maxBodyBytes: 2048,
          matches: (input, page) =>
            input.familyId === page.familyId && page.items.length <= input.limit,
        },
      ),
    },
    cancel: {
      POST: familyAccountAction(
        deps,
        FamilyRenewalCancelRequestSchema,
        FamilyRenewalReceiptSchema,
        (body, request) => deps.run('renewal-cancel', body, request.signal),
        'Não tivemos a resposta. Confira o pedido antes de tentar novamente.',
        {
          maxBodyBytes: 2048,
          matches: (input, receipt) =>
            input.familyId === receipt.familyId &&
            sameFamilyRenewalTarget(input.target, receipt.target) &&
            (input.reminderDays ?? null) === (receipt.reminderDays ?? null),
        },
      ),
    },
  }
}
