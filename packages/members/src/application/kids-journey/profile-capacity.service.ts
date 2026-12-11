import {
  CancelFamilyProfileReservationCommandSchema,
  FamilyProfileReservationCommandSchema,
} from '@sistemazero/core/profile-admission'
import type { ProfileCapacityRepository } from '../../domain/ports/profile-capacity-repository.port'
import type { FamilyDependencyAdmission } from '../profile-admission/family-dependency-admission'

/** Receives custody only from the private Auth provisioning protocol. */
export class ProfileCapacityService {
  constructor(
    private readonly repository: ProfileCapacityRepository,
    private readonly dependency?: Pick<FamilyDependencyAdmission, 'prepare'>,
  ) {}
  async reserve(input: unknown) {
    const command = FamilyProfileReservationCommandSchema.parse(input)
    const dependency = await this.dependency?.prepare(command.source, [command.learner.profileId])
    const result = await this.repository.reserve(command, dependency)
    dependency?.assertCurrent()
    return result
  }
  cancel(input: unknown) {
    return this.repository.cancel(CancelFamilyProfileReservationCommandSchema.parse(input))
  }
}
