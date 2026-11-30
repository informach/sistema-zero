import type {
  FamilyProfileReservationCommand,
  ProfileCapacityReservation,
} from '@sistemazero/core/profile-admission'

export interface ProfileCapacityRepository {
  /** Auth-only custody; reservation is durable provisioning, never an access token. */
  reserve(command: FamilyProfileReservationCommand): Promise<ProfileCapacityReservation>
}
