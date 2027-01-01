import type { CourseLearner } from '@sistemazero/core/course/learner'
import type { CourseAudience } from '../../domain/course/course'
import { archivedCreatorJourney } from '../../domain/course/course'
import { type CourseSession, courseServesSession } from '../../domain/course/course-distribution'
import {
  independentCourseAccessReason,
  independentEnrollment,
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
import {
  type FamilyCourseAccess,
  familyAdultSession,
  familyDigitalCourse,
} from '../access/family-course-access'
import { assertKidsProfileOfAccount } from '../access/kids-profile-ownership'
import type { KidsProfileRegistry } from '../gamification/get-gamification.service'
import { type CatalogCourseView, toCatalogCourseView } from '../mappers/views'

/**
 * Catálogo "Todos os cursos": todo curso `published` da AUDIÊNCIA pedida + flag
 * `hasAccess` do aluno (matrícula ativa de curso). Quem NÃO tem acesso vê o
 * card bloqueado e o front usa `salesPageUrl` para levar à página de vendas.
 * 3 queries (cursos + matrículas + marcos do ledger) — sem N+1. Lote FC1: sem o currículo da
 * Jornada; os marcos vêm do ledger e o perfil Kids precisa estar admitido na conta.
 */
export class ListCatalogService {
  constructor(
    private readonly courses: Pick<
      CourseRepository,
      'listPublishedCourses' | 'countPublishedLessonsByCourseIds' | 'adultJourneyReading'
    > &
      Partial<Pick<CourseRepository, 'findAccessibleCoursesBySlugs'>>,
    private readonly entitlements: Pick<EntitlementRepository, 'listActiveByUser'>,
    private readonly gamification: Pick<GamificationRepository, 'listCourseMilestones'>,
    private readonly clock: () => Date,
    private readonly kidsRegistry: KidsProfileRegistry,
    private readonly family?: FamilyCourseAccess,
  ) {}

  async execute(
    userId: string,
    privileged = false,
    audience: CourseAudience = 'adult',
    accountId?: string,
    learner: CourseLearner = 'child',
    session?: CourseSession,
  ): Promise<CatalogCourseView[]> {
    // Curso para pais (14/11/2026): só Kids; quem pede é a conta do responsável.
    if (learner === 'parents' && audience !== 'kids') return []
    const parents = learner === 'parents'
    // O perfil Kids (fora da equipe) precisa estar admitido na conta, antes de ler qualquer coisa.
    if (audience === 'kids' && !privileged && !parents)
      await assertKidsProfileOfAccount(this.kidsRegistry, userId, accountId ?? userId)
    // `hasAccess` resolve a matrícula pela CONTA (sessão de perfil → accountId). Os marcos (o selo)
    // são os do ledger da pessoa, na vitrine pedida.
    const [catalogue, active, ledgerMilestones, reading] = await Promise.all([
      this.courses.listPublishedCourses(audience, learner),
      this.entitlements.listActiveByUser(accountId ?? userId, this.clock()),
      parents ? Promise.resolve(null) : this.gamification.listCourseMilestones(userId, audience),
      // Jornada única (J7): depois da conversão, a compra da cópia `-adulto` vale no canônico.
      audience === 'adult' && !parents
        ? this.courses.adultJourneyReading()
        : Promise.resolve(NO_ADULT_JOURNEY_READING),
    ])
    // O catálogo adulto também inclui a formação exclusiva do Escola. Uma oferta
    // do Família não a abre, portanto não a ofereça na página de assinatura.
    const visible =
      audience === 'adult' && session?.app === 'familia'
        ? catalogue.filter((course) => courseServesSession(course, session))
        : catalogue
    const published = [...visible]
    // A vitrine não conhece a matrícula. Reúna somente arquivos do próprio adulto
    // com direito independente ainda vigente. Nunca recupere pela chave geral ou por um alias.
    if (
      (parents || (familyAdultSession(session) && audience === 'adult')) &&
      userId === accountId &&
      this.courses.findAccessibleCoursesBySlugs
    ) {
      const at = this.clock()
      const missing = new Set(
        active.filter((e) => independentEnrollment(e, at)).map((e) => e.courseRef),
      )
      for (const course of visible) missing.delete(course.slug)
      const slugs = [...missing].filter((slug): slug is string => !!slug)
      if (slugs.length) {
        const archived = await this.courses.findAccessibleCoursesBySlugs(slugs, learner)
        for (const course of archived) {
          if (
            archivedCreatorJourney(course) ||
            course.status !== 'archived' ||
            course.destination !== 'familia' ||
            course.audience !== audience ||
            course.learner !== learner ||
            course.modality !== 'recorded' ||
            !missing.has(course.slug)
          )
            continue
          published.push(course)
          missing.delete(course.slug)
        }
      }
    }
    // O curso da Jornada vale para o adulto pela compra da cópia ou pela chave-mestra dele; a
    // compra do Kids pelo slug do canônico não conta (J7).
    const sharedForAdult = (course: { origin?: string | null }) =>
      audience === 'adult' && !parents && course.origin === 'shared_journey'
    const milestones = ledgerMilestones ?? new Map()

    // Chave-mestra POR AUDIÊNCIA destrava a vitrine inteira (atuais e futuros):
    // `all_courses` na adulta, `all_kids_courses` na kids (cada uma só na sua).
    // Equipe interna (`privileged`) destrava as duas — chave-mestra virtual.
    const masterType = audience === 'adult' ? 'all_courses' : 'all_kids_courses'
    const hasMaster = privileged || active.some((e) => e.accessType === masterType)
    const family =
      !hasMaster && audience === 'adult' && userId === accountId && familyAdultSession(session)
        ? await this.family?.(userId)
        : null
    const owned = new Set<string>()
    for (const e of active) {
      if (e.accessType === 'course' && e.courseRef) owned.add(e.courseRef)
    }

    // O cartão do curso para pais e o do adulto (Mesa da família, lote 6: "Curso · N aulas")
    // dizem quantas aulas o curso tem (uma consulta para todos). O Kids não recebe.
    const lessonCounts =
      parents || audience === 'adult'
        ? await this.courses.countPublishedLessonsByCourseIds(published.map((course) => course.id))
        : null
    return published.map((course) => {
      if (parents) {
        return {
          ...toCatalogCourseView(course, hasMaster || owned.has(course.slug)),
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
      const hasAccess =
        (family && family.validUntil > this.clock().getTime() && familyDigitalCourse(course)) ||
        (shared
          ? privileged || adultSharedJourneyEntitlement(course.slug, active, reading) !== null
          : hasMaster || owned.has(course.slug))
      // Trilhas por faixa (T7): nenhum curso é travado pela posição na Jornada.
      return {
        ...toCatalogCourseView(course, hasAccess, milestones.get(course.id)),
        ...(lessonCounts ? { lessonsCount: lessonCounts.get(course.id) ?? 0 } : {}),
        accessReason: privileged ? ('staff' as const) : (directAccess ?? ('journey' as const)),
      }
    })
  }
}
