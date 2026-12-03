import type { AdultRemovalFinalizationReceipt } from '@sistemazero/core/account-removal/peer'
import type { Logger } from '@sistemazero/core/logging'
import type { AdultAuthDetachmentRepository } from '../../domain/ports/adult-auth-detachment.port'
import type {
  AdultRemovalSchedule,
  PendingAdultRemoval,
} from '../../domain/ports/adult-removal-schedule.port'
import {
  adultRemovalFailureCode,
  adultRemovalNeedsReview,
} from '../../domain/user/adult-removal-scheduling'
import type { AdultRemovalPeer } from '../../infrastructure/gateways/adult-removal-peer-http.gateway'
import type { DrizzleAdultRemovalFinalizationRepository } from '../../infrastructure/persistence/drizzle/adult-removal-finalization.repository'

/**
 * Encadeia a remoção adulta V2 já confirmada: encerra os vínculos no Auth, pede a cada par que
 * apague o namespace adulto e só então finaliza (apaga o login). Cada passo é idempotente; um par
 * fora do ar deixa a operação pendente para o próximo ciclo, sem finalizar nada.
 */
export class AdultRemovalOrchestratorService {
  constructor(
    private readonly deps: {
      schedule: AdultRemovalSchedule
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
    if (!Number.isInteger(limit) || limit < 1 || limit > 50)
      throw new Error('Limite de ciclo inválido.')
    let finalized = 0,
      seen = 0
    while (seen < limit && keepGoing()) {
      const operation = await this.deps.schedule.claim()
      if (!operation) break
      seen++
      if (!keepGoing()) break
      try {
        await this.advance(operation)
      } catch (error) {
        const code = adultRemovalFailureCode(error),
          saved = await this.deps.schedule.failed(operation, code)
        this.deps.logger.warn(
          saved && adultRemovalNeedsReview(code)
            ? 'adult_removal.review_required'
            : saved
              ? 'adult_removal.retry_scheduled'
              : 'adult_removal.lease_lost',
          {
            operationId: operation.operationId,
            code,
          },
        )
        continue
      }
      const saved = await this.deps.schedule.completed(operation)
      finalized++
      this.deps.logger.info(
        saved ? 'adult_removal.finalized' : 'adult_removal.finalized_lease_lost',
        { operationId: operation.operationId },
      )
    }
    return { seen, finalized }
  }
}
