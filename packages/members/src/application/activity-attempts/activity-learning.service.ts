import {
  ActivityAssessmentCandidatesQuerySchema,
  ActivityLearningQuerySchema,
} from '@sistemazero/core/activity-learning'
import { ValidationError } from '@sistemazero/core/errors'
import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import { CurrentActivityGuardian } from '../../domain/activity-attempts/activity-guardian-context'
import { ActivityAccessDeniedError } from '../../domain/activity-library/errors'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'
import type { DrizzleActivityAttemptRepository } from '../../infrastructure/persistence/drizzle/activity-attempts.repository'
import type { DrizzleActivityLearningRepository } from '../../infrastructure/persistence/drizzle/activity-learning.repository'
import { authorizeGuardianAction } from '../guardians/authorize-guardian-action'
import type { ActivityAttemptService, ActivityLearnerInput } from './activity-attempt.service'

/** Observations use existing attempt evidence. No grade, diagnosis, XP or new child table. */
export class ActivityLearningService {
  constructor(
    private readonly deps: {
      attempts: Pick<ActivityAttemptService, 'learner' | 'readLicense'>
      repository: Pick<DrizzleActivityAttemptRepository, 'inLearnerRead' | 'inGuardianRead'>
      learning: Pick<DrizzleActivityLearningRepository, 'report' | 'candidates'>
      guardian: GuardianAuthorizationAuthority | undefined
      clock: () => Date
    },
  ) {}

  async mine(input: ActivityLearnerInput, raw: unknown = {}) {
    const query = ActivityLearningQuerySchema.safeParse(raw)
    if (!query.success) throw new ValidationError('Página de acompanhamento inválida.')
    const who = await this.deps.attempts.learner(input)
    return this.deps.repository.inLearnerRead(who, (tx, budget) =>
      this.deps.learning.report(tx, budget, who.profileId, query.data, this.deps.clock()),
    )
  }

  async guardian(
    actor: ParentProfileActor,
    profileId: string,
    expires: string | undefined,
    raw: unknown = {},
  ) {
    const query = ActivityLearningQuerySchema.safeParse(raw)
    if (!query.success) throw new ValidationError('Página de acompanhamento inválida.')
    const current = new CurrentActivityGuardian(actor, expires, this.deps.clock, 'read_progress')
    current.admit(
      await authorizeGuardianAction(this.deps.guardian, this.deps.clock, {
        actor: current.actor,
        profileId,
        permission: 'read_progress',
      }),
    )
    return this.deps.repository.inGuardianRead(current, profileId, (tx, budget) =>
      this.deps.learning.report(tx, budget, profileId, query.data, this.deps.clock()),
    )
  }

  async candidates(input: ActivityLearnerInput, raw: unknown) {
    const query = ActivityAssessmentCandidatesQuerySchema.safeParse(raw)
    if (!query.success) throw new ValidationError('Escolha uma biblioteca para ver as avaliações.')
    const who = await this.deps.attempts.learner(input)
    if (!(await this.deps.attempts.readLicense(who, query.data.libraryId)))
      throw new ActivityAccessDeniedError()
    return this.deps.repository.inLearnerRead(who, (tx, budget) =>
      this.deps.learning.candidates(tx, budget, who.profileId, query.data),
    )
  }
}
