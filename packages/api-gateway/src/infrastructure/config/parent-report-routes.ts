import {
  PARENT_REPORT_ACCEPT_PATH,
  PARENT_REPORT_ACCEPTANCE_AUTHORITY_PATH,
  PARENT_REPORT_COMMAND_MAX_BODY_BYTES,
  PARENT_REPORT_STATUS_PATH,
} from '@sistemazero/core/parent-report-delivery/acceptance'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]
export const PARENT_REPORT_SOURCE_ROUTE_ID = 'members-parent-report-acceptance-authority'

/** Each producer has one purpose. Human sessions never authorize these requests. */
export function parentReportGatewayRoutes(transforms: {
  members: Route['transforms']
  messaging: Route['transforms']
}): Route[] {
  return [
    {
      id: PARENT_REPORT_SOURCE_ROUTE_ID,
      pathPattern: PARENT_REPORT_ACCEPTANCE_AUTHORITY_PATH,
      service: 'members',
      methods: ['POST'],
      auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['messaging'] },
      transforms: transforms.members,
      maxBodyBytes: PARENT_REPORT_COMMAND_MAX_BODY_BYTES,
      telemetry: 'protected',
      rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
    },
    ...(
      [
        ['accept', PARENT_REPORT_ACCEPT_PATH],
        ['status', PARENT_REPORT_STATUS_PATH],
      ] as const
    ).map(
      ([operation, pathPattern]): Route => ({
        id: `messaging-parent-report-${operation}`,
        pathPattern,
        service: 'messaging',
        methods: ['POST'],
        auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['members'] },
        transforms: transforms.messaging,
        maxBodyBytes: operation === 'accept' ? PARENT_REPORT_COMMAND_MAX_BODY_BYTES : 16 * 1024,
        telemetry: 'protected',
        rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
      }),
    ),
  ]
}
