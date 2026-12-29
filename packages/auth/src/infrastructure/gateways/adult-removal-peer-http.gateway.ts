import {
  type AdultRemovalPeerNamespace,
  type AdultRemovalPeerReceipt,
  AdultRemovalPeerReceiptSchema,
  type AdultRemovalPeerRequest,
  AdultRemovalPeerRequestSchema,
  adultRemovalPeerReceiptHash,
} from '@sistemazero/core/account-removal/peer'
import { AdultRemovalFinalizationPendingError } from '../../domain/user/adult-removal-finalization.errors'

export interface AdultRemovalPeer {
  readonly namespace: AdultRemovalPeerNamespace
  purge(request: AdultRemovalPeerRequest): Promise<AdultRemovalPeerReceipt>
}

const PATHS: Record<AdultRemovalPeerNamespace, string> = {
  members: '/members/internal/adult-removal/peer',
  hub: '/hub/internal/adult-removal/peer',
}

/**
 * Cliente S2S de um par da remoção adulta V2. O recibo precisa corresponder ao pedido e ter o hash
 * íntegro; qualquer outra resposta (rede, 409, 503, corpo estranho) deixa a operação pendente.
 */
export function createAdultRemovalPeerHttpGateway(options: {
  namespace: AdultRemovalPeerNamespace
  baseUrl: string
  internalToken: string
  timeoutMs?: number
  fetchImpl?: (url: URL, init?: RequestInit) => Promise<Response>
}): AdultRemovalPeer {
  const url = new URL(PATHS[options.namespace], options.baseUrl),
    send = options.fetchImpl ?? fetch
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('URL do par inválida.')
  return {
    namespace: options.namespace,
    async purge(input) {
      const request = AdultRemovalPeerRequestSchema.parse(input)
      if (request.namespace !== options.namespace) throw new AdultRemovalFinalizationPendingError()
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
        if (response.status !== 200) throw new AdultRemovalFinalizationPendingError()
        const receipt = AdultRemovalPeerReceiptSchema.parse(await response.json())
        if (
          receipt.namespace !== request.namespace ||
          receipt.operationId !== request.operationId ||
          receipt.target.accountId !== request.target.accountId ||
          receipt.purposeHash !== request.expectedPurposeHash ||
          adultRemovalPeerReceiptHash(receipt) !== receipt.receiptHash
        )
          throw new AdultRemovalFinalizationPendingError()
        return receipt
      } catch {
        throw new AdultRemovalFinalizationPendingError()
      }
    },
  }
}
