import { FamilyShowcaseRosterV2RequestSchema } from '@sistemazero/core/family-membership'
import type { FamilyShowcaseRosterV2Repository } from '../../domain/ports/family-showcase-roster-v2.port'
export class ReadFamilyShowcaseRosterV2Service {
  constructor(private readonly repository: FamilyShowcaseRosterV2Repository) {}
  execute(input: unknown) {
    return this.repository.read(FamilyShowcaseRosterV2RequestSchema.parse(input))
  }
}
