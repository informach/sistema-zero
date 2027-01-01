import { isParentsCourse } from '@sistemazero/core/course/learner'
import { type CourseToolView, releaseView } from '@sistemazero/core/course-tools'
import { ForbiddenError } from '@sistemazero/core/http'
import type { CourseAudience, ModuleWithLessons } from '../../domain/course/course'
import { archivedCreatorJourney } from '../../domain/course/course'
import { LearningConflictError } from '../../domain/learning/learning.errors'
import type { CourseRatingUpsert } from '../../domain/ports/course-rating-repository.port'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { LearningCourseRatingRepository } from '../../domain/ports/learning-course-rating-repository.port'
import type { LearningCourseStateReader } from '../../domain/ports/learning-course-state-reader.port'
import { computeProgress, resolveContinueLesson } from '../../domain/progress/progress'
import { lockedLessonSetForCourse } from '../lesson-locking/lesson-locking'
import {
  type AccessView,
  type CourseDetailView,
  presenterFields,
  resolveSalesPageUrl,
  toCourseDetailViewWithAccess,
  toCourseProgressView,
  toCourseRatingView,
} from '../mappers/views'
import type { SchoolLessonAuthorization } from '../school-access/school-lesson-authorization'
import type { ToolStore } from './course-tools'
import type {
  AuthorizedLearningCourse,
  LearningCourseAuthorization,
  LearningCourseRequest,
} from './learning-course-authorization'
import type { SchoolLearningExecutionRequest } from './learning-execution-request'
import { purchaseEntry } from './previous-purchases'

const COURSE_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export interface CourseContentPreviewView {
  forParents?: true
  courseTools?: CourseToolView
  viewMode: 'content_preview'
  id: string
  slug: string
  title: string
  subtitle: string | null
  description: string | null
  coverImageUrl: string | null
  /** Quem apresenta o curso (Mesa da família, lote 4); `null` = sem. */
  presenterName?: string | null
  presenterPhotoUrl?: string | null
  audience: CourseAudience
  access: AccessView
  /** Sem sujeito de estudo: nenhum progresso, opinião ou marco é simulado. */
  progress: null
  myRating: null
  continueLessonId: null
  modules: ModuleWithLessons[]
  salesPageUrl: string | null
}
export type NativeLearningCourseView =
  | (CourseDetailView & {
      forParents?: true
      previousEdition?: true
      purchaseEntry?: string
      viewMode: 'study'
      ratingState: 'known' | 'classification_pending'
      accessPeriod: AuthorizedLearningCourse['period']
      familyCatalogEndsAt?: string
    })
  | CourseContentPreviewView

