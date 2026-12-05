import { AsyncLocalStorage } from 'node:async_hooks'
import { randomUUID } from 'node:crypto'
import { type CourseLearner, courseLearnerOf } from '@sistemazero/core/course/learner'
import { isPaidCodePlanEntitlement } from '@sistemazero/core/family-tier'
import { ForbiddenError } from '@sistemazero/core/http'
import type { LearningStorageContext } from '@sistemazero/core/learning-identity'
import type { Logger } from '@sistemazero/core/logging'
import { type AvatarConfig, defaultAvatarConfig } from '../../src/domain/avatar/avatar-config'
import type { CertificateRecord } from '../../src/domain/certificate/certificate'
import { artSlotFillers, lessonArtSlotBlocks } from '../../src/domain/course/art-slot-course'
import { blockRevisionFingerprint } from '../../src/domain/course/block-revision'
import {
  type Course,
  type CourseAudience,
  type CourseLevel,
  type CourseTrack,
  isCourseAccessible,
  type Lesson,
  type LessonAttachment,
  type LessonBlock,
  type LessonWithContent,
  type Module,
  type ModuleWithLessons,
} from '../../src/domain/course/course'
import {
  CloneSameAudienceError,
  CourseConflictError,
  CourseModalityLockedError,
  DuplicateSlugError,
  JourneySlotConflictError,
  NoShowcaseBlockError,
} from '../../src/domain/course/course.errors'
import {
  type CourseDistributionChoice,
  distributionFromChoice,
} from '../../src/domain/course/course-distribution'
import type {
  CertificateBlock,
  LessonBlockContent,
  LessonBlockKind,
} from '../../src/domain/course/lesson-block'
import {
  isCompletionGatingBlock,
  type PintaBlock,
  pintaAssetKindOf,
  remapBlockAttachmentIds,
  toMemberFacingStudioContent,
} from '../../src/domain/course/lesson-block'
import { type QuizAttemptSummary, quizGateFingerprint } from '../../src/domain/course/quiz'
import {
  assertNoLegacyStudioExamples,
  preserveStudioExamplesForLegacyWrite,
} from '../../src/domain/course/studio-project-examples'
import {
  EntitlementAggregate,
  type EntitlementState,
} from '../../src/domain/entitlement/entitlement.aggregate'
import { EntitlementReadModel } from '../../src/domain/entitlement/entitlement-read-model'
import { familyTierOfEntitlements } from '../../src/domain/entitlement/family-tier'
import type { BadgeSlug } from '../../src/domain/gamification/badges'
import {
  applyDailyCap,
  DAILY_COIN_CAP,
  streakMilestoneCoins,
} from '../../src/domain/gamification/coins'
import {
  advanceStreak,
  avatarStyleBadgeSlugs,
  challengeBadgeSlugs,
  clubeBadgeSlugs,
  coinsSaverBadgeSlugs,
  courseBadgeSlugs,
  liveCourseBadgeSlugs,
  liveEncounterBadgeSlugs,
  localDateSaoPaulo,
  muralCommenterBadgeSlugs,
  pensaDefinitionBadgeSlugs,
  pensaProjectBadgeSlugs,
  playsBadgeSlugs,
  quizPerfectBadgeSlugs,
  remixBadgeSlugs,
  roomDecoratorBadgeSlugs,
  showcaseBadgeSlugs,
  streakBadgeSlugs,
  studioMasteryBadgeSlugs,
} from '../../src/domain/gamification/gamification'
import {
  courseTier,
  emptyQualifyingByTier,
  type QualifyingByTier,
} from '../../src/domain/gamification/levels'
import { type MissionGoalType, weeklyPeriodKey } from '../../src/domain/gamification/missions'
import { studioUnlockRevision } from '../../src/domain/gamification/studio-unlock-revision'
import { captureLearningStorageWindow } from '../../src/domain/learning/learning-storage-window'
import type { LessonFactKind } from '../../src/domain/learning/legacy-lesson-fact-kind'
import type {
  AnalyticsRepository,
  CourseLessonCount,
  LessonFunnelRow,
} from '../../src/domain/ports/analytics-repository.port'
import type { AvatarRepository } from '../../src/domain/ports/avatar-repository.port'
import type { CatalogGateway, ResolvedOffer } from '../../src/domain/ports/catalog-gateway.port'
import type { CertificateRepository } from '../../src/domain/ports/certificate-repository.port'
import type {
  AttachmentFields,
  CloneCourseOverrides,
  ContentAdminRepository,
  CourseFields,
  LessonFields,
  ListCoursesAdminFilter,
  ModuleFields,
} from '../../src/domain/ports/content-admin-repository.port'
import type {
  CourseRatingRepository,
  CourseRatingUpsert,
  MemberCourseRating,
} from '../../src/domain/ports/course-rating-repository.port'
import type { CourseRepository } from '../../src/domain/ports/course-repository.port'
import type { CourseEntitlementReadDecision } from '../../src/domain/ports/entitlement-access-read.port'
import type {
  EntitlementRepository,
  ListMembersFilter,
  ListMembersResult,
  MemberSummary,
} from '../../src/domain/ports/entitlement-repository.port'
import {
  type AwardInput,
  type AwardResult,
  type AwardXpEventInput,
  type ClaimMissionInput,
  type ClaimMissionResult,
  type CourseMilestones,
  type GamificationProfileRecord,
  type GamificationRanking,
  type GamificationRankingEntry,
  type GamificationRankingPage,
  type GamificationRepository,
  type JourneyCourseState,
  type LeagueMembershipRecord,
  type ListGamificationRankingInput,
  MAX_STREAK_FREEZES,
  type SpendCoinsInput,
  type SpendCoinsResult,
  type XpEventInput,
} from '../../src/domain/ports/gamification-repository.port'
import type { LearningOwner } from '../../src/domain/ports/learning-repository.port'
import type { ParentReportRepository } from '../../src/domain/ports/parent-report-repository.port'
import type { ProcessedWebhookRepository } from '../../src/domain/ports/processed-webhook-repository.port'
import type {
  ProgressRepository,
  RecentLessonActivity,
} from '../../src/domain/ports/progress-repository.port'
import type {
  QuizAttemptRecord,
  QuizAttemptRepository,
  RecentQuizAttempt,
} from '../../src/domain/ports/quiz-attempt-repository.port'
import type { RoomRepository } from '../../src/domain/ports/room-repository.port'
import type {
  RecentStudioSubmission,
  StudioSubmissionCourseRow,
  StudioSubmissionDetail,
  StudioSubmissionGlobalFilter,
  StudioSubmissionGlobalRow,
  StudioSubmissionRecord,
  StudioSubmissionRepository,
  StudioSubmissionState,
  StudioSubmissionSummary,
  StudioSubmissionWriteResult,
} from '../../src/domain/ports/studio-submission-repository.port'
import type {
  StudioBlockGrant,
  StudioUnlockRepository,
} from '../../src/domain/ports/studio-unlock-repository.port'
import type {
  AdminThreadsFilter,
  AppendMessageInput,
  EnsureThreadInput,
  MarkAllReadFilter,
  TeacherMessageRecord,
  TeacherThreadRecord,
  TeacherThreadRepository,
  TeacherThreadSummary,
} from '../../src/domain/ports/teacher-thread-repository.port'
import type { VideoPositionRepository } from '../../src/domain/ports/video-position-repository.port'
import type { CourseRating } from '../../src/domain/rating/course-rating'
import {
  type RoomState,
  TROPHY_FOR_BADGE,
  TROPHY_SHELF_ITEM_ID,
} from '../../src/domain/room/room-catalog'
import {
  reconcileStudioChainEnvironment,
  type StudioChainCandidate,
  type StudioChainEnvironment,
  studioChainCandidate,
} from '../../src/domain/studio/chain-environment'
import {
  learningAudience,
  learningSubjectCoordinates,
} from '../../src/infrastructure/persistence/drizzle/learning-subject-coordinates'

export const silentLogger: Logger = {
  debug() {},
  info() {},
  warn() {},
  error() {},
}

function cloneState(s: EntitlementState): EntitlementState {
  return { ...s, snapshot: { ...s.snapshot } }
}

// Espelho do Drizzle: editar bloco NUNCA apaga entregas — quiz apaga TENTATIVAS
// quando as questões/nota mudam; Estúdio e Pinta não tocam a entrega.

function isActive(s: EntitlementState, now: Date): boolean {
  return s.status === 'active' && (s.expiresAt === null || s.expiresAt.getTime() > now.getTime())
}

function hasEntitlementUniqueConflict(a: EntitlementState, b: EntitlementState): boolean {
  return (
    a.idempotencyKey === b.idempotencyKey ||
    (a.userId === b.userId &&
      a.productId === b.productId &&
      a.sourceKind === b.sourceKind &&
      a.sourceId === b.sourceId)
  )
}

/** In-memory test seeds explicitly supply fixture authority; this is never a historical SQL
 * qualification path. Actual provenance, gaps and refunds are exercised through real SQL tests. */
function fixtureAccessModel(state: EntitlementState, now: Date) {
  return EntitlementReadModel.capture(structuredClone(state), {
    status: 'active',
    authority: state.sourceKind === 'manual' ? 'independent' : 'licensed',
    evaluatedAt: now.toISOString(),
    window: {
      startsAt: state.grantedAt.toISOString(),
      endsAt: state.expiresAt?.toISOString() ?? null,
    },
  })
}

/** Vitalícia (expiresAt nulo) > validade mais distante. Espelha a ordenação do SQL. */
function isStrongerState(a: EntitlementState, b: EntitlementState): boolean {
  if (a.expiresAt === null) return true
  if (b.expiresAt === null) return false
  return a.expiresAt.getTime() > b.expiresAt.getTime()
}

export class InMemoryEntitlementRepository implements EntitlementRepository {
  constructor(private readonly parentCourseRefs: () => readonly string[] = () => []) {}
  readonly byId = new Map<string, EntitlementState>()

  async findByIdempotencyKey(key: string): Promise<EntitlementAggregate | null> {
    for (const s of this.byId.values()) {
      if (s.idempotencyKey === key) return EntitlementAggregate.restore(cloneState(s))
    }
    return null
  }

  async findById(id: string): Promise<EntitlementAggregate | null> {
    const s = this.byId.get(id)
    return s ? EntitlementAggregate.restore(cloneState(s)) : null
  }

  async save(e: EntitlementAggregate): Promise<boolean> {
    const s = e.toSnapshot()
    // Espelha os DOIS índices únicos do schema: idempotency_key E
    // (user_id, product_id, source_kind, source_id). Conflito em qualquer → no-op.
    for (const x of this.byId.values()) {
      if (hasEntitlementUniqueConflict(x, s)) return false
    }
    this.byId.set(s.id, cloneState(s))
    return true
  }

  async saveMany(items: EntitlementAggregate[]): Promise<boolean> {
    const snapshots = items.map((e) => e.toSnapshot())
    const staged: EntitlementState[] = []
    for (const s of snapshots) {
      for (const x of this.byId.values()) {
        if (hasEntitlementUniqueConflict(x, s)) return false
      }
      for (const x of staged) {
        if (hasEntitlementUniqueConflict(x, s)) return false
      }
      staged.push(s)
    }
    for (const s of staged) this.byId.set(s.id, cloneState(s))
    return true
  }

  async update(e: EntitlementAggregate): Promise<boolean> {
    const s = e.toSnapshot()
    const cur = this.byId.get(s.id)
    if (!cur || cur.version !== s.version) return false
    this.byId.set(s.id, cloneState({ ...s, version: s.version + 1 }))
    return true
  }

  async resolveCourseAccess(
    userId: string,
    courseRef: string,
    now: Date,
    opts?: { masterType?: 'all_courses' | 'all_kids_courses' | null },
  ): Promise<CourseEntitlementReadDecision> {
    let strongest: EntitlementState | null = null
    for (const state of this.byId.values()) {
      const covers =
        (state.accessType === 'course' && state.courseRef === courseRef) ||
        (opts?.masterType != null && state.accessType === opts.masterType)
      if (state.userId === userId && covers && isActive(state, now) && state.grantedAt <= now) {
        if (!strongest || isStrongerState(state, strongest)) strongest = state
      }
    }
    if (!strongest) return { status: 'inactive', reason: 'no-current-course-access' }
    const entitlement = fixtureAccessModel(strongest, now)
    if (entitlement.resolution.status !== 'active')
      throw new Error('The explicit fixture must be active')
    return { status: 'active', entitlement, window: entitlement.resolution.window }
  }

  async resolveCourseAccessBatch(
    userId: string,
    courseRefs: readonly string[],
    now: Date,
    opts?: { masterType?: 'all_courses' | 'all_kids_courses' | null },
  ): Promise<ReadonlyMap<string, CourseEntitlementReadDecision>> {
    const result = new Map<string, CourseEntitlementReadDecision>()
    for (const ref of new Set(courseRefs))
      result.set(ref, await this.resolveCourseAccess(userId, ref, now, opts))
    return result
  }

  async listActiveByUser(userId: string, now: Date): Promise<EntitlementReadModel[]> {
    return [...this.byId.values()]
      .filter((state) => state.userId === userId && isActive(state, now) && state.grantedAt <= now)
      .map((state) => fixtureAccessModel(state, now))
  }

  async readAccessByIds(userId: string, ids: readonly string[], now: Date) {
    const result = new Map<string, EntitlementReadModel | null>()
    for (const id of ids) {
      const state = this.byId.get(id)
      result.set(
        id,
        !state || state.userId !== userId
          ? null
          : isActive(state, now) && state.grantedAt <= now
            ? fixtureAccessModel(state, now)
            : EntitlementReadModel.capture(structuredClone(state), {
                status: 'inactive',
                evaluatedAt: now.toISOString(),
                reason: 'fixture-inactive',
              }),
      )
    }
    return result
  }

  async listByUserId(userId: string): Promise<EntitlementAggregate[]> {
    return [...this.byId.values()]
      .filter((s) => s.userId === userId)
      .sort((a, b) => b.grantedAt.getTime() - a.grantedAt.getTime())
      .map((s) => EntitlementAggregate.restore(cloneState(s)))
  }

  /** Mirror do SQL (lote 16): a régua do core (`isPaidCodePlanEntitlement`), contas distintas. */
  async listCodePlanPayerAccounts(accountIds: readonly string[], now: Date): Promise<string[]> {
    const asked = new Set(accountIds)
    const payers = new Set<string>()
    for (const s of this.byId.values()) {
      if (!asked.has(s.userId) || !isActive(s, now)) continue
      const offerSlug = (s.snapshot as { offerSlug?: unknown }).offerSlug
      if (
        isPaidCodePlanEntitlement({
          sourceKind: s.sourceKind,
          sourceId: s.sourceId,
          offerSlug: typeof offerSlug === 'string' ? offerSlug : null,
        })
      )
        payers.add(s.userId)
    }
    return [...payers]
  }

  /** Mirror do SQL: compra ativa de prazo fixo da mesma oferta; o maior fim. */
  async latestActiveFixedExpiry(
    userId: string,
    offerSlug: string,
    now: Date,
    excludeSourceId?: string,
  ): Promise<Date | null> {
    let latest: Date | null = null
    for (const s of this.byId.values()) {
      if (
        s.userId !== userId ||
        s.sourceKind !== 'payment' ||
        s.expiresAt === null ||
        !isActive(s, now) ||
        s.snapshot.offerSlug !== offerSlug ||
        s.snapshot.accessPolicy?.mode !== 'fixed' ||
        (excludeSourceId !== undefined && s.sourceId === excludeSourceId)
      )
        continue
      if (!latest || s.expiresAt > latest) latest = s.expiresAt
    }
    return latest ? new Date(latest) : null
  }

  /** Mirror do SQL: agrupa por user_id, filtra membership por HAVING, ordena/pagina. */
  async listMembers(filter: ListMembersFilter, now: Date): Promise<ListMembersResult> {
    const groups = new Map<string, EntitlementState[]>()
    for (const s of this.byId.values()) {
      const arr = groups.get(s.userId) ?? []
      arr.push(s)
      groups.set(s.userId, arr)
    }

    const summaries: MemberSummary[] = []
    for (const [userId, rows] of groups) {
      if (filter.learner === 'parents') {
        const parentRefs = new Set(this.parentCourseRefs())
        const matching = rows.filter(
          (row) =>
            row.accessType === 'all_kids_courses' ||
            (row.accessType === 'course' &&
              row.courseRef !== null &&
              parentRefs.has(row.courseRef)),
        )
        if (
          !matching.some(
            (row) =>
              (!filter.courseRef || row.courseRef === filter.courseRef) &&
              (!filter.status ||
                (filter.status === 'active' ? isActive(row, now) : row.status === filter.status)),
          )
        )
          continue
      }
      if (filter.status === 'active' && !rows.some((r) => isActive(r, now))) continue
      if (
        filter.status &&
        filter.status !== 'active' &&
        !rows.some((r) => r.status === filter.status)
      )
        continue
      if (filter.courseRef && !rows.some((r) => r.courseRef === filter.courseRef)) continue

      const lastGrantedAt = rows.reduce((a, b) =>
        a.grantedAt.getTime() >= b.grantedAt.getTime() ? a : b,
      ).grantedAt
      const courseRefs = [
        ...new Set(rows.map((r) => r.courseRef).filter((c): c is string => c !== null)),
      ]
      summaries.push({
        userId,
        totalCount: rows.length,
        activeCount: rows.filter((r) => isActive(r, now)).length,
        lastGrantedAt,
        courseRefs,
      })
    }

    summaries.sort((a, b) => {
      const d = b.lastGrantedAt.getTime() - a.lastGrantedAt.getTime()
      if (d !== 0) return d
      return a.userId < b.userId ? -1 : a.userId > b.userId ? 1 : 0
    })

    return {
      items: summaries.slice(filter.offset, filter.offset + filter.limit),
      total: summaries.length,
    }
  }

  async revokeBySubscriptionId(
    subscriptionId: string,
    now: Date,
  ): Promise<{ affected: number; userIds: string[] }> {
    let affected = 0
    const userIds = new Set<string>()
    for (const s of this.byId.values()) {
      if (s.subscriptionId === subscriptionId && s.status !== 'revoked') {
        this.byId.set(s.id, {
          ...s,
          status: 'revoked',
          revokedAt: now,
          updatedAt: now,
          version: s.version + 1,
        })
        affected += 1
        userIds.add(s.userId)
      }
    }
    return { affected, userIds: [...userIds] }
  }

  async expireBySubscriptionId(
    subscriptionId: string,
    now: Date,
  ): Promise<{ affected: number; userIds: string[] }> {
    let affected = 0
    const userIds = new Set<string>()
    for (const s of this.byId.values()) {
      if (s.subscriptionId === subscriptionId && s.status !== 'revoked' && s.status !== 'expired') {
        this.byId.set(s.id, { ...s, status: 'expired', updatedAt: now, version: s.version + 1 })
        affected += 1
        userIds.add(s.userId)
      }
    }
    return { affected, userIds: [...userIds] }
  }

