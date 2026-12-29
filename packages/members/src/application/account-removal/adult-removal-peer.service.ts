import {
  type AdultRemovalPeerRequest,
  AdultRemovalPeerRequestSchema,
} from '@sistemazero/core/account-removal/peer'
import { AdultRemovalPurposeRequestSchema } from '@sistemazero/core/account-removal/purpose'
import {
  type MultiplayerSubjectPurge,
  NO_MULTIPLAYER,
} from '../../domain/account-removal/multiplayer-purge'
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
 *
 * MP-55: com o namespace apagado, o Multiplayer cerca a conta adulta (só ela: as crianças da
 * família não entram) e apaga o que é dela lá. Sem o recibo dele, o recibo daqui não sai e o Auth
 * repete o par (a purga daqui devolve o recibo gravado; a de lá só repete).
 */
export class AdultRemovalPeerService {
  constructor(
    private readonly purposes: AdultRemovalPurposeSource,
    private readonly repository: AdultRemovalPeerRepository,
    private readonly clock: () => Date,
    private readonly multiplayer: MultiplayerSubjectPurge = NO_MULTIPLAYER,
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
    const receipt = await this.repository.purge(command, {
      request: current.facts.request,
      purposeHash: confirmation.purposeHash,
      checkedAt: current.facts.checkedAt,
      validUntil: current.facts.validUntil,
      assertCurrent: current.assertCurrent,
    })
    await this.multiplayer.purge({
      accountId: command.target.accountId,
      profileIds: [],
      source: 'adult_removal',
    })
    return receipt
  }
}
