import type { LearnerStorageIdentity } from '@sistemazero/core/learning-identity'
import { and, count, eq, inArray, max, sql } from 'drizzle-orm'
import { localDateSaoPaulo } from '../../../domain/gamification/gamification'
import {
  monthBoundsUtc,
  monthlyPeriodKey,
  weekBoundsUtc,
  weeklyPeriodKey,
} from '../../../domain/gamification/missions'
import type { GuardianActionAuthorization } from '../../../domain/guardians/guardian-action-authorization'
import { LearningConflictError } from '../../../domain/learning/learning.errors'
import { childSkillsView } from '../../../domain/learning/skill-practice'
import type {
  GuardianDashboardCourse,
  GuardianDashboardFacts,
  GuardianDashboardReader,
} from '../../../domain/ports/guardian-dashboard-reader.port'
import { DrizzleCourseRepository } from './course.repository'
import type { Database } from './db'
import { readGamificationProfile } from './gamification-profile-read'
import { withGuardianLearningRead } from './guardian-learning-read'
import { readSkillFactsReport, readWeeklyTopicsReport } from './learning-report-facts'
import { readLearningReportSubjects } from './learning-report-subjects'
import { learningSubjectCoordinates } from './learning-subject-coordinates'
import { publishedLessonPredicate } from './published-lesson-predicate'
import {
  lessonCompletions,
  lessons,
  modules,
  studioSubmissions,
  userBadges,
  xpEvents,
} from './schema'

function nonnegativeCount(input: unknown): number {
  const value =
    typeof input === 'number'
      ? input
      : typeof input === 'string' && /^\d+$/.test(input)
        ? Number(input)
        : NaN
  if (!Number.isSafeInteger(value) || value < 0) throw new LearningConflictError()
  return value
}

/** One guardian-authorized readonly snapshot for all local report facts. No nested/global reads. */
export class DrizzleGuardianDashboardReader implements GuardianDashboardReader {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date,
  ) {}

  read(authorization: GuardianActionAuthorization): Promise<GuardianDashboardFacts> {
    return withGuardianLearningRead(this.db, authorization, this.clock, (tx, identity, beforeSql) =>
      readLearnerDashboardFacts(tx, identity, this.clock, beforeSql),
    )
  }
}