  async expireLapsed(now: Date, limit: number): Promise<number> {
    // Espelha o SQL: só `active` com validade JÁ passada; vitalícia nunca entra.
    let affected = 0
    for (const s of this.byId.values()) {
      if (affected >= limit) break
      if (s.status !== 'active' || !s.expiresAt) continue
      if (s.expiresAt.getTime() > now.getTime()) continue
      this.byId.set(s.id, { ...s, status: 'expired', updatedAt: now, version: s.version + 1 })
      affected += 1
    }
    return affected
  }

  seed(e: EntitlementAggregate): void {
    const s = e.toSnapshot()
    this.byId.set(s.id, cloneState(s))
  }
}

export class InMemoryCourseRepository implements CourseRepository, ContentAdminRepository {
  async listMaterialLessonIds(courseId: string): Promise<string[]> {
    const outline = await this.findOutline(courseId, { publishedOnly: true })
    return outline
      .flatMap((module) => module.lessons)
      .filter(
        (lesson) =>
          this.lessonContentAvailable(lesson.id) &&
          this.blocks.some((block) => block.lessonId === lesson.id && block.kind === 'ebook'),
      )
      .map((lesson) => lesson.id)
  }

  async findPublishedCertificateBlock(courseId: string): Promise<CertificateBlock | null> {
    const outline = await this.findOutline(courseId, { publishedOnly: true })
    for (const lesson of outline.flatMap((module) => module.lessons)) {
      if (!this.lessonContentAvailable(lesson.id)) continue
      const block = this.blocks
        .filter((b) => b.lessonId === lesson.id)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .find((b) => b.content.kind === 'certificate')
      if (block?.content.kind === 'certificate') return block.content
    }
    return null
  }

  async listShowcaseLessonIds(courseId: string): Promise<string[]> {
    const outline = await this.findOutline(courseId, { publishedOnly: true })
    return outline
      .flatMap((module) => module.lessons)
      .filter((lesson) => this.lessonContentAvailable(lesson.id))
      .filter((lesson) =>
        this.blocks.some((block) => {
          return (
            block.lessonId === lesson.id &&
            block.content.kind === 'studio' &&
            block.content.showcase?.enabled === true
          )
        }),
      )
      .map((lesson) => lesson.id)
  }

  courses: Course[] = []
  /** Cursos com turma das oficinas (`live_cohorts.document->>'courseId'`), semeável por teste. */
  readonly liveCohortCourseIds = new Set<string>()
  modules: Module[] = []
  lessons: Lesson[] = []
  blocks: LessonBlock[] = []
  attachments: LessonAttachment[] = []
  onQuizGateChanged?: (blockId: string) => void
  private readonly pintaChainLocks = new Map<string, Promise<void>>()
  private readonly studioAuthoringLocks = new Map<string, Promise<void>>()
  private readonly studioChainEnvironments = new Map<string, StudioChainEnvironment | null>()

  async findCourseBySlug(slug: string): Promise<Course | null> {
    return this.courses.find((c) => c.slug === slug) ?? null
  }

  async findCourseById(id: string): Promise<Course | null> {
    return this.courses.find((c) => c.id === id) ?? null
  }

  async findLesson(lessonId: string): Promise<Lesson | null> {
    return this.lessons.find((l) => l.id === lessonId) ?? null
  }

  async findAccessibleCoursesBySlugs(
    slugs: string[],
    learner: CourseLearner = 'child',
  ): Promise<Course[]> {
    const set = new Set(slugs)
    return this.courses
      .filter(
        (c) =>
          set.has(c.slug) &&
          isCourseAccessible(c.status) &&
          c.modality === 'recorded' &&
          courseLearnerOf(c.learner) === learner,
      )
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
  }

  async findCoursesBySlugs(slugs: string[]): Promise<Course[]> {
    const set = new Set(slugs)
    return this.courses.filter((c) => set.has(c.slug))
  }

  async findCoursesByIds(ids: string[]): Promise<Course[]> {
    const set = new Set(ids)
    return this.courses.filter((c) => set.has(c.id))
  }

  /** Jornada única (J7): a conversão do histórico aplicada e as cópias com o canônico delas. */
  adultJourneyConverted = false
  adultJourneyCopyAliases = new Map<string, string>()
  async adultJourneyReading() {
    return {
      converted: this.adultJourneyConverted,
      aliases: this.adultJourneyConverted ? new Map(this.adultJourneyCopyAliases) : new Map(),
    }
  }

  async listPublishedCourses(
    audience: CourseAudience,
    learner: CourseLearner = 'child',
  ): Promise<Course[]> {
    const converted = this.adultJourneyConverted
    const inAudience = (c: Course) =>
      audience === 'adult'
        ? (c.audience === 'adult' && !(c.origin === 'journey_copy' && converted)) ||
          (c.origin === 'shared_journey' && converted)
        : c.audience === audience
    // Espelha o Drizzle: ordem PADRÃO das vitrines = criação (mais antigos primeiro).
    return this.courses
      .filter(
        (c) =>
          c.status === 'published' &&
          inAudience(c) &&
          c.modality === 'recorded' &&
          courseLearnerOf(c.learner) === learner,
      )
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
  }

  async hasPublishedFoundationCourse(
    audience: CourseAudience,
    level: CourseLevel,
    track: CourseTrack,
  ): Promise<boolean> {
    return this.courses.some(
      (c) =>
        c.status === 'published' &&
        c.audience === audience &&
        c.level === level &&
        c.track === track &&
        c.careerSlot === 1 &&
        c.modality === 'recorded',
    )
  }

  async findOutline(
    courseId: string,
    opts?: { publishedOnly?: boolean },
  ): Promise<ModuleWithLessons[]> {
    return this.modules
      .filter((m) => m.courseId === courseId)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((m) => ({
        ...m,
        lessons: this.lessons
          .filter((l) => l.moduleId === m.id && (!opts?.publishedOnly || l.isPublished))
          .sort((a, b) => a.sortOrder - b.sortOrder),
      }))
  }

  async findOutlinesByCourseIds(
    courseIds: string[],
    opts?: { publishedOnly?: boolean },
  ): Promise<Map<string, ModuleWithLessons[]>> {
    const out = new Map<string, ModuleWithLessons[]>()
    for (const courseId of new Set(courseIds))
      out.set(courseId, await this.findOutline(courseId, opts))
    return out
  }

  async findLessonWithContent(
    lessonId: string,
    opts?: { includeAttachments?: boolean; includePrivateStudioAuthoring?: boolean },
  ): Promise<LessonWithContent | null> {
    const lesson = this.lessons.find((l) => l.id === lessonId)
    if (!lesson) return null
    // Raw fixture inserts simulate the NOT NULL DEFAULT assigned by PostgreSQL on INSERT.
    for (const block of this.blocks)
      if (block.lessonId === lessonId && !block.contentRevision)
        block.contentRevision = randomUUID().replaceAll('-', '')
    return {
      ...lesson,
      blocks: this.blocks
        .filter((b) => b.lessonId === lessonId)
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((block) =>
          block.content.kind === 'studio' && !opts?.includePrivateStudioAuthoring
            ? { ...block, content: toMemberFacingStudioContent(block.content) }
            : block,
        ),
      attachments:
        opts?.includeAttachments === false
          ? []
          : this.attachments
              .filter((a) => a.lessonId === lessonId)
              .sort((a, b) => a.sortOrder - b.sortOrder),
    }
  }

  async countLessons(courseId: string): Promise<number> {
    return this.lessons.filter((l) => l.courseId === courseId).length
  }

  /** Cursos com fatos de aula gravados (Jornada única, J2b-2). */
  readonly coursesWithLearnerFacts = new Set<string>()
  async courseHasLearnerFacts(courseId: string): Promise<boolean> {
    return this.coursesWithLearnerFacts.has(courseId)
  }

  async countPublishedLessons(
    courseId: string,
    opts?: { excludeLessonId?: string; excludeModuleId?: string },
  ): Promise<number> {
    return this.lessons.filter(
      (l) =>
        l.courseId === courseId &&
        l.isPublished &&
        l.id !== opts?.excludeLessonId &&
        l.moduleId !== opts?.excludeModuleId,
    ).length
  }

  async listPublishedLessonIds(moduleId: string): Promise<string[]> {
    return this.lessons.filter((l) => l.moduleId === moduleId && l.isPublished).map((l) => l.id)
  }

  async findPrecedingChainBlock(
    courseId: string,
    lessonId: string,
    chain: string,
    kind: 'studio' | 'pinta',
  ): Promise<{ blockId: string; lessonId: string } | null> {
    // Espelha a query Drizzle: aulas publicadas do curso ordenadas por
    // (module.sortOrder, lesson.sortOrder); varre para trás a partir da atual e,
    // dentro de cada aula, pega o bloco do KIND na cadeia com maior sortOrder.
    const ordered = this.lessons
      .filter((l) => l.courseId === courseId && l.isPublished)
      .map((l) => ({ l, modSort: this.modules.find((m) => m.id === l.moduleId)?.sortOrder ?? 0 }))
      .sort((a, b) => a.modSort - b.modSort || a.l.sortOrder - b.l.sortOrder)
    const curIdx = ordered.findIndex((x) => x.l.id === lessonId)
    if (curIdx < 0) return null
    // Da aula imediatamente anterior para trás (mesma ordem do `ORDER BY ... DESC`).
    for (const { l } of ordered.slice(0, curIdx).reverse()) {
      const block = this.blocks
        .filter((b) => b.lessonId === l.id && b.kind === kind)
        .sort((a, b) => b.sortOrder - a.sortOrder)
        // `trim` no valor armazenado (o serviço já passa `chain` trimado) — mirror do SQL.
        .find((b) => (b.content as { chain?: string }).chain?.trim() === chain)
      if (block) return { blockId: block.id, lessonId: l.id }
    }
    return null
  }

  async countLessonsByCourseIds(courseIds: string[]): Promise<Map<string, number>> {
    const set = new Set(courseIds)
    const out = new Map<string, number>()
    for (const l of this.lessons) {
      if (set.has(l.courseId)) out.set(l.courseId, (out.get(l.courseId) ?? 0) + 1)
    }
    return out
  }

  async countPublishedLessonsByCourseIds(courseIds: string[]): Promise<Map<string, number>> {
    const set = new Set(courseIds)
    const out = new Map<string, number>()
    for (const l of this.lessons) {
      if (set.has(l.courseId) && l.isPublished) {
        out.set(l.courseId, (out.get(l.courseId) ?? 0) + 1)
      }
    }
    return out
  }

  // ── ContentAdminRepository (autoria) — opera nos MESMOS arrays acima ──────
  private lessonContentAvailable(lessonId: string): boolean {
    return !this.blocks.some((b) => b.lessonId === lessonId && b.kind === 'coming_soon')
  }

  private assertShowcaseRemains(
    courseId: string,
    exclude: { blockId?: string; lessonId?: string; moduleId?: string },
  ): void {
    const course = this.courses.find((c) => c.id === courseId)
    if (course?.status !== 'published' || course.audience !== 'kids' || course.careerSlot === null)
      return
    const published = this.lessons.filter((l) => l.courseId === courseId && l.isPublished)
    const candidates = this.blocks.filter(
      (b) =>
        b.content.kind === 'studio' &&
        b.content.showcase?.enabled &&
        this.lessonContentAvailable(b.lessonId) &&
        published.some((l) => l.id === b.lessonId),
    )
    if (
      candidates.length &&
      !candidates.some(
        (b) =>
          b.id !== exclude.blockId &&
          b.lessonId !== exclude.lessonId &&
          published.find((l) => l.id === b.lessonId)?.moduleId !== exclude.moduleId,
      )
    )
      throw new NoShowcaseBlockError()
  }

