import type { AdultRemovalFinalizationReceipt } from '@sistemazero/core/account-removal/peer'
import type { Logger } from '@sistemazero/core/logging'
import type { AdultAuthDetachmentRepository } from '../../domain/ports/adult-auth-detachment.port'
import type { AdultRemovalPeer } from '../../infrastructure/gateways/adult-removal-peer-http.gateway'
import type { DrizzleAdultRemovalFinalizationRepository } from '../../infrastructure/persistence/drizzle/adult-removal-finalization.repository'

export type PendingAdultRemoval = {
  operationId: string
  accountId: string
  purposeHash: string
}
export interface PendingAdultRemovalReader {
  listPending(limit: number): Promise<PendingAdultRemoval[]>
}

/**
 * Encadeia a remoção adulta V2 já confirmada: encerra os vínculos no Auth, pede a cada par que
 * apague o namespace adulto e só então finaliza (apaga o login). Cada passo é idempotente; um par
 * fora do ar deixa a operação pendente para o próximo ciclo, sem finalizar nada.
 */
export class AdultRemovalOrchestratorService {
  constructor(
    private readonly deps: {
      pending: PendingAdultRemovalReader
      detachment: AdultAuthDetachmentRepository
      peers: readonly AdultRemovalPeer[]
      finalization: Pick<DrizzleAdultRemovalFinalizationRepository, 'finalize'>
      logger: Logger
    },
  ) {}
  async advance(operation: PendingAdultRemoval): Promise<AdultRemovalFinalizationReceipt> {
    const target = { kind: 'adult_account' as const, accountId: operation.accountId }
    await this.deps.detachment.detach({
      purpose: 'adult_removal_auth_detachment_v2',
      operationId: operation.operationId,
      target,
      expectedPurposeHash: operation.purposeHash,
    })
    const peers = []
    for (const peer of this.deps.peers)
      peers.push(
        await peer.purge({
          purpose: 'adult_removal_peer_v2',
          namespace: peer.namespace,
          operationId: operation.operationId,
          target,
          expectedPurposeHash: operation.purposeHash,
        }),
      )
    return this.deps.finalization.finalize({
      purpose: 'adult_removal_finalize_v2',
      operationId: operation.operationId,
      target,
      expectedPurposeHash: operation.purposeHash,
      peers,
    })
  }
  async runCycle(keepGoing: () => boolean, limit = 5) {
    const pending = await this.deps.pending.listPending(limit)
    let finalized = 0
    for (const operation of pending) {
      if (!keepGoing()) break
      try {
        await this.advance(operation)
        finalized++
        this.deps.logger.info('adult_removal.finalized', { operationId: operation.operationId })
      } catch (error) {
        this.deps.logger.warn('adult_removal.pending', {
          operationId: operation.operationId,
          code: (error as { code?: string }).code ?? 'unknown',
        })
      }
    }
    return { seen: pending.length, finalized }
  }
}
