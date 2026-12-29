import {
  ActivityAssessmentCandidatesQuerySchema,
  ActivityAssessmentGradeInputSchema,
  ActivityAssessmentGradeSchema,
  ActivityGuardianLearningReportStoredSchema,
  ActivityLearningQuerySchema,
} from '@sistemazero/core/activity-learning'
import { ValidationError } from '@sistemazero/core/errors'
import type { ParentProfileActor } from '@sistemazero/core/family-identity'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { CurrentActivityGuardian } from '../../domain/activity-attempts/activity-guardian-context'
import { ActivityAccessDeniedError } from '../../domain/activity-library/errors'
import { captureGuardianActionWindow } from '../../domain/guardians/guardian-action-authorization'
import { ParentAuthorityUnavailableError } from '../../domain/parent-controls/errors'
import type { ActivityAssessmentGradesRepository } from '../../domain/ports/activity-assessment-grades.port'
import type { GuardianAuthorizationAuthority } from '../../domain/ports/guardian-authorization.port'
import type { DrizzleActivityAttemptRepository } from '../../infrastructure/persistence/drizzle/activity-attempts.repository'
import type { DrizzleActivityLearningRepository } from '../../infrastructure/persistence/drizzle/activity-learning.repository'
import { authorizeGuardianAction } from '../guardians/authorize-guardian-action'
import type { ActivityAttemptService, ActivityLearnerInput } from './activity-attempt.service'

/**
 * Observations use existing attempt evidence. No diagnosis or XP. The only adult write is the
 * guardian's grade on the explained item c of the OBMEP 2nd phase (`grade`), read back into the
 * guardian report; the child's route never sees it.
 */
export class ActivityLearningService {
  constructor(
    private readonly deps: {
      attempts: Pick<ActivityAttemptService, 'learner' | 'readLicense'>
      repository: Pick<DrizzleActivityAttemptRepository, 'inLearnerRead' | 'inGuardianRead'>
      learning: Pick<
        DrizzleActivityLearningRepository,
        'report' | 'candidates' | 'assessmentReports'
      >
      guardian: GuardianAuthorizationAuthority | undefined
      /** A nota do item c; sem ela, a rota de nota responde indisponível. */
      grades?: ActivityAssessmentGradesRepository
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
    return this.deps.repository.inGuardianRead(current, profileId, async (tx, budget) => {
      const report = await this.deps.learning.report(
        tx,
        budget,
        profileId,
        query.data,
        this.deps.clock(),
        'guardian',
      )
      // O relatório por questão (com o gabarito fixado) é só do responsável e só da avaliação
      // encerrada: a em andamento continua sem resultado e a rota da criança não passa por aqui.
      const closed = report.assessments.items.filter(
        (item) => item.state === 'completed' && item.completedAt !== null,
      )
      const details = await this.deps.learning.assessmentReports(
        tx,
        budget,
        profileId,
        closed.map((item) => item.attemptId),
      )
      // A questão explicada sai com a CHAVE do desenho e da fala: o BFF troca por link curto.
      return ActivityGuardianLearningReportStoredSchema.parse({
        ...report,
        assessments: {
          ...report.assessments,
          items: report.assessments.items.map((item) => {
            const detail = closed.includes(item) ? (details.get(item.attemptId) ?? null) : null
            // Visionário, "só que fez a prova": o adulto vê a entrega, nunca os acertos.
            return detail?.shareLevel === 'done'
              ? { ...item, correctItems: null, recordedExplanations: null, report: detail }
              : { ...item, report: detail }
          }),
        },
      })
    })
  }

  /**
   * A nota do responsável no item c da 2ª fase da OBMEP do Inventor: 10, 6, 2 ou 0, uma por passo,
   * que dá para trocar. Permissão `read_progress`, a mesma de quem lê o relatório: a nota só muda o
   * que o adulto lê (o relatório do responsável), nunca o que a criança vê, faz ou recebe — o que
   * `organize_activities` (sugestões, duplas, demonstrações) e `manage_consents` (chaves, envios)
   * governam. O repositório confere tentativa, passo e resposta na mesma transação da gravação.
   */
  async grade(
    actor: ParentProfileActor,
    profileId: string,
    attemptId: string,
    stepId: string,
    raw: unknown,
  ) {
    const input = ActivityAssessmentGradeInputSchema.safeParse(raw)
    if (!input.success) throw new ValidationError('A nota precisa ser 10, 6, 2 ou 0.')
    const attempt = IdentityUuidSchema.safeParse(attemptId)
    const step = IdentityUuidSchema.safeParse(stepId)
    if (!attempt.success || !step.success) throw new ValidationError('Resposta da prova inválida.')
    if (!this.deps.grades) throw new ParentAuthorityUnavailableError()
    const authorization = await authorizeGuardianAction(this.deps.guardian, this.deps.clock, {
      actor,
      profileId,
      permission: 'read_progress',
    })
    const current = captureGuardianActionWindow(authorization, 'read_progress', this.deps.clock)
    const row = await this.deps.grades.grade(
      {
        profileId: authorization.profileId,
        attemptId: attempt.data,
        stepId: step.data,
        points: input.data.points,
        gradedBy: authorization.actor.userId,
        at: this.deps.clock(),
      },
      { validUntil: authorization.validUntil, assertCurrent: current.assertCurrent },
    )
    current.assertCurrent()
    return ActivityAssessmentGradeSchema.parse({
      attemptId: row.attemptId,
      stepId: row.stepId,
      points: row.points,
      gradedAt: row.gradedAt.toISOString(),
    })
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