  async listCoursesAdmin(
    filter: ListCoursesAdminFilter,
  ): Promise<{ items: Course[]; total: number }> {
    let all = [...this.courses]
    const q = filter.q?.trim().toLowerCase()
    if (q) {
      all = all.filter((c) => c.title.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q))
    }
    if (filter.status) all = all.filter((c) => c.status === filter.status)
    if (filter.audience) all = all.filter((c) => c.audience === filter.audience)
    if (filter.modality) all = all.filter((c) => c.modality === filter.modality)
    if (filter.learner) all = all.filter((c) => courseLearnerOf(c.learner) === filter.learner)
    all.sort((a, b) => a.title.localeCompare(b.title))
    return { items: all.slice(filter.offset, filter.offset + filter.limit), total: all.length }
  }

  async listCourseIdsWithShowcaseBlock(courseIds: string[]): Promise<string[]> {
    const wanted = new Set(courseIds)
    const found = new Set<string>()
    for (const block of this.blocks) {
      if (block.content.kind !== 'studio' || block.content.showcase?.enabled !== true) continue
      const lesson = this.lessons.find((l) => l.id === block.lessonId)
      if (
        lesson?.isPublished &&
        wanted.has(lesson.courseId) &&
        this.lessonContentAvailable(lesson.id)
      )
        found.add(lesson.courseId)
    }
    return [...found]
  }

  async listPublishedLessonTitlesWithChildOnlyBlocks(courseId: string): Promise<string[]> {
    const titles = new Set<string>()
    for (const block of this.blocks) {
      if (
        block.content.kind !== 'studio' &&
        block.content.kind !== 'pinta' &&
        block.content.kind !== 'molda'
      )
        continue
      const lesson = this.lessons.find((l) => l.id === block.lessonId)
      if (
        lesson?.isPublished &&
        lesson.courseId === courseId &&
        this.lessonContentAvailable(lesson.id)
      )
        titles.add(lesson.title)
    }
    return [...titles]
  }

  async cloneCourseTree(
    sourceCourseId: string,
    overrides: CloneCourseOverrides,
  ): Promise<Course | null> {
    const src = this.courses.find((c) => c.id === sourceCourseId)
    if (!src) return null
    if (src.audience === overrides.audience && src.modality === overrides.modality)
      throw new CloneSameAudienceError()
    if (
      src.version !== overrides.expectedSourceVersion ||
      src.audience !== overrides.expectedSourceAudience
    ) {
      throw new CourseConflictError()
    }
    if (this.courses.some((c) => c.slug === overrides.slug)) throw new DuplicateSlugError()
    const metadata: Record<string, unknown> = { ...(src.metadata ?? {}), clonedFrom: src.slug }
    const now = new Date()
    const clone: Course = {
      ...src,
      id: randomUUID(),
      version: 0,
      slug: overrides.slug,
      title: overrides.title,
      status: 'draft',
      audience: overrides.audience,
      modality: overrides.modality,
      learner: overrides.learner,
      careerSlot: null,
      journeyRole: 'reward',
      metadata,
      createdAt: now,
      updatedAt: now,
    }
    this.courses.push(clone)
    for (const m of this.modules.filter((m) => m.courseId === src.id)) {
      const newModuleId = randomUUID()
      this.modules.push({ ...m, id: newModuleId, courseId: clone.id })
      for (const l of this.lessons.filter((l) => l.moduleId === m.id)) {
        const newLessonId = randomUUID()
        this.lessons.push({ ...l, id: newLessonId, moduleId: newModuleId, courseId: clone.id })
        const attachmentIds = new Map(
          this.attachments.filter((a) => a.lessonId === l.id).map((a) => [a.id, randomUUID()]),
        )
        for (const b of this.blocks.filter((b) => b.lessonId === l.id)) {
          this.blocks.push({
            ...b,
            id: randomUUID(),
            lessonId: newLessonId,
            content: remapBlockAttachmentIds(b.content, (id) => attachmentIds.get(id)),
          })
        }
        for (const a of this.attachments.filter((a) => a.lessonId === l.id)) {
          this.attachments.push({
            ...a,
            id: attachmentIds.get(a.id) as string,
            lessonId: newLessonId,
          })
        }
      }
    }
    return clone
  }

  async createCourse(fields: CourseFields): Promise<Course> {
    if (this.courses.some((c) => c.slug === fields.slug)) throw new DuplicateSlugError()
    if (
      fields.careerSlot != null &&
      this.courses.some(
        (course) =>
          course.audience === fields.audience &&
          course.level === fields.level &&
          course.track === fields.track &&
          course.careerSlot === fields.careerSlot,
      )
    ) {
      throw new JourneySlotConflictError()
    }
    const now = new Date()
    // Mirror do SQL: `salesPageUrl` vira a chave do metadata (jsonb), não coluna;
    // `audience` ausente cai no default da coluna (`adult`).
    const {
      version: _version,
      salesPageUrl,
      salesOfferRef,
      studioUnlockBlocks,
      audience,
      sequentialLock,
      videoBeforeActivity,
      workloadHours,
      level,
      track,
      careerSlot,
      journeyRole,
      modality,
      learner,
      distribution,
      ...rest
    } = fields
    // Mirror do `buildCourseMetadata` do repo Drizzle: as DUAS chaves geridas pelo form
    // moram no jsonb, e o campo fica `null` quando nenhuma veio.
    // ⚠️ `studioUnlockBlocks` PRECISA ser desestruturado: sem isso ele vazava pelo `...rest`
    // como propriedade SOLTA do curso e nunca chegava ao metadata — o fake dizia que o
    // currículo do Estúdio se perdia no create, quando em produção (Drizzle) ele grava.
    const metadata: Record<string, unknown> = {}
    if (salesPageUrl) metadata.salesPageUrl = salesPageUrl
    if (salesOfferRef) metadata.salesOfferRef = salesOfferRef
    const blocks = (studioUnlockBlocks ?? [])
      .map((type) => type.trim())
      .filter((type) => type.length > 0)
    if (blocks.length > 0) metadata.studioUnlockBlocks = [...new Set(blocks)]
    const course: Course = {
      id: randomUUID(),
      version: 0,
      ...rest,
      audience: audience ?? 'adult',
      sequentialLock: sequentialLock ?? true,
      videoBeforeActivity: videoBeforeActivity ?? false,
      workloadHours: workloadHours ?? 1,
      level: level ?? 'iniciante',
      track: track ?? '2d',
      careerSlot: careerSlot ?? null,
      journeyRole: journeyRole ?? (careerSlot == null ? 'reward' : 'positioned'),
      modality: modality ?? 'recorded',
      learner: learner ?? 'child',
      metadata: Object.keys(metadata).length > 0 ? metadata : null,
      ...(distribution ? distributionFromChoice(distribution) : {}),
      createdAt: now,
      updatedAt: now,
    }
    this.courses.push(course)
    return course
  }

  async updateCourse(course: Course, distribution?: CourseDistributionChoice): Promise<boolean> {
    const idx = this.courses.findIndex((c) => c.id === course.id)
    if (idx === -1) return false
    if (this.courses[idx]?.version !== course.version) return false
    if (this.courses.some((c) => c.id !== course.id && c.slug === course.slug)) {
      throw new DuplicateSlugError()
    }
    // Mirror do SQL: trocar a modalidade só sem turma das oficinas.
    if (this.courses[idx]?.modality !== course.modality && this.liveCohortCourseIds.has(course.id))
      throw new CourseModalityLockedError()
    if (
      course.careerSlot != null &&
      this.courses.some(
        (other) =>
          other.id !== course.id &&
          other.audience === course.audience &&
          other.level === course.level &&
          other.track === course.track &&
          other.careerSlot === course.careerSlot,
      )
    ) {
      throw new JourneySlotConflictError()
    }
    this.courses[idx] = {
      ...course,
      ...(distribution ? distributionFromChoice(distribution) : {}),
      version: course.version + 1,
      updatedAt: new Date(),
    }
    return true
  }

  async deleteCourse(id: string): Promise<boolean> {
    if (!this.courses.some((c) => c.id === id)) return false
    const lessonIds = new Set(this.lessons.filter((l) => l.courseId === id).map((l) => l.id))
    this.courses = this.courses.filter((c) => c.id !== id)
    this.modules = this.modules.filter((m) => m.courseId !== id)
    this.lessons = this.lessons.filter((l) => l.courseId !== id)
    this.blocks = this.blocks.filter((b) => !lessonIds.has(b.lessonId))
    this.attachments = this.attachments.filter((a) => !lessonIds.has(a.lessonId))
    return true
  }

  async findModuleById(id: string): Promise<Module | null> {
    return this.modules.find((m) => m.id === id) ?? null
  }

  async createModule(courseId: string, fields: ModuleFields): Promise<Module> {
    const sortOrder = this.modules
      .filter((m) => m.courseId === courseId)
      .reduce((mx, m) => Math.max(mx, m.sortOrder + 1), 0)
    const mod: Module = {
      id: randomUUID(),
      courseId,
      title: fields.title,
      summary: fields.summary,
      animation: fields.animation ?? null,
      sortOrder,
    }
    this.modules.push(mod)
    return mod
  }

  async updateModule(id: string, fields: ModuleFields): Promise<Module | null> {
    const m = this.modules.find((x) => x.id === id)
    if (!m) return null
    m.title = fields.title
    m.summary = fields.summary
    if (fields.animation !== undefined) m.animation = fields.animation
    return m
  }

  async deleteModule(id: string): Promise<boolean> {
    const courseId = this.modules.find((m) => m.id === id)?.courseId
    if (!courseId) return false
    return this.withStudioAuthoringLock(courseId, async () => {
      this.assertShowcaseRemains(courseId, { moduleId: id })
      const lessonIds = new Set(this.lessons.filter((l) => l.moduleId === id).map((l) => l.id))
      await this.claimStudioChains(
        courseId,
        [],
        this.blocks
          .filter((block) => lessonIds.has(block.lessonId))
          .flatMap((block) => studioChainCandidate(block.content)),
      )
      this.modules = this.modules.filter((m) => m.id !== id)
      this.lessons = this.lessons.filter((l) => l.moduleId !== id)
      this.blocks = this.blocks.filter((b) => !lessonIds.has(b.lessonId))
      this.attachments = this.attachments.filter((a) => !lessonIds.has(a.lessonId))
      return true
    })
  }

  async listModuleIds(courseId: string): Promise<string[]> {
    return this.modules
      .filter((m) => m.courseId === courseId)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((m) => m.id)
  }

  async reorderModules(_courseId: string, orderedIds: string[]): Promise<void> {
    orderedIds.forEach((id, i) => {
      const m = this.modules.find((x) => x.id === id)
      if (m) m.sortOrder = i
    })
  }

  async findLessonById(id: string): Promise<Lesson | null> {
    return this.lessons.find((l) => l.id === id) ?? null
  }

  async createLesson(moduleId: string, courseId: string, fields: LessonFields): Promise<Lesson> {
    if (this.lessons.some((l) => l.courseId === courseId && l.slug === fields.slug)) {
      throw new DuplicateSlugError()
    }
    const sortOrder = this.lessons
      .filter((l) => l.moduleId === moduleId)
      .reduce((mx, l) => Math.max(mx, l.sortOrder + 1), 0)
    const lesson: Lesson = { id: randomUUID(), moduleId, courseId, ...fields, sortOrder }
    this.lessons.push(lesson)
    return lesson
  }

  async updateLesson(id: string, fields: LessonFields): Promise<Lesson | null> {
    const l = this.lessons.find((x) => x.id === id)
    if (!l) return null
    if (!fields.isPublished) this.assertShowcaseRemains(l.courseId, { lessonId: id })
    if (
      this.lessons.some((x) => x.id !== id && x.courseId === l.courseId && x.slug === fields.slug)
    ) {
      throw new DuplicateSlugError()
    }
    l.slug = fields.slug
    l.title = fields.title
    l.estimatedMinutes = fields.estimatedMinutes
    l.isPublished = fields.isPublished
    return l
  }

  async deleteLesson(id: string): Promise<boolean> {
    const courseId = this.lessons.find((l) => l.id === id)?.courseId
    if (!courseId) return false
    return this.withStudioAuthoringLock(courseId, async () => {
      this.assertShowcaseRemains(courseId, { lessonId: id })
      await this.claimStudioChains(
        courseId,
        [],
        this.blocks
          .filter((block) => block.lessonId === id)
          .flatMap((block) => studioChainCandidate(block.content)),
      )
      this.lessons = this.lessons.filter((l) => l.id !== id)
      this.blocks = this.blocks.filter((b) => b.lessonId !== id)
      this.attachments = this.attachments.filter((a) => a.lessonId !== id)
      return true
    })
  }

  async listLessonIds(moduleId: string): Promise<string[]> {
    return this.lessons
      .filter((l) => l.moduleId === moduleId)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((l) => l.id)
  }

  async reorderLessons(_moduleId: string, orderedIds: string[]): Promise<void> {
    orderedIds.forEach((id, i) => {
      const l = this.lessons.find((x) => x.id === id)
      if (l) l.sortOrder = i
    })
  }

  async createBlock(
    lessonId: string,
    kind: LessonBlockKind,
    content: LessonBlockContent,
  ): Promise<LessonBlock> {
    assertNoLegacyStudioExamples(content)
    const courseId = this.lessons.find((l) => l.id === lessonId)?.courseId
    if (courseId && kind === 'coming_soon') this.assertShowcaseRemains(courseId, { lessonId })
    const sortOrder = this.blocks
      .filter((b) => b.lessonId === lessonId)
      .reduce((mx, b) => Math.max(mx, b.sortOrder + 1), 0)
    const block: LessonBlock = {
      id: randomUUID(),
      lessonId,
      kind,
      sortOrder,
      content,
      contentRevision: randomUUID().replaceAll('-', ''),
    }
    this.blocks.push(block)
    return block
  }

  async updateBlock(
    id: string,
    kind: LessonBlockKind,
    content: LessonBlockContent,
  ): Promise<LessonBlock | null> {
    const b = this.blocks.find((x) => x.id === id)
    if (!b) return null
    content = preserveStudioExamplesForLegacyWrite(content, b.content)
    const courseId = this.lessons.find((l) => l.id === b.lessonId)?.courseId
    if (courseId && !(content.kind === 'studio' && content.showcase?.enabled))
      this.assertShowcaseRemains(
        courseId,
        kind === 'coming_soon' ? { lessonId: b.lessonId } : { blockId: id },
      )
    const quizGateChanged = quizGateFingerprint(b.content) !== quizGateFingerprint(content)
    const sameQuestion =
      b.kind === kind && blockRevisionFingerprint(b.content) === blockRevisionFingerprint(content)
    b.kind = kind
    b.content = content
    if (!sameQuestion) b.contentRevision = randomUUID().replaceAll('-', '')
    if (quizGateChanged) this.onQuizGateChanged?.(id)
    return b
  }

  async deleteBlock(id: string): Promise<boolean> {
    const block = this.blocks.find((b) => b.id === id)
    const courseId = this.lessons.find((l) => l.id === block?.lessonId)?.courseId
    if (courseId) this.assertShowcaseRemains(courseId, { blockId: id })
    const exists = this.blocks.some((b) => b.id === id)
    this.blocks = this.blocks.filter((b) => b.id !== id)
    return exists
  }

  async listBlockIds(lessonId: string): Promise<string[]> {
    return this.blocks
      .filter((b) => b.lessonId === lessonId)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((b) => b.id)
  }

  async reorderBlocks(_lessonId: string, orderedIds: string[]): Promise<void> {
    orderedIds.forEach((id, i) => {
      const b = this.blocks.find((x) => x.id === id)
      if (b) b.sortOrder = i
    })
  }

  async findBlockCourseId(id: string): Promise<string | null> {
    const block = this.blocks.find((b) => b.id === id)
    if (!block) return null
    return this.lessons.find((l) => l.id === block.lessonId)?.courseId ?? null
  }

  async findBlockLessonId(id: string): Promise<string | null> {
    return this.blocks.find((b) => b.id === id)?.lessonId ?? null
  }

  async lessonHasCertificateBlock(lessonId: string): Promise<boolean> {
    return this.blocks.some((b) => b.lessonId === lessonId && b.content.kind === 'certificate')
  }

  async lessonHasGatingBlock(
    lessonId: string,
    opts: { excludeBlockId?: string } = {},
  ): Promise<boolean> {
    return this.blocks.some(
      (b) =>
        b.lessonId === lessonId &&
        b.id !== opts.excludeBlockId &&
        isCompletionGatingBlock(b.content),
    )
  }

  async listPintaChainBlocks(
    courseId: string,
    chain: string,
    opts: { excludeBlockId?: string } = {},
  ): Promise<{ blockId: string; lessonTitle: string; assetKind: string | null }[]> {
    // Espelha a query Drizzle: blocos de Pinta do CURSO (aula rascunho inclusa) com a mesma
    // cadeia, em ordem de curso, com o tipo LIDO do snapshot.
    const byLesson = new Map(this.lessons.map((l) => [l.id, l]))
    return this.blocks
      .filter((b) => {
        const lesson = byLesson.get(b.lessonId)
        if (!lesson || lesson.courseId !== courseId) return false
        if (b.content.kind !== 'pinta' || b.id === opts.excludeBlockId) return false
        return (b.content as { chain?: string }).chain?.trim() === chain
      })
      .map((b) => ({ b, lesson: byLesson.get(b.lessonId) }))
      .sort(
        (x, y) =>
          (this.modules.find((m) => m.id === x.lesson?.moduleId)?.sortOrder ?? 0) -
            (this.modules.find((m) => m.id === y.lesson?.moduleId)?.sortOrder ?? 0) ||
          (x.lesson?.sortOrder ?? 0) - (y.lesson?.sortOrder ?? 0) ||
          x.b.sortOrder - y.b.sortOrder,
      )
      .map(({ b, lesson }) => ({
        blockId: b.id,
        lessonTitle: lesson?.title ?? '',
        assetKind: pintaAssetKindOf(b.content as PintaBlock),
      }))
  }

  /**
   * As partes da aula publicada (o `lesson_structures` do Postgres). O falso dos rascunhos liga
   * aqui as estruturas do falso da aprendizagem; sem ele, cada aula é uma parte só.
   */
  lessonSections: (lessonId: string) => unknown = () => undefined

  async findArtSlotFillers(courseId: string, names: readonly string[]) {
    // Espelha a consulta Drizzle: a leitura da conferência e a escolha do domínio.
    return artSlotFillers(await this.listArtSlotBlocks(courseId), names)
  }

  async listArtSlotBlocks(courseId: string) {
    // Espelha `listArtSlotBlocks` (Drizzle) pelas mesmas funções de domínio.
    return this.lessons
      .filter((lesson) => lesson.courseId === courseId)
      .flatMap((lesson) =>
        lessonArtSlotBlocks(
          {
            lessonId: lesson.id,
            lessonTitle: lesson.title,
            moduleOrder: this.modules.find((m) => m.id === lesson.moduleId)?.sortOrder ?? 0,
            lessonOrder: lesson.sortOrder,
            published: lesson.isPublished,
          },
          this.blocks
            .filter((block) => block.lessonId === lesson.id)
            .sort((a, b) => a.sortOrder - b.sortOrder),
          this.lessonSections(lesson.id),
        ),
      )
  }

  /** As travas de curso já seguras no fluxo assíncrono atual (o `FOR UPDATE` é reentrante). */
  private readonly heldStudioAuthoringLocks = new AsyncLocalStorage<ReadonlySet<string>>()

  async withStudioAuthoringLock<T>(
    courseId: string,
    operation: (repository: ContentAdminRepository) => Promise<T>,
  ): Promise<T> {
    // No Postgres, quem já segura a linha do curso na transação trava de novo sem esperar
    // (a exclusão de aula e de módulo trava por dentro da conferência das vagas).
    const held = this.heldStudioAuthoringLocks.getStore()
    if (held?.has(courseId)) return operation(this)
    return this.heldStudioAuthoringLocks.run(new Set([...(held ?? []), courseId]), () =>
      this.lockStudioAuthoring(courseId, operation),
    )
  }

  private async lockStudioAuthoring<T>(
    courseId: string,
    operation: (repository: ContentAdminRepository) => Promise<T>,
  ): Promise<T> {
    const previous = this.studioAuthoringLocks.get(courseId) ?? Promise.resolve()
    let release = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    const current = previous.then(() => gate)
    this.studioAuthoringLocks.set(courseId, current)
    await previous
    const before = new Map(
      [...this.studioChainEnvironments].filter(([key]) => key.startsWith(`${courseId}:`)),
    )
    // A transação do Postgres desfaz TUDO o que o callback gravou: a conferência das vagas de
    // arte recusa DEPOIS de escrever, então o falso desfaz módulos, aulas e blocos também.
    const rows = (list: object[]) => list.map((row) => [row, { ...row }] as const)
    const saved = {
      modules: rows(this.modules),
      lessons: rows(this.lessons),
      blocks: rows(this.blocks),
    }
    const restore = <T extends object>(snapshot: (readonly [T, T])[]) =>
      snapshot.map(([row, copy]) => {
        for (const key of Object.keys(row))
          if (!(key in copy)) delete (row as Record<string, unknown>)[key]
        return Object.assign(row, copy)
      })
    try {
      return await operation(this)
    } catch (error) {
      for (const key of this.studioChainEnvironments.keys())
        if (key.startsWith(`${courseId}:`)) this.studioChainEnvironments.delete(key)
      for (const [key, value] of before) this.studioChainEnvironments.set(key, value)
      this.modules = restore(saved.modules as (readonly [Module, Module])[])
      this.lessons = restore(saved.lessons as (readonly [Lesson, Lesson])[])
      this.blocks = restore(saved.blocks as (readonly [LessonBlock, LessonBlock])[])
      throw error
    } finally {
      release()
      if (this.studioAuthoringLocks.get(courseId) === current)
        this.studioAuthoringLocks.delete(courseId)
    }
  }

  async claimStudioChains(
    courseId: string,
    candidates: StudioChainCandidate[],
    retiring: StudioChainCandidate[] = [],
  ) {
    const chains = [...new Set([...candidates, ...retiring].map((item) => item.chain))]
    const lessonIds = new Set(
      this.lessons.filter((lesson) => lesson.courseId === courseId).map((lesson) => lesson.id),
    )
    const history = this.blocks
      .filter((block) => lessonIds.has(block.lessonId))
      .flatMap((block) => studioChainCandidate(block.content))
    for (const chain of chains) {
      const key = `${courseId}:${chain}`
      const projects = history.filter((item) => item.chain === chain).map((item) => item.project)
      const environment = reconcileStudioChainEnvironment(
        chain,
        this.studioChainEnvironments.get(key),
        projects.length
          ? projects
          : retiring.filter((item) => item.chain === chain).map((item) => item.project),
        candidates.filter((item) => item.chain === chain).map((item) => item.project),
      )
      if (!this.studioChainEnvironments.has(key)) this.studioChainEnvironments.set(key, environment)
    }
  }

  async findStudioBlockChain(blockId: string) {
    return studioChainCandidate(this.blocks.find((block) => block.id === blockId)?.content)
  }

  async withPintaChainLock<T>(
    courseId: string,
    chain: string,
    operation: (repository: ContentAdminRepository) => Promise<T>,
  ): Promise<T> {
    const key = `${courseId}:${chain}`
    const previous = this.pintaChainLocks.get(key) ?? Promise.resolve()
    let release = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    const current = previous.then(() => gate)
    this.pintaChainLocks.set(key, current)
    await previous
    try {
      return await operation(this)
    } finally {
      release()
      if (this.pintaChainLocks.get(key) === current) this.pintaChainLocks.delete(key)
    }
  }

  async countCertificateBlocks(
    courseId: string,
    opts: { excludeBlockId?: string } = {},
  ): Promise<number> {
    const lessonIds = new Set(this.lessons.filter((l) => l.courseId === courseId).map((l) => l.id))
    return this.blocks.filter(
      (b) =>
        b.content.kind === 'certificate' &&
        lessonIds.has(b.lessonId) &&
        b.id !== opts.excludeBlockId,
    ).length
  }

  async createAttachment(lessonId: string, fields: AttachmentFields): Promise<LessonAttachment> {
    const sortOrder = this.attachments
      .filter((a) => a.lessonId === lessonId)
      .reduce((mx, a) => Math.max(mx, a.sortOrder + 1), 0)
    const att: LessonAttachment = {
      id: randomUUID(),
      lessonId,
      ...fields,
      zappyStudentNotebook: fields.zappyStudentNotebook ?? false,
      sortOrder,
    }
    this.attachments.push(att)
    return att
  }

  async updateAttachment(id: string, fields: AttachmentFields): Promise<LessonAttachment | null> {
    const a = this.attachments.find((x) => x.id === id)
    if (!a) return null
    a.label = fields.label
    a.url = fields.url
    a.fileType = fields.fileType
    a.sizeBytes = fields.sizeBytes
    a.zappyStudentNotebook = fields.zappyStudentNotebook ?? false
    return a
  }

  async deleteAttachment(id: string): Promise<boolean> {
    const exists = this.attachments.some((a) => a.id === id)
    this.attachments = this.attachments.filter((a) => a.id !== id)
    return exists
  }

  async listAttachmentIds(lessonId: string): Promise<string[]> {
    return this.attachments
      .filter((a) => a.lessonId === lessonId)
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((a) => a.id)
  }

  async reorderAttachments(_lessonId: string, orderedIds: string[]): Promise<void> {
    orderedIds.forEach((id, i) => {
      const a = this.attachments.find((x) => x.id === id)
      if (a) a.sortOrder = i
    })
  }
}

interface Completion {
  userId: string
  lessonId: string
  courseId: string
  completedAt: Date
}

export class InMemoryProgressRepository implements ProgressRepository {
  readonly completions: Completion[] = []