/** Projection only. The caller must retain its own purpose, current window and RR transaction. */
export async function readLearnerDashboardFacts(
  tx: Parameters<Parameters<Database['transaction']>[0]>[0],
  identity: LearnerStorageIdentity,
  clock: () => Date,
  beforeSql: () => Promise<void> = async () => {},
): Promise<GuardianDashboardFacts> {
  const owner = learningSubjectCoordinates(identity),
    now = clock(),
    today = localDateSaoPaulo(now)
  const { from: weekFrom } = weekBoundsUtc(weeklyPeriodKey(today)),
    { from: monthFrom } = monthBoundsUtc(monthlyPeriodKey(today))
  const since = weekFrom < monthFrom ? weekFrom : monthFrom
  const qualified = await readLearningReportSubjects(tx, identity, beforeSql)
  const catalogue = new DrizzleCourseRepository(tx)
  await beforeSql()
  const courses = await catalogue.listPublishedCourses('kids')
  const courseIds = courses.map((course) => course.id)
  const gamification = await readGamificationProfile(tx, owner.userId, 'kids', beforeSql)
  if (courseIds.length) await beforeSql()
  const totals = courseIds.length
    ? await catalogue.countPublishedLessonsByCourseIds(courseIds)
    : new Map<string, number>()
  if (qualified.length && courseIds.length) await beforeSql()
  const completions =
    qualified.length && courseIds.length
      ? await tx
          .select({
            courseId: lessons.courseId,
            total: count(),
            lastAt: max(lessonCompletions.completedAt),
          })
          .from(lessonCompletions)
          .innerJoin(lessons, eq(lessons.id, lessonCompletions.lessonId))
          .innerJoin(modules, eq(modules.id, lessons.moduleId))
          .where(
            and(
              eq(lessonCompletions.subjectKind, owner.subjectKind),
              eq(lessonCompletions.userId, owner.userId),
              inArray(lessons.id, qualified),
              inArray(lessons.courseId, courseIds),
              publishedLessonPredicate(),
            ),
          )
          .groupBy(lessons.courseId)
      : []
  const topics = await readWeeklyTopicsReport(
    tx,
    owner.accountId,
    owner.userId,
    'kids',
    weekFrom,
    now,
    qualified,
    beforeSql,
  )
  const skills = await readSkillFactsReport(
    tx,
    owner.accountId,
    owner.userId,
    'kids',
    since,
    now,
    qualified,
    beforeSql,
  )
  await beforeSql()
  const aggregates = await tx.execute<{
    xpEarned: string
    lessonsCompleted: string
    quizzesPassed: string
    badgesCount: string
    badgesUnlocked: string
    submissionsCount: string
    submissionsSubmitted: string
  }>(sql`
      select event_totals.*, badge_totals.*, submission_totals.* from
      (select coalesce(sum(${xpEvents.amount}),0)::text as "xpEarned",
         (count(*) filter (where ${xpEvents.sourceType}='lesson_complete'))::text as "lessonsCompleted",
         (count(*) filter (where ${xpEvents.sourceType}='quiz_passed'))::text as "quizzesPassed"
       from ${xpEvents} where ${xpEvents.userId}=${owner.userId}::uuid
         and ${xpEvents.audience}='kids'
         and ${xpEvents.createdAt}>=${weekFrom.toISOString()}::timestamptz
         and ${xpEvents.createdAt}<${now.toISOString()}::timestamptz) event_totals
      cross join
      (select count(*)::text as "badgesCount",
         (count(*) filter (where ${userBadges.unlockedAt}>=${weekFrom.toISOString()}::timestamptz
           and ${userBadges.unlockedAt}<${now.toISOString()}::timestamptz))::text as "badgesUnlocked"
       from ${userBadges} where ${userBadges.userId}=${owner.userId}::uuid
         and ${userBadges.audience}='kids') badge_totals
      cross join
      (select count(*)::text as "submissionsCount",
         (count(*) filter (where ${studioSubmissions.submittedAt}>=${weekFrom.toISOString()}::timestamptz
           and ${studioSubmissions.submittedAt}<${now.toISOString()}::timestamptz))::text as "submissionsSubmitted"
       from ${studioSubmissions} where ${studioSubmissions.userId}=${owner.userId}::uuid
         and ${inArray(studioSubmissions.lessonId, qualified)}) submission_totals
    `)
  if (gamification && gamification.accountId !== owner.accountId) throw new LearningConflictError()
  const row = aggregates[0]
  if (!row) throw new LearningConflictError()
  const completedByCourse = new Map(
    completions.map((row) => [row.courseId, nonnegativeCount(row.total)]),
  )
  const lastByCourse = new Map(
    completions.map((row) => [row.courseId, row.lastAt ? new Date(row.lastAt).getTime() : 0]),
  )
  let coursesInProgress = 0,
    coursesCompleted = 0
  const started: (GuardianDashboardCourse & { lastAt: number })[] = []
  for (const course of courses) {
    const total = totals.get(course.id) ?? 0,
      done = completedByCourse.get(course.id) ?? 0
    if (total === 0) continue
    if (done >= total) coursesCompleted++
    else if (done > 0) {
      coursesInProgress++
      started.push({
        courseId: course.id,
        title: course.title,
        currentLesson: Math.min(done + 1, total),
        totalLessons: total,
        completedLessons: done,
        lastAt: lastByCourse.get(course.id) ?? 0,
      })
    }
  }
  const inProgress = started
    .sort((a, b) => b.lastAt - a.lastAt)
    .slice(0, 20)
    .map(({ lastAt: _lastAt, ...course }) => course)
  return {
    profileId: owner.userId,
    gamification,
    badgesCount: nonnegativeCount(row.badgesCount),
    coursesInProgress,
    coursesCompleted,
    courses: inProgress,
    submissionsCount: nonnegativeCount(row.submissionsCount),
    learningTopics: topics.topics,
    skills: childSkillsView(skills.facts, { weekFrom, monthFrom }),
    limits: { skills: skills.limited, topics: topics.limited },
    week: {
      xpEarned: nonnegativeCount(row.xpEarned),
      lessonsCompleted: nonnegativeCount(row.lessonsCompleted),
      quizzesPassed: nonnegativeCount(row.quizzesPassed),
      badgesUnlocked: nonnegativeCount(row.badgesUnlocked),
      submissionsSubmitted: nonnegativeCount(row.submissionsSubmitted),
    },
  }
}
