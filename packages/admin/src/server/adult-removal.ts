import 'server-only'
import { gatewayFetch } from './gateway'

/**
 * Remoção adulta V2 (P1-02/A6) pelo painel. Só repassa ao Auth, que exige superadmin com sessão
 * regular e revalida tudo na transação. O painel nunca apaga dados: confirmar só cerca a conta, e o
 * worker do Auth chama os serviços e apaga o login no fim.
 */
const base = '/auth/admin/adult-removal'
export function adultRemovalPreflight(accountId: string) {
  return gatewayFetch(`${base}/preflight`, { method: 'POST', body: { accountId } })
}
export function captureAdultRemovalCase(input: {
  caseId: string
  accountId: string
  expectedAccountVersion: number
  expectedAccountCreatedAt: string
  reason: string
}) {
  return gatewayFetch(`${base}/cases`, { method: 'POST', body: input })
}
export function confirmAdultRemoval(input: {
  operationId: string
  caseId: string
  accountId: string
  expectedCaptureHash: string
  expectedScopeHash: string
  reason: string
}) {
  return gatewayFetch(`${base}/operations`, { method: 'POST', body: input })
}
export function readAdultRemovalOperation(operationId: string) {
  return gatewayFetch(`${base}/operations/${encodeURIComponent(operationId)}`)
}

export function readAdultRemovalRecovery(
  accountId: string,
  query: { cursor?: string; limit: number },
) {
  const params = new URLSearchParams({ limit: String(query.limit) })
  if (query.cursor) params.set('cursor', query.cursor)
  return gatewayFetch(`${base}/targets/${encodeURIComponent(accountId)}/recovery?${params}`)
}
export function readAdultRemovalCase(caseId: string) {
  return gatewayFetch(`${base}/cases/${encodeURIComponent(caseId)}`)
}
export function cancelAdultRemovalCase(input: {
  caseId: string
  expectedScopeHash: string
  reason: string
}) {
  const { caseId, ...body } = input
  return gatewayFetch(`${base}/cases/${encodeURIComponent(caseId)}/cancel`, {
    method: 'POST',
    body,
  })
}