  /** `lessonSource` espelha o join com `lessons.is_published` das contagens `*Published`. */
  constructor(private readonly lessonSource?: { lessons: Lesson[] }) {}

  async markComplete(
    userId: string,
    lessonId: string,
    courseId: string,
    now: Date,
    // Jornada única: o tipo do sujeito; o fake guarda um fato por UUID, como a chave antiga.
    _subjectKind?: LessonFactKind,
  ): Promise<boolean> {
    if (this.completions.some((c) => c.userId === userId && c.lessonId === lessonId)) return false
    this.completions.push({ userId, lessonId, courseId, completedAt: now })
    return true
  }

  async countCompleted(userId: string, courseId: string): Promise<number> {
    return this.completions.filter((c) => c.userId === userId && c.courseId === courseId).length
  }

  async countCompletedByCourseIds(
    userId: string,
    courseIds: string[],
  ): Promise<Map<string, number>> {
    const set = new Set(courseIds)
    const out = new Map<string, number>()
    for (const c of this.completions) {
      if (c.userId === userId && set.has(c.courseId)) {
        out.set(c.courseId, (out.get(c.courseId) ?? 0) + 1)
      }
    }
    return out
  }

  async countCompletedByUsersAndCourseIds(
    userIds: string[],
    courseIds: string[],
  ): Promise<Map<string, Map<string, number>>> {
    const users = new Set(userIds)
    const courses = new Set(courseIds)
    const out = new Map<string, Map<string, number>>()
    for (const completion of this.completions) {
      if (!users.has(completion.userId) || !courses.has(completion.courseId)) continue
      const byCourse = out.get(completion.userId) ?? new Map<string, number>()
      byCourse.set(completion.courseId, (byCourse.get(completion.courseId) ?? 0) + 1)
      out.set(completion.userId, byCourse)
    }
    return out
  }

  /** Mirror do SQL: inner join com lessons publicadas. Sem source = tudo publicado. */
  private isPublished(lessonId: string): boolean {
    if (!this.lessonSource) return true
    return this.lessonSource.lessons.some((l) => l.id === lessonId && l.isPublished)
  }

  async countCompletedPublished(userId: string, courseId: string): Promise<number> {
    return this.completions.filter(
      (c) => c.userId === userId && c.courseId === courseId && this.isPublished(c.lessonId),
    ).length
  }

  async countCompletedPublishedByCourseIds(
    userId: string,
    courseIds: string[],
  ): Promise<Map<string, number>> {
    const set = new Set(courseIds)
    const out = new Map<string, number>()
    for (const c of this.completions) {
      if (c.userId === userId && set.has(c.courseId) && this.isPublished(c.lessonId)) {
        out.set(c.courseId, (out.get(c.courseId) ?? 0) + 1)
      }
    }
    return out
  }

  async listCompletedLessonIds(userId: string, courseId: string): Promise<string[]> {
    return this.completions
      .filter((c) => c.userId === userId && c.courseId === courseId)
      .map((c) => c.lessonId)
  }

  async listCompletedLessonIdsByCourseIds(
    userId: string,
    courseIds: string[],
  ): Promise<Map<string, string[]>> {
    const set = new Set(courseIds)
    const out = new Map<string, string[]>()
    for (const c of this.completions) {
      if (c.userId === userId && set.has(c.courseId)) {
        const arr = out.get(c.courseId) ?? []
        arr.push(c.lessonId)
        out.set(c.courseId, arr)
      }
    }
    return out
  }

  async lastCompletedAt(userId: string, courseId: string): Promise<Date | null> {
    const cs = this.completions.filter((c) => c.userId === userId && c.courseId === courseId)
    if (cs.length === 0) return null
    return cs.reduce((a, b) => (a.completedAt.getTime() >= b.completedAt.getTime() ? a : b))
      .completedAt
  }

  async lastCompletionByCourse(userId: string): Promise<Map<string, Date>> {
    const out = new Map<string, Date>()
    for (const c of this.completions) {
      if (c.userId !== userId) continue
      const prev = out.get(c.courseId)
      if (!prev || c.completedAt.getTime() > prev.getTime()) out.set(c.courseId, c.completedAt)
    }
    return out
  }

  async lastCompletionByUsers(userIds: string[]): Promise<Map<string, Map<string, Date>>> {
    const users = new Set(userIds)
    const out = new Map<string, Map<string, Date>>()
    for (const completion of this.completions) {
      if (!users.has(completion.userId)) continue
      const byCourse = out.get(completion.userId) ?? new Map<string, Date>()
      const previous = byCourse.get(completion.courseId)
      if (!previous || completion.completedAt.getTime() > previous.getTime()) {
        byCourse.set(completion.courseId, completion.completedAt)
      }
      out.set(completion.userId, byCourse)
    }
    return out
  }

  async listRecentCompletions(userId: string, limit: number): Promise<RecentLessonActivity[]> {
    return this.completions
      .filter((c) => c.userId === userId)
      .sort((a, b) => b.completedAt.getTime() - a.completedAt.getTime())
      .slice(0, limit)
      .map((c) => ({
        lessonId: c.lessonId,
        lessonTitle: this.lessonSource?.lessons.find((l) => l.id === c.lessonId)?.title ?? null,
        courseTitle: null,
        at: c.completedAt,
      }))
  }
}

/** Analytics de aprendizado em memória (espelha a lógica do Drizzle sobre cursos+conclusões). */
export class InMemoryAnalyticsRepository implements AnalyticsRepository {
  constructor(
    private readonly courseRepo: InMemoryCourseRepository,
    private readonly progress: InMemoryProgressRepository,
  ) {}

  private publishedLessonsOf(courseId: string): Lesson[] {
    return this.courseRepo.lessons.filter((l) => l.courseId === courseId && l.isPublished)
  }

  /** Conclusões de aulas AINDA publicadas (espelha o inner join do SQL). */
  private publishedCompletions() {
    const pubIds = new Set(this.courseRepo.lessons.filter((l) => l.isPublished).map((l) => l.id))
    return this.progress.completions.filter((c) => pubIds.has(c.lessonId))
  }

  async coursesWithLessonCounts(): Promise<CourseLessonCount[]> {
    return this.courseRepo.courses
      .filter((c) => c.status !== 'draft')
      .map((c) => ({
        courseId: c.id,
        courseRef: c.slug,
        title: c.title,
        audience: c.audience,
        status: c.status,
        publishedLessons: this.publishedLessonsOf(c.id).length,
      }))
      .sort((a, b) => a.title.localeCompare(b.title))
  }

  async startedCountsByCourse(): Promise<Map<string, number>> {
    const byCourse = new Map<string, Set<string>>()
    for (const c of this.publishedCompletions()) {
      const set = byCourse.get(c.courseId) ?? new Set<string>()
      set.add(c.userId)
      byCourse.set(c.courseId, set)
    }
    return new Map([...byCourse].map(([k, v]) => [k, v.size]))
  }

  async completedCountsByCourse(): Promise<Map<string, number>> {
    // done por (curso, aprendiz) sobre aulas publicadas.
    const done = new Map<string, Map<string, number>>()
    for (const c of this.publishedCompletions()) {
      const perUser = done.get(c.courseId) ?? new Map<string, number>()
      perUser.set(c.userId, (perUser.get(c.userId) ?? 0) + 1)
      done.set(c.courseId, perUser)
    }
    const out = new Map<string, number>()
    for (const [courseId, perUser] of done) {
      const total = this.publishedLessonsOf(courseId).length
      if (total === 0) continue
      let n = 0
      for (const v of perUser.values()) if (v >= total) n++
      if (n > 0) out.set(courseId, n)
    }
    return out
  }

  async lessonFunnel(courseId: string): Promise<LessonFunnelRow[]> {
    // Curso rascunho/inexistente → funil vazio (espelha o innerJoin não-rascunho do SQL).
    const course = this.courseRepo.courses.find((c) => c.id === courseId)
    if (!course || course.status === 'draft') return []
    const completionsByLesson = new Map<string, Set<string>>()
    for (const c of this.progress.completions) {
      const set = completionsByLesson.get(c.lessonId) ?? new Set<string>()
      set.add(c.userId)
      completionsByLesson.set(c.lessonId, set)
    }
    return this.publishedLessonsOf(courseId)
      .map((l) => ({
        l,
        mod: this.courseRepo.modules.find((m) => m.id === l.moduleId),
      }))
      .sort(
        (a, b) =>
          (a.mod?.sortOrder ?? 0) - (b.mod?.sortOrder ?? 0) || a.l.sortOrder - b.l.sortOrder,
      )
      .map(({ l, mod }) => ({
        lessonId: l.id,
        title: l.title,
        moduleTitle: mod?.title ?? '',
        completions: completionsByLesson.get(l.id)?.size ?? 0,
      }))
  }

  async startedAndCompletedForCourse(
    courseId: string,
  ): Promise<{ started: number; completed: number }> {
    const course = this.courseRepo.courses.find((c) => c.id === courseId)
    if (!course || course.status === 'draft') return { started: 0, completed: 0 }
    const total = this.publishedLessonsOf(courseId).length
    if (total === 0) return { started: 0, completed: 0 }
    const done = new Map<string, number>()
    for (const c of this.publishedCompletions()) {
      if (c.courseId !== courseId) continue
      done.set(c.userId, (done.get(c.userId) ?? 0) + 1)
    }
    let started = 0
    let completed = 0
    for (const v of done.values()) {
      started++
      if (v >= total) completed++
    }
    return { started, completed }
  }
}

interface PositionRow {
  userId: string
  lessonId: string
  courseId: string
  positionSeconds: number
  updatedAt: Date
}

export class InMemoryVideoPositionRepository implements VideoPositionRepository {
  readonly rows: PositionRow[] = []

  async upsert(
    userId: string,
    lessonId: string,
    courseId: string,
    positionSeconds: number,
    now: Date,
    _subjectKind?: LessonFactKind,
  ): Promise<void> {
    const existing = this.rows.find((r) => r.userId === userId && r.lessonId === lessonId)
    if (existing) {
      existing.positionSeconds = positionSeconds
      existing.updatedAt = now
      return
    }
    this.rows.push({ userId, lessonId, courseId, positionSeconds, updatedAt: now })
  }

  async findPosition(
    userId: string,
    lessonId: string,
    _subjectKind?: LessonFactKind,
  ): Promise<number | null> {
    const row = this.rows.find((r) => r.userId === userId && r.lessonId === lessonId)
    return row?.positionSeconds ?? null
  }

  async lastAccessedLessonId(userId: string, courseId: string): Promise<string | null> {
    const rows = this.rows.filter((r) => r.userId === userId && r.courseId === courseId)
    if (rows.length === 0) return null
    return rows.reduce((a, b) => (a.updatedAt.getTime() >= b.updatedAt.getTime() ? a : b)).lessonId
  }

  async lastAccessedByCourseIds(userId: string, courseIds: string[]): Promise<Map<string, string>> {
    const out = new Map<string, string>()
    for (const courseId of courseIds) {
      const lessonId = await this.lastAccessedLessonId(userId, courseId)
      if (lessonId) out.set(courseId, lessonId)
    }
    return out
  }

  async lastAccessByCourse(userId: string): Promise<Map<string, Date>> {
    const out = new Map<string, Date>()
    for (const r of this.rows) {
      if (r.userId !== userId) continue
      const prev = out.get(r.courseId)
      if (!prev || r.updatedAt.getTime() > prev.getTime()) out.set(r.courseId, r.updatedAt)
    }
    return out
  }

  async lastAccessByUsers(userIds: string[]): Promise<Map<string, Map<string, Date>>> {
    const users = new Set(userIds)
    const out = new Map<string, Map<string, Date>>()
    for (const row of this.rows) {
      if (!users.has(row.userId)) continue
      const byCourse = out.get(row.userId) ?? new Map<string, Date>()
      const previous = byCourse.get(row.courseId)
      if (!previous || row.updatedAt.getTime() > previous.getTime()) {
        byCourse.set(row.courseId, row.updatedAt)
      }
      out.set(row.userId, byCourse)
    }
    return out
  }

  async listRecentAccessed(userId: string, limit: number): Promise<RecentLessonActivity[]> {
    return this.rows
      .filter((r) => r.userId === userId)
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .slice(0, limit)
      .map((r) => ({ lessonId: r.lessonId, lessonTitle: null, courseTitle: null, at: r.updatedAt }))
  }
}

export class InMemoryCourseRatingRepository implements CourseRatingRepository {
  readonly rows: CourseRating[] = []

  async find(userId: string, courseId: string): Promise<CourseRating | null> {
    return this.rows.find((r) => r.userId === userId && r.courseId === courseId) ?? null
  }

  async upsert(
    userId: string,
    courseId: string,
    fields: CourseRatingUpsert,
    now: Date,
  ): Promise<CourseRating> {
    const existing = this.rows.find((r) => r.userId === userId && r.courseId === courseId)
    if (existing) {
      // Overwrite puro (ver port): `createdAt` preservado, `updatedAt` avança.
      Object.assign(existing, fields, { updatedAt: now })
      return existing
    }
    const row: CourseRating = {
      id: randomUUID(),
      userId,
      courseId,
      ...fields,
      createdAt: now,
      updatedAt: now,
    }
    this.rows.push(row)
    return row
  }

  async listByUser(userId: string): Promise<MemberCourseRating[]> {
    return this.rows
      .filter((r) => r.userId === userId)
      .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
      .map((r) => ({ ...r, courseTitle: null, courseRef: null }))
  }
}

export class InMemoryQuizAttemptRepository implements QuizAttemptRepository {
  readonly attempts: QuizAttemptRecord[] = []

  deleteByBlockId(blockId: string): void {
    for (let i = this.attempts.length - 1; i >= 0; i--) {
      if (this.attempts[i]?.blockId === blockId) this.attempts.splice(i, 1)
    }
  }

  /** Mirror do SQL: com `guard`, re-checa o cooldown antes de gravar (atômico aqui — single-thread). */
  async save(attempt: QuizAttemptRecord, guard?: { cooldownMs: number }): Promise<boolean> {
    if (guard) {
      const mine = this.attempts
        .filter((a) => a.userId === attempt.userId && a.blockId === attempt.blockId)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      const last = mine[0]
      const everPassed = mine.some((a) => a.passed)
      if (
        last &&
        !everPassed &&
        !last.passed &&
        last.createdAt.getTime() + guard.cooldownMs > attempt.createdAt.getTime()
      ) {
        return false
      }
    }
    this.attempts.push({ ...attempt, answers: { ...attempt.answers } })
    return true
  }

  /** Mirror do SQL: agrega o histórico por bloco (mais recente = última tentativa). */
  async summarizeByBlockIds(
    userId: string,
    blockIds: string[],
  ): Promise<Map<string, QuizAttemptSummary>> {
    const set = new Set(blockIds)
    const out = new Map<string, QuizAttemptSummary>()
    const sorted = [...this.attempts]
      .filter((a) => a.userId === userId && set.has(a.blockId))
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    for (const a of sorted) {
      const existing = out.get(a.blockId)
      if (!existing) {
        out.set(a.blockId, {
          attemptsCount: 1,
          lastScore: a.score,
          lastPassed: a.passed,
          lastAttemptAt: a.createdAt,
          everPassed: a.passed,
        })
        continue
      }
      existing.attemptsCount += 1
      existing.everPassed = existing.everPassed || a.passed
    }
    return out
  }

  async listRecentByUser(userId: string, limit: number): Promise<RecentQuizAttempt[]> {
    return [...this.attempts]
      .filter((a) => a.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, limit)
      .map((a) => ({
        blockId: a.blockId,
        lessonId: a.lessonId,
        lessonTitle: null,
        courseTitle: null,
        score: a.score,
        passed: a.passed,
        createdAt: a.createdAt,
      }))
  }
}

export class InMemoryStudioSubmissionRepository implements StudioSubmissionRepository {
  private readonly galleryRequests = new Map<string, string>()
  readonly submissions: StudioSubmissionRecord[] = []

  /** Courses p/ resolver a audiência da entrega (countByUserAndAudience). */
  constructor(private readonly courses?: InMemoryCourseRepository) {}

  deleteByBlockId(blockId: string): void {
    for (let i = this.submissions.length - 1; i >= 0; i--) {
      if (this.submissions[i]?.blockId === blockId) this.submissions.splice(i, 1)
    }
  }

  /** Upsert por (user, block) — reenvio sobrescreve projeto/data/correção. */
  async upsert(
    submission: StudioSubmissionRecord & { accountId: string | null },
    options?: { revision?: string; galleryRequestId?: string },
  ): Promise<StudioSubmissionWriteResult> {
    const existing = this.submissions.find(
      (s) => s.userId === submission.userId && s.blockId === submission.blockId,
    )
    if (
      options?.revision &&
      this.courses?.blocks.find((b) => b.id === submission.blockId)?.contentRevision !==
        options.revision
    )
      throw new LearningConflictError()
    if (isPintaLessonDelivery(existing?.project) && !isPintaLessonDelivery(submission.project))
      throw new LearningConflictError()
    if (options?.galleryRequestId) {
      const key = `${submission.userId}:${submission.blockId}:${options.galleryRequestId}`
      if (this.galleryRequests.has(key)) {
        if (
          isLessonCopySnapshot(existing?.project) &&
          existing.project.requestId === options.galleryRequestId
        )
          return { duplicateGallery: true, receipt: gallerySubmissionReceipt(existing) }
        throw new LearningConflictError()
      }
      this.galleryRequests.set(key, options.galleryRequestId)
    }
    if (existing) {
      // Espelho do backup do Drizzle: a versão SOBRESCRITA vai para previous_*
      // ANTES do overwrite (undo de 1 passo, restaurável pelo professor).
      existing.previousProject = existing.project
      existing.previousSubmittedAt = existing.submittedAt
      existing.project = submission.project
      existing.submittedAt = submission.submittedAt
      existing.message = submission.message ?? null
      existing.messageSpoken = submission.messageSpoken ?? false
      existing.contentFingerprint = submission.contentFingerprint ?? null
    } else {
      this.submissions.push({
        ...submission,
        message: submission.message ?? null,
        messageSpoken: submission.messageSpoken ?? false,
        contentFingerprint: submission.contentFingerprint ?? null,
        previousProject: null,
        previousSubmittedAt: null,
      })
    }
  }

  async getPrevious(
    userId: string,
    blockId: string,
  ): Promise<{ project: unknown; submittedAt: Date } | null> {
    const s = this.submissions.find((x) => x.userId === userId && x.blockId === blockId)
    if (!s || s.previousProject == null || s.previousSubmittedAt == null) return null
    return { project: s.previousProject, submittedAt: s.previousSubmittedAt }
  }

