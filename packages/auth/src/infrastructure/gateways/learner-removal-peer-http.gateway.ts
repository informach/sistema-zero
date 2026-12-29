import {
  type LearnerRemovalNamespace,
  type LearnerRemovalPeerReceipt,
  LearnerRemovalPeerReceiptSchema,
  type LearnerRemovalPeerRequest,
  LearnerRemovalPeerRequestSchema,
  learnerRemovalPeerReceiptMatches,
} from '@sistemazero/core/account-removal/learner'

export interface LearnerRemovalPeer {
  readonly namespace: LearnerRemovalNamespace
  purge(request: LearnerRemovalPeerRequest): Promise<LearnerRemovalPeerReceipt>
}

const PATHS: Record<LearnerRemovalNamespace, string> = {
  members: '/members/internal/learner-removal/peer',
  hub: '/hub/internal/learner-removal/peer',
  arquipelago: '/arquipelago/internal/learner-removal/peer',
  institutions: '/institutions/internal/learner-removal/peer',
  helpdesk: '/helpdesk/internal/learner-removal/peer',
}

export class LearnerRemovalPeerPendingError extends Error {}

/**
 * Cliente S2S de um par da exclusão da criança. Só aceita o recibo do pedido, com o hash íntegro;
 * rede, 409, 503 ou corpo estranho deixam a operação pendente (o trabalhador tenta de novo).
 */
export function createLearnerRemovalPeerHttpGateway(options: {
  namespace: LearnerRemovalNamespace
  baseUrl: string
  internalToken: string
  timeoutMs?: number
  fetchImpl?: (url: URL, init?: RequestInit) => Promise<Response>
}): LearnerRemovalPeer {
  const url = new URL(PATHS[options.namespace], options.baseUrl),
    send = options.fetchImpl ?? fetch
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('URL do par inválida.')
  return {
    namespace: options.namespace,
    async purge(input) {
      const request = LearnerRemovalPeerRequestSchema.parse(input)
      if (request.namespace !== options.namespace) throw new LearnerRemovalPeerPendingError()
      try {
        const response = await send(url, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            'x-internal-token': options.internalToken,
          },
          body: JSON.stringify(request),
          signal: AbortSignal.timeout(options.timeoutMs ?? 60_000),
        })
        if (response.status !== 200) throw new LearnerRemovalPeerPendingError()
        const receipt = LearnerRemovalPeerReceiptSchema.parse(await response.json())
        if (!learnerRemovalPeerReceiptMatches(receipt, request))
          throw new LearnerRemovalPeerPendingError()
        return receipt
      } catch {
        throw new LearnerRemovalPeerPendingError()
      }
    },
  }
}
