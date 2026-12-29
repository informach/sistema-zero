import type {
  CancelFamilyProfileReservationCommand,
  FamilyProfileReservationCommand,
  ProfileCapacityCancellation,
  ProfileCapacityConflictCode,
  ProfileCapacityReservation,
} from '@sistemazero/core/profile-admission'

export type ProfileCapacityReservationResult =
  | Readonly<{ state: 'reserved'; receipt: ProfileCapacityReservation }>
  | Readonly<{ state: 'conflict'; code: ProfileCapacityConflictCode }>
  | Readonly<{ state: 'unavailable' }>

export type ProfileCapacityCancellationResult =
  | Readonly<{ state: 'cancelled'; receipt: ProfileCapacityCancellation }>
  | Readonly<{ state: 'conflict'; code: 'PROFILE_RESERVATION_CONFLICT' }>
  | Readonly<{ state: 'unavailable' }>

export interface ProfileCapacityGateway {
  /** Stable command from the durable admission; custody never comes from the caller's browser. */
  reserve(command: FamilyProfileReservationCommand): Promise<ProfileCapacityReservationResult>
  cancel(command: CancelFamilyProfileReservationCommand): Promise<ProfileCapacityCancellationResult>
}