  async restorePrevious(input: { userId: string; blockId: string }): Promise<boolean> {
    const s = this.submissions.find((x) => x.userId === input.userId && x.blockId === input.blockId)
    if (!s || s.previousProject == null || s.previousSubmittedAt == null) return false
    // Troca reversível (espelho do UPDATE atômico): correção zerada, sticky fica.
    const project = s.project
    const submittedAt = s.submittedAt
    s.project = s.previousProject
    s.submittedAt = s.previousSubmittedAt
    s.previousProject = project
    s.previousSubmittedAt = submittedAt
    s.contentFingerprint = null
    return true
  }

  async countByCourseGrouped(
    courseId: string,
  ): Promise<{ blockId: string; lessonId: string; count: number }[]> {
    const byKey = new Map<string, { blockId: string; lessonId: string; count: number }>()
    for (const s of this.submissions) {
      if (s.courseId !== courseId) continue
      const key = `${s.blockId}:${s.lessonId}`
      const entry = byKey.get(key)
      if (entry) entry.count += 1
      else byKey.set(key, { blockId: s.blockId, lessonId: s.lessonId, count: 1 })
    }
    return [...byKey.values()]
  }

  async summarizeByBlockIds(
    userId: string,
    blockIds: string[],
  ): Promise<Map<string, StudioSubmissionState>> {
    const set = new Set(blockIds)
    const map = new Map<string, StudioSubmissionState>()
    for (const s of this.submissions) {
      if (s.userId !== userId || !set.has(s.blockId)) continue
      map.set(s.blockId, {
        submittedAt: s.submittedAt,
        reviewedAt: s.reviewedAt ?? null,
        contentFingerprint: s.contentFingerprint ?? null,
      })
    }
    return map
  }

  async listByBlock(blockId: string): Promise<StudioSubmissionSummary[]> {
    return this.submissions
      .filter((s) => s.blockId === blockId)
      .sort((a, b) => a.submittedAt.getTime() - b.submittedAt.getTime())
      .map((s) => ({
        userId: s.userId,
        accountId: s.accountId ?? null,
        submittedAt: s.submittedAt,
        message: s.message ?? null,
        messageSpoken: s.messageSpoken ?? false,
      }))
  }

  async listByCourse(courseId: string): Promise<StudioSubmissionCourseRow[]> {
    const rows = this.submissions
      .filter((s) => s.courseId === courseId)
      .map((s) => {
        const lesson = this.courses?.lessons.find((l) => l.id === s.lessonId)
        const mod = lesson ? this.courses?.modules.find((m) => m.id === lesson.moduleId) : undefined
        return {
          moduleSort: mod?.sortOrder ?? 0,
          lessonSort: lesson?.sortOrder ?? 0,
          row: {
            userId: s.userId,
            accountId: s.accountId ?? null,
            blockId: s.blockId,
            lessonId: s.lessonId,
            lessonTitle: lesson?.title ?? '',
            moduleTitle: mod?.title ?? '',
            submittedAt: s.submittedAt,
            message: s.message ?? null,
            messageSpoken: s.messageSpoken ?? false,
          } satisfies StudioSubmissionCourseRow,
        }
      })
    rows.sort(
      (a, b) =>
        a.moduleSort - b.moduleSort ||
        a.lessonSort - b.lessonSort ||
        a.row.submittedAt.getTime() - b.row.submittedAt.getTime(),
    )
    return rows.map((r) => r.row)
  }

  /**
   * Entregas "respondidas" na fila global (`${userId}:${blockId}`). O REAL deriva
   * de teacher_threads (mensagem do professor após o envio) — no fake o teste
   * marca explicitamente; a semântica SQL é coberta pela QA integrada.
   */
  readonly answeredKeys = new Set<string>()

  async countPendingByUsers(
    userIds: string[],
    audience: CourseAudience,
  ): Promise<Map<string, number>> {
    const set = new Set(userIds)
    const out = new Map<string, number>()
    for (const s of this.submissions) {
      if (!set.has(s.userId)) continue
      const course = this.courses?.courses.find((candidate) => candidate.id === s.courseId)
      if (course?.audience !== audience) continue
      // Mesma régua da fila: pendente = nem respondida nem conferida.
      const answered = this.answeredKeys.has(`${s.userId}:${s.blockId}`)
      const reviewed = s.reviewedAt != null && s.reviewedAt >= s.submittedAt
      if (answered || reviewed) continue
      out.set(s.userId, (out.get(s.userId) ?? 0) + 1)
    }
    return out
  }

  async listAll(
    filter: StudioSubmissionGlobalFilter,
  ): Promise<{ items: StudioSubmissionGlobalRow[]; total: number }> {
    const all = this.submissions
      .map((s) => {
        const lesson = this.courses?.lessons.find((l) => l.id === s.lessonId)
        const mod = lesson ? this.courses?.modules.find((m) => m.id === lesson.moduleId) : undefined
        const course = this.courses?.courses.find((c) => c.id === s.courseId)
        return {
          userId: s.userId,
          accountId: s.accountId ?? null,
          blockId: s.blockId,
          lessonId: s.lessonId,
          lessonTitle: lesson?.title ?? '',
          moduleTitle: mod?.title ?? '',
          courseId: s.courseId,
          courseTitle: course?.title ?? '',
          audience: course?.audience ?? 'adult',
          submittedAt: s.submittedAt,
          message: s.message ?? null,
          messageSpoken: s.messageSpoken ?? false,
          answered: this.answeredKeys.has(`${s.userId}:${s.blockId}`),
          // Espelha a régua do SQL: o carimbo só vale para a entrega ATUAL.
          reviewed: s.reviewedAt != null && s.reviewedAt >= s.submittedAt,
        } satisfies StudioSubmissionGlobalRow
      })
      .filter((r) => !filter.courseId || r.courseId === filter.courseId)
      .filter((r) => !filter.audience || r.audience === filter.audience)
      .filter((r) =>
        filter.status === 'pending'
          ? !r.answered && !r.reviewed
          : filter.status === 'answered'
            ? r.answered
            : filter.status === 'reviewed'
              ? r.reviewed
              : true,
      )
      // Filtro por aluno (mirror do Drizzle): user_id OU account_id.
      .filter(
        (r) =>
          !filter.userIds?.length ||
          filter.userIds.includes(r.userId) ||
          (r.accountId !== null && filter.userIds.includes(r.accountId)),
      )
      // Pendentes primeiro, depois as mais recentes (espelha o repo real).
      // "Fechada" = respondida OU conferida.
      .sort(
        (a, b) =>
          Number(a.answered || a.reviewed) - Number(b.answered || b.reviewed) ||
          b.submittedAt.getTime() - a.submittedAt.getTime(),
      )
    return { items: all.slice(filter.offset, filter.offset + filter.limit), total: all.length }
  }

  async getOne(userId: string, blockId: string): Promise<StudioSubmissionDetail | null> {
    const s = this.submissions.find((x) => x.userId === userId && x.blockId === blockId)
    return s
      ? {
          project: s.project,
          submittedAt: s.submittedAt,
          message: s.message ?? null,
          messageSpoken: s.messageSpoken ?? false,
          reviewedAt: s.reviewedAt ?? null,
          previousSubmittedAt: s.previousSubmittedAt ?? null,
        }
      : null
  }

  async markReviewed(input: {
    userId: string
    blockId: string
    reviewed: boolean
    staffId: string | null
    now: Date
  }): Promise<boolean> {
    const s = this.submissions.find((x) => x.userId === input.userId && x.blockId === input.blockId)
    if (!s) return false
    s.reviewedAt = input.reviewed ? input.now : null
    s.reviewedBy = input.reviewed ? input.staffId : null
    return true
  }

  async countByUserAndAudience(userId: string, audience: CourseAudience): Promise<number> {
    return this.submissions.filter((s) => {
      if (s.userId !== userId) return false
      const course = this.courses?.courses.find((c) => c.id === s.courseId)
      return course?.audience === audience
    }).length
  }

  async countSubmittedInPeriodByAudience(
    userId: string,
    audience: CourseAudience,
    from: Date,
    to: Date,
  ): Promise<number> {
    return this.submissions.filter((s) => {
      if (s.userId !== userId) return false
      if (s.submittedAt < from || s.submittedAt >= to) return false
      const course = this.courses?.courses.find((c) => c.id === s.courseId)
      return course?.audience === audience
    }).length
  }

  async listAccountsSubmittedInPeriod(
    audience: CourseAudience,
    from: Date,
    to: Date,
  ): Promise<string[]> {
    const accounts = new Set<string>()
    for (const s of this.submissions) {
      if (s.submittedAt < from || s.submittedAt >= to) continue
      const course = this.courses?.courses.find((c) => c.id === s.courseId)
      if (course?.audience !== audience) continue
      if (s.accountId) accounts.add(s.accountId)
    }
    return [...accounts]
  }

  async listRecentByUser(userId: string, limit: number): Promise<RecentStudioSubmission[]> {
    return this.submissions
      .filter((s) => s.userId === userId)
      .sort((a, b) => b.submittedAt.getTime() - a.submittedAt.getTime())
      .slice(0, limit)
      .map((s) => ({
        blockId: s.blockId,
        blockKind: ((kind) => (kind === 'pinta' || kind === 'molda' ? kind : 'studio'))(
          this.courses?.blocks.find((block) => block.id === s.blockId)?.kind,
        ),
        lessonId: s.lessonId,
        lessonTitle: null,
        courseTitle: this.courses?.courses.find((c) => c.id === s.courseId)?.title ?? null,
        submittedAt: s.submittedAt,
        message: s.message ?? null,
        messageSpoken: s.messageSpoken ?? false,
      }))
  }
}

/** Fake das conversas professor↔aluno (mirror do Drizzle: watermark de não-lido). */
export class InMemoryTeacherThreadRepository implements TeacherThreadRepository {
  // Espelha o join do Drizzle com `courses`: o título vem do curso VIVO.
  constructor(private readonly courses?: InMemoryCourseRepository) {}

  private courseTitleOf(courseId: string | null): string | null {
    if (!courseId) return null
    return this.courses?.courses.find((c) => c.id === courseId)?.title ?? null
  }

  private withCourseTitle(thread: TeacherThreadRecord | undefined): TeacherThreadRecord | null {
    return thread ? { ...thread, courseTitle: this.courseTitleOf(thread.courseId) } : null
  }

  async setWorkflowStatus(
    id: string,
    status: import('../../src/domain/ports/teacher-thread-repository.port').TeacherWorkflowStatus,
  ) {
    const thread = this.threads.find((t) => t.id === id)
    if (thread) thread.workflowStatus = status
  }
  readonly threads: TeacherThreadRecord[] = []
  readonly messages: TeacherMessageRecord[] = []
  readonly staffReads = new Map<string, Date>()

  async ensureThread(input: EnsureThreadInput): Promise<string> {
    if (input.contextType !== 'general' && input.contextRef != null) {
      const existing = this.threads.find(
        (t) =>
          t.userId === input.userId &&
          t.audience === input.audience &&
          t.contextType === input.contextType &&
          t.contextRef === input.contextRef,
      )
      if (existing) return existing.id
    }
    const id = randomUUID()
    this.threads.push({
      id,
      userId: input.userId,
      accountId: input.accountId ?? null,
      audience: input.audience,
      contextType: input.contextType,
      contextRef: input.contextRef ?? null,
      courseId: input.courseId ?? null,
      lessonId: input.lessonId ?? null,
      title: input.title ?? null,
      lastMessageAt: input.now,
      studentLastReadAt: null,
      teacherLastReadAt: null,
      createdAt: input.now,
    })
    return id
  }

  async appendMessage(input: AppendMessageInput): Promise<TeacherMessageRecord> {
    // Id determinístico (webhook do Mural) já presente → idempotente (retry não duplica).
    if (input.messageId) {
      const dup = this.messages.find((m) => m.id === input.messageId)
      if (dup) {
        if (
          dup.threadId !== input.threadId ||
          dup.body !== input.body ||
          dup.authorId !== input.authorId
        )
          throw new (await import('../../src/domain/shared/errors')).ValidationError(
            'Este pedido já foi enviado com outro conteúdo.',
          )
        return dup
      }
    }
    const record: TeacherMessageRecord = {
      helpContext: input.helpContext,
      id: input.messageId ?? randomUUID(),
      threadId: input.threadId,
      authorRole: input.authorRole,
      authorId: input.authorId ?? null,
      authorName: input.authorName ?? null,
      body: input.body,
      spoken: input.spoken ?? false,
      createdAt: input.now,
    }
    this.messages.push(record)
    const thread = this.threads.find((t) => t.id === input.threadId)
    if (thread)
      thread.workflowStatus = input.authorRole === 'student' ? 'waiting_teacher' : 'waiting_student'
    if (thread) {
      if (input.now > thread.lastMessageAt) thread.lastMessageAt = input.now
      if (input.authorRole === 'teacher' && input.authorId) {
        this.staffReads.set(this.staffReadKey(input.threadId, input.authorId), input.now)
      } else if (input.authorRole === 'student') {
        thread.studentLastReadAt = input.now
      }
    }
    return record
  }

  async findById(id: string): Promise<TeacherThreadRecord | null> {
    return this.withCourseTitle(this.threads.find((t) => t.id === id))
  }

  async findByContext(
    userId: string,
    contextType: TeacherThreadRecord['contextType'],
    contextRef: string,
    audience?: TeacherThreadRecord['audience'],
  ): Promise<TeacherThreadRecord | null> {
    // Como o repositório: pelo público quando ele vem; senão, a conversa mais recente.
    const matches = this.threads
      .filter(
        (t) =>
          t.userId === userId &&
          (!audience || t.audience === audience) &&
          t.contextType === contextType &&
          t.contextRef === contextRef,
      )
      .sort((a, b) => b.lastMessageAt.getTime() - a.lastMessageAt.getTime())
    return this.withCourseTitle(matches[0])
  }

  async listMessages(
    threadId: string,
    before?: { createdAt: Date; id: string },
  ): Promise<{
    messages: TeacherMessageRecord[]
    nextCursor: { createdAt: Date; id: string } | null
  }> {
    const ordered = this.messages
      .filter((m) => m.threadId === threadId)
      .filter(
        (m) =>
          !before ||
          m.createdAt < before.createdAt ||
          (m.createdAt.getTime() === before.createdAt.getTime() && m.id < before.id),
      )
      .sort((a, b) => {
        const byDate = b.createdAt.getTime() - a.createdAt.getTime()
        return byDate || b.id.localeCompare(a.id)
      })
    const page = ordered.slice(0, 50)
    const oldest = page[page.length - 1]
    return {
      messages: page.reverse(),
      nextCursor:
        ordered.length > 50 && oldest ? { createdAt: oldest.createdAt, id: oldest.id } : null,
    }
  }

  async listForStudent(
    userId: string,
    audience: CourseAudience,
    limit: number,
    offset: number,
  ): Promise<TeacherThreadSummary[]> {
    return this.threads
      .filter((t) => t.userId === userId && t.audience === audience)
      .sort((a, b) => b.lastMessageAt.getTime() - a.lastMessageAt.getTime())
      .slice(offset, offset + limit)
      .map((t) => this.toSummary(t, 'student'))
  }

  async listForAdmin(filter: AdminThreadsFilter): Promise<TeacherThreadSummary[]> {
    return this.threads
      .filter((t) => {
        if (filter.audience && t.audience !== filter.audience) return false
        if (filter.contextType && t.contextType !== filter.contextType) return false
        if (filter.workflowStatus && t.workflowStatus !== filter.workflowStatus) return false
        if (filter.courseId && t.courseId !== filter.courseId) return false
        if (filter.unreadOnly && !this.unreadFor(t, 'teacher', filter.staffUserId)) return false
        // Filtro por aluno (mirror do Drizzle): user_id OU account_id.
        if (
          filter.userIds?.length &&
          !filter.userIds.includes(t.userId) &&
          !(t.accountId && filter.userIds.includes(t.accountId))
        )
          return false
        return true
      })
      .sort((a, b) => {
        const byUnread =
          Number(this.unreadFor(b, 'teacher', filter.staffUserId)) -
          Number(this.unreadFor(a, 'teacher', filter.staffUserId))
        return byUnread || b.lastMessageAt.getTime() - a.lastMessageAt.getTime()
      })
      .slice(filter.offset, filter.offset + filter.limit)
      .map((t) => this.toSummary(t, 'teacher', filter.staffUserId))
  }

  async countUnreadForStudent(userId: string, audience: CourseAudience): Promise<number> {
    return this.threads.filter(
      (t) => t.userId === userId && t.audience === audience && this.unreadFor(t, 'student'),
    ).length
  }

  async markReadByStudent(
    threadId: string,
    userId: string,
    audience: CourseAudience,
  ): Promise<void> {
    const t = this.threads.find(
      (x) => x.id === threadId && x.userId === userId && x.audience === audience,
    )
    if (t) t.studentLastReadAt = t.lastMessageAt
  }

  async markReadByTeacher(threadId: string, staffUserId: string): Promise<void> {
    const t = this.threads.find((x) => x.id === threadId)
    if (t) this.staffReads.set(this.staffReadKey(threadId, staffUserId), t.lastMessageAt)
  }

  async countUnreadForTeacher(staffUserId: string, audience?: CourseAudience): Promise<number> {
    return this.threads.filter(
      (t) => (!audience || t.audience === audience) && this.unreadFor(t, 'teacher', staffUserId),
    ).length
  }

  async markAllReadByTeacher(staffUserId: string, filter?: MarkAllReadFilter): Promise<number> {
    const targets = this.threads.filter((t) => {
      if (filter?.audience && t.audience !== filter.audience) return false
      if (filter?.contextType && t.contextType !== filter.contextType) return false
      if (filter?.workflowStatus && t.workflowStatus !== filter.workflowStatus) return false
      if (filter?.courseId && t.courseId !== filter.courseId) return false
      if (
        filter?.userIds &&
        !filter.userIds.includes(t.userId) &&
        (!t.accountId || !filter.userIds.includes(t.accountId))
      )
        return false
      return this.unreadFor(t, 'teacher', staffUserId)
    })
    for (const t of targets) {
      this.staffReads.set(this.staffReadKey(t.id, staffUserId), t.lastMessageAt)
    }
    return targets.length
  }

  private unreadFor(
    thread: TeacherThreadRecord,
    side: 'student' | 'teacher',
    staffUserId?: string,
  ): boolean {
    const watermark =
      side === 'student'
        ? thread.studentLastReadAt
        : staffUserId
          ? this.staffReads.get(this.staffReadKey(thread.id, staffUserId))
          : undefined
    const fromRole = side === 'student' ? 'teacher' : 'student'
    return this.messages.some(
      (m) =>
        m.threadId === thread.id &&
        m.authorRole === fromRole &&
        (!watermark || m.createdAt > watermark),
    )
  }

