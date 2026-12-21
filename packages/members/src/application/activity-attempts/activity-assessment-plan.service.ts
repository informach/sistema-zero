import {
  type ActivityAssessmentPlan,
  ActivityAssessmentPlanInputSchema,
  ActivityAssessmentPlanSchema,
  ASSESSMENT_PLAN_DEFAULT,
} from '@sistemazero/core/activity-learning'
import { ValidationError } from '@sistemazero/core/errors'
import { ActivityAssessmentPlanClosedError } from '../../domain/activity-attempts/activity-assessment-plan.errors'
import type {
  ActivityAssessmentPlanRow,
  ActivityAssessmentPlansRepository,
} from '../../domain/ports/activity-assessment-plans.port'
import type { ActivityAttemptService, ActivityLearnerInput } from './activity-attempt.service'

/**
 * O plano da prova do Arquiteto (Simulado do Arquiteto, 18/12/2026): a criança escolhe a estratégia
 * (na ordem ou em duas voltas) e a meta por trecho, e decide se mostra o processo da prova ao
 * responsável. A leitura e a gravação passam pela mesma conferência do player (sessão de estudo,
 * dona da tentativa e licença atual). O responsável só vê o processo com `shareProcess`; sem
 * plano gravado, o processo fica guardado.
 */
export class ActivityAssessmentPlanService {
  constructor(
    private readonly deps: {
      attempts: Pick<ActivityAttemptService, 'readForAssessmentPlan'>
      repository: ActivityAssessmentPlansRepository
      clock: () => Date
    },
  ) {}

  async read(input: ActivityLearnerInput, attemptId: string): Promise<ActivityAssessmentPlan> {
    const current = await this.deps.attempts.readForAssessmentPlan(input, attemptId)
    if (!current.assessment)
      throw new ActivityAssessmentPlanClosedError('Esta atividade não é uma prova.')
    const row = await this.deps.repository.read(current.attemptId, current.profileId)
    current.learner.assertCurrent()
    return view(current.attemptId, row, this.deps.clock())
  }

  async write(
    input: ActivityLearnerInput,
    attemptId: string,
    raw: unknown,
  ): Promise<ActivityAssessmentPlan> {
    const parsed = ActivityAssessmentPlanInputSchema.safeParse(raw)
    if (!parsed.success) throw new ValidationError('Plano inválido para esta prova.')
    const current = await this.deps.attempts.readForAssessmentPlan(input, attemptId)
    const row = await this.deps.repository.write({
      attemptId: current.attemptId,
      profileId: current.profileId,
      input: parsed.data,
      at: this.deps.clock(),
    })
    current.learner.assertCurrent()
    return view(current.attemptId, row, this.deps.clock())
  }
}

function view(attemptId: string, row: ActivityAssessmentPlanRow | null, now: Date) {
  return ActivityAssessmentPlanSchema.parse({
    attemptId,
    strategy: row?.strategy ?? ASSESSMENT_PLAN_DEFAULT.strategy,
    goalMinutes: row?.goalMinutes ?? ASSESSMENT_PLAN_DEFAULT.goalMinutes,
    shareProcess: row?.shareProcess ?? ASSESSMENT_PLAN_DEFAULT.shareProcess,
    shareLevel: row?.shareLevel ?? ASSESSMENT_PLAN_DEFAULT.shareLevel,
    todaySections: row?.todaySections ?? ASSESSMENT_PLAN_DEFAULT.todaySections,
    calculator: row?.calculator ?? ASSESSMENT_PLAN_DEFAULT.calculator,
    updatedAt: (row?.updatedAt ?? now).toISOString(),
  })
}
