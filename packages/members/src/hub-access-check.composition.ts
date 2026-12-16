import { HubAccessCheckService } from './application/access-check/hub-access-check.service'
import { familyCommerceAuthority } from './family-commerce-coverage.composition'
import { createCurrentLearningActorHttpGateway } from './infrastructure/gateways/current-learning-actor-http.gateway'
import { createProfileAgeBandsHttpGateway } from './infrastructure/gateways/profile-age-bands-http.gateway'
import type { Database } from './infrastructure/persistence/drizzle/db'
import { createHubAccessReader } from './infrastructure/persistence/drizzle/hub-access.reader'

export function createHubAccessCheck(input: {
  env: Readonly<{
    AUTH_BASE_URL?: string
    AUTH_INTERNAL_TOKEN?: string
    INTERNAL_API_TOKEN?: string
  }>
  clock: () => Date
  db: Database
}) {
  const { env, clock, db } = input
  return {
    httpDeps: {
      hubAccessCheck: {
        internalToken: env.INTERNAL_API_TOKEN,
        service: new HubAccessCheckService({
          actors: createCurrentLearningActorHttpGateway({
            baseUrl: env.AUTH_BASE_URL,
            internalToken: env.AUTH_INTERNAL_TOKEN,
            clock,
          }),
          reader: createHubAccessReader(db, clock),
          families: familyCommerceAuthority(input),
          ages: createProfileAgeBandsHttpGateway({
            baseUrl: env.AUTH_BASE_URL,
            internalToken: env.AUTH_INTERNAL_TOKEN,
            timeoutMs: 1500,
          }),
        }),
      },
    },
  }
}
