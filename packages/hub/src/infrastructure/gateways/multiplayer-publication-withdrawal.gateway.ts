import { sendPublicationWithdrawal } from '@sistemazero/core/multiplayer/publication-withdrawal'
import type { PublicationWithdrawalNotifier } from '../../domain/ports/publication-withdrawal-notifier.port'

/**
 * MP-25: o aviso de publicação retirada ao Multiplayer (rota privada, token próprio do aviso). Sai
 * depois da mudança gravada e nunca trava nem derruba quem mudou o post: falhou, só registra (as
 * salas fecham na reconferência periódica). Sem URL ou token, não avisa.
 */
export function createMultiplayerPublicationWithdrawalNotifier(options: {
  url: string | undefined
  token: string | undefined
  logger?: { warn(event: string, fields?: Record<string, unknown>): void }
  fetch?: typeof fetch
}): PublicationWithdrawalNotifier {
  return {
    withdrawn({ playId, status }) {
      if (!options.url || !options.token) return
      void sendPublicationWithdrawal(
        { url: options.url, token: options.token },
        { publicationId: playId, reason: status },
        options.fetch ? { fetch: options.fetch } : {},
      ).then((sent) => {
        if (!sent) options.logger?.warn('multiplayer.publication_withdrawal_failed', { status })
      })
    },
  }
}
