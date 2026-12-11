import type {
  CancelFamilyProfileReservationCommand,
  FamilyProfileReservationCommand,
  ProfileCapacityCancellation,
  ProfileCapacityReservation,
} from '@sistemazero/core/profile-admission'
import type { PreparedFamilyDependency } from '../access-rights/prepared-family-dependency'

export interface ProfileCapacityRepository {
  /** Auth-only custody; reservation is durable provisioning, never an access token. */
  reserve(
    command: FamilyProfileReservationCommand,
    dependency?: PreparedFamilyDependency,
  ): Promise<ProfileCapacityReservation>
  cancel(command: CancelFamilyProfileReservationCommand): Promise<ProfileCapacityCancellation>
}
