import {
  ASSESSMENT_PLAN_DEFAULT,
  REALIZADOR_SIMULADO_FAMILY_PREFIX,
} from '@sistemazero/core/activity-learning'
import { ValidationError } from '@sistemazero/core/errors'
import { and, eq, sql } from 'drizzle-orm'
import { ActivityAssessmentPlanClosedError } from '../../../domain/activity-attempts/activity-assessment-plan.errors'
import { attemptErrors } from '../../../domain/activity-attempts/attempt'
import type {
  ActivityAssessmentPlanRow,
  ActivityAssessmentPlansRepository,
} from '../../../domain/ports/activity-assessment-plans.port'
import { canonicalLearnerProfiles } from './canonical-learner-profile.schema'
import type { Database } from './db'
import { hasLearnerProfileErasureFence } from './learner-profile-erasure-state'
import { withPrivateLearningStorage } from './private-learning-storage'
import { activityAssessmentPlans, activityAttempts } from './schema'

const OPEN_STATES = ['created', 'in_progress', 'paused', 'ready_for_review']

const columns = {
  attemptId: activityAssessmentPlans.attemptId,
  strategy: activityAssessmentPlans.strategy,
  goalMinutes: activityAssessmentPlans.goalMinutes,
  shareProcess: activityAssessmentPlans.shareProcess,
  shareLevel: activityAssessmentPlans.shareLevel,
  todaySections: activityAssessmentPlans.todaySections,
  calculator: activityAssessmentPlans.calculator,
  updatedAt: activityAssessmentPlans.updatedAt,
}

/**
 * O plano da prova do Arquiteto (18/12/2026, migration 0339). A gravação é uma transação: o perfil
 * vivo, a tentativa travada `for share` (a exclusão e a junção esperam; a gravação que chega depois
 * não acha mais a tentativa), o modo avaliação e, para a estratégia e a meta, a prova aberta.
 */
export class DrizzleActivityAssessmentPlansRepository implements ActivityAssessmentPlansRepository {
  constructor(private readonly db: Database) {}

  async read(attemptId: string, profileId: string): Promise<ActivityAssessmentPlanRow | null> {
    return withPrivateLearningStorage(async () => {
      const [row] = await this.db
        .select(columns)
        .from(activityAssessmentPlans)
        .where(
          and(
            eq(activityAssessmentPlans.attemptId, attemptId),
            eq(activityAssessmentPlans.profileId, profileId),
          ),
        )
        .limit(1)
      return row ?? null
    })
  }

  write(command: Parameters<ActivityAssessmentPlansRepository['write']>[0]) {
    return withPrivateLearningStorage(() =>
      this.db.transaction(async (tx) => {
        await tx.execute(sql`select set_config('lock_timeout', '3000ms', true)`)
        if (await hasLearnerProfileErasureFence(tx, command.profileId, async () => {}))
          throw attemptErrors.notFound()
        const [profile] = await tx
          .select({ deletedAt: canonicalLearnerProfiles.deletedAt })
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, command.profileId))
          .limit(1)
        if (profile?.deletedAt) throw attemptErrors.notFound()
        const [attempt] = await tx
          .select({
            profileId: activityAttempts.profileId,
            state: activityAttempts.state,
            mode: sql<string | null>`${activityAttempts.policy}->>'interactionMode'`,
            // A prova do Realizador (a família da revisão fixada): só ela aceita "sem meta" e a
            // escolha da calculadora.
            realizador: sql<boolean>`exists (select 1 from members.activity_revisions r
              cross join lateral jsonb_array_elements(r.content->'variants') v
              cross join lateral jsonb_array_elements(v->'steps') s
              where r.id=${activityAttempts.revisionId} and v->>'id'=${activityAttempts.variantId}::text
                and starts_with(s->'learning'->>'problemFamilyKey', ${REALIZADOR_SIMULADO_FAMILY_PREFIX}))`,
          })
          .from(activityAttempts)
          .where(eq(activityAttempts.id, command.attemptId))
          .limit(1)
          .for('share')
        if (!attempt || attempt.profileId !== command.profileId) throw attemptErrors.notFound()
        if (attempt.mode !== 'assessment')
          throw new ActivityAssessmentPlanClosedError('Esta atividade não é uma prova.')
        if (
          !attempt.realizador &&
          (command.input.goalMinutes === 0 || command.input.calculator !== undefined)
        )
          throw new ValidationError('Plano inválido para esta prova.')
        // O nível do adulto (como o "mostrar o processo") muda também depois de entregar; a
        // estratégia, a meta e o plano do dia, só com a prova aberta.
        const changesPlan =
          command.input.strategy !== undefined ||
          command.input.goalMinutes !== undefined ||
          command.input.todaySections !== undefined ||
          command.input.calculator !== undefined
        if (changesPlan && !OPEN_STATES.includes(attempt.state))
          throw new ActivityAssessmentPlanClosedError()
        const [current] = await tx
          .select(columns)
          .from(activityAssessmentPlans)
          .where(eq(activityAssessmentPlans.attemptId, command.attemptId))
          .limit(1)
        const next = {
          strategy: command.input.strategy ?? current?.strategy ?? ASSESSMENT_PLAN_DEFAULT.strategy,
          goalMinutes:
            command.input.goalMinutes ??
            current?.goalMinutes ??
            ASSESSMENT_PLAN_DEFAULT.goalMinutes,
          // Gravar o nível mantém o `share_process` em sincronia (o processo é o nível "process").
          shareProcess:
            command.input.shareLevel !== undefined
              ? command.input.shareLevel === 'process'
              : (command.input.shareProcess ??
                current?.shareProcess ??
                ASSESSMENT_PLAN_DEFAULT.shareProcess),
          shareLevel:
            command.input.shareLevel ??
            (command.input.shareProcess !== undefined
              ? null
              : (current?.shareLevel ?? ASSESSMENT_PLAN_DEFAULT.shareLevel)),
          todaySections:
            command.input.todaySections !== undefined
              ? command.input.todaySections
              : (current?.todaySections ?? ASSESSMENT_PLAN_DEFAULT.todaySections),
          calculator:
            command.input.calculator ?? current?.calculator ?? ASSESSMENT_PLAN_DEFAULT.calculator,
        }
        const [row] = await tx
          .insert(activityAssessmentPlans)
          .values({
            attemptId: command.attemptId,
            profileId: command.profileId,
            ...next,
            updatedAt: command.at,
          })
          .onConflictDoUpdate({
            target: activityAssessmentPlans.attemptId,
            set: { ...next, updatedAt: command.at },
          })
          .returning(columns)
        if (!row) throw attemptErrors.notFound()
        return row
      }),
    )
  }
}
