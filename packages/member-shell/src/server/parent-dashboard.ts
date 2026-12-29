import 'server-only'
import {
  type ParentDashboard,
  ParentDashboardSchema,
} from '@sistemazero/core/family-identity/parent-dashboard'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { type ParentReportFailure, parentReportFailure } from '../lib/parent-report-source'
import type { CallOpts, GatewayResponse } from './gateway'

export type ParentDashboardRead =
  | { kind: 'ok'; value: ParentDashboard }
  | { kind: ParentReportFailure }

/** Request-cookie SSR reader. Members revalidates the actual parent/permission through Auth. */
export function createParentDashboardReader(gateway: {
  gatewayFetchReadonly(path: string, options: CallOpts): Promise<GatewayResponse>
}) {
  return async (profileId: string, signal?: AbortSignal): Promise<ParentDashboardRead> => {
    signal?.throwIfAborted()
    const id = IdentityUuidSchema.safeParse(profileId)
    if (!id.success) return { kind: 'not_found' }
    const result = await gateway.gatewayFetchReadonly(
      `/members/parents/children/${id.data}/dashboard`,
      { signal, timeoutMs: 10_000 },
    )
    signal?.throwIfAborted()
    if (result.status !== 200) return { kind: parentReportFailure(result) }
    const parsed = ParentDashboardSchema.safeParse(result.body)
    return parsed.success && parsed.data.profileId === id.data
      ? { kind: 'ok', value: parsed.data }
      : { kind: 'unavailable' }
  }
}
