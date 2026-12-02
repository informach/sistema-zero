import { expect, test } from 'bun:test'
import { FINANCIAL_PURCHASE_GRANT_TIMEOUT_MS } from '@sistemazero/core/commerce'
import {
  FINANCIAL_NOTIFICATION_LEASE_MS,
  FINANCIAL_NOTIFICATION_WORK_TIMEOUT_MS,
} from '../../src/domain/entitlement/financial-source-notification'

test('scheduling covers original recovery and pre-Auth qualification in addition to the complete paid receiver budget', () => {
  // Both private RPCs are bounded at twelve seconds. The existing receiver budget
  // already includes Auth, post-Auth source observation and the original financial lease.
  expect(FINANCIAL_NOTIFICATION_WORK_TIMEOUT_MS).toBeGreaterThanOrEqual(
    2 * 12_000 + FINANCIAL_PURCHASE_GRANT_TIMEOUT_MS,
  )
  expect(FINANCIAL_NOTIFICATION_LEASE_MS).toBeGreaterThanOrEqual(
    FINANCIAL_NOTIFICATION_WORK_TIMEOUT_MS + 2 * 5000,
  )
})