  private toSummary(
    thread: TeacherThreadRecord,
    side: 'student' | 'teacher',
    staffUserId?: string,
  ): TeacherThreadSummary {
    const msgs = this.messages
      .filter((m) => m.threadId === thread.id)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime())
    const last = msgs[msgs.length - 1]
    return {
      workflowStatus: thread.workflowStatus,
      id: thread.id,
      userId: thread.userId,
      accountId: thread.accountId,
      audience: thread.audience,
      contextType: thread.contextType,
      contextRef: thread.contextRef,
      courseId: thread.courseId,
      courseTitle: this.courseTitleOf(thread.courseId),
      lessonId: thread.lessonId,
      title: thread.title,
      lastMessageAt: thread.lastMessageAt,
      createdAt: thread.createdAt,
      lastMessagePreview: last ? last.body.slice(0, 140) : null,
      lastMessageRole: last ? last.authorRole : null,
      messageCount: msgs.length,
      unread: this.unreadFor(thread, side, staffUserId),
    }
  }

  private staffReadKey(threadId: string, staffUserId: string): string {
    return `${threadId}:${staffUserId}`
  }
}

interface XpEventRow extends XpEventInput {
  userId: string
  audience: CourseAudience
  /**
   * Snapshot da dificuldade do curso nos marcos de curso (mirror de `xp_events.source_level`).
   * Opcional: fixtures de teste que empurram eventos crus (não-curso) não precisam setá-lo.
   */
  sourceLevel?: CourseLevel | null
  /** Snapshot do eixo 2D/3D (mirror de `xp_events.source_track` — par do sourceLevel). */
  sourceTrack?: CourseTrack | null
  /** Snapshot do slot da jornada (mirror de `xp_events.source_career_slot`). */
  sourceCareerSlot?: number | null
  createdAt: Date
}

interface CoinEventRow {
  userId: string
  audience: CourseAudience
  sourceType: string
  sourceId: string
  amount: number
  balanceAfter: number
  createdAt: Date
}

// Mirror do COIN_TYPE_FOR_XP do Drizzle (tipo de XP de rotina → tipo de moeda).
const COIN_TYPE_FOR_XP: Partial<Record<XpEventInput['sourceType'], string>> = {
  lesson_complete: 'lesson_complete',
  quiz_passed: 'quiz_passed',
  unit_complete: 'unit_complete',
  studio_passed: 'studio_passed',
  pensa_stage_complete: 'pensa_stage_complete',
  pensa_cycle_complete: 'pensa_cycle_complete',
  studio_publish_day: 'studio_publish_day',
}

/**
 * Mirror da transação do Drizzle: ledger idempotente + streak + badges —
 * TUDO segregado por vitrine (perfil/badges/contagens chaveiam user+audience).
 */
export class InMemoryGamificationRepository implements GamificationRepository {
  readonly events: XpEventRow[] = []
  readonly profiles = new Map<string, GamificationProfileRecord>()
  /** Ledger de moeda (faucet + sink) — espelha `coin_events` (idempotência/saldo). */
  readonly coinEvents: CoinEventRow[] = []
  /** Acumulado do teto diário + lifetime por perfil (chave `userId:audience`). */
  readonly wallets = new Map<
    string,
    { earnedToday: number; earnedDate: string | null; lifetime: number }
  >()
  /** Mirror da coluna `account_id` por perfil (chave `userId:audience` → conta). */
  readonly accountIds = new Map<string, string | null>()
  /** Mês do último freeze grátis concedido (`freeze_granted_month`), por perfil. */
  readonly freezeMonths = new Map<string, string>()
  /** Resgates de missão (`<slug>:<periodKey>` por perfil) — idempotência do prêmio. */
  readonly missionClaims = new Map<string, Set<string>>()
  /** Memberships de liga (tier por semana) — espelha `league_membership`. */
  readonly leagueMemberships: {
    userId: string
    accountId: string
    audience: CourseAudience
    weekKey: string
    tier: string
  }[] = []
  readonly badges: {
    userId: string
    audience: CourseAudience
    badgeSlug: string
    unlockedAt: Date
  }[] = []
  /** Mirror da coluna `privileged` do perfil (equipe fora do ranking). */
  readonly privilegedUsers = new Set<string>()
  /** Simula indisponibilidade (testa o fail-open dos services). */
  failAlways = false
  journeyCourseStateReads = 0
  qualifyingJourneySlotReads = 0

  /** Fontes p/ a coorte do ranking (mirror do join entitlements×courses). */
  constructor(
    private readonly sources?: {
      entitlements: InMemoryEntitlementRepository
      courses: InMemoryCourseRepository
      studioUnlocks?: InMemoryStudioUnlockRepository
      // Inventários p/ a compra ATÔMICA (`spendCoins` + posse na mesma "transação" — mirror
      // do prod, onde os repos partilham o `db`). Opcionais: testes de erro não os exigem.
      avatar?: InMemoryAvatarRepository
      room?: InMemoryRoomRepository
      /** As chaves dos pais (lote 12): o perfil Kids com `ranking: false` sai do ranking. */
      parentControls?: { readonly rows: ReadonlyMap<string, { readonly ranking: boolean }> }
    },
  ) {}

  /** Mirror de `shownInRanking` (SQL): só no Kids, e sem linha o perfil aparece. */
  private hiddenFromRanking(userId: string, audience: CourseAudience): boolean {
    return audience === 'kids' && this.sources?.parentControls?.rows.get(userId)?.ranking === false
  }

  private profileKey(userId: string, audience: CourseAudience): string {
    return `${userId}:${audience}`
  }

  private accountHasActiveAudienceAccess(
    accountId: string,
    audience: CourseAudience,
    now: Date,
    ignoreFamilyTier = false,
  ): boolean {
    const masterType = audience === 'adult' ? 'all_courses' : 'all_kids_courses'
    const active = [...(this.sources?.entitlements.byId.values() ?? [])].filter(
      (e) => e.userId === accountId && isActive(e, now),
    )
    // Mirror do SQL (lote 12): a conta com APENAS matrículas da instituição e/ou do plano pelo
    // código sai da coorte do ranking e da liga gerais (trava negativa, régua do core).
    if (!ignoreFamilyTier && !familyTierOfEntitlements(active).fullPlan) return false
    for (const e of active) {
      const course = this.sources?.courses.courses.find((c) => c.slug === e.courseRef)
      if (
        (e.accessType === 'course' && course?.audience === audience) ||
        e.accessType === masterType
      )
        return true
    }
    return false
  }

  /** HTTP fixture only; SQL tests prove lifecycle, terminal fences and atomic rollback. */
  async awardForSubject(context: LearningStorageContext, input: AwardInput): Promise<AwardResult> {
    const current = captureLearningStorageWindow(context, () => input.now)
    const owner = learningSubjectCoordinates(current.identity)
    if (
      input.userId !== owner.userId ||
      input.accountId !== owner.accountId ||
      input.audience !== learningAudience(current.identity.kind)
    )
      throw new ForbiddenError('A premiação não pertence a este sujeito de aprendizagem.')
    const accountId = this.accountIds.get(this.profileKey(input.userId, input.audience))
    if (accountId && accountId !== owner.accountId)
      throw new ForbiddenError('Origem da premiação divergente.')
    const result = await this.award(input)
    current.assertCurrent()
    return result
  }

  async award(input: AwardInput): Promise<AwardResult> {
    if (this.failAlways) throw new Error('gamification indisponível (fake)')

    const newEvents: AwardXpEventInput[] = []
    const publication =
      input.standalonePublicationId &&
      this.events.some(
        (event) =>
          event.userId === input.userId &&
          event.sourceType === 'studio_published' &&
          event.sourceId === input.standalonePublicationId,
      )
    for (const e of publication ? [] : input.events) {
      // UNIQUE continua (user, sourceType, sourceId) — um source pertence a UM curso.
      const dup = this.events.some(
        (x) =>
          x.userId === input.userId && x.sourceType === e.sourceType && x.sourceId === e.sourceId,
      )
      if (dup) continue
      // Mirror do SQL: congela `courses.level`+`courses.track` nos marcos de curso
      // (rank não regride).
      const marcoCourse =
        e.sourceType === 'course_complete' || e.sourceType === 'course_showcased'
          ? this.sources?.courses.courses.find((c) => c.id === e.sourceId)
          : undefined
      // Mirror do SQL: curso AO VIVO nunca gera marco da Jornada (descartado no award).
      if (marcoCourse?.modality === 'live') continue
      this.events.push({
        ...e,
        userId: input.userId,
        audience: input.audience,
        sourceLevel: marcoCourse?.level ?? null,
        sourceTrack: marcoCourse?.track ?? null,
        sourceCareerSlot: marcoCourse?.careerSlot ?? null,
        createdAt: input.now,
      })
      newEvents.push(e)
    }

    const curriculumIds = new Set(
      input.events
        .filter(
          (event) =>
            event.sourceType === 'course_complete' ||
            event.sourceType === 'course_showcased' ||
            event.sourceType === 'live_course_complete',
        )
        .map((event) => event.sourceId),
    )
    if (this.sources?.studioUnlocks && curriculumIds.size) {
      const grants = await this.listStudioUnlocksByCourse(input.userId, input.audience)
      await this.sources.studioUnlocks.saveGrants(
        input.userId,
        input.audience,
        grants.filter((grant) => curriculumIds.has(grant.courseId)),
      )
    }

    const badgeCandidates = new Set<BadgeSlug>()
    const countByType = (type: XpEventInput['sourceType']) =>
      this.events.filter(
        (x) => x.userId === input.userId && x.audience === input.audience && x.sourceType === type,
      ).length
    if (newEvents.some((e) => e.sourceType === 'lesson_complete')) {
      if (countByType('lesson_complete') === 1) badgeCandidates.add('first-lesson')
    }
    if (newEvents.some((e) => e.sourceType === 'course_complete')) {
      for (const slug of courseBadgeSlugs(countByType('course_complete'))) {
        badgeCandidates.add(slug)
      }
    }
    if (newEvents.some((e) => e.sourceType === 'quiz_perfect')) {
      for (const slug of quizPerfectBadgeSlugs(countByType('quiz_perfect'))) {
        badgeCandidates.add(slug)
      }
    }
    if (newEvents.some((e) => e.sourceType === 'studio_passed')) {
      for (const slug of studioMasteryBadgeSlugs(countByType('studio_passed'))) {
        badgeCandidates.add(slug)
      }
    }
    // 1º jogo publicado no Mural (mirror do Drizzle — marco `course_showcased`).
    if (newEvents.some((e) => e.sourceType === 'course_showcased')) {
      for (const slug of showcaseBadgeSlugs(countByType('course_showcased'))) {
        badgeCandidates.add(slug)
      }
    }
    // Pensa: first accepted definition and verified project milestones.
    if (newEvents.some((e) => e.sourceType === 'pensa_stage_complete')) {
      for (const slug of pensaDefinitionBadgeSlugs(countByType('pensa_stage_complete'))) {
        badgeCandidates.add(slug)
      }
    }
    if (newEvents.some((e) => e.sourceType === 'pensa_cycle_complete')) {
      for (const slug of pensaProjectBadgeSlugs(countByType('pensa_cycle_complete'))) {
        badgeCandidates.add(slug)
      }
    }
    // Desafio do mês (mirror do Drizzle — 1ª participação = challenge-first).
    if (newEvents.some((e) => e.sourceType === 'challenge_entry')) {
      for (const slug of challengeBadgeSlugs(countByType('challenge_entry'))) {
        badgeCandidates.add(slug)
      }
    }
    // Clube (mirror do Drizzle — 1ª conversa aprovada = clube-primeiro-post).
    if (newEvents.some((e) => e.sourceType === 'clube_thread')) {
      for (const slug of clubeBadgeSlugs(countByType('clube_thread'))) {
        badgeCandidates.add(slug)
      }
    }
    // Jogadas recebidas (mirror do Drizzle — jogo cruzou 10/100 plays no /jogar).
    if (
      newEvents.some(
        (e) => e.sourceType === 'play_milestone_10' || e.sourceType === 'play_milestone_100',
      )
    ) {
      for (const slug of playsBadgeSlugs(
        countByType('play_milestone_10'),
        countByType('play_milestone_100'),
      )) {
        badgeCandidates.add(slug)
      }
    }
    // Full review 24/07 (mirror do Drizzle): remix + decorador + estilo + comentarista.
    if (newEvents.some((e) => e.sourceType === 'studio_remix')) {
      for (const slug of remixBadgeSlugs(countByType('studio_remix'))) {
        badgeCandidates.add(slug)
      }
    }
    if (newEvents.some((e) => e.sourceType === 'room_item_buy')) {
      for (const slug of roomDecoratorBadgeSlugs(countByType('room_item_buy'))) {
        badgeCandidates.add(slug)
      }
    }
    if (newEvents.some((e) => e.sourceType === 'avatar_part_buy')) {
      for (const slug of avatarStyleBadgeSlugs(countByType('avatar_part_buy'))) {
        badgeCandidates.add(slug)
      }
    }
    if (newEvents.some((e) => e.sourceType === 'mural_comment')) {
      for (const slug of muralCommenterBadgeSlugs(countByType('mural_comment'))) {
        badgeCandidates.add(slug)
      }
    }
    // Cursos ao vivo (mirror do Drizzle): 1º encontro + curso ao vivo inteiro.
    if (newEvents.some((e) => e.sourceType === 'live_encounter')) {
      for (const slug of liveEncounterBadgeSlugs(countByType('live_encounter'))) {
        badgeCandidates.add(slug)
      }
    }
    if (newEvents.some((e) => e.sourceType === 'live_course_complete')) {
      for (const slug of liveCourseBadgeSlugs(countByType('live_course_complete'))) {
        badgeCandidates.add(slug)
      }
    }

    const key = this.profileKey(input.userId, input.audience)
    const profile = this.profiles.get(key)
    const historical = Boolean(profile?.lastActivityDate && profile.lastActivityDate > input.today)
    const xpAwarded = newEvents.reduce((sum, e) => sum + e.amount, 0)
    let totalXp = profile?.xp ?? 0
    let streak = {
      current: profile?.streakCurrent ?? 0,
      best: profile?.streakBest ?? 0,
      extended: false,
      freezesConsumed: 0,
    }
    let coinsAwarded = 0
    let coinBalance = profile?.coinBalance ?? 0
    let coinsCapped = false

    // Streak só com XP REAL novo (amount > 0) — MARCO não move (mirror do SQL).
    // A carteira Zappy também só ganha aqui (faucets têm amount > 0).
    if (newEvents.some((e) => e.amount > 0)) {
      // Freeze grátis do mês (lazy/idempotente; só entra se houver espaço no teto, e o
      // mês só é MARCADO quando entra) — mirror do Drizzle.
      const monthKey = input.today.slice(0, 7)
      const currentFreezes = profile?.streakFreezes ?? 0
      const grantsFreeFreeze =
        !historical &&
        (!this.freezeMonths.get(key) || this.freezeMonths.get(key)! < monthKey) &&
        currentFreezes < MAX_STREAK_FREEZES
      const freezesBefore = currentFreezes + (grantsFreeFreeze ? 1 : 0)
      streak = historical
        ? streak
        : advanceStreak(
            {
              streakCurrent: profile?.streakCurrent ?? 0,
              streakBest: profile?.streakBest ?? 0,
              lastActivityDate: profile?.lastActivityDate ?? null,
              freezes: freezesBefore,
              vacationFrom: profile?.vacationFrom ?? null,
              vacationTo: profile?.vacationTo ?? null,
            },
            input.today,
          )
      const freezesAfter = freezesBefore - streak.freezesConsumed
      if (grantsFreeFreeze) this.freezeMonths.set(key, monthKey)
      totalXp += xpAwarded

      // Carteira Zappy (mirror do Drizzle): rotina (conta no teto) + marco de streak (exempto).
      const routine = newEvents.flatMap((e) => {
        const coinType = COIN_TYPE_FOR_XP[e.sourceType]
        return coinType && (e.coins ?? 0) > 0
          ? [{ sourceType: coinType, sourceId: e.sourceId, amount: e.coins as number }]
          : []
      })
      const milestones = streak.extended
        ? streakMilestoneCoins(streak.current).map((m) => ({
            sourceType: 'streak_milestone',
            sourceId: m.sourceId,
            amount: m.amount,
          }))
        : []
      const wallet = this.wallets.get(key) ?? { earnedToday: 0, earnedDate: null, lifetime: 0 }
      const historicalWallet = Boolean(wallet.earnedDate && wallet.earnedDate > input.today)
      const earnedTodayBase = historicalWallet
        ? this.coinEvents
            .filter(
              (event) =>
                event.userId === input.userId &&
                event.audience === input.audience &&
                Object.values(COIN_TYPE_FOR_XP).some((type) => type === event.sourceType) &&
                localDateSaoPaulo(event.createdAt) === input.today,
            )
            .reduce((total, event) => total + event.amount, 0)
        : wallet.earnedDate === input.today
          ? wallet.earnedToday
          : 0
      const cap = applyDailyCap(
        routine.map((c) => c.amount),
        earnedTodayBase,
        DAILY_COIN_CAP,
      )
      coinsCapped = cap.capped
      const grants: { sourceType: string; sourceId: string; amount: number }[] = []
      routine.forEach((c, i) => {
        const give = cap.granted[i] ?? 0
        if (give > 0) grants.push({ ...c, amount: give })
      })
      grants.push(...milestones)
      let running = profile?.coinBalance ?? 0
      for (const g of grants) {
        const dup = this.coinEvents.some(
          (ce) =>
            ce.userId === input.userId &&
            ce.audience === input.audience &&
            ce.sourceType === g.sourceType &&
            ce.sourceId === g.sourceId,
        )
        if (dup) continue
        running += g.amount
        coinsAwarded += g.amount
        this.coinEvents.push({
          userId: input.userId,
          audience: input.audience,
          sourceType: g.sourceType,
          sourceId: g.sourceId,
          amount: g.amount,
          balanceAfter: running,
          createdAt: input.now,
        })
      }
      coinBalance = (profile?.coinBalance ?? 0) + coinsAwarded
      const newLifetime = wallet.lifetime + coinsAwarded
      this.wallets.set(key, {
        earnedToday: historicalWallet ? wallet.earnedToday : earnedTodayBase + cap.totalGranted,
        earnedDate: historicalWallet ? wallet.earnedDate : input.today,
        lifetime: newLifetime,
      })

      this.profiles.set(key, {
        userId: input.userId,
        accountId: input.accountId,
        xp: totalXp,
        streakCurrent: streak.current,
        streakBest: streak.best,
        lastActivityDate: historical ? profile!.lastActivityDate : input.today,
        coinBalance,
        streakFreezes: freezesAfter,
        // Férias é preservada (set/limpa só via setVacation) — award nunca a altera.
        vacationFrom: profile?.vacationFrom ?? null,
        vacationTo: profile?.vacationTo ?? null,
      })
      this.accountIds.set(key, input.accountId)
      if (input.privileged) this.privilegedUsers.add(input.userId)
      else this.privilegedUsers.delete(input.userId)
      for (const slug of streakBadgeSlugs(streak.current)) badgeCandidates.add(slug)
      for (const slug of coinsSaverBadgeSlugs(newLifetime)) badgeCandidates.add(slug)
    }

    const badgesUnlocked: { slug: string; unlockedAt: Date }[] = []
    for (const slug of badgeCandidates) {
      const dup = this.badges.some(
        (b) => b.userId === input.userId && b.audience === input.audience && b.badgeSlug === slug,
      )
      if (dup) continue
      this.badges.push({
        userId: input.userId,
        audience: input.audience,
        badgeSlug: slug,
        unlockedAt: input.now,
      })
      badgesUnlocked.push({ slug, unlockedAt: input.now })
    }

    // 🏆 Troféus do quarto (mirror do Drizzle): badge nova com troféu mapeado concede o
    // item + a ESTANTE DE TROFÉUS junto com o 1º (24/07). O repo do quarto deduplica.
    const trophyIds = badgesUnlocked
      .map((b) => TROPHY_FOR_BADGE[b.slug as BadgeSlug])
      .filter((id): id is string => Boolean(id))
    if (trophyIds.length > 0) {
      for (const itemId of [...trophyIds, TROPHY_SHELF_ITEM_ID]) {
        await this.sources?.room?.addToInventory(input.userId, input.audience, itemId, input.now)
      }
    }

    return {
      xpAwarded,
      totalXp,
      streak,
      newEvents,
      badgesUnlocked,
      coinsAwarded,
      coinBalance,
      coinsCapped,
    }
  }

