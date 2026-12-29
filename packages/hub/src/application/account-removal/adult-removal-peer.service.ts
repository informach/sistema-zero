import {
  type AdultRemovalPeerRequest,
  AdultRemovalPeerRequestSchema,
} from '@sistemazero/core/account-removal/peer'
import { AdultRemovalPurposeRequestSchema } from '@sistemazero/core/account-removal/purpose'
import {
  AdultRemovalPeerConflictError,
  AdultRemovalPeerNotConfirmedError,
  type AdultRemovalPeerRepository,
  type AdultRemovalPurposeSource,
  captureAdultRemovalPurpose,
} from '../../domain/account-removal/adult-removal'

/** Par Hub da remoção adulta V2: propósito real do Auth antes da transação, sem HTTP sob lock. */
export class AdultRemovalPeerService {
  constructor(
    private readonly purposes: AdultRemovalPurposeSource,
    private readonly repository: AdultRemovalPeerRepository,
    private readonly clock: () => Date,
  ) {}
  async purge(input: AdultRemovalPeerRequest) {
    const command = AdultRemovalPeerRequestSchema.parse(input)
    if (command.namespace !== 'hub') throw new AdultRemovalPeerConflictError()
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
    const { assertCurrent } = captureAdultRemovalPurpose(purpose, request, this.clock)
    return this.repository.purge(command, assertCurrent)
  }
}
