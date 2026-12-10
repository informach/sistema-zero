import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]
export const NATIVE_FREE_CREATIONS_PROOF_BODY_BYTES = 256 * 1024
export const NATIVE_FREE_CREATIONS_SMALL_BODY_BYTES = 16 * 1024

/**
 * Virada, lote V5: no registro pela `canonicalCreationsGatewayRoutes` (escuras antes da V7: o
 * Members recusa fora de `canonical`).
 */
export function nativeFreeCreationsGatewayRoutes(transforms: Route['transforms']): Route[] {
  const operations = [
    ['inspect', 120],
    ['list', 120],
    ['usage', 120],
    ['reserve', 300],
    ['confirm', 300],
    ['download', 300],
    ['remove', 120],
    ['numbered-intent', 600],
    ['palette-head', 600],
    ['palette-ticket', 600],
    ['studio-head', 600],
    ['studio-ticket', 600],
  ] as const
  return (['learner', 'adult'] as const).flatMap((kind) =>
    operations.map(
      ([operation, max]): Route => ({
        id: `members-native-free-creations-${kind}-${operation}`,
        methods: ['POST'],
        pathPattern: `/members/internal/free-creations/${kind}/${operation}`,
        service: 'members',
        auth: {
          required: true,
          mode: 'any',
          strategies: ['hmac'],
          allowedConsumers: ['member-shell'],
        },
        transforms,
        telemetry: 'protected',
        maxBodyBytes:
          operation === 'reserve' || operation === 'confirm'
            ? NATIVE_FREE_CREATIONS_PROOF_BODY_BYTES
            : NATIVE_FREE_CREATIONS_SMALL_BODY_BYTES,
        rateLimit: {
          max,
          windowMs: 60_000,
          by: 'json-field',
          field: kind === 'learner' ? 'actor.actor.profileId' : 'actor.accountId',
        },
      }),
    ),
  )
}