  async spendCoins(input: SpendCoinsInput): Promise<SpendCoinsResult> {
    const key = this.profileKey(input.userId, input.audience)
    const existing = this.coinEvents.some(
      (ce) =>
        ce.userId === input.userId &&
        ce.audience === input.audience &&
        ce.sourceType === input.reason &&
        ce.sourceId === input.idempotencyKey,
    )
    const profile = this.profiles.get(key)
    const balance = profile?.coinBalance ?? 0
    // Posse concedida junto com o gasto (atômico no prod); idempotente + também no ALREADY_SPENT.
    const grantInventory = async () => {
      const g = input.grantInventory
      if (!g) return
      const repo = g.scope === 'avatar' ? this.sources?.avatar : this.sources?.room
      await repo?.addToInventory(input.userId, input.audience, g.itemId, input.now)
    }
    if (existing) {
      await grantInventory()
      return { ok: false, code: 'ALREADY_SPENT', balance }
    }
    if (balance < input.amount) return { ok: false, code: 'INSUFFICIENT_BALANCE', balance }
    const balanceAfter = balance - input.amount
    this.coinEvents.push({
      userId: input.userId,
      audience: input.audience,
      sourceType: input.reason,
      sourceId: input.idempotencyKey,
      amount: -input.amount,
      balanceAfter,
      createdAt: input.now,
    })
    // profile existe (balance ≥ amount > 0).
    this.profiles.set(key, { ...(profile as GamificationProfileRecord), coinBalance: balanceAfter })
    await grantInventory()
    return { ok: true, balanceAfter }
  }

  async getBalance(userId: string, audience: CourseAudience): Promise<number> {
    return this.profiles.get(this.profileKey(userId, audience))?.coinBalance ?? 0
  }

  async hasXpEvent(
    userId: string,
    audience: CourseAudience,
    sourceType: XpEventInput['sourceType'],
    sourceId: string,
  ): Promise<boolean> {
    return this.events.some(
      (e) =>
        e.userId === userId &&
        e.audience === audience &&
        e.sourceType === sourceType &&
        e.sourceId === sourceId,
    )
  }

  async listClaimedUnits(
    userId: string,
    audience: CourseAudience,
    moduleIds: string[],
  ): Promise<Set<string>> {
    const alvo = new Set(moduleIds)
    return new Set(
      this.events
        .filter(
          (e) =>
            e.userId === userId &&
            e.audience === audience &&
            e.sourceType === 'unit_complete' &&
            e.sourceId != null &&
            alvo.has(e.sourceId),
        )
        .map((e) => e.sourceId as string),
    )
  }

  async getProfile(
    userId: string,
    audience: CourseAudience,
  ): Promise<GamificationProfileRecord | null> {
    const key = this.profileKey(userId, audience)
    const rec = this.profiles.get(key)
    if (!rec) return null
    // `freezeGrantedMonth` mora num mapa à parte no fake — mirror do que o Drizzle lê da coluna.
    return { ...rec, freezeGrantedMonth: this.freezeMonths.get(key) ?? null }
  }

  async listByUserIds(
    userIds: string[],
    audience: CourseAudience,
  ): Promise<GamificationProfileRecord[]> {
    const out: GamificationProfileRecord[] = []
    for (const userId of userIds) {
      const key = this.profileKey(userId, audience)
      const rec = this.profiles.get(key)
      if (rec) out.push({ ...rec, freezeGrantedMonth: this.freezeMonths.get(key) ?? null })
    }
    return out
  }

  async listByAccount(
    accountId: string,
    userIds: string[],
    audience: CourseAudience,
  ): Promise<GamificationProfileRecord[]> {
    const out: GamificationProfileRecord[] = []
    for (const userId of userIds) {
      const key = this.profileKey(userId, audience)
      const rec = this.profiles.get(key)
      // Mirror do filtro SQL `account_id = ?` — perfil de outra conta não volta. O
      // `freezeGrantedMonth` mora num mapa à parte (igual ao `getProfile`) — anexa p/ o
      // streak de EXIBIÇÃO da área dos pais projetar o freeze grátis do mês.
      if (rec && this.accountIds.get(key) === accountId) {
        out.push({ ...rec, freezeGrantedMonth: this.freezeMonths.get(key) ?? null })
      }
    }
    return out
  }

  async listBadges(
    userId: string,
    audience: CourseAudience,
  ): Promise<{ badgeSlug: string; unlockedAt: Date }[]> {
    return this.badges
      .filter((b) => b.userId === userId && b.audience === audience)
      .map((b) => ({ badgeSlug: b.badgeSlug, unlockedAt: b.unlockedAt }))
  }

  async listCourseMilestones(
    userId: string,
    audience: CourseAudience,
  ): Promise<Map<string, CourseMilestones>> {
    const milestones = new Map<string, CourseMilestones>()
    for (const event of this.events) {
      if (event.userId !== userId || event.audience !== audience) continue
      if (event.sourceType !== 'course_complete' && event.sourceType !== 'course_showcased')
        continue
      const value = milestones.get(event.sourceId) ?? { completed: false, showcased: false }
      if (event.sourceType === 'course_complete') value.completed = true
      else value.showcased = true
      milestones.set(event.sourceId, value)
    }
    return milestones
  }

  /** Mirror do SQL: cursos com AMBOS os marcos (complete ∩ showcased) por DEGRAU (nível×eixo). */
  async listQualifyingJourneySlots(
    userId: string,
    audience: CourseAudience,
  ): Promise<QualifyingByTier> {
    this.qualifyingJourneySlotReads += 1
    return this.computeJourneyCourseState(userId, audience).qualified
  }

  async listJourneyCourseState(
    userId: string,
    audience: CourseAudience,
  ): Promise<JourneyCourseState> {
    this.journeyCourseStateReads += 1
    return this.computeJourneyCourseState(userId, audience)
  }

  private computeJourneyCourseState(userId: string, audience: CourseAudience): JourneyCourseState {
    const mine = this.events.filter(
      (event) => event.userId === userId && event.audience === audience,
    )
    const completedByCourse = new Map(
      mine
        .filter((event) => event.sourceType === 'course_complete')
        .map((event) => [event.sourceId, event]),
    )
    const showcasedByCourse = new Map(
      mine
        .filter((event) => event.sourceType === 'course_showcased')
        .map((event) => [event.sourceId, event]),
    )
    const qualified = emptyQualifyingByTier()
    const byCourse = new Map<string, CourseMilestones>()
    for (const event of mine) {
      if (event.sourceType !== 'course_complete' && event.sourceType !== 'course_showcased')
        continue
      const current = byCourse.get(event.sourceId) ?? { completed: false, showcased: false }
      if (event.sourceType === 'course_complete') current.completed = true
      else current.showcased = true
      byCourse.set(event.sourceId, current)
    }
    for (const [courseId, complete] of completedByCourse) {
      const showcased = showcasedByCourse.get(courseId)
      if (!showcased) continue
      const course = this.sources?.courses.courses.find((candidate) => candidate.id === courseId)
      const level = showcased.sourceLevel ?? complete.sourceLevel ?? course?.level
      const track = showcased.sourceTrack ?? complete.sourceTrack ?? course?.track ?? '2d'
      const careerSlot =
        showcased.sourceCareerSlot ?? complete.sourceCareerSlot ?? course?.careerSlot
      const tier = level && level !== 'lenda' ? courseTier(level, track) : null
      if (tier && careerSlot != null && !qualified[tier].includes(careerSlot)) {
        qualified[tier].push(careerSlot)
      }
    }
    return { qualified, milestones: byCourse }
  }

  /**
   * Mirror do SQL: gravado Kids com posição exige Mural; bônus Kids e Adult só conclusão.
   * Oficina exige seu próprio `live_course_complete`, sem Mural.
   * Lê `metadata.studioUnlockBlocks` do curso VIVO — o snapshot preserva o que já
   * foi servido quando o curso some ou muda de classificação.
   */
  async listStudioUnlocksByCourse(
    userId: string,
    audience: CourseAudience,
  ): Promise<{ courseId: string; blocks: string[] }[]> {
    const mine = this.events.filter((e) => e.userId === userId && e.audience === audience)
    const out: { courseId: string; blocks: string[] }[] = []
    for (const ce of mine.filter(
      (e) => e.sourceType === 'course_complete' || e.sourceType === 'live_course_complete',
    )) {
      const course = this.sources?.courses.courses.find((c) => c.id === ce.sourceId)
      if (
        !course ||
        !isCourseAccessible(course.status) ||
        course.audience !== audience ||
        (course.modality === 'recorded'
          ? ce.sourceType !== 'course_complete'
          : ce.sourceType !== 'live_course_complete')
      )
        continue
      const raw = (course.metadata as Record<string, unknown> | null | undefined)
        ?.studioUnlockBlocks
      if (!Array.isArray(raw)) continue
      const blocks = [
        ...new Set(raw.filter((t): t is string => typeof t === 'string' && t.length > 0)),
      ]
      if (blocks.length > 0) out.push({ courseId: ce.sourceId, blocks })
    }
    return out
  }

  async getStudioUnlockRevision(userId: string, audience: CourseAudience): Promise<string> {
    const mine = this.events.filter(
      (event) => event.userId === userId && event.audience === audience,
    )
    return studioUnlockRevision(
      mine
        .filter(
          (event) =>
            event.sourceType === 'course_complete' || event.sourceType === 'live_course_complete',
        )
        .flatMap((completed) => {
          const foundCourse = this.sources?.courses.courses.find(
            (item) => item.id === completed.sourceId,
          )
          const course =
            foundCourse &&
            isCourseAccessible(foundCourse.status) &&
            foundCourse.audience === audience &&
            (foundCourse.modality === 'recorded'
              ? completed.sourceType === 'course_complete'
              : completed.sourceType === 'live_course_complete')
              ? foundCourse
              : undefined
          if (!course) return []
          return [
            {
              courseId: completed.sourceId,
              completedAt: completed.createdAt,
              showcasedAt: null,
              courseUpdatedAt: course?.updatedAt ?? null,
            },
          ]
        }),
    )
  }

  async listQualifyingJourneySlotsForProfiles(
    profileIds: string[],
    audience: CourseAudience,
  ): Promise<Map<string, QualifyingByTier>> {
    const map = new Map<string, QualifyingByTier>()
    for (const id of new Set(profileIds)) {
      const q = await this.listQualifyingJourneySlots(id, audience)
      if (Object.values(q).some((slots) => slots.length > 0)) map.set(id, q)
    }
    return map
  }

  /**
   * Mirror do SQL (PR3b): coorte = PERFIS (linhas de gamification_profiles,
   * não-equipe) da audiência cuja CONTA (account_id) tem matrícula na audiência.
   * `null` se a conta do requester não tem matrícula ou se o perfil não pontuou.
   */
  async getRanking(
    userId: string,
    accountId: string,
    audience: CourseAudience,
    now: Date,
  ): Promise<GamificationRanking | null> {
    const accountsWithEntitlement = new Set<string>()
    for (const e of this.sources?.entitlements.byId.values() ?? []) {
      if (this.accountHasActiveAudienceAccess(e.userId, audience, now)) {
        accountsWithEntitlement.add(e.userId)
      }
    }
    if (!accountsWithEntitlement.has(accountId)) return null

    const cohortXp: number[] = []
    for (const [key, rec] of this.profiles) {
      if (key !== this.profileKey(rec.userId, audience)) continue // só da audiência
      if (this.privilegedUsers.has(rec.userId)) continue // equipe fora
      const acc = this.accountIds.get(key)
      if (!acc || !accountsWithEntitlement.has(acc)) continue
      if (rec.xp <= 0) continue
      if (this.hiddenFromRanking(rec.userId, audience)) continue
      cohortXp.push(rec.xp)
    }
    if (this.hiddenFromRanking(userId, audience)) return null
    const myXp = this.profiles.get(this.profileKey(userId, audience))?.xp ?? 0
    if (myXp <= 0) return null
    const ahead = cohortXp.filter((xp) => xp > myXp).length
    return { position: ahead + 1, totalStudents: cohortXp.length }
  }

  async listRanking(input: ListGamificationRankingInput): Promise<GamificationRankingPage> {
    const capturedEventCount = this.events.length
    const snapshot = input.snapshot
      ? input.snapshot.kind === 'capture'
        ? `${capturedEventCount + 1}:${capturedEventCount + 1}:`
        : input.snapshot.value
      : null
    const snapshotEventCount = input.snapshot
      ? input.snapshot.kind === 'capture'
        ? capturedEventCount
        : this.inMemoryRankingSnapshotEventCount(input.snapshot.value)
      : null
    const accountsWithEntitlement = new Set<string>()
    for (const entitlement of this.sources?.entitlements.byId.values() ?? []) {
      if (this.accountHasActiveAudienceAccess(entitlement.userId, input.audience, input.now)) {
        accountsWithEntitlement.add(entitlement.userId)
      }
    }

    const participants: Omit<GamificationRankingEntry, 'position'>[] = []
    for (const [key, profile] of this.profiles) {
      if (key !== this.profileKey(profile.userId, input.audience)) continue
      if (this.privilegedUsers.has(profile.userId) || profile.xp <= 0) continue
      if (this.hiddenFromRanking(profile.userId, input.audience)) continue
      const accountId = this.accountIds.get(key)
      if (!accountId || !accountsWithEntitlement.has(accountId)) continue
      const snapshotXp =
        snapshotEventCount !== null
          ? profile.xp -
            this.events.reduce(
              (total, event, index) =>
                index >= snapshotEventCount &&
                event.userId === profile.userId &&
                event.audience === input.audience
                  ? total + event.amount
                  : total,
              0,
            )
          : profile.xp
      if (snapshotXp <= 0) continue
      participants.push({
        userId: profile.userId,
        accountId,
        xp: snapshotXp,
        lastActivityDate: profile.lastActivityDate,
      })
    }
    participants.sort((a, b) => b.xp - a.xp || a.userId.localeCompare(b.userId))

    let position = 0
    let previousXp: number | null = null
    const ranked = participants.map((participant, index): GamificationRankingEntry => {
      if (previousXp === null || participant.xp !== previousXp) {
        position = index + 1
        previousXp = participant.xp
      }
      return { ...participant, position }
    })
    const allowed = input.userIds === undefined ? null : new Set(input.userIds)
    const matches = allowed ? ranked.filter((entry) => allowed.has(entry.userId)) : ranked
    const after = input.after
    const page = after
      ? matches.filter(
          (entry) => entry.xp < after.xp || (entry.xp === after.xp && entry.userId > after.userId),
        )
      : matches

    return {
      entries: page.slice(input.offset, input.offset + input.limit),
      totalParticipants: ranked.length,
      totalMatches: matches.length,
      me: input.viewerUserId
        ? (ranked.find((entry) => entry.userId === input.viewerUserId) ?? null)
        : null,
      snapshot,
    }
  }

  private inMemoryRankingSnapshotEventCount(snapshot: string): number {
    const match = /^(\d+):\1:$/.exec(snapshot)
    const nextEvent = match ? Number(match[1]) : Number.NaN
    if (!Number.isSafeInteger(nextEvent) || nextEvent < 1) {
      throw new Error('Snapshot de ranking incompatível com o repositório em memória')
    }
    return nextEvent - 1
  }

  /** Mirror do `rankProfiles` do Drizzle: coorte resolvida 1×, ranqueia cada perfil em memória. */
  async rankProfiles(
    accountId: string,
    profileIds: string[],
    audience: CourseAudience,
    now: Date,
  ): Promise<Map<string, number>> {
    if (profileIds.length === 0) return new Map()
    const accountsWithEntitlement = new Set<string>()
    for (const e of this.sources?.entitlements.byId.values() ?? []) {
      if (this.accountHasActiveAudienceAccess(e.userId, audience, now)) {
        accountsWithEntitlement.add(e.userId)
      }
    }
    if (!accountsWithEntitlement.has(accountId)) return new Map()

    const cohortXp: number[] = []
    const xpByUser = new Map<string, number>()
    for (const [key, rec] of this.profiles) {
      if (key !== this.profileKey(rec.userId, audience)) continue
      if (this.privilegedUsers.has(rec.userId)) continue
      const acc = this.accountIds.get(key)
      if (!acc || !accountsWithEntitlement.has(acc)) continue
      if (rec.xp <= 0) continue
      if (this.hiddenFromRanking(rec.userId, audience)) continue
      cohortXp.push(rec.xp)
      xpByUser.set(rec.userId, rec.xp)
    }
    const out = new Map<string, number>()
    for (const profileId of profileIds) {
      const myXp = xpByUser.get(profileId)
      if (myXp === undefined || myXp <= 0) continue
      out.set(profileId, cohortXp.filter((xp) => xp > myXp).length + 1)
    }
    return out
  }

  async hasActiveAudienceAccess(
    accountId: string,
    audience: CourseAudience,
    now: Date,
    options: { ignoreFamilyTier?: boolean } = {},
  ): Promise<boolean> {
    return this.accountHasActiveAudienceAccess(
      accountId,
      audience,
      now,
      options.ignoreFamilyTier === true,
    )
  }

  async countEventsInPeriod(
    userId: string,
    audience: CourseAudience,
    sourceTypes: MissionGoalType[],
    from: Date,
    to: Date,
  ): Promise<number> {
    const set = new Set<string>(sourceTypes)
    return this.events.filter(
      (e) =>
        e.userId === userId &&
        e.audience === audience &&
        set.has(e.sourceType) &&
        e.createdAt >= from &&
        e.createdAt < to,
    ).length
  }

