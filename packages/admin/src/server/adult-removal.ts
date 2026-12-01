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
