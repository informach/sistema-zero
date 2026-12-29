import {
  type AdultRemovalPreflightRequest,
  AdultRemovalPreflightRequestSchema,
} from '@sistemazero/core/account-removal'
import type { AdultRemovalPreflightRepository } from '../../domain/ports/adult-removal-preflight.port'

export class ReadAdultRemovalPreflightService {
  constructor(private readonly repository: AdultRemovalPreflightRepository) {}
  execute(request: AdultRemovalPreflightRequest) {
    return this.repository.read(AdultRemovalPreflightRequestSchema.parse(request))
  }
}
