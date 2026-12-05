import { LearningIdentityUnavailableError } from '../../domain/learning/learning-identity.errors'
import type { SchoolLearningAdmissionStore } from '../../domain/ports/school-learning-admission.port'
import type { SchoolSeatAuthority } from '../../domain/ports/school-student-lessons.port'
import { SchoolSeatRequiredError } from '../../domain/school-access/school-access.errors'
import { SCHOOL_JOURNEY_RESOURCE } from '../../domain/school-access/school-license'
import type { SchoolLearningExecutionRequest } from '../learning/learning-execution-request'

export class SchoolLearningAdmissionService {
  constructor(
    private readonly deps: { seats: SchoolSeatAuthority; store: SchoolLearningAdmissionStore },
  ) {}

  async prepare(request: SchoolLearningExecutionRequest) {
    const context = await request.source.resolve(),
      scope = context.storage.scope,
      actor = request.actor
    context.assertCurrent()
    if (
      actor.kind !== 'school_student' ||
      actor.accountId !== null ||
      actor.privileged ||
      actor.userId !== scope.identity.profileId ||
      actor.school.profileId !== actor.userId ||
      actor.school.sessionId !== scope.request.sessionId ||
      actor.school.institutionId !== scope.request.institutionId
    )
      throw new LearningIdentityUnavailableError()
    const seat = await this.deps.seats.covers({
      profileId: actor.userId,
      institutionId: actor.school.institutionId,
      resource: SCHOOL_JOURNEY_RESOURCE,
      action: 'continue',
    })
    context.assertCurrent()
    if (!seat) throw new SchoolSeatRequiredError()
    if (seat.validUntil) context.restrictUntil(seat.validUntil.toISOString())
    const receipt = await this.deps.store.initialize(context)
    context.assertCurrent()
    if (
      receipt.profileId !== actor.userId ||
      receipt.generationCreatedAt !== scope.generationCreatedAt
    )
      throw new LearningIdentityUnavailableError()
    return receipt
  }
}
