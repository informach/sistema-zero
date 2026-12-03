import {
  type ReadAdultRemovalRecoveryRequest,
  ReadAdultRemovalRecoveryRequestSchema,
} from '@sistemazero/core/account-removal/admin'
import type { AdultRemovalRecoveryRepository } from '../../domain/ports/adult-removal-recovery.port'

export class ReadAdultRemovalRecoveryService {
  constructor(private readonly repository: AdultRemovalRecoveryRepository) {}
  execute(request: ReadAdultRemovalRecoveryRequest) {
    return this.repository.read(ReadAdultRemovalRecoveryRequestSchema.parse(request))
  }
}
