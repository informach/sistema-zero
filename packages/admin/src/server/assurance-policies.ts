import 'server-only'
import type {
  AssurancePolicyFilter,
  CreateAssurancePolicyCommand,
  PublishAssurancePolicyCommand,
  WithdrawAssurancePolicyCommand,
} from '@sistemazero/core/assurance'
import { gatewayFetch } from './gateway'

export function listAssurancePolicies(filter: AssurancePolicyFilter, signal?: AbortSignal) {
  return gatewayFetch('/auth/admin/assurance-policies', { query: filter, signal })
}
export function reviewAssurancePolicy(id: string, signal?: AbortSignal) {
  return gatewayFetch(`/auth/admin/assurance-policies/${encodeURIComponent(id)}`, { signal })
}
export function createAssurancePolicy(command: CreateAssurancePolicyCommand, signal?: AbortSignal) {
  return gatewayFetch('/auth/admin/assurance-policies', { method: 'POST', body: command, signal })
}
export function publishAssurancePolicy(
  command: PublishAssurancePolicyCommand,
  signal?: AbortSignal,
) {
  const { policyId, ...body } = command
  return gatewayFetch(`/auth/admin/assurance-policies/${encodeURIComponent(policyId)}/publish`, {
    method: 'POST',
    body,
    signal,
  })
}
export function withdrawAssurancePolicy(
  command: WithdrawAssurancePolicyCommand,
  signal?: AbortSignal,
) {
  const { policyId, ...body } = command
  return gatewayFetch(`/auth/admin/assurance-policies/${encodeURIComponent(policyId)}/withdraw`, {
    method: 'POST',
    body,
    signal,
  })
}