/** Projeção de curso sobre fatos nativos; prévia de conteúdo fica separada dos dados privados. */
export class LearnerCourseService {
  constructor(
    private readonly deps: {
      authorization: Pick<LearningCourseAuthorization, 'course'>
      schoolAuthorization?: Pick<SchoolLessonAuthorization, 'course'>
      toolStore?: Pick<ToolStore, 'unlocked'>
      state: LearningCourseStateReader
      catalogue: Pick<CourseRepository, 'findOutline' | 'findCourseById'> &
        Partial<Pick<CourseRepository, 'findCourseBySlug'>>
      ratings: LearningCourseRatingRepository
    },
  ) {}
  async detail(
    request: LearningCourseRequest,
    slug: string,
    audience?: CourseAudience,
  ): Promise<NativeLearningCourseView> {
    const scope = await this.deps.authorization.course(request, { kind: 'slug', slug }, audience),
      { course } = scope
    if (scope.mode === 'content_preview') {
      const modules = await this.deps.catalogue.findOutline(course.id, { publishedOnly: true }),
        latest = await this.deps.catalogue.findCourseById(course.id)
      if (!latest || latest.version !== course.version) throw new LearningConflictError()
      scope.assertCurrent()
      return {
        viewMode: 'content_preview',
        ...(isParentsCourse(course) ? { forParents: true as const } : {}),
        ...(course.courseTools?.enabled.length
          ? {
              courseTools: releaseView(
                course.courseTools,
                [],
                new Set(),
                course.courseTools.enabled,
                false,
                null,
              ),
            }
          : {}),
        id: course.id,
        slug: course.slug,
        title: course.title,
        subtitle: course.subtitle,
        description: course.description,
        coverImageUrl: course.coverImageUrl,
        ...presenterFields(course),
        audience: course.audience,
        access: scope.access,
        progress: null,
        myRating: null,
        continueLessonId: null,
        modules,
        salesPageUrl: resolveSalesPageUrl(course),
      }
    }
    return this.projectStudy(scope)
  }
  /**
   * C2: the badge course page. The tablet knows the course by the school activity (its id) or by
   * the slug; either way the school source (seat, shared Journey) authorizes it, never an account.
   */
  async schoolDetail(
    request: SchoolLearningExecutionRequest,
    slug: string,
  ): Promise<NativeLearningCourseView> {
    const authorization = this.deps.schoolAuthorization
    const record =
      (await this.deps.catalogue.findCourseBySlug?.(slug)) ??
      (COURSE_ID.test(slug) ? await this.deps.catalogue.findCourseById(slug.toLowerCase()) : null)
    if (!authorization || !record) throw new ForbiddenError('O curso escolar está indisponível.')
    const scope = await authorization.course(request, record.id)
    return this.projectStudy(scope)
  }
  private async projectStudy(
    scope:
      | Extract<AuthorizedLearningCourse, { mode: 'study' }>
      | Awaited<ReturnType<SchoolLessonAuthorization['course']>>,
  ): Promise<NativeLearningCourseView> {
    const { course } = scope
    const state = await this.deps.state.read(scope.context, course.id)
    if (state.course.id !== course.id || state.course.version !== course.version)
      throw new LearningConflictError()
    const completed = new Set(state.completedLessonIds),
      lessonIds = state.modules.flatMap((module) => module.lessons.map((lesson) => lesson.id)),
      locked = scope.liveLessonIds
        ? new Set(lessonIds.filter((id) => !scope.liveLessonIds?.has(id)))
        : lockedLessonSetForCourse(course, lessonIds, completed, false),
      view = toCourseDetailViewWithAccess(
        course,
        state.modules,
        completed,
        scope.access,
        toCourseProgressView(
          computeProgress(state.completedLessons, state.totalLessons),
          state.lastCompletedAt,
        ),
        resolveContinueLesson(state.modules, completed, state.lastAccess?.lessonId ?? null, locked),
        state.rating.rating,
        locked,
        state.claimedUnitIds,
      )
    const config = course.courseTools
    const courseTools =
      config?.enabled.length && scope.context.kind === 'adult_account'
        ? releaseView(
            config,
            state.modules.flatMap((m) => m.lessons),
            completed,
            'accessReason' in scope && scope.accessReason === 'staff'
              ? config.enabled
              : ((await this.deps.toolStore?.unlocked(scope.context, course.id)) ?? []),
            course.sequentialLock,
            view.continueLessonId,
          )
        : undefined
    const source = 'commerceAccessSource' in scope ? scope.commerceAccessSource : null
    const previousEdition = archivedCreatorJourney(course)
    const entry =
      previousEdition && source?.sourceKind === 'payment'
        ? await purchaseEntry(course.id, source.entitlementId)
        : undefined
    scope.assertCurrent()
    return {
      ...view,
      ...(entry ? { purchaseEntry: entry } : {}),
      ...(previousEdition ? { previousEdition: true as const } : {}),
      ...(isParentsCourse(course) ? { forParents: true as const } : {}),
      ...(courseTools ? { courseTools } : {}),
      viewMode: 'study',
      accessPeriod: scope.period,
      ...('familyCatalogEndsAt' in scope && scope.familyCatalogEndsAt
        ? { familyCatalogEndsAt: scope.familyCatalogEndsAt }
        : {}),
      ratingState: state.rating.classificationReasons.length ? 'classification_pending' : 'known',
      ...('accessReason' in scope && scope.accessReason
        ? { accessReason: scope.accessReason }
        : {}),
      ...(state.milestones ? { milestones: state.milestones } : {}),
      materialLessonIds: state.materialLessonIds.filter((id) => !locked.has(id)),
      showcaseLessonId: state.showcaseLessonIds.find((id) => !locked.has(id)) ?? null,
      ...(state.hasCertificate !== undefined ? { hasCertificate: state.hasCertificate } : {}),
    }
  }
  async progress(request: LearningCourseRequest, slug: string) {
    const scope = await this.deps.authorization.course(request, { kind: 'slug', slug })
    if (scope.mode !== 'study')
      throw new ForbiddenError('A prévia de conteúdo não possui progresso de aluno.')
    const state = await this.deps.state.read(scope.context, scope.course.id)
    if (state.course.version !== scope.course.version) throw new LearningConflictError()
    const view = toCourseProgressView(
      computeProgress(state.completedLessons, state.totalLessons),
      state.lastCompletedAt,
    )
    scope.assertCurrent()
    return view
  }
  async rating(request: LearningCourseRequest, slug: string) {
    const scope = await this.deps.authorization.course(request, { kind: 'slug', slug })
    if (scope.mode !== 'study')
      throw new ForbiddenError('A prévia de conteúdo não possui opinião de aluno.')
    const state = await this.deps.ratings.find(scope.context, scope.course.id)
    scope.assertCurrent()
    return {
      rating: state.rating ? toCourseRatingView(state.rating) : null,
      legacyState: state.classificationReasons.length
        ? ('classification_pending' as const)
        : ('known' as const),
      classificationReasons: state.classificationReasons,
    }
  }
  async saveRating(request: LearningCourseRequest, slug: string, fields: CourseRatingUpsert) {
    const scope = await this.deps.authorization.course(request, { kind: 'slug', slug })
    if (scope.mode !== 'study')
      throw new ForbiddenError('A prévia da equipe não registra opinião de aluno.')
    const rating = await this.deps.ratings.upsert(scope.context, scope.course.id, fields)
    scope.assertCurrent()
    return toCourseRatingView(rating)
  }
}