  async listClaimedMissions(
    userId: string,
    audience: CourseAudience,
    periodKeys: string[],
  ): Promise<Set<string>> {
    const all = this.missionClaims.get(this.profileKey(userId, audience)) ?? new Set()
    const periods = new Set(periodKeys)
    const out = new Set<string>()
    for (const entry of all) {
      const period = entry.slice(entry.indexOf(':') + 1)
      if (periods.has(period)) out.add(entry)
    }
    return out
  }

  async listContentMissionOpportunities(
    userId: string,
    audience: CourseAudience,
    courseSlugs: string[],
  ) {
    const result = new Map<MissionGoalType, number>()
    const candidates = new Map<MissionGoalType, Set<string>>()
    for (const goal of [
      'lesson_complete',
      'unit_complete',
      'quiz_passed',
      'studio_submitted',
      'course_showcased',
      'course_rated',
    ] as const)
      candidates.set(goal, new Set())
    const source = this.sources?.courses
    for (const course of source?.courses ?? []) {
      if (
        course.audience !== audience ||
        !courseSlugs.includes(course.slug) ||
        course.status === 'draft'
      )
        continue
      let blocked = false
      for (const module of (source?.modules ?? [])
        .filter((m) => m.courseId === course.id)
        .sort((a, b) => a.sortOrder - b.sortOrder)) {
        const lessons = (source?.lessons ?? [])
          .filter((l) => l.moduleId === module.id && l.isPublished)
          .sort((a, b) => a.sortOrder - b.sortOrder)
        let readyCount = 0
        for (const lesson of lessons) {
          const blocks = (source?.blocks ?? []).filter((b) => b.lessonId === lesson.id)
          if (blocks.some((b) => b.kind === 'coming_soon')) {
            if (course.sequentialLock) blocked = true
            continue
          }
          if (blocked) continue
          readyCount++
          candidates.get('lesson_complete')?.add(lesson.id)
          candidates.get('course_rated')?.add(course.id)
          for (const block of blocks) {
            if (block.content.kind === 'quiz' && block.content.questions.length)
              candidates.get('quiz_passed')?.add(block.id)
            if (block.content.kind === 'studio') {
              candidates.get('studio_submitted')?.add(block.id)
              if (block.content.showcase?.enabled)
                candidates.get('course_showcased')?.add(course.id)
            }
          }
        }
        if (readyCount > 0 && readyCount === lessons.length)
          candidates.get('unit_complete')?.add(module.id)
      }
    }
    for (const [goal, ids] of candidates)
      result.set(
        goal,
        [...ids].filter(
          (id) =>
            !this.events.some(
              (e) =>
                e.userId === userId &&
                e.audience === audience &&
                e.sourceType === goal &&
                e.sourceId === id,
            ),
        ).length,
      )
    return result
  }

  async claimMission(input: ClaimMissionInput): Promise<ClaimMissionResult> {
    const key = this.profileKey(input.userId, input.audience)
    const claims = this.missionClaims.get(key) ?? new Set<string>()
    const entry = `${input.missionSlug}:${input.periodKey}`
    const profile = this.profiles.get(key)
    const balance = profile?.coinBalance ?? 0
    if (claims.has(entry)) {
      return { claimed: false, xpAwarded: 0, coinsAwarded: 0, coinBalance: balance }
    }
    claims.add(entry)
    this.missionClaims.set(key, claims)

    if (input.rewardXp > 0) {
      this.events.push({
        userId: input.userId,
        audience: input.audience,
        sourceType: 'mission_reward',
        sourceId: randomUUID(),
        amount: input.rewardXp,
        createdAt: input.now,
      })
    }

    const wallet = this.wallets.get(key) ?? { earnedToday: 0, earnedDate: null, lifetime: 0 }
    const earnedTodayBase = wallet.earnedDate === input.today ? wallet.earnedToday : 0
    const cap = applyDailyCap([input.rewardCoins], earnedTodayBase, DAILY_COIN_CAP)
    const coinsAwarded = cap.totalGranted
    const coinBalance = balance + coinsAwarded
    const newLifetime = wallet.lifetime + coinsAwarded
    if (coinsAwarded > 0) {
      this.coinEvents.push({
        userId: input.userId,
        audience: input.audience,
        sourceType: 'mission_reward',
        sourceId: entry,
        amount: coinsAwarded,
        balanceAfter: coinBalance,
        createdAt: input.now,
      })
    }
    this.wallets.set(key, {
      earnedToday: earnedTodayBase + coinsAwarded,
      earnedDate: input.today,
      lifetime: newLifetime,
    })
    if (profile) {
      this.profiles.set(key, {
        ...profile,
        xp: profile.xp + input.rewardXp,
        coinBalance,
      })
    }
    for (const slug of coinsSaverBadgeSlugs(newLifetime)) {
      const dup = this.badges.some(
        (b) => b.userId === input.userId && b.audience === input.audience && b.badgeSlug === slug,
      )
      if (!dup) {
        this.badges.push({
          userId: input.userId,
          audience: input.audience,
          badgeSlug: slug,
          unlockedAt: input.now,
        })
      }
    }
    return { claimed: true, xpAwarded: input.rewardXp, coinsAwarded, coinBalance }
  }

  async setVacation(
    userId: string,
    accountId: string,
    audience: CourseAudience,
    from: string | null,
    to: string | null,
    _now: Date,
  ): Promise<void> {
    const key = this.profileKey(userId, audience)
    const profile = this.profiles.get(key)
    if (profile) {
      this.profiles.set(key, { ...profile, vacationFrom: from, vacationTo: to })
    } else {
      this.profiles.set(key, {
        userId,
        accountId,
        xp: 0,
        streakCurrent: 0,
        streakBest: 0,
        lastActivityDate: null,
        coinBalance: 0,
        streakFreezes: 0,
        vacationFrom: from,
        vacationTo: to,
      })
      this.accountIds.set(key, accountId)
    }
  }

  async getLeagueMembership(
    userId: string,
    audience: CourseAudience,
    weekKey: string,
  ): Promise<LeagueMembershipRecord | null> {
    const m = this.leagueMemberships.find(
      (x) => x.userId === userId && x.audience === audience && x.weekKey === weekKey,
    )
    return m ? { weekKey: m.weekKey, tier: m.tier } : null
  }

  async getMostRecentLeagueMembership(
    userId: string,
    audience: CourseAudience,
    beforeWeekKey: string,
  ): Promise<LeagueMembershipRecord | null> {
    const prior = this.leagueMemberships
      .filter((x) => x.userId === userId && x.audience === audience && x.weekKey < beforeWeekKey)
      .sort((a, b) => (a.weekKey < b.weekKey ? 1 : -1)) // mais recente primeiro
    const m = prior[0]
    return m ? { weekKey: m.weekKey, tier: m.tier } : null
  }

  async createLeagueMembership(
    userId: string,
    accountId: string,
    audience: CourseAudience,
    weekKey: string,
    tier: string,
    _now: Date,
  ): Promise<void> {
    const dup = this.leagueMemberships.some(
      (x) => x.userId === userId && x.audience === audience && x.weekKey === weekKey,
    )
    if (dup) return
    this.leagueMemberships.push({ userId, accountId, audience, weekKey, tier })
  }

  async listLeagueCohort(
    audience: CourseAudience,
    weekKey: string,
    tier: string,
    now: Date,
  ): Promise<string[]> {
    return this.leagueMemberships
      .filter(
        (x) =>
          x.audience === audience &&
          x.weekKey === weekKey &&
          x.tier === tier &&
          this.accountHasActiveAudienceAccess(x.accountId, audience, now) &&
          // Mirror do SQL: a chave dos pais só vale na semana corrente.
          (weekKey !== weeklyPeriodKey(localDateSaoPaulo(now)) ||
            !this.hiddenFromRanking(x.userId, audience)) &&
          !this.privilegedUsers.has(x.userId),
      )
      .map((x) => x.userId)
  }

  async sumWeeklyXp(
    audience: CourseAudience,
    userIds: string[],
    from: Date,
    to: Date,
  ): Promise<Map<string, number>> {
    const set = new Set(userIds)
    const out = new Map<string, number>()
    for (const e of this.events) {
      if (e.audience !== audience || !set.has(e.userId)) continue
      if (e.createdAt < from || e.createdAt >= to) continue
      out.set(e.userId, (out.get(e.userId) ?? 0) + e.amount)
    }
    return out
  }

  async countBadgesUnlockedInPeriod(
    userId: string,
    audience: CourseAudience,
    from: Date,
    to: Date,
  ): Promise<number> {
    return this.badges.filter(
      (b) =>
        b.userId === userId && b.audience === audience && b.unlockedAt >= from && b.unlockedAt < to,
    ).length
  }

  async listActiveAccountsInPeriod(
    audience: CourseAudience,
    from: Date,
    to: Date,
  ): Promise<string[]> {
    const accounts = new Set<string>()
    for (const e of this.events) {
      if (e.audience !== audience || e.createdAt < from || e.createdAt >= to) continue
      const accountId = this.accountIds.get(this.profileKey(e.userId, audience))
      if (accountId) accounts.add(accountId)
    }
    return [...accounts]
  }

  async listProfileIdsByAccount(accountId: string, audience: CourseAudience): Promise<string[]> {
    const out: string[] = []
    for (const [key, acc] of this.accountIds) {
      if (acc !== accountId) continue
      const [userId, aud] = key.split(':')
      if (aud === audience && userId) out.push(userId)
    }
    return out
  }
}

/** Fake in-memory do report semanal dos pais (envio dedupado + opt-out). */
export class InMemoryParentReportRepository implements ParentReportRepository {
  readonly sent = new Set<string>() // `${accountId}:${weekKey}`
  readonly prefs = new Map<string, boolean>()

  async listSentAccounts(weekKey: string, accountIds: string[]): Promise<Set<string>> {
    return new Set(accountIds.filter((id) => this.sent.has(`${id}:${weekKey}`)))
  }

  async markSent(accountId: string, weekKey: string, _now: Date): Promise<void> {
    this.sent.add(`${accountId}:${weekKey}`)
  }

  async listDisabledAccounts(accountIds: string[]): Promise<Set<string>> {
    return new Set(accountIds.filter((id) => this.prefs.get(id) === true))
  }

  async isDisabled(accountId: string): Promise<boolean> {
    return this.prefs.get(accountId) === true
  }

  async setDisabled(accountId: string, disabled: boolean, _now: Date): Promise<void> {
    this.prefs.set(accountId, disabled)
  }
}

export class InMemoryAvatarRepository implements AvatarRepository {
  readonly configs = new Map<string, AvatarConfig>()
  /** Mirror da coluna `account_id` (gravada SÓ no insert da config). */
  readonly accountIds = new Map<string, string>()
  readonly photoUrls = new Map<string, string>()
  readonly inventory: { userId: string; audience: CourseAudience; partId: string }[] = []

  private key(userId: string, audience: CourseAudience): string {
    return `${userId}:${audience}`
  }

  async getConfig(userId: string, audience: CourseAudience): Promise<AvatarConfig | null> {
    return this.configs.get(this.key(userId, audience)) ?? null
  }

  async upsertConfig(
    userId: string,
    accountId: string,
    audience: CourseAudience,
    config: AvatarConfig,
    _now: Date,
  ): Promise<void> {
    const k = this.key(userId, audience)
    if (!this.configs.has(k)) this.accountIds.set(k, accountId) // imutável: só no insert
    this.configs.set(k, config)
  }

  async listInventory(userId: string, audience: CourseAudience): Promise<string[]> {
    return this.inventory
      .filter((i) => i.userId === userId && i.audience === audience)
      .map((i) => i.partId)
  }

  async addToInventory(
    userId: string,
    audience: CourseAudience,
    partId: string,
    _now: Date,
  ): Promise<{ added: boolean }> {
    const dup = this.inventory.some(
      (i) => i.userId === userId && i.audience === audience && i.partId === partId,
    )
    if (dup) return { added: false }
    this.inventory.push({ userId, audience, partId })
    return { added: true }
  }

  async getPhotoUrl(userId: string, audience: CourseAudience): Promise<string | null> {
    return this.photoUrls.get(this.key(userId, audience)) ?? null
  }

  async listPhotoUrlsByProfileIds(
    profileIds: string[],
    audience: CourseAudience,
  ): Promise<Map<string, string>> {
    const map = new Map<string, string>()
    for (const id of new Set(profileIds)) {
      const url = this.photoUrls.get(this.key(id, audience))
      if (url) map.set(id, url)
    }
    return map
  }

  async setPhotoUrl(
    userId: string,
    accountId: string,
    audience: CourseAudience,
    photoUrl: string,
    _now: Date,
  ): Promise<void> {
    const k = this.key(userId, audience)
    if (!this.configs.has(k)) {
      this.accountIds.set(k, accountId)
      this.configs.set(k, defaultAvatarConfig(userId))
    }
    this.photoUrls.set(k, photoUrl)
  }
}

/**
 * Snapshot dos blocos já servidos ao aluno (o piso que impede a revogação).
 * `saveGrants` faz a união final como o UPSERT SQL, inclusive para simular um escritor
 * atrasado que leu um snapshot anterior.
 */
export class InMemoryStudioUnlockRepository implements StudioUnlockRepository {
  readonly grants: { userId: string; audience: CourseAudience; grant: StudioBlockGrant }[] = []

  async freezeGrants(
    owner: Pick<LearningOwner, 'userId' | 'accountId'>,
    audience: CourseAudience,
    grants: readonly StudioBlockGrant[],
  ): Promise<void> {
    await this.saveGrants(owner.userId, audience, grants)
  }

  async listGrants(userId: string, audience: CourseAudience): Promise<StudioBlockGrant[]> {
    return this.grants
      .filter((row) => row.userId === userId && row.audience === audience)
      .map((row) => ({ courseId: row.grant.courseId, blocks: [...row.grant.blocks] }))
  }

  async saveGrants(
    userId: string,
    audience: CourseAudience,
    grants: readonly StudioBlockGrant[],
  ): Promise<void> {
    for (const grant of grants) {
      const existing = this.grants.find(
        (row) =>
          row.userId === userId &&
          row.audience === audience &&
          row.grant.courseId === grant.courseId,
      )
      if (existing) {
        existing.grant = {
          courseId: grant.courseId,
          blocks: [...new Set([...existing.grant.blocks, ...grant.blocks])],
        }
      } else this.grants.push({ userId, audience, grant: { ...grant, blocks: [...grant.blocks] } })
    }
  }
}

export class InMemoryRoomRepository implements RoomRepository {
  readonly states = new Map<string, RoomState>()
  readonly accountIds = new Map<string, string>()
  readonly inventory: { userId: string; audience: CourseAudience; itemId: string }[] = []

  private key(userId: string, audience: CourseAudience): string {
    return `${userId}:${audience}`
  }

  async getState(userId: string, audience: CourseAudience): Promise<RoomState | null> {
    return this.states.get(this.key(userId, audience)) ?? null
  }

  async upsertState(
    userId: string,
    accountId: string,
    audience: CourseAudience,
    state: RoomState,
    _now: Date,
  ): Promise<void> {
    const k = this.key(userId, audience)
    if (!this.states.has(k)) this.accountIds.set(k, accountId) // imutável: só no insert
    this.states.set(k, state)
  }

  async listInventory(userId: string, audience: CourseAudience): Promise<string[]> {
    return this.inventory
      .filter((i) => i.userId === userId && i.audience === audience)
      .map((i) => i.itemId)
  }

  async addToInventory(
    userId: string,
    audience: CourseAudience,
    itemId: string,
    _now: Date,
  ): Promise<{ added: boolean }> {
    const dup = this.inventory.some(
      (i) => i.userId === userId && i.audience === audience && i.itemId === itemId,
    )
    if (dup) return { added: false }
    this.inventory.push({ userId, audience, itemId })
    return { added: true }
  }
}

export class InMemoryProcessedWebhookRepository implements ProcessedWebhookRepository {
  readonly seen = new Set<string>()
  async isProcessed(deliveryId: string): Promise<boolean> {
    return this.seen.has(deliveryId)
  }
  async markProcessed(deliveryId: string): Promise<void> {
    this.seen.add(deliveryId)
  }
}

export class InMemoryCertificateRepository implements CertificateRepository {
  /** Linhas como no banco: `workloadHours` nulo = certificado anterior à carga horária. */
  readonly rows: CertificateRecord[] = []

  /**
   * Espelho do `left join courses` da leitura: a carga horária nula vem do curso de agora.
   * `tests/helpers.ts` liga ao repositório de cursos em memória.
   */
  constructor(private readonly courseWorkload?: (courseId: string) => number | undefined) {}

  private read(row: CertificateRecord): CertificateRecord {
    return {
      ...row,
      workloadHours: row.workloadHours ?? this.courseWorkload?.(row.courseId) ?? null,
    }
  }

  async findByUserAndCourse(userId: string, courseId: string): Promise<CertificateRecord | null> {
    const row = this.rows.find((r) => r.userId === userId && r.courseId === courseId)
    return row ? this.read(row) : null
  }

  async insertIfAbsent(record: CertificateRecord): Promise<CertificateRecord> {
    // Mirror do UNIQUE (user_id, course_id): se já há cert do aluno+curso, no-op e
    // devolve o vigente; senão insere.
    const existing = this.rows.find(
      (r) => r.userId === record.userId && r.courseId === record.courseId,
    )
    if (existing) return this.read(existing)
    this.rows.push({ ...record })
    return this.read(record)
  }

  async findById(id: string): Promise<CertificateRecord | null> {
    const row = this.rows.find((r) => r.id === id)
    return row ? this.read(row) : null
  }

  async listByUser(userId: string): Promise<CertificateRecord[]> {
    return this.rows
      .filter((r) => r.userId === userId)
      .sort((a, b) => b.issuedAt.getTime() - a.issuedAt.getTime())
      .map((r) => this.read(r))
  }

  async revoke(id: string, revokedAt: Date): Promise<void> {
    const row = this.rows.find((r) => r.id === id)
    if (row) row.revokedAt = revokedAt
  }
}

export class FakeCatalogGateway implements CatalogGateway {
  readonly offers = new Map<string, ResolvedOffer>()
  set(ref: string, offer: ResolvedOffer): void {
    this.offers.set(ref, offer)
  }
  async resolveOfferEntitlements(ref: string): Promise<ResolvedOffer | null> {
    return this.offers.get(ref) ?? null
  }
}

import { isLessonCopySnapshot, isPintaLessonDelivery } from '@sistemazero/core/learning'
import { gallerySubmissionReceipt } from '../../src/domain/learning/gallery-receipt'
import { LearningConflictError } from '../../src/domain/learning/learning.errors'
