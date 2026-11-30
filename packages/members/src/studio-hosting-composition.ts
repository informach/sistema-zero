import { HostingPolicyService } from './application/studio/hosting-policy.service'
import { PublicationBindingService } from './application/studio/publication-binding.service'
import type { Env } from './infrastructure/config/env'
import { StudioProfileOwnershipGateway } from './infrastructure/gateways/auth-profile-ownership.gateway'
import { StudioPublicationProofGateway } from './infrastructure/gateways/studio-publication-proof.gateway'
import { StudioRevisionProofGateway } from './infrastructure/gateways/studio-revision-proof.gateway'
import type { Database } from './infrastructure/persistence/drizzle/db'
import { DrizzleStudioHostingPolicyRepository } from './infrastructure/persistence/drizzle/studio-hosting-policy.repository'
import { DrizzleStudioPublicationBindingRepository } from './infrastructure/persistence/drizzle/studio-publication-binding.repository'

export type StudioHostingConfig = Pick<
  Env,
  | 'STUDIO_PRO_RUNTIME_URL'
  | 'STUDIO_PRO_RUNTIME_TOKEN'
  | 'HUB_BASE_URL'
  | 'GATEWAY_HMAC_SECRET'
  | 'AUTH_BASE_URL'
  | 'AUTH_INTERNAL_TOKEN'
  | 'AUTH_REQUEST_TIMEOUT_MS'
>

/** Production composition, shared by the full Members server and the real-service rig. */
export function createStudioHostingPolicy(options: {
  db: Database
  env: StudioHostingConfig
  clock: () => Date
}) {
  const { db, env, clock } = options
  if (
    !env.STUDIO_PRO_RUNTIME_URL ||
    !env.STUDIO_PRO_RUNTIME_TOKEN ||
    !env.HUB_BASE_URL ||
    !env.AUTH_BASE_URL ||
    !env.AUTH_INTERNAL_TOKEN
  )
    return undefined
  const revisions = new StudioRevisionProofGateway({
    baseUrl: env.STUDIO_PRO_RUNTIME_URL,
    token: env.STUDIO_PRO_RUNTIME_TOKEN,
  })
  return new HostingPolicyService({
    bindings: new PublicationBindingService({
      source: new StudioPublicationProofGateway({
        baseUrl: env.HUB_BASE_URL,
        secret: env.GATEWAY_HMAC_SECRET,
      }),
      profiles: new StudioProfileOwnershipGateway({
        baseUrl: env.AUTH_BASE_URL,
        internalToken: env.AUTH_INTERNAL_TOKEN,
        timeoutMs: env.AUTH_REQUEST_TIMEOUT_MS,
      }),
      revisions,
      bindings: new DrizzleStudioPublicationBindingRepository(db),
      now: clock,
    }),
    revisions,
    policies: new DrizzleStudioHostingPolicyRepository(db),
    clock,
  })
}
