import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]
/** Próprio adulto; o Hub atesta sessão/geração atuais, não confia em papel da claim. */
export function communityAgreementsGatewayRoutes(transforms: Route['transforms']): Route[] {
  return [
    {
      id: 'hub-community-agreements',
      methods: ['GET', 'POST'],
      pathPattern: '/hub/community-agreements',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms,
      maxBodyBytes: 2048,
      rateLimit: { max: 60, windowMs: 60000, by: 'principal' },
    },
  ]
}
