import {
  FAMILY_RENEWAL_CANCEL_PATH,
  FAMILY_RENEWAL_FACTS_PATH,
  FamilyRenewalExecutionResultSchema,
  FamilyRenewalFactsResponseSchema,
  sameFamilyRenewalTarget,
} from '@sistemazero/core/commerce/family-renewal'
import { createAuthorityWindow } from '@sistemazero/core/contracts'
import { z } from 'zod'
import type { GatewayClient } from '../../lib/gateway-client'
import { OrderDependencyUnavailableError } from './ports'
import type { FamilyRenewalDeps, FamilyRenewalPayments } from './renewal'

const unavailable = () =>
  new OrderDependencyUnavailableError('payments', 'Não foi possível conferir a renovação familiar.')
const Refusal = z.object({
  error: z.object({
    code: z.enum(['SUBSCRIPTION_NOT_FOUND', 'VALIDATION_ERROR', 'SUBSCRIPTION_PAUSE_UNAVAILABLE']),
  }),
})

export function gatewayFamilyRenewalPayments(
  gateway: GatewayClient,
  clock: () => Date = () => new Date(),
): FamilyRenewalPayments {
  return {
    async read(input, account) {
      account.assertCurrent()
      const ms = account.remainingMs()
      const result = await gateway.postSigned(FAMILY_RENEWAL_FACTS_PATH, input, undefined, {
        timeoutMs: ms,
        signal: AbortSignal.timeout(ms),
        redirect: 'error',
      })
      account.assertCurrent()
      const answer =
        result.status === 200 ? FamilyRenewalFactsResponseSchema.safeParse(result.body) : null
      if (
        !answer?.success ||
        answer.data.request.familyId !== input.familyId ||
        answer.data.request.targets.length !== input.targets.length ||
        answer.data.request.targets.some((target, index) => {
          const expected = input.targets[index]
          return !expected || !sameFamilyRenewalTarget(target, expected)
        })
      )
        throw unavailable()
      const window = createAuthorityWindow({ clock, parent: answer.data.window, unavailable })
      account.restrictBy({
        assertCurrent: () => {
          window.current()
        },
        remainingMs: window.remainingMs,
      })
      account.assertCurrent()
      return answer.data
    },
    async cancel(input, timeoutMs) {
      const result = await gateway.postSigned(
        FAMILY_RENEWAL_CANCEL_PATH,
        input,
        input.operationId,
        { timeoutMs, signal: AbortSignal.timeout(timeoutMs), redirect: 'error' },
      )
      if (result.status === 200) {
        const receipt = FamilyRenewalExecutionResultSchema.safeParse(result.body)
        if (
          !receipt.success ||
          receipt.data.operationId !== input.operationId ||
          !sameFamilyRenewalTarget(receipt.data.target, input.target)
        )
          throw unavailable()
        return 'completed'
      }
      const refused = Refusal.safeParse(result.body)
      if (
        refused.success &&
        ((result.status === 404 && refused.data.error.code === 'SUBSCRIPTION_NOT_FOUND') ||
          (result.status === 400 && refused.data.error.code === 'VALIDATION_ERROR') ||
          (result.status === 409 && refused.data.error.code === 'SUBSCRIPTION_PAUSE_UNAVAILABLE'))
      )
        return 'needs_review'
      // Route/rolling-deploy errors and unknown outcomes cannot prove a contract refusal.
      return 'pending'
    },
  }
}

export function gatewayFamilyRenewalSender(gateway: GatewayClient): FamilyRenewalDeps['send'] {
  return async (input, key, timeoutMs) => {
    const result = await gateway.postSigned('/messaging/send', input, key, {
      timeoutMs,
      signal: AbortSignal.timeout(timeoutMs),
      redirect: 'error',
    })
    return result.status >= 200 && result.status < 300
  }
}
