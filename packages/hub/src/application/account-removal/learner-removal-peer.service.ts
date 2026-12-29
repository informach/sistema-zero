import {
  type LearnerRemovalPeerRequest,
  LearnerRemovalPeerRequestSchema,
} from '@sistemazero/core/account-removal/learner'
import {
  LearnerRemovalNotConfirmedError,
  LearnerRemovalPeerConflictError,
  LearnerRemovalPurposeUnavailableError,
} from '../../domain/account-removal/learner-removal'
import type { LearnerRemovalPurposeSource } from '../../infrastructure/gateways/learner-removal-purpose-http.gateway'
import type { DrizzleLearnerRemovalPeerRepository } from '../../infrastructure/persistence/drizzle/learner-removal-peer.repository'

/**
 * Par Hub da exclusão definitiva do perfil da criança. Relê o propósito no Auth (o prazo dos 7
 * dias passou e a operação segue viva) e só então apaga, dentro da janela de 2 s do propósito.
 * Quem pediu (`requestedBy`) vai ao repositório: um perfil-padrão legado com o UUID da conta
 * não pode levar junto o conteúdo do adulto.
 */
export class LearnerRemovalPeerService {
  constructor(
    private readonly purposes: LearnerRemovalPurposeSource,
    private readonly repository: Pick<DrizzleLearnerRemovalPeerRepository, 'purge'>,
    private readonly clock: () => Date,
  ) {}

  async purge(input: LearnerRemovalPeerRequest) {
    const command = LearnerRemovalPeerRequestSchema.parse(input)
    if (command.namespace !== 'hub') throw new LearnerRemovalPeerConflictError()
    const purpose = await this.purposes.read({
      purpose: 'learner_removal_purpose_v1',
      operationId: command.operationId,
      target: command.target,
    })
    const confirmation = purpose.confirmation
    if (
      !confirmation ||
      purpose.request.operationId !== command.operationId ||
      confirmation.record.target.profileId !== command.target.profileId ||
      confirmation.purposeHash !== command.expectedPurposeHash
    )
      throw new LearnerRemovalNotConfirmedError()
    const checkedAt = Date.parse(purpose.checkedAt),
      validUntil = Date.parse(purpose.validUntil)
    const assertCurrent = () => {
      const at = this.clock().getTime()
      if (!Number.isFinite(at) || at < checkedAt || at >= validUntil)
        throw new LearnerRemovalPurposeUnavailableError()
      return at
    }
    assertCurrent()
    return this.repository.purge(command, {
      validUntil,
      assertCurrent,
      requestedBy: confirmation.record.requestedBy,
    })
  }
}
