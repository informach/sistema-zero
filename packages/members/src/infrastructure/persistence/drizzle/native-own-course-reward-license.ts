import { resourcesCovering } from '@sistemazero/core/access-rights'
import { sql } from 'drizzle-orm'
import { licenseCoverage } from '../../../domain/access-rights/access-decision'
import type { Course } from '../../../domain/course/course'
import type { LearningCreationContext } from '../../../domain/creations/learning-creation-context'
import { AccessDeniedError } from '../../../domain/entitlement/entitlement.errors'
import { INDEPENDENT_JOURNEY_COURSES } from '../../../domain/entitlement/independent-course-access'
import { NativeOwnGamificationUnavailableError } from '../../../domain/gamification/native-own-gamification.errors'
import { DrizzleAccessRightsRepository } from './access-rights.repository'
import type { Database } from './db'
import { readOpenLearningLiveSeatsForReward } from './learning-live-lesson.reader'
import { readProfileLicenseEvidenceOn } from './profile-license-evidence'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
/** Recorded school-origin profiles need the actual allocation again at the reward effect. */
export async function assertNativeRecordedCourseRewardOn(
  tx: Tx,
  context: LearningCreationContext,
  course: Pick<Course, 'id' | 'slug' | 'origin'>,
  budget: () => Promise<void>,
) {
  if (context.identity.kind !== 'learner_profile' || !context.requiresProfileAllocation)
    throw new AccessDeniedError()
  const resources = [
    { kind: 'course' as const, courseId: course.id },
    ...(course.origin === 'shared_journey'
      ? [{ kind: 'journey' as const, audience: 'kids' as const }]
      : []),
  ]
  for (const resource of resources) {
    const coverage = await readProfileLicenseEvidenceOn(
      tx,
      {
        profileId: context.identity.profileId,
        resource,
        action: 'read',
      },
      () => context.assertCurrent(),
      budget,
      true,
    )
    if (coverage.state === 'unavailable') throw new NativeOwnGamificationUnavailableError()
    if (coverage.state !== 'covered') continue
    if (coverage.validUntil !== null)
      context.restrictUntil(new Date(coverage.validUntil).toISOString())
    return {
      independent:
        INDEPENDENT_JOURNEY_COURSES.has(course.slug) &&
        coverage.grants.some((item) => item.grant.resource.kind === 'course'),
    }
  }
  throw new AccessDeniedError()
}
/** Só o ramo ao vivo, que já usa licença positiva + vaga. Recorded continua no guard V1. */
export async function assertNativeLiveCourseRewardOn(
  tx: Tx,
  context: LearningCreationContext,
  courseId: string,
  lessonIds: readonly string[],
  budget: () => Promise<void>,
) {
  if (context.identity.kind !== 'learner_profile') throw new AccessDeniedError()
  const profileId = context.identity.profileId,
    resource = { kind: 'course' as const, courseId },
    covering = sql.join(
      resourcesCovering(resource).map((item) => sql`${JSON.stringify(item)}::jsonb`),
      sql`,`,
    ),
    eligible = sql`g.resource in (${covering}) and
      ((g.beneficiary_kind='profile' and g.beneficiary_id=${profileId}::uuid) or exists(
        select 1 from members.profile_allocations a where a.source_kind=g.source_kind and a.source_id=g.source_id
          and a.profile_id=${profileId}::uuid and a.state='active'))`
  // Ordem dos escritores da fonte: source → grant → allocation. Não adquire mutex de C.
  await budget()
  const sources = await tx.execute<{
    kind: string
    id: string
  }>(sql`select s.kind,s.id from members.access_grant_sources s
    where exists(select 1 from members.access_grants g where g.source_kind=s.kind and g.source_id=s.id and ${eligible})
    order by s.kind,s.id for share`)
  const keys = new Set(sources.map((source) => `${source.kind}:${source.id}`))
  await budget()
  const grants = await tx.execute<{
    id: string
  }>(sql`select g.id from members.access_grants g where ${eligible}
    order by g.id for share`)
  const ids = new Set(grants.map((grant) => grant.id))
  await budget()
  await tx.execute(sql`select a.id from members.profile_allocations a where a.profile_id=${profileId}::uuid
    and a.state='active' order by a.id for share`)
  const selection = { profileId, resource, action: 'read' as const }
  await budget()
  const evidence = await new DrizzleAccessRightsRepository(tx).evidence(selection),
    coverage = licenseCoverage(
      selection,
      evidence.filter(
        (item) =>
          ids.has(item.grant.id) && keys.has(`${item.grant.source.kind}:${item.grant.source.id}`),
      ),
      new Date(context.assertCurrent()),
    )
  if (coverage.state === 'unavailable') throw new NativeOwnGamificationUnavailableError()
  if (coverage.state !== 'covered') throw new AccessDeniedError()
  if (coverage.validUntil !== null)
    context.restrictUntil(new Date(coverage.validUntil).toISOString())
  const seats = await readOpenLearningLiveSeatsForReward(
      tx,
      { profileId, courseId, now: new Date(context.assertCurrent()) },
      budget,
    ),
    byLesson = new Map(seats.map((seat) => [seat.lessonId, seat.endsAt]))
  if (!lessonIds.length || lessonIds.some((id) => !byLesson.has(id)))
    throw new AccessDeniedError('As vagas atuais não cobrem esta unidade.')
  for (const id of lessonIds) {
    const end = byLesson.get(id)
    if (!end) throw new AccessDeniedError()
    context.restrictUntil(end.toISOString())
  }
}
