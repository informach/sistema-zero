import 'server-only'
import type {
  ConsentPolicy,
  CreateConsentPolicyCommand,
  PublishConsentPolicyCommand,
  WithdrawConsentPolicyCommand,
} from '@sistemazero/core/consents'
import { gatewayFetch } from './gateway'

export type PolicyListQuery = Readonly<{
  limit: number
  after: string | null
  purpose?: ConsentPolicy['purpose']
  contextKind?: ConsentPolicy['contextKind']
}>
export function listConsentPolicies(query: PolicyListQuery, signal?: AbortSignal) {
  return gatewayFetch('/auth/admin/consent-policies', { query, signal })
}
export function inspectConsentPolicy(policyId: string, signal?: AbortSignal) {
  return gatewayFetch(`/auth/admin/consent-policies/${encodeURIComponent(policyId)}`, { signal })
}
export function createConsentPolicy(command: CreateConsentPolicyCommand, signal?: AbortSignal) {
  return gatewayFetch('/auth/admin/consent-policies', { method: 'POST', body: command, signal })
}
export function publishConsentPolicy(command: PublishConsentPolicyCommand, signal?: AbortSignal) {
  return gatewayFetch(
    `/auth/admin/consent-policies/${encodeURIComponent(command.policyId)}/publish`,
    {
      method: 'POST',
      signal,
      body: {
        requestId: command.requestId,
        expectedCurrentPolicyId: command.expectedCurrentPolicyId,
        textSha256: command.textSha256,
        reviewed: command.reviewed,
      },
    },
  )
}
export function withdrawConsentPolicy(command: WithdrawConsentPolicyCommand, signal?: AbortSignal) {
  return gatewayFetch(
    `/auth/admin/consent-policies/${encodeURIComponent(command.policyId)}/withdraw`,
    {
      method: 'POST',
      signal,
      body: {
        requestId: command.requestId,
        textSha256: command.textSha256,
        reason: command.reason,
      },
    },
  )
}
