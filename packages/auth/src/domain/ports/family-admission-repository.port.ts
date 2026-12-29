import type { VerifiedActor } from '@sistemazero/core/family-identity'
import type {
  FamilyAdmissionChangeCommand,
  FamilyAdmissionView,
  ProfileCapacityCancellation,
  ProfileCapacityReservation,
} from '@sistemazero/core/profile-admission'
import type { LearnerMaterializationV2Receipt as FamilyLearnerMaterializationReceipt } from '@sistemazero/core/profile-admission/materialization-v2'
import type { FamilyAdmissionFailure, FamilyAdmissionJob } from '../profile/family-admission'

export interface FamilyAdmissionRepository {
  /** The existing profile_admissions queue supplies a current-attempt-bound lease. */
  claim(now: Date, leaseUntil: Date, profileId?: string): Promise<FamilyAdmissionJob | null>
  authorize(job: FamilyAdmissionJob): Promise<'allowed' | 'cancelling' | 'lost' | 'unavailable'>
  complete(
    job: FamilyAdmissionJob,
    reservation: ProfileCapacityReservation,
    materialization: FamilyLearnerMaterializationReceipt,
  ): Promise<'ready' | 'cancelling' | 'lost' | 'unavailable'>
  beginCancellation(job: FamilyAdmissionJob, reason: FamilyAdmissionFailure): Promise<boolean>
  cancelled(job: FamilyAdmissionJob, receipt: ProfileCapacityCancellation): Promise<boolean>
  retry(
    job: FamilyAdmissionJob,
    nextAttemptAt: Date,
    failure: FamilyAdmissionFailure,
  ): Promise<boolean>
  change(actor: VerifiedActor, command: FamilyAdmissionChangeCommand): Promise<FamilyAdmissionView>
  /** Current attempt for a guardian with read_progress; no lease, no effect. */
  view(actor: VerifiedActor, profileId: string): Promise<FamilyAdmissionView>
}
