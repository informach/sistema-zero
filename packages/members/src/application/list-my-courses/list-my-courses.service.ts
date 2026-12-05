import type { CourseLearner } from '@sistemazero/core/course/learner'
import type { CourseAudience, ModuleWithLessons } from '../../domain/course/course'
import { EntitlementAccessUnavailableError } from '../../domain/entitlement/entitlement-access-definition'
import { EntitlementReadModel } from '../../domain/entitlement/entitlement-read-model'
import {
  independentCourseAccessReason,
  parentsCourseAccessReason,
} from '../../domain/entitlement/independent-course-access'
import {
  adultSharedJourneyEntitlement,
  NO_ADULT_JOURNEY_READING,
} from '../../domain/learning/course-enrollment'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { EntitlementRepository } from '../../domain/ports/entitlement-repository.port'
import type { GamificationRepository } from '../../domain/ports/gamification-repository.port'
import type { ProgressRepository } from '../../domain/ports/progress-repository.port'
import type { VideoPositionRepository } from '../../domain/ports/video-position-repository.port'
import { computeProgress, resolveContinueLesson } from '../../domain/progress/progress'
import type { AdultJourneyService } from '../adult-journey/adult-journey.service'
import { journeyLockViews } from '../journey-course-locking/journey-course-locking'
import type { KidsJourneyQueryService } from '../kids-journey/kids-journey-query.service'
import { lockedLessonSetForCourse } from '../lesson-locking/lesson-locking'
import { type MyCourseView, toMyCourseView } from '../mappers/views'

/**
 * "Meus cursos": matrículas ATIVAS de curso → cursos publicados + progresso.
 * A vitrine é por AUDIÊNCIA (`adult` = community, `kids` = community-kids): só
 * cursos da audiência pedida aparecem. Chave-mestra (`all_courses`) inclui TODOS
 * os cursos publicados ADULTOS (atuais e futuros) — em vitrine `kids` ela é
 * ignorada (curso kids exige matrícula específica); a chave-mestra VIRTUAL da
 * equipe interna vale nas duas. Por curso vale o acesso "mais forte" entre a
 * matrícula específica e a chave-mestra (vitalícia > validade mais distante).
 */
