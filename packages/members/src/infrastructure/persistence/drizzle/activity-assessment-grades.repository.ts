import { and, eq, not, sql } from 'drizzle-orm'
import { ActivityAssessmentGradeNotFoundError } from '../../../domain/activity-attempts/activity-assessment-grade.errors'
import { assertAssessmentGradable } from '../../../domain/activity-attempts/assessment-grade-rules'
import type {
  ActivityAssessmentGradeCommand,
  ActivityAssessmentGradeRow,
  ActivityAssessmentGradesRepository,
  ActivityAssessmentGradeWindow,
} from '../../../domain/ports/activity-assessment-grades.port'
import { canonicalLearnerProfiles } from './canonical-learner-profile.schema'
import type { Database } from './db'
import { hasLearnerProfileErasureFence } from './learner-profile-erasure-state'
import { withPrivateLearningStorage } from './private-learning-storage'
import { realizadorAttempt } from './realizador-attempt'
import { activityAssessmentGrades, activityAttempts } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]

/**
 * A nota do responsável no item c da 2ª fase da OBMEP do Inventor (18/12/2026). Uma transação: o
 * perfil vivo, a tentativa travada (`for share`: a exclusão e a junção, que a mudam com `for update`,
 * esperam a nota terminar, e a nota que chega depois não acha mais a tentativa), o passo na revisão
 * FIXADA, a última resposta da própria criança e a gravação (troca a nota que já havia).
 */
export class DrizzleActivityAssessmentGradesRepository
  implements ActivityAssessmentGradesRepository
{
  constructor(private readonly db: Database) {}

  grade(
    command: ActivityAssessmentGradeCommand,
    window: ActivityAssessmentGradeWindow,
  ): Promise<ActivityAssessmentGradeRow> {
    return withPrivateLearningStorage(() =>
      this.db.transaction(async (tx) => {
        const budget = async () => {
          const remaining = Math.max(
            1,
            Math.floor(Date.parse(window.validUntil) - window.assertCurrent()),
          )
          await tx.execute(sql`select set_config('statement_timeout', ${`${remaining}ms`}, true),
            set_config('lock_timeout', ${`${remaining}ms`}, true)`)
        }
        await this.assertGradable(tx, command, budget)
        await budget()
        const [row] = await tx
          .insert(activityAssessmentGrades)
          .values({
            attemptId: command.attemptId,
            stepId: command.stepId,
            profileId: command.profileId,
            points: command.points,
            gradedBy: command.gradedBy,
            gradedAt: command.at,
          })
          .onConflictDoUpdate({
            target: [activityAssessmentGrades.attemptId, activityAssessmentGrades.stepId],
            set: {
              points: command.points,
              gradedBy: command.gradedBy,
              gradedAt: command.at,
            },
          })
          .returning({
            attemptId: activityAssessmentGrades.attemptId,
            stepId: activityAssessmentGrades.stepId,
            points: activityAssessmentGrades.points,
            gradedAt: activityAssessmentGrades.gradedAt,
          })
        if (!row) throw new ActivityAssessmentGradeNotFoundError()
        window.assertCurrent()
        return row
      }),
    )
  }

  private async assertGradable(
    tx: Tx,
    command: ActivityAssessmentGradeCommand,
    budget: () => Promise<void>,
  ) {
    // Perfil excluído ou com a exclusão em curso: "não encontrado", como a guarda recusada.
    if (await hasLearnerProfileErasureFence(tx, command.profileId, budget))
      throw new ActivityAssessmentGradeNotFoundError()
    await budget()
    const [profile] = await tx
      .select({ deletedAt: canonicalLearnerProfiles.deletedAt })
      .from(canonicalLearnerProfiles)
      .where(eq(canonicalLearnerProfiles.profileId, command.profileId))
      .limit(1)
    if (profile?.deletedAt) throw new ActivityAssessmentGradeNotFoundError()

    await budget()
    const [attempt] = await tx
      .select({
        profileId: activityAttempts.profileId,
        state: activityAttempts.state,
        completedAt: activityAttempts.completedAt,
        revisionId: activityAttempts.revisionId,
        variantId: activityAttempts.variantId,
      })
      .from(activityAttempts)
      .where(and(eq(activityAttempts.id, command.attemptId), not(realizadorAttempt)))
      .limit(1)
      .for('share')
    if (!attempt || attempt.profileId !== command.profileId)
      throw new ActivityAssessmentGradeNotFoundError()
    await budget()
    const [pinned] = await tx.execute<{ mode: string | null; step: unknown }>(sql`
      select coalesce(chosen.v->'interactionPolicy'->>'mode','mastery') as mode,
        (select s from jsonb_array_elements(chosen.v->'steps') s
          where lower(s->>'id')=${command.stepId} limit 1) as step
      from members.activity_revisions r
      cross join lateral (select v from jsonb_array_elements(r.content->'variants') v
        where v->>'id'=${attempt.variantId} limit 1) chosen
      where r.id=${attempt.revisionId}::uuid`)
    await budget()
    const [latest] = await tx.execute<{ result: string; payload: unknown }>(sql`
      select e.result, e.interaction_payload as payload
      from members.participation_evidence e
      where e.attempt_id=${command.attemptId}::uuid and e.actor_id=${command.profileId}::uuid
        and e.step_id=${command.stepId}::uuid and e.kind='interactive_response'
      order by e.sequence desc limit 1`)
    assertAssessmentGradable({
      profileId: command.profileId,
      attempt: {
        profileId: attempt.profileId,
        state: attempt.state,
        completed: attempt.completedAt !== null,
      },
      mode: pinned?.mode ?? null,
      step: pinned?.step ?? null,
      latest: latest ?? null,
    })
  }
}
