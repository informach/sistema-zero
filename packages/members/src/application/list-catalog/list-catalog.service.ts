import type { CourseLearner } from '@sistemazero/core/course/learner'
import type { CourseAudience } from '../../domain/course/course'
import {
  independentCourseAccessReason,
  parentsCourseAccessReason,
} from '../../domain/entitlement/independent-course-access'
import {
  adultJourneyCopySlugs,
  adultSharedJourneyEntitlement,
  NO_ADULT_JOURNEY_READING,
} from '../../domain/learning/course-enrollment'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { EntitlementRepository } from '../../domain/ports/entitlement-repository.port'
import type { GamificationRepository } from '../../domain/ports/gamification-repository.port'
import type { AdultJourneyService } from '../adult-journey/adult-journey.service'
import { journeyLockViews } from '../journey-course-locking/journey-course-locking'
import type { KidsJourneyQueryService } from '../kids-journey/kids-journey-query.service'
import { type CatalogCourseView, toCatalogCourseView } from '../mappers/views'

/**
 * Catálogo "Todos os cursos": todo curso `published` da AUDIÊNCIA pedida + flag
 * `hasAccess` do aluno (matrícula ativa de curso). Quem NÃO tem acesso vê o
 * card bloqueado e o front usa `salesPageUrl` para levar à página de vendas.
 * 3 queries (cursos + matrículas + snapshot do ledger Kids) — sem N+1.
 */
export class ListCatalogService {
  constructor(
    private readonly courses: Pick<
      CourseRepository,
      'listPublishedCourses' | 'countPublishedLessonsByCourseIds' | 'adultJourneyReading'
    >,
    private readonly entitlements: Pick<EntitlementRepository, 'listActiveByUser'>,
    private readonly gamification: Pick<GamificationRepository, 'listCourseMilestones'>,
    private readonly clock: () => Date,
    private readonly kidsJourney: Pick<KidsJourneyQueryService, 'courseState'>,
    private readonly adultJourney?: Pick<AdultJourneyService, 'courseState'>,
  ) {}

  async execute(
    userId: string,
    privileged = false,
    audience: CourseAudience = 'adult',
    accountId?: string,
    learner: CourseLearner = 'child',
  ): Promise<CatalogCourseView[]> {
    // Curso para pais (14/11/2026): só Kids, fora da Jornada; quem pede é a conta do responsável.
    if (learner === 'parents' && audience !== 'kids') return []
    const parents = learner === 'parents'
    // `hasAccess` resolve a matrícula pela CONTA (sessão de perfil → accountId).
    // Normal Kids locks/badges use one policy/ledger snapshot; team bypass keeps only actual badges.
    const [published, active, staffMilestones, reading] = await Promise.all([
      this.courses.listPublishedCourses(audience, learner),
      this.entitlements.listActiveByUser(accountId ?? userId, this.clock()),
      audience === 'kids' && privileged && !parents
        ? this.gamification.listCourseMilestones(userId, audience)
        : Promise.resolve(null),
      // Jornada única (J7): depois da conversão, a compra da cópia `-adulto` vale no canônico.
      audience === 'adult' && !parents
        ? this.courses.adultJourneyReading()
        : Promise.resolve(NO_ADULT_JOURNEY_READING),
    ])
    // O curso da Jornada vale para o adulto pela compra da cópia ou pela chave-mestra dele; a
    // compra do Kids pelo slug do canônico não conta (J7).
    const sharedForAdult = (course: { origin?: string | null }) =>
      audience === 'adult' && !parents && course.origin === 'shared_journey'
    const journeyState =
      audience === 'kids' && !privileged && !parents
        ? await this.kidsJourney.courseState(
            { userId, accountId: accountId ?? userId },
            published.map((course) => course.id),
          )
        : audience === 'adult' && !privileged
          ? await this.adultJourney?.courseState(
              userId,
              published.map((course) => course.id),
            )
          : null
    const milestones = journeyState?.milestones ?? staffMilestones ?? new Map()

    // Chave-mestra POR AUDIÊNCIA destrava a vitrine inteira (atuais e futuros):
    // `all_courses` na adulta, `all_kids_courses` na kids (cada uma só na sua).
    // Equipe interna (`privileged`) destrava as duas — chave-mestra virtual.
    const masterType = audience === 'adult' ? 'all_courses' : 'all_kids_courses'
    const hasMaster = privileged || active.some((e) => e.accessType === masterType)
    const owned = new Set<string>()
    for (const e of active) {
      if (e.accessType === 'course' && e.courseRef) owned.add(e.courseRef)
    }

    const journeyLocks = journeyLockViews(published, journeyState?.locks ?? null)
    // O cartão do curso para pais diz quantas aulas o curso tem (uma consulta para todos).
    const lessonCounts = parents
      ? await this.courses.countPublishedLessonsByCourseIds(published.map((course) => course.id))
      : null
    return published.map((course) => {
      if (parents) {
        return {
          ...toCatalogCourseView(course, hasMaster || owned.has(course.slug), { locked: false }),
          lessonsCount: lessonCounts?.get(course.id) ?? 0,
          accessReason: privileged
            ? ('staff' as const)
            : parentsCourseAccessReason(course.slug, active, this.clock()),
        }
      }
      const shared = sharedForAdult(course)
      const directAccess = (shared ? adultJourneyCopySlugs(course.slug, reading) : [course.slug])
        .map((slug) => independentCourseAccessReason(slug, active, this.clock()))
        .find(Boolean)
      const hasAccess = shared
        ? privileged || adultSharedJourneyEntitlement(course.slug, active, reading) !== null
        : hasMaster || owned.has(course.slug)
      const lock = directAccess ? { locked: false } : journeyLocks.get(course.id)
      return {
        ...toCatalogCourseView(course, hasAccess, lock, milestones.get(course.id)),
        curriculum: journeyState?.courseContexts.get(course.id),
        accessReason: privileged ? ('staff' as const) : (directAccess ?? ('journey' as const)),
      }
    })
  }
}
