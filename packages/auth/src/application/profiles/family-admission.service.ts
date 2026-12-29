import type { Logger } from '@sistemazero/core/logging'
import type { FamilyAdmissionRepository } from '../../domain/ports/family-admission-repository.port'
import type { LearnerMaterializationGateway } from '../../domain/ports/learner-materialization-gateway.port'
import type { ProfileCapacityGateway } from '../../domain/ports/profile-capacity-gateway.port'
import {
  type FamilyAdmissionFailure,
  type FamilyAdmissionJob,
  FamilyAdmissionJobSchema,
} from '../../domain/profile/family-admission'

/** One iteration of the existing admission worker; no second queue or background timer. */
export class FamilyAdmissionService {
  constructor(
    private readonly repository: FamilyAdmissionRepository,
    private readonly capacity: ProfileCapacityGateway,
    private readonly learner: LearnerMaterializationGateway,
    private readonly clock: () => Date,
    private readonly logger: Logger,
  ) {}

  async processNext(at: Date, leaseUntil: Date, profileId?: string): Promise<boolean> {
    const claimed = await this.repository.claim(at, leaseUntil, profileId)
    if (!claimed) return false
    const job = FamilyAdmissionJobSchema.parse(claimed)
    try {
      if (job.state === 'cancelling') {
        const result = await this.capacity.cancel({
          operationId: job.cancellationOperationId,
          reservation: job.reservation,
        })
        if (result.state === 'cancelled') await this.repository.cancelled(job, result.receipt)
        else
          await this.reschedule(
            job,
            result.state === 'conflict' ? result.code : 'MEMBERS_UNAVAILABLE',
          )
        return true
      }
      const allowed = await this.repository.authorize(job)
      if (allowed !== 'allowed') {
        if (allowed === 'unavailable') await this.reschedule(job, 'MEMBERS_UNAVAILABLE')
        return true
      }
      const reserved = await this.capacity.reserve(job.reservation)
      if (reserved.state !== 'reserved') {
        if (reserved.state === 'conflict')
          await this.repository.beginCancellation(job, reserved.code)
        else await this.reschedule(job, 'MEMBERS_UNAVAILABLE')
        return true
      }
      const materialized = await this.learner.materialize(job.materialization)
      if (materialized.state !== 'materialized') {
        if (materialized.state === 'conflict')
          await this.repository.beginCancellation(job, 'LEARNER_PROFILE_CONFLICT')
        else
          await this.reschedule(
            job,
            materialized.state === 'not_ready' ? 'JOURNEY_NOT_READY' : 'MEMBERS_UNAVAILABLE',
          )
        return true
      }
      // Materialization can outlive the first check. Reconfirm the SAME durable reservation.
      const current = await this.capacity.reserve(job.reservation)
      if (current.state !== 'reserved') {
        if (current.state === 'conflict') await this.repository.beginCancellation(job, current.code)
        else await this.reschedule(job, 'MEMBERS_UNAVAILABLE')
        return true
      }
      const completed = await this.repository.complete(job, current.receipt, materialized.receipt)
      if (completed === 'unavailable') await this.reschedule(job, 'MEMBERS_UNAVAILABLE')
      return true
    } catch {
      await this.reschedule(job, 'MEMBERS_UNAVAILABLE')
      return true
    }
  }

  private async reschedule(job: FamilyAdmissionJob, failure: FamilyAdmissionFailure) {
    const at = this.clock(),
      delay = Math.min(60_000, 1000 * 2 ** Math.min(6, Math.max(0, job.attempts - 1)))
    try {
      if (await this.repository.retry(job, new Date(at.getTime() + delay), failure))
        this.logger.warn('profile.family_admission.pending', { profileId: job.profileId, failure })
    } catch {
      this.logger.error('profile.family_admission.retry_failed', {
        profileId: job.profileId,
        failure,
      })
    }
  }
}
