import { canonicalJson } from '@sistemazero/core/creations'
import {
  type PintaRecoveryHelpReport,
  PintaRecoveryHelpReportSchema,
} from '@sistemazero/core/creations/pinta-recovery-help'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import type { PintaHostChromeHelp } from '@sistemazero/pinta'
import { sessionFetch } from './session-fetch'

export const PINTA_RECOVERY_HELP_ENDPOINT = '/api/pinta/recovery-help'
/** Onde a resposta da equipe aparece, na frase do Pinta depois do envio. */
export const PINTA_RECOVERY_HELP_WHERE = 'nos seus recados'

/**
 * O canal de recados que o host liga no Pinta (23/11/2026): o "Preciso de ajuda" do aviso de
 * recuperação manda o pedido pelo BFF e devolve a conversa onde a resposta aparece. Só existe com
 * a conta do Pinta deste aluno (`usePintaAccount`); sem ela (pais, visitante, outra conta) o botão
 * não aparece. Quem decide de verdade é o servidor.
 */
export function pintaRecoveryHelpFor(
  accountId: string | null,
  send: (input: string, init: RequestInit) => Promise<Response> = sessionFetch,
): PintaHostChromeHelp | null {
  if (!accountId) return null
  let pending: { key: string; id: string; report: PintaRecoveryHelpReport } | null = null
  return {
    async send(report) {
      const key = canonicalJson({
        kind: report.kind,
        profile: report.profile,
        operations: report.operations,
      })
      if (pending?.key !== key)
        pending = {
          key,
          id: crypto.randomUUID(),
          report: PintaRecoveryHelpReportSchema.parse(report),
        }
      const command = pending
      if (!command) throw new Error('O pedido de ajuda não foi preparado.')
      const response = await send(PINTA_RECOVERY_HELP_ENDPOINT, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ id: command.id, report: command.report }),
      })
      if (!response.ok) throw new Error(`O pedido de ajuda falhou (${response.status}).`)
      const body: unknown = await response.json().catch(() => null)
      const threadId =
        body && typeof body === 'object' && 'threadId' in body
          ? IdentityUuidSchema.safeParse(body.threadId)
          : null
      if (!threadId?.success) throw new Error('O pedido de ajuda voltou sem a conversa.')
      if (pending?.id === command.id) pending = null
      return {
        label: PINTA_RECOVERY_HELP_WHERE,
        href: `/recados/${encodeURIComponent(threadId.data)}`,
      }
    },
  }
}
