import { readMissionCatalogue } from '../../../application/gamification/mission-catalogue'
import { creativeToolAccessRef } from '@sistemazero/core/creations'
import { DEFAULT_PARENT_CONTROLS } from '@sistemazero/core/parent-controls'
import { and, eq, gt, isNull, sql } from 'drizzle-orm'
import { AccessCheckService } from '../../../application/access-check/access-check.service'
import type { AdultJourneyService } from '../../../application/adult-journey/adult-journey.service'
import { journeyLockViews } from '../../../application/journey-course-locking/journey-course-locking'
import type { KidsJourneyQueryService } from '../../../application/kids-journey/kids-journey-query.service'
import type { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import { independentCourseAccessReason } from '../../../domain/entitlement/independent-course-access'
import {
  CLUBE_ACCESS_REF,
  ESTUDIO_ACCESS_REF,
  LIVE_ACCESS_REF,
} from '../../../domain/gamification/missions'
import { NativeOwnGamificationUnavailableError } from '../../../domain/gamification/native-own-gamification.errors'
import { courseEnrollments } from '../../../domain/learning/course-enrollment'
import { DrizzleCourseRepository } from './course.repository'
import type { Database } from './db'
import {
  readActiveEntitlements,
  readActiveEntitlementsForReservation,
} from './entitlement.repository'
import { learningAudience, learningSubjectCoordinates } from './learning-subject-coordinates'
import { readParentControls } from './parent-controls.repository'
import { courses, liveAccessGrants, liveCohorts, liveEnrollments } from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
/** Fatos V1 de C e progresso de A; nenhum recurso positivo decide estas missões. */
export async function readNativeOwnMissionFacts(
  tx: Tx,
  context: LearningCreationContext,
  write: boolean,
  beforeSql: () => Promise<void>,
  journeys: { kids: KidsJourneyQueryService; adult: AdultJourneyService },
  privileged: boolean,
) {
  const owner = learningSubjectCoordinates(context.identity),
    audience = learningAudience(context.identity.kind),
    payer = context.financialOrigin.accountId,
    now = () => new Date(context.assertCurrent()),
    catalogue = new DrizzleCourseRepository(tx, beforeSql)
  if (write && context.identity.kind === 'learner_profile') {
    await beforeSql()
    await tx.execute(
      sql`select pg_advisory_xact_lock(hashtextextended(${`parent-controls:${owner.userId}`},0))`,
    )
  }
  await beforeSql()
  const controls =
    context.identity.kind === 'learner_profile'
      ? ((await readParentControls(tx, owner.userId)) ?? DEFAULT_PARENT_CONTROLS)
      : null
  const readActive = write ? readActiveEntitlementsForReservation : readActiveEntitlements
  if (payer !== null) await beforeSql()
  const active = payer === null ? [] : await readActive(tx, payer, now())
  for (const entry of active)
    if (entry.expiresAt) context.restrictUntil(entry.expiresAt.toISOString())
  const scoped = (ref: string) =>
    audience === 'adult' && ref === CLUBE_ACCESS_REF
      ? 'adult-clube-dos-criadores'
      : creativeToolAccessRef(ref, audience)
  const access =
    payer === null
      ? null
      : await new AccessCheckService(
          {
            listActiveByUser: async (id) => {
              if (payer === null || id !== payer) throw new NativeOwnGamificationUnavailableError()
              context.assertCurrent()
              return active
            },
          },
          now,
        ).executeQualified(payer, [scoped(CLUBE_ACCESS_REF), scoped(ESTUDIO_ACCESS_REF)])
  // Cnull comprovado não consulta A/B e não vira uma conta substituta para o serviço V1.
  const owned = new Set([...(access?.access.grants ?? []), ...(access?.access.communities ?? [])])
  let liveSeat = false
  if (payer !== null && !privileged) {
    await beforeSql()
    const statement = tx
      .select({ endsAt: liveAccessGrants.endsAt })
      .from(liveEnrollments)
      .innerJoin(liveAccessGrants, eq(liveAccessGrants.enrollmentId, liveEnrollments.id))
      .innerJoin(liveCohorts, eq(liveCohorts.id, liveEnrollments.cohortId))
      .innerJoin(courses, sql`${courses.id}::text=${liveCohorts.document}->>'courseId'`)
      .where(
        and(
          eq(liveEnrollments.accountId, payer),
          eq(liveEnrollments.learnerId, owner.userId),
          eq(liveEnrollments.status, 'active'),
          isNull(liveAccessGrants.revokedAt),
          gt(liveAccessGrants.endsAt, now()),
          sql`${liveCohorts.document}->>'status' in ('open','closed')`,
          eq(courses.audience, audience),
          eq(courses.modality, 'live'),
        ),
      )
    const seats = write ? await statement.for('share') : await statement
    liveSeat = seats.length > 0
    for (const seat of seats) context.restrictUntil(seat.endsAt.toISOString())
  }
  const hasAccess = (ref: string) =>
    privileged ||
    (ref === LIVE_ACCESS_REF
      ? liveSeat
      : !(ref === CLUBE_ACCESS_REF && controls?.clube === false) && owned.has(scoped(ref)))
  const catalogueFacts=await readMissionCatalogue({owner,audience,privileged,active,hasAccess,now,courses:catalogue,
    kids:journeys.kids,adult:journeys.adult})
  context.assertCurrent()
  return {
    hasAccess,
    ...catalogueFacts,
    clubAvailable: controls?.clube !== false,
    studioOwned: hasAccess(ESTUDIO_ACCESS_REF),
  }
}
