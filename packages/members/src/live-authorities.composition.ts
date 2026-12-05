import { LiveParentAuthority } from './application/live/live-parent-authority'
import type { Env } from './infrastructure/config/env'
import { createCurrentLearningActorHttpGateway } from './infrastructure/gateways/current-learning-actor-http.gateway'
import { createGuardedProfileDiscoveryHttpGateway } from './infrastructure/gateways/guarded-profile-discovery-http.gateway'
import { createGuardianAuthorizationHttpGateway } from './infrastructure/gateways/guardian-authorization-http.gateway'
import { createOwnParentSessionHttpGateway } from './infrastructure/gateways/own-parent-session-http.gateway'
import { createOwnRegularSessionHttpGateway } from './infrastructure/gateways/own-regular-session-http.gateway'

export function createLiveAuthorities(env: Env, clock: () => Date) {
  const source = { baseUrl: env.AUTH_BASE_URL, internalToken: env.AUTH_INTERNAL_TOKEN, clock }
  return {
    currentActors: createCurrentLearningActorHttpGateway(source),
    parentAuthority: new LiveParentAuthority({
      clock,
      parent: createOwnParentSessionHttpGateway(source),
      regular: createOwnRegularSessionHttpGateway(source),
      guardian:
        env.AUTH_BASE_URL && env.AUTH_INTERNAL_TOKEN
          ? createGuardianAuthorizationHttpGateway({
              baseUrl: env.AUTH_BASE_URL,
              internalToken: env.AUTH_INTERNAL_TOKEN,
            })
          : {
              authorize: async () => {
                throw new Error('Current guardianship unavailable')
              },
            },
      discovery: createGuardedProfileDiscoveryHttpGateway({
        gatewayUrl: env.GATEWAY_URL,
        hmacSecret: env.MEMBERS_HMAC_SECRET,
        clock,
      }),
    }),
  }
}
