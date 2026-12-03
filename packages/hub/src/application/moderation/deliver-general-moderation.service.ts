import {
  canonicalHubModerationDeliverySource,
  HubModerationDeliveryReceiptSchema,
} from '@sistemazero/core/hub-moderation-delivery'
import { sha256Hex } from '@sistemazero/core/security'
import {
  HubGeneralStorageUnavailableError,
  sameHubSubject,
} from '../../domain/identity/hub-general-context'
import type {
  GeneralModerationDeliveryRepository,
  GeneralModerationDeliveryTarget,
} from '../../domain/ports/general-moderation-delivery.port'

export class DeliverGeneralModerationService {
  constructor(
    private readonly repository: GeneralModerationDeliveryRepository,
    private readonly target: GeneralModerationDeliveryTarget,
    private readonly clock: () => Date,
  ) {}
  async execute() {
    const accepted = await this.repository.claim(this.clock())
    if (!accepted) return false
    if (sha256Hex(canonicalHubModerationDeliverySource(accepted)) !== accepted.sourceHash)
      throw new HubGeneralStorageUnavailableError()
    const receipt = HubModerationDeliveryReceiptSchema.parse(
      await this.target.apply(accepted.request),
    )
    if (
      receipt.sourceHash !== accepted.sourceHash ||
      receipt.decisionId !== accepted.decisionId ||
      JSON.stringify(receipt.request) !== JSON.stringify(accepted.request) ||
      !sameHubSubject(receipt.subject, accepted.effect.subject)
    )
      throw new HubGeneralStorageUnavailableError()
    await this.repository.acknowledge(receipt, this.clock())
    return true
  }
}
