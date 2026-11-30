import 'server-only'
import type {
  CreateGuardianshipPolicyCommand,
  GuardianshipPolicyFilter,
  PublishGuardianshipPolicyCommand,
  WithdrawGuardianshipPolicyCommand,
} from '@sistemazero/core/guardianship'
import { gatewayFetch } from './gateway'
export function listGuardianshipPolicies(filter: GuardianshipPolicyFilter, signal?: AbortSignal) {
  return gatewayFetch('/auth/admin/guardianship-policies', { query: filter, signal })
}
export function reviewGuardianshipPolicy(id: string, signal?: AbortSignal) {
  return gatewayFetch(`/auth/admin/guardianship-policies/${encodeURIComponent(id)}`, { signal })
}
export function createGuardianshipPolicy(
  command: CreateGuardianshipPolicyCommand,
  signal?: AbortSignal,
) {
  return gatewayFetch('/auth/admin/guardianship-policies', {
    method: 'POST',
    body: command,
    signal,
  })
}
export function publishGuardianshipPolicy(
  command: PublishGuardianshipPolicyCommand,
  signal?: AbortSignal,
) {
  const { policyId, ...body } = command
  return gatewayFetch(`/auth/admin/guardianship-policies/${encodeURIComponent(policyId)}/publish`, {
    method: 'POST',
    body,
    signal,
  })
}
export function withdrawGuardianshipPolicy(
  command: WithdrawGuardianshipPolicyCommand,
  signal?: AbortSignal,
) {
  const { policyId, ...body } = command
  return gatewayFetch(
    `/auth/admin/guardianship-policies/${encodeURIComponent(policyId)}/withdraw`,
    { method: 'POST', body, signal },
  )
}
