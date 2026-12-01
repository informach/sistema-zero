import 'server-only'
import { IDENTITY_UUID_PATTERN } from '@sistemazero/core/identity'
import { type GatewayResponse, gatewayFetch } from './gateway'

const UUID = new RegExp(IDENTITY_UUID_PATTERN)
const NOT_FOUND = {
  status: 404,
  body: { error: { code: 'NOT_FOUND', message: 'Perfil ou concessão não encontrados.' } },
} as const

/** Estado de direitos de um perfil (P1-03); o id só vai à URL do gateway depois de validado. */
export function readProfileAccess(profileId: string): Promise<GatewayResponse<unknown>> {
  if (!UUID.test(profileId)) return Promise.resolve(NOT_FOUND)
  return gatewayFetch(`/members/admin/access-rights/profiles/${profileId}`)
}
export function readAccessCoverage(body: unknown): Promise<GatewayResponse<unknown>> {
  return gatewayFetch('/members/admin/access-rights/coverage', { method: 'POST', body })
}
export function readAccessShadow(days: number): Promise<GatewayResponse<unknown>> {
  const safe = Number.isInteger(days) && days >= 1 && days <= 30 ? days : 7
  return gatewayFetch(`/members/admin/access-rights/shadow?days=${safe}`)
}
export function readLegacyInventory(): Promise<GatewayResponse<unknown>> {
  return gatewayFetch('/members/admin/access-rights/legacy-inventory')
}
export function grantManualAccess(body: unknown): Promise<GatewayResponse<unknown>> {
  return gatewayFetch('/members/admin/access-rights/manual-grants', { method: 'POST', body })
}
export function revokeManualAccess(
  sourceId: string,
  body: unknown,
): Promise<GatewayResponse<unknown>> {
  if (!UUID.test(sourceId)) return Promise.resolve(NOT_FOUND)
  return gatewayFetch(`/members/admin/access-rights/manual-grants/${sourceId}/revoke`, {
    method: 'POST',
    body,
  })
}