export class ListMyCoursesService {
  constructor(
    private readonly entitlements: Pick<
      EntitlementRepository,
      'listActiveByUser' | 'resolveCourseAccessBatch'
    >,
    private readonly courses: CourseRepository,
    private readonly progress: ProgressRepository,
    private readonly positions: VideoPositionRepository,
    private readonly gamification: GamificationRepository,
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
  ): Promise<MyCourseView[]> {
    // Curso para pais (14/11/2026): só Kids, fora da Jornada; quem pede é a conta do responsável.
    if (learner === 'parents' && audience !== 'kids') return []
    const parents = learner === 'parents'
    const now = new Date(this.clock().getTime())
    // Acesso (matrícula) pela CONTA do responsável (sessão de perfil → accountId);
    // progresso/última-aula pelo userId (o perfil). Equipe interna (`privileged`) =
    // chave-mestra VIRTUAL: lista todos os publicados sem consultar matrículas.
    const active = privileged
      ? []
      : await this.entitlements.listActiveByUser(accountId ?? userId, now)

    // Matrículas de CURSO com courseRef ("mais forte" por curso se duplicada) +
    // a chave-mestra mais forte (se houver). A chave-mestra REAL é POR AUDIÊNCIA
    // (`all_courses` na adulta, `all_kids_courses` na kids) — a do outro tipo é
    // ignorada nesta vitrine; a VIRTUAL (equipe) vale sempre.
    const masterType = audience === 'adult' ? 'all_courses' : 'all_kids_courses'
    const byCourseRef = new Map<string, EntitlementReadModel>()
    let master: EntitlementReadModel | null = privileged
      ? EntitlementReadModel.staff(userId, now)
      : null
    for (const e of active) {
      if (e.accessType === masterType) {
        if (!master || isStronger(e, master)) master = e
        continue
      }
      if (e.accessType !== 'course' || !e.courseRef) continue
      const current = byCourseRef.get(e.courseRef)
      if (!current || isStronger(e, current)) byCourseRef.set(e.courseRef, e)
    }
    if (byCourseRef.size === 0 && !master) return []
    // Jornada única (J7): depois da conversão, o adulto tem o curso da Jornada no lugar da cópia.
    const reading =
      audience === 'adult' && !parents && !privileged
        ? await this.courses.adultJourneyReading()
        : NO_ADULT_JOURNEY_READING
    const sharedForAdult = (course: { origin?: string | null }) =>
      audience === 'adult' && !parents && course.origin === 'shared_journey'

    // Chave-mestra → todos os PUBLICADOS da audiência; matrículas específicas
    // ainda incluem cursos `archived` (quem matriculou mantém acesso). Dedupe por id.
    const courses = master
      ? await this.courses.listPublishedCourses(audience, learner)
      : await this.courses.findAccessibleCoursesBySlugs(
          [...byCourseRef.keys()].map((ref) => reading.aliases.get(ref) ?? ref),
          learner,
        )
    if (master && byCourseRef.size > 0) {
      const have = new Set(courses.map((c) => c.slug))
      const missing = [...byCourseRef.keys()]
        .map((ref) => reading.aliases.get(ref) ?? ref)
        .filter((slug) => !have.has(slug))
      if (missing.length > 0) {
        courses.push(...(await this.courses.findAccessibleCoursesBySlugs(missing, learner)))
      }
    }

    const courseAccess = privileged
      ? null
      : await this.entitlements.resolveCourseAccessBatch(
          accountId ?? userId,
          courses.filter((course) => course.audience === audience).map((course) => course.slug),
          now,
          { masterType },
        )
    if (courseAccess && [...courseAccess.values()].some((decision) => decision.status === 'review'))
      throw new EntitlementAccessUnavailableError()

    const journeyState =
      audience === 'kids' && !privileged && !parents
        ? await this.kidsJourney.courseState(
            { userId, accountId: accountId ?? userId },
            courses.map((course) => course.id),
          )
        : audience === 'adult' && !privileged
          ? await this.adultJourney?.courseState(
              userId,
              courses.map((course) => course.id),
            )
          : null
    // Team bypass retains its actual ledger badges, without the previous qualification engine.
    const milestones =
      journeyState?.milestones ??
      (audience === 'kids' && privileged && !parents
        ? await this.gamification.listCourseMilestones(userId, audience)
        : new Map())
    const journeyLocks = journeyLockViews(courses, journeyState?.locks ?? null)

    // Contagens em LOTE (3 queries) em vez de 3 por curso (evita N+1). Numerador
    // e denominador sobre o MESMO conjunto (aulas publicadas) — sem inflar.
    const courseIds = courses.map((c) => c.id)
    const [totals, completed, lastAccessed] = await Promise.all([
      this.courses.countPublishedLessonsByCourseIds(courseIds),
      this.progress.countCompletedPublishedByCourseIds(userId, courseIds),
      this.positions.lastAccessedByCourseIds(userId, courseIds),
    ])

    // Trava sequencial: só recomputa o "continuar" quando a última aula ACESSADA
    // pode ter travado — curso com trava ligada, ator não-privilegiado e aula
    // acessada. Busca outline + concluídas desses cursos EM LOTE (2 queries), em
    // vez de 2 por curso DENTRO do loop (o N+1 que o resto do método já evita).
    // O `audience` aqui NÃO é redundante com o `continue` do loop abaixo: ele escopa
    // o fetch em lote à vitrine atual — o loop descarta os cursos da outra audiência,
    // então carregar o outline deles seria trabalho jogado fora.
    const lockCourseIds = courses
      .filter(
        (c) =>
          (c.audience === audience || sharedForAdult(c)) &&
          c.sequentialLock &&
          !privileged &&
          lastAccessed.get(c.id),
      )
      .map((c) => c.id)
    const lockData =
      lockCourseIds.length > 0
        ? await Promise.all([
            this.courses.findOutlinesByCourseIds(lockCourseIds, { publishedOnly: true }),
            this.progress.listCompletedLessonIdsByCourseIds(userId, lockCourseIds),
          ])
        : null
    const outlinesByCourse = lockData?.[0] ?? new Map<string, ModuleWithLessons[]>()
    const completedIdsByCourse = lockData?.[1] ?? new Map<string, string[]>()

    const views: MyCourseView[] = []
    for (const course of courses) {
      // Vitrine por audiência: matrícula específica de curso da OUTRA plataforma
      // não aparece aqui (o acesso segue válido — só não é desta vitrine).
      // Jornada única (J7): depois da conversão, a cópia `-adulto` sai da vitrine (vale o canônico).
      if (reading.converted && course.origin === 'journey_copy') continue
      const shared = sharedForAdult(course)
      if (course.audience !== audience && !shared) continue
      let entitlement: EntitlementReadModel | null
      let accessWindow: Readonly<{ startsAt: string; endsAt: string | null }> | undefined
      if (privileged) entitlement = master
      else if (shared) {
        // O canônico da Jornada vale para o adulto pela compra da cópia ou pela chave-mestra dele,
        // ambas já comprovadas em `listActiveByUser`; a compra do Kids pelo slug do canônico não.
        entitlement = adultSharedJourneyEntitlement(course.slug, active, reading)
        accessWindow =
          entitlement?.resolution.status === 'active' ? entitlement.resolution.window : undefined
      } else {
        const decision = courseAccess?.get(course.slug)
        if (!decision) throw new EntitlementAccessUnavailableError()
        entitlement = decision.status === 'active' ? decision.entitlement : null
        accessWindow = decision.status === 'active' ? decision.window : undefined
      }
      if (!entitlement) continue
      const progress = computeProgress(completed.get(course.id) ?? 0, totals.get(course.id) ?? 0)
      let continueLessonId = lastAccessed.get(course.id) ?? null
      if (continueLessonId && course.sequentialLock && !privileged) {
        const outline = outlinesByCourse.get(course.id) ?? []
        const completedSet = new Set(completedIdsByCourse.get(course.id) ?? [])
        const orderedPublishedIds = outline.flatMap((m) => m.lessons.map((l) => l.id))
        const lockedSet = lockedLessonSetForCourse(
          course,
          orderedPublishedIds,
          completedSet,
          privileged,
        )
        if (lockedSet.has(continueLessonId)) {
          continueLessonId = resolveContinueLesson(
            outline,
            completedSet,
            continueLessonId,
            lockedSet,
          )
        }
      }
      if (parents) {
        views.push({
          ...toMyCourseView(
            course,
            entitlement,
            progress,
            continueLessonId,
            { locked: false },
            undefined,
            accessWindow,
          ),
          accessReason: privileged ? 'staff' : parentsCourseAccessReason(course.slug, active, now),
        })
        continue
      }
      const directAccess = independentCourseAccessReason(course.slug, active, now)
      views.push({
        ...toMyCourseView(
          course,
          entitlement,
          progress,
          continueLessonId,
          directAccess ? { locked: false } : journeyLocks.get(course.id),
          milestones.get(course.id),
          accessWindow,
        ),
        curriculum: journeyState?.courseContexts.get(course.id),
        accessReason: privileged ? 'staff' : (directAccess ?? 'journey'),
      })
    }
    return views
  }
}

function isStronger(a: EntitlementReadModel, b: EntitlementReadModel): boolean {
  if (a.resolution.status !== 'active' || b.resolution.status !== 'active') return false
  const aEnd = a.resolution.window.endsAt,
    bEnd = b.resolution.window.endsAt
  if (aEnd === null) return true
  if (bEnd === null) return false
  return Date.parse(aEnd) > Date.parse(bEnd)
}
