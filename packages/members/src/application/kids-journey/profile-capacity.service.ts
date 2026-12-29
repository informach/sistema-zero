import {
  CancelFamilyProfileReservationCommandSchema,
  FamilyProfileReservationCommandSchema,
} from '@sistemazero/core/profile-admission'
import type { ProfileCapacityRepository } from '../../domain/ports/profile-capacity-repository.port'

/** Receives custody only from the private Auth provisioning protocol. */
export class ProfileCapacityService {
  constructor(private readonly repository: ProfileCapacityRepository) {}
  reserve(input: unknown) {
    return this.repository.reserve(FamilyProfileReservationCommandSchema.parse(input))
  }
  cancel(input: unknown) {
    return this.repository.cancel(CancelFamilyProfileReservationCommandSchema.parse(input))
  }
}
