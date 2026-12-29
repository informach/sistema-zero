import {
  type AdultRemovalPurposeRequest,
  AdultRemovalPurposeRequestSchema,
} from '@sistemazero/core/account-removal/purpose'
import type { AdultRemovalPurposeRepository } from '../../domain/ports/adult-removal-purpose.port'

export class ReadAdultRemovalPurposeService {
  constructor(private readonly repository: AdultRemovalPurposeRepository) {}
  execute(input: AdultRemovalPurposeRequest) {
    return this.repository.read(AdultRemovalPurposeRequestSchema.parse(input))
  }
}
