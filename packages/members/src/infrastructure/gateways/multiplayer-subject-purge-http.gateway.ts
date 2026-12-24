import {
  type SubjectPurgeCommand,
  SubjectPurgeUnavailable,
  sendSubjectPurge,
} from '@sistemazero/core/multiplayer/subject-purge'
import {
  MultiplayerPurgeUnavailableError,
  type MultiplayerSubjectPurge,
} from '../../domain/account-removal/multiplayer-purge'

/**
 * MP-55: o pedido de exclusão ao Multiplayer, com o mesmo endereço e o mesmo token do aviso
 * imediato (`MULTIPLAYER_REVOCATION_URL` e `MULTIPLAYER_REVOCATION_TOKEN`). Sem URL, o ambiente
 * não tem Multiplayer e nada é chamado; qualquer falha vira `MultiplayerPurgeUnavailableError`.
 */
export function createMultiplayerSubjectPurgeHttpGateway(options: {
  url: string | undefined
  token: string | undefined
  timeoutMs?: number
  fetchImpl?: typeof fetch
}): MultiplayerSubjectPurge {
  return {
    async purge(command: SubjectPurgeCommand) {
      try {
        await sendSubjectPurge({ url: options.url, token: options.token }, command, {
          ...(options.fetchImpl ? { fetch: options.fetchImpl } : {}),
          ...(options.timeoutMs ? { timeoutMs: options.timeoutMs } : {}),
        })
      } catch (error) {
        if (error instanceof SubjectPurgeUnavailable) throw new MultiplayerPurgeUnavailableError()
        throw error
      }
    },
  }
}
