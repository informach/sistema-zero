import { InstantSchema } from '@sistemazero/core/contracts'
import { eq, sql } from 'drizzle-orm'
import { AccessDeniedError } from '../../../domain/entitlement/entitlement.errors'
import { localDateSaoPaulo } from '../../../domain/gamification/gamification'
import { weekBoundsUtc, weeklyPeriodKey } from '../../../domain/gamification/missions'
import type { CurrentParentReportDelivery } from '../../../domain/guardians/parent-report-delivery-context'
import { LearningIdentityUnavailableError } from '../../../domain/learning/learning-identity.errors'
import { LearningSubjectClassificationRequiredError } from '../../../domain/learning/learning-subject.errors'
import { ParentReportDeliveryUnavailableError } from '../../../domain/parent-controls/parent-report-delivery.errors'
import type { GuardianDashboardFacts } from '../../../domain/ports/guardian-dashboard-reader.port'
import type { ParentReportFactsReader } from '../../../domain/ports/parent-report-facts-reader.port'
import { isAdultNamespaceClosed } from './adult-namespace-lifecycle'
import type { Database } from './db'
import { readLearnerDashboardFacts } from './guardian-dashboard.reader'
import { withPrivateLearningStorage } from './private-learning-storage'
import { parentReportPrefs } from './schema'
import { transientSqlFailure } from './transient-sql-failure'

/** Same local facts as the interactive dashboard, under its own current job-purpose scope. */
export class DrizzleParentReportFactsReader implements ParentReportFactsReader {
  constructor(private readonly db: Database) {}
  async read(scope: CurrentParentReportDelivery, report: { observedAt: string }) {
    scope.assertCurrent()
    const recipient = scope.recipient,
      children = scope.children,
      checkedAt = scope.request.window.checkedAt,
      parsed = InstantSchema.safeParse(report.observedAt),
      { from } = weekBoundsUtc(weeklyPeriodKey(localDateSaoPaulo(new Date(checkedAt))))
    if (
      !parsed.success ||
      Date.parse(parsed.data) > Date.parse(checkedAt) ||
      Date.parse(parsed.data) < from.getTime()
    )
      throw new ParentReportDeliveryUnavailableError()
    const observedAt = parsed.data
    try {
      const snapshot = await withPrivateLearningStorage(() =>
        this.db.transaction(
          async (tx) => {
            const beforeSql = async () => {
              const remaining = `${Math.max(1, Math.floor(scope.deadline - scope.assertCurrent()))}ms`
              await tx.execute(
                sql`select set_config('statement_timeout',${remaining},true),set_config('lock_timeout',${remaining},true)`,
              )
              scope.assertCurrent()
            }
            await beforeSql()
            if (await isAdultNamespaceClosed(tx, recipient.accountId)) throw new AccessDeniedError()
            await beforeSql()
            const [preference] = await tx
              .select({ disabled: parentReportPrefs.disabled })
              .from(parentReportPrefs)
              .where(eq(parentReportPrefs.accountId, recipient.accountId))
              .limit(1)
            scope.assertCurrent()
            if (preference?.disabled) return { disabled: true, facts: [] }
            const result: GuardianDashboardFacts[] = []
            for (const child of children) {
              await beforeSql()
              // Revisão do C3: o perfil de origem da escola (o que a família assumiu) tem a conta
              // criadora nula e a geração pela origem da matrícula. A conferência compara a
              // proveniência inteira com IS NOT DISTINCT FROM; antes, NULL=NULL recusava o perfil e
              // derrubava o resumo da família inteira.
              const [row] = await tx.execute<{
                origin: string | null
                institutionId: string | null
                registrationId: string | null
                birth: string
                valid: boolean
                deleted: boolean
              }>(sql`
            select p.creator_account_snapshot_id as origin,p.deleted_at is not null as deleted,
              p.origin_institution_id as "institutionId",p.origin_registration_id as "registrationId",
              to_char(g.auth_created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as birth,
              g.creator_account_snapshot_id is not distinct from p.creator_account_snapshot_id and
              g.institution_origin_sha256 is not distinct from p.institution_origin_sha256 and
              g.generation_hash=encode(sha256(convert_to(case when g.creator_account_snapshot_id is null then
                jsonb_build_array('creation-subject-generation-institution-v1',g.subject_kind,g.subject_id,
                  g.institution_origin_sha256,to_char(g.auth_created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"'))
              else jsonb_build_array('creation-subject-generation-v1',g.subject_kind,g.subject_id,
                g.creator_account_snapshot_id,to_char(g.auth_created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"')) end::text,'UTF8')),'hex') as valid
            from members.canonical_learner_profiles p
            inner join members.creation_subject_generations g on g.subject_kind='learner_profile' and g.subject_id=p.profile_id
            where p.profile_id=${child.identity.profileId}::uuid`)
              const identity = child.identity
              const institution =
                identity.kind === 'learner_profile' && identity.creatorAccountSnapshotId === null
                  ? identity.provenance
                  : null
              if (
                !row ||
                row.deleted ||
                row.valid !== true ||
                row.origin !== identity.creatorAccountSnapshotId ||
                row.institutionId !== (institution?.institutionId ?? null) ||
                row.registrationId !== (institution?.registrationId ?? null) ||
                row.birth !== child.generationCreatedAt
              )
                throw new LearningSubjectClassificationRequiredError()
              const facts = await readLearnerDashboardFacts(
                tx,
                child.identity,
                () => new Date(observedAt),
                beforeSql,
              )
              scope.assertCurrent()
              if (facts.profileId !== child.identity.profileId)
                throw new ParentReportDeliveryUnavailableError()
              result.push(facts)
            }
            scope.assertCurrent()
            return { disabled: false, facts: result }
          },
          { isolationLevel: 'repeatable read', accessMode: 'read only' },
        ),
      )
      scope.assertCurrent()
      return snapshot
    } catch (error) {
      if (transientSqlFailure(error) || error instanceof LearningIdentityUnavailableError)
        throw new ParentReportDeliveryUnavailableError()
      throw error
    }
  }
}
