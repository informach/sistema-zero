import type { GrantEntitlementService } from './application/grant-entitlement/grant-entitlement.service'
import { PrepareFinancialPurchaseService } from './application/grant-entitlement/prepare-financial-purchase.service'
import { ReceiveFinancialPurchaseService } from './application/grant-entitlement/receive-financial-purchase.service'
import type { Env } from './infrastructure/config/env'
import { FinancialPurchaseAccountGateway } from './infrastructure/gateways/financial-purchase-account.gateway'
import { FinancialSourceRefreshGateway } from './infrastructure/gateways/financial-source-refresh.gateway'
import type { Database } from './infrastructure/persistence/drizzle/db'
import { DrizzleFinancialSourceUnitOfWork } from './infrastructure/persistence/drizzle/financial-source.transaction'

export type FinancialPurchaseConfig = Pick<
  Env,
  | 'AUTH_BASE_URL'
  | 'AUTH_INTERNAL_TOKEN'
  | 'AUTH_REQUEST_TIMEOUT_MS'
  | 'GATEWAY_URL'
  | 'MEMBERS_HMAC_SECRET'
  | 'INTERNAL_API_TOKEN'
>

/** Readers can boot during configuration skew, but cannot acknowledge paid financial deliveries. */
export function createFinancialPurchaseReceiver(input: {
  db: Database
  env: FinancialPurchaseConfig
  grants: GrantEntitlementService
  clock: () => Date
}) {
  const { env, db, clock, grants } = input
  if (
    !env.AUTH_BASE_URL ||
    !env.AUTH_INTERNAL_TOKEN ||
    !env.GATEWAY_URL ||
    !env.MEMBERS_HMAC_SECRET ||
    !env.INTERNAL_API_TOKEN
  )
    return undefined
  return new ReceiveFinancialPurchaseService({
    prepare: new PrepareFinancialPurchaseService({
      accounts: new FinancialPurchaseAccountGateway({
        baseUrl: env.AUTH_BASE_URL,
        internalToken: env.AUTH_INTERNAL_TOKEN,
        timeoutMs: Math.min(env.AUTH_REQUEST_TIMEOUT_MS, 5000),
      }),
      authority: new FinancialSourceRefreshGateway({
        gatewayUrl: env.GATEWAY_URL,
        hmacSecret: env.MEMBERS_HMAC_SECRET,
        clock,
      }),
      clock,
    }),
    grants,
    financial: new DrizzleFinancialSourceUnitOfWork(db, clock),
  })
}
