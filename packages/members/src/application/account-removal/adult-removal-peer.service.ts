import {
  type AdultRemovalPeerRequest,
  AdultRemovalPeerRequestSchema,
} from '@sistemazero/core/account-removal/peer'
import { AdultRemovalPurposeRequestSchema } from '@sistemazero/core/account-removal/purpose'
import {
  AdultRemovalPeerConflictError,
  AdultRemovalPeerNotConfirmedError,
} from '../../domain/account-removal/peer-errors'
import { captureAdultRemovalPurpose } from '../../domain/account-removal/purpose-source'
import type { AdultRemovalPeerRepository } from '../../domain/ports/adult-removal-peer.port'
import type { AdultRemovalPurposeSource } from '../../domain/ports/adult-removal-purpose.port'

/**
 * Par Members da remoção adulta V2. Lê o propósito confirmado REAL no Auth antes de qualquer
 * transação (sem HTTP sob lock) e só então apaga o namespace adulto do alvo. Ausência de
 * confirmação ou hash diferente recusa sem efeito; Auth fora do ar vira 503.
 */
export class AdultRemovalPeerService {
  constructor(
    private readonly purposes: AdultRemovalPurposeSource,
    private readonly repository: AdultRemovalPeerRepository,
    private readonly clock: () => Date,
  ) {}
  async purge(input: AdultRemovalPeerRequest) {
    const command = AdultRemovalPeerRequestSchema.parse(input)
    if (command.namespace !== 'members') throw new AdultRemovalPeerConflictError()
    const request = AdultRemovalPurposeRequestSchema.parse({
        purpose: 'adult_removal_purpose_v2',
        operationId: command.operationId,
        target: command.target,
      }),
      purpose = await this.purposes.read(request),
      confirmation = purpose.confirmation
    if (
      !confirmation ||
      confirmation.operationId !== command.operationId ||
      confirmation.target.accountId !== command.target.accountId ||
      confirmation.purposeHash !== command.expectedPurposeHash
    )
      throw new AdultRemovalPeerNotConfirmedError()
    const current = captureAdultRemovalPurpose(purpose, request, this.clock)
    return this.repository.purge(command, {
      request: current.facts.request,
      purposeHash: confirmation.purposeHash,
      checkedAt: current.facts.checkedAt,
      validUntil: current.facts.validUntil,
      assertCurrent: current.assertCurrent,
    })
  }
}
