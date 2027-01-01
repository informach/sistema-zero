import { isParentsCourse } from '@sistemazero/core/course/learner'
import { recordedCourseLiveCohortEligible } from '@sistemazero/core/course/modality'
import { archivedCreatorJourney, type Course, isCourseAccessible } from '../../domain/course/course'
import { CourseNotFoundError, LiveLessonClosedError } from '../../domain/course/course.errors'
import { type CourseSession, courseServesSession } from '../../domain/course/course-distribution'
import { EntitlementAggregate } from '../../domain/entitlement/entitlement.aggregate'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import {
  independentCourseAccessReason,
  parentsCourseAccessReason,
} from '../../domain/entitlement/independent-course-access'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { EntitlementRepository } from '../../domain/ports/entitlement-repository.port'
import type { LiveLessonAccessPort } from '../../domain/ports/live-lesson-access.port'
import type { ProfileScopedAccessService } from '../access-check/profile-scoped-access.service'
import type { KidsProfileRegistry } from '../gamification/get-gamification.service'
import type { CourseAccessReason } from '../mappers/views'
import { familyAdultSession, familyDigitalCourse } from './family-course-access'
import { assertKidsProfileOfAccount, kidsProfileOfAccount } from './kids-profile-ownership'

/** O curso específico do Escola (as trilhas da formação, destino `escola`). */
function isSchoolCourse(course: Pick<Course, 'origin' | 'destination'>): boolean {
  return course.origin === 'app_specific' && course.destination === 'escola'
}

export interface CourseAccess {
  familyProofUntil?: number
  /** Informação comercial adicional. Nunca autoriza a leitura. */
  familyCatalogEndsAt?: string
  accessReason?: CourseAccessReason
  course: Course
  entitlement: EntitlementAggregate
  /**
   * Curso AO VIVO visto por quem NÃO é equipe, ou curso gravado marcado aberto só pela vaga na
   * turma: as aulas que a vaga abre agora. Ausente = sem restrição por aula (curso gravado com
   * matrícula, ou a equipe).
   */
  liveLessonIds?: ReadonlySet<string>
}

/**
 * O alcance da checagem. Toda rota que mexe numa AULA passa o `lessonId`: no curso ao vivo o
 * acesso é POR AULA (o grant é da sessão daquela aula), e sem ele uma vaga aberta na aula 1
 * abriria a aula 2 por essa rota. `'course'` é só para o que é do curso inteiro (detalhe,
 * progresso, classificação, baú da unidade, público de um recado).
 */
export type AccessScope = { lessonId: string } | 'course'

/** Jornada única (J4c): as cópias adultas de um curso canônico, pela equivalência provada. */
export interface AdultJourneyCopies {
  adultCopiesOf(canonicalCourseId: string): Promise<{ id: string; slug: string }[]>
  /** Jornada única (J7): há uma conversão do histórico aplicada (o adulto já está no canônico). */
  adultJourneyConverted(): Promise<boolean>
}

/**
 * E6 (Sistema Zero Escola): a Jornada do professor. A pessoa da equipe com o vínculo aceito numa
 * escola tem a fonte `institution_link` dessa escola, com a Jornada no público adulto. Desde a A4
 * a mesma licença abre as trilhas da formação (os cursos específicos do Escola).
 */
export interface SchoolStaffJourneyLicenses {
  staffJourneyLicensed(
    userId: string,
    institutionIds: readonly string[],
    now: Date,
  ): Promise<boolean>
}

/**
 * Centraliza a trinca repetida nos endpoints de conteúdo: resolve o curso →
 * exige publicado (senão 404) → exige matrícula ATIVA do aluno (senão 403).
 * A checagem de acesso é leitura LOCAL (status + validade), sem chamar ninguém.
 * Acesso = matrícula específica (`entitlement.courseRef === course.slug`) OU a
 * chave-mestra da AUDIÊNCIA do curso (`all_courses` p/ adult, `all_kids_courses`
 * p/ kids — cada uma cobre só a sua vitrine, via `masterType`).
 * `privileged=true` (equipe interna — `isPrivilegedActor` na rota) dispensa a
 * matrícula com uma chave-mestra VIRTUAL que cobre as DUAS audiências (suporte);
 * o 404 de curso draft fica ANTES do bypass — equipe vê só conteúdo acessível,
 * igual ao aluno com chave-mestra real.
 *
 * Curso AO VIVO (14/10/2026) tem régua própria (`assertLive`): matrícula e chave-mestra NÃO
 * abrem nada; a aula abre pela vaga na turma (grant ativo da sessão DAQUELA aula) e a equipe
 * vê tudo, inclusive o curso ainda em rascunho. A professora atribuída à turma é equipe (o
 * `LiveService` exige `staff` para conduzir), então entra pelo mesmo passe. A trava
 * sequencial não se aplica: o grant já é por aula e por data.
 *
 * Lote FC1 (07/12/2026): o currículo da Jornada saiu da resposta e o acesso não lê mais a política
 * da Jornada Kids. No curso Kids, o perfil precisa estar admitido na conta (`KidsProfileRegistry`).
 */
export class CheckAccessService {
  constructor(
    private readonly courses: CourseRepository,
    private readonly entitlements: EntitlementRepository,
    private readonly kidsRegistry: KidsProfileRegistry,
    private readonly clock: () => Date,
    private readonly live: LiveLessonAccessPort,
    private readonly adultCopies?: AdultJourneyCopies,
    private readonly schoolStaff?: SchoolStaffJourneyLicenses,
    private readonly profiles?: Pick<ProfileScopedAccessService, 'read'>,
    private readonly familyCourseAccess?: import('./family-course-access').FamilyCourseAccess,
  ) {}

  async requireBySlug(
    userId: string,
    courseSlug: string,
    privileged: boolean,
    learnerId: string | undefined,
    scope: AccessScope,
    /** Jornada única (J4c): a sessão atestada. Sem ela, vale a régua de antes (público do curso). */
    session?: CourseSession,
  ): Promise<CourseAccess> {
    const course = await this.courses.findCourseBySlug(courseSlug)
    return this.assert(userId, course, privileged, learnerId, scope, session)
  }

  async requireById(
    userId: string,
    courseId: string,
    privileged: boolean,
    learnerId: string | undefined,
    scope: AccessScope,
    session?: CourseSession,
  ): Promise<CourseAccess> {
    const course = await this.courses.findCourseById(courseId)
    return this.assert(userId, course, privileged, learnerId, scope, session)
  }

  private async assert(
    userId: string,
    course: Course | null,
    privileged: boolean,
    learnerId: string | undefined,
    scope: AccessScope,
    session?: CourseSession,
  ): Promise<CourseAccess> {
    // Adult courses belong to the account itself, including live courses and staff previews.
    // A Kids profile must never inherit its parent's adult enrollment as a learner.
    if (course?.audience === 'adult' && learnerId !== undefined && learnerId !== userId)
      throw new AccessDeniedError()
    if (course?.modality === 'live') {
      // Revisão da A4: o curso ao vivo do Escola passa pela licença do professor ANTES da régua da
      // vaga (fora dela, a trilha ao vivo pularia o portão do destino). Os outros cursos ao vivo
      // seguem como sempre; a equipe segue pela régua do ao vivo, como no curso gravado.
      if (!privileged && isSchoolCourse(course)) await this.assertSchoolLicense(userId, session)
      return this.assertLive(userId, course, privileged, learnerId ?? userId, scope)
    }
    // `published` ou `archived` concedem acesso a quem já tem matrícula; `draft`
    // (ou inexistente) → 404 (não vaza a existência de curso não publicado).
    if (!course || !isCourseAccessible(course.status)) throw new CourseNotFoundError()
    if (privileged) {
      return {
        course,
        entitlement: EntitlementAggregate.virtualAllCourses(userId, this.clock()),
        accessReason: 'staff',
      }
    }
    // Jornada única (J4c): o curso só vale no destino dele (app atestado, sujeito, equipe). O
    // canônico da Jornada, pedido pelo adulto, segue a régua do adulto.
    if (session && !courseServesSession(course, session)) throw new AccessDeniedError()
    if (isSchoolCourse(course)) return this.assertSchoolCourse(userId, course, session)
    if (familyAdultSession(session) && learnerId !== undefined && learnerId !== userId)
      throw new AccessDeniedError()
    if (session?.subjectKind === 'adult_account' && course.origin === 'shared_journey') {
      // A compra adulta continua na própria cópia, sem abrir o original da criança.
      if (archivedCreatorJourney(course)) throw new AccessDeniedError()
      return this.assertSharedJourneyAdult(userId, course, session)
    }
    // Curso para pais (14/11/2026) é da CONTA do responsável (sessão sem perfil): o perfil de
    // uma criança não o abre. (O curso da criança pedido pela conta é recusado abaixo: a conta não
    // é um perfil admitido.)
    const parentsCourse = isParentsCourse(course)
    if (parentsCourse && learnerId !== undefined && learnerId !== userId)
      throw new AccessDeniedError()
    if (course.audience === 'kids' && !parentsCourse && learnerId && this.profiles) {
      const scoped = await this.profiles.read(learnerId, [course.slug])
      if (scoped && !scoped.access.grants.includes(course.slug))
        return this.requireRecordedCohortSeat(userId, course, learnerId, scope)
    }
    // Chave-mestra da AUDIÊNCIA do curso: `all_courses` cobre só `adult`,
    // `all_kids_courses` só `kids`. A do outro tipo não entra no OR.
    const archivedFamily =
      course.status === 'archived' && (parentsCourse || course.destination === 'familia')
    const previousEdition = archivedCreatorJourney(course)
    const needsEnrollment = archivedFamily || previousEdition
    const entitlement = await this.entitlements.findActiveForCourse(
      userId,
      course.slug,
      this.clock(),
      previousEdition
        ? { paymentOnly: true, masterType: null }
        : archivedFamily
          ? { independentOnly: true, masterType: null }
          : { masterType: course.audience === 'adult' ? 'all_courses' : 'all_kids_courses' },
    )
    if (needsEnrollment && !entitlement) throw new AccessDeniedError()
    if (
      !entitlement &&
      course.status === 'published' &&
      course.modality === 'recorded' &&
      (parentsCourse || (familyAdultSession(session) && familyDigitalCourse(course)))
    ) {
      const family = await this.familyCourse(userId, course, parentsCourse)
      if (family) return family
    }
    if (!entitlement)
      return this.requireRecordedCohortSeat(userId, course, learnerId ?? userId, scope)
    // A validade da compra não representa toda a cobertura quando a conta também
    // assina. Leia em paralelo, somente para a grade. Uma falha não trava o avulso.
    const [active, coverage] = await Promise.all([
      this.entitlements.listActiveByUser(userId, this.clock()),
      parentsCourse &&
      familyAdultSession(session) &&
      course.status === 'published' &&
      course.modality === 'recorded' &&
      scope === 'course' &&
      this.familyCourseAccess
        ? this.displayCoverage(userId)
        : null,
    ])
    if (parentsCourse)
      return {
        ...(coverage &&
        coverage.validUntil > this.clock().getTime() &&
        coverage.endsAt > this.clock().getTime()
          ? { familyCatalogEndsAt: new Date(coverage.endsAt).toISOString() }
          : {}),
        course,
        entitlement,
        accessReason: parentsCourseAccessReason(course.slug, active, this.clock()),
      }
    const directAccess = independentCourseAccessReason(course.slug, active, this.clock())
    if (course.audience === 'kids') {
      // A conta do responsável (sessão sem perfil) não estuda o curso da criança: ela não é um
      // perfil admitido. Recusa clara (403). O perfil não admitido ou de outra conta segue
      // recusado como antes (`KIDS_JOURNEY_UNAVAILABLE`).
      if (learnerId === undefined || learnerId === userId) {
        if (!(await kidsProfileOfAccount(this.kidsRegistry, userId, userId)))
          throw new AccessDeniedError()
      } else await assertKidsProfileOfAccount(this.kidsRegistry, learnerId, userId)
    }
    // Trilhas por faixa (T7): a posição na Jornada não trava mais o curso.
    return { course, entitlement, accessReason: directAccess ?? 'journey' }
  }

  private async displayCoverage(userId: string) {
    let timeout: ReturnType<typeof setTimeout> | undefined
    try {
      return await Promise.race([
        this.familyCourseAccess?.(userId),
        new Promise<null>((resolve) => {
          timeout = setTimeout(() => resolve(null), 650)
        }),
      ])
    } catch {
      return null
    } finally {
      clearTimeout(timeout)
    }
  }

  private async familyCourse(
    userId: string,
    course: Course,
    parents: boolean,
  ): Promise<CourseAccess | null> {
    const family = await this.familyCourseAccess?.(userId)
    const now = this.clock()
    if (!family || family.validUntil <= now.getTime() || family.endsAt <= now.getTime()) return null
    return {
      course,
      accessReason: parents ? 'parents' : 'journey',
      familyProofUntil: family.validUntil,
      entitlement: EntitlementAggregate.virtualCourse(
        userId,
        course.slug,
        now,
        new Date(family.endsAt),
        parents ? 'parent-school' : 'family-course',
      ),
    }
  }

  /**
   * Jornada única (J4c): o adulto no curso canônico da Jornada. Vale a chave-mestra do adulto
   * (`all_courses`) ou a compra antiga da cópia `-adulto` (pela equivalência provada). A compra
   * pelo slug do canônico é a do Kids (para a criança) e não abre o curso para o adulto: os
   * produtos são vendidos à parte (a posição na Jornada não trava mais o curso, trilhas por
   * faixa T7). Antes da conversão, sem cópia provada o curso ainda não está na Jornada adulta e o
   * adulto não o abre;
   * depois dela (J7), a chave-mestra do adulto abre o curso da Jornada mesmo sem cópia (o curso
   * novo da Jornada já nasce sem cópia).
   *
   * E6: no app Escola, quem é da equipe de uma escola tem a Jornada do professor (a fonte
   * `institution_link` vigente daquela escola). O progresso é o da conta adulta, o mesmo do
   * Família; a licença só vale na sessão do Escola com o vínculo de equipe atestado, e segue a
   * mesma régua da cópia: antes da conversão, só abre o curso que tem cópia provada.
   */
  private async assertSharedJourneyAdult(
    userId: string,
    course: Course,
    session: CourseSession,
  ): Promise<CourseAccess> {
    const now = this.clock()
    const copies = (await this.adultCopies?.adultCopiesOf(course.id)) ?? []
    let entitlement: Awaited<ReturnType<EntitlementRepository['findActiveForCourse']>> = null
    let via: { id: string; slug: string } | undefined
    for (const copy of copies) {
      entitlement = await this.entitlements.findActiveForCourse(userId, copy.slug, now, {
        masterType: 'all_courses',
      })
      if (entitlement) {
        via = copy
        break
      }
    }
    const active = await this.entitlements.listActiveByUser(userId, now)
    // A conversão da J5 é lida no máximo uma vez, e só quando a compra pela cópia não abriu.
    let converted: boolean | undefined
    const journeyConverted = async () =>
      (converted ??= Boolean(await this.adultCopies?.adultJourneyConverted()))
    if (!entitlement && (await journeyConverted())) {
      entitlement = active.find((item) => item.accessType === 'all_courses') ?? null
    }
    if (
      !entitlement &&
      session.app === 'escola' &&
      session.schoolStaff &&
      session.schoolStaffInstitutionIds?.length
    ) {
      // Revisão da E6: a licença do professor segue a régua do adulto. Antes da conversão, sem
      // cópia provada o curso não está na Jornada adulta; depois dela, vale o canônico.
      const copy = (await journeyConverted()) ? undefined : copies[0]
      if (
        (copy || converted) &&
        (await this.schoolStaff?.staffJourneyLicensed(
          userId,
          session.schoolStaffInstitutionIds,
          now,
        ))
      ) {
        entitlement = EntitlementAggregate.virtualSchoolStaff(userId, now)
        via = copy
      }
    }
    if (
      !entitlement &&
      familyAdultSession(session) &&
      familyDigitalCourse(course) &&
      (copies.length > 0 || converted)
    ) {
      const family = await this.familyCourse(userId, course, false)
      if (family) return family
    }
    if (!entitlement) throw new AccessDeniedError()
    const directAccess = via ? independentCourseAccessReason(via.slug, active, now) : null
    // Trilhas por faixa (T7): a posição na Jornada não trava mais o curso.
    return { course, entitlement, accessReason: directAccess ?? 'journey' }
  }

  /**
   * A4 (Sistema Zero Escola): o curso específico do Escola (as trilhas da formação, destino
   * `escola`) abre só pela licença do professor, a mesma fonte `institution_link` da Jornada do
   * professor, vigente e com o contrato da escola em vigor agora. A compra pelo slug e a
   * chave-mestra do adulto não abrem: a formação não é vendida, é da escola. O app atestado
   * (`escola`), o sujeito adulto e o vínculo de equipe já passaram por `courseServesSession`; no
   * Kids e no Família o curso nem chega aqui. A trilha fica fora da Jornada: sem trava de posto e
   * sem currículo. O progresso é o da conta adulta.
   */
  private async assertSchoolCourse(
    userId: string,
    course: Course,
    session: CourseSession | undefined,
  ): Promise<CourseAccess> {
    const now = await this.assertSchoolLicense(userId, session)
    return { course, entitlement: EntitlementAggregate.virtualSchoolStaff(userId, now) }
  }

  /**
   * A licença do professor para o curso do Escola: a sessão do app Escola, da conta adulta, com o
   * vínculo de equipe atestado e a fonte `institution_link` vigente com o contrato em vigor agora.
   * Sem a sessão (pedido sem o app atestado), recusa. Devolve o instante da conferência.
   */
  private async assertSchoolLicense(userId: string, session?: CourseSession): Promise<Date> {
    const now = this.clock()
    const institutionIds = session?.schoolStaffInstitutionIds ?? []
    if (
      session?.app !== 'escola' ||
      session.subjectKind !== 'adult_account' ||
      !session.schoolStaff ||
      institutionIds.length === 0 ||
      !(await this.schoolStaff?.staffJourneyLicensed(userId, institutionIds, now))
    )
      throw new AccessDeniedError()
    return now
  }
  /**
   * Curso GRAVADO marcado "pode ser usado em turma ao vivo" (08/12/2026), sem matrícula: a vaga na
   * turma abre só as aulas dos encontros, pelo prazo de cada uma (a mesma régua do ao vivo, nunca o
   * curso inteiro nem uma matrícula gravada). As aulas da turma abrem pela data do encontro, não
   * pela ordem do curso: o curso devolvido vem com a trava sequencial desligada. Sem vaga, a recusa
   * de sempre (403).
   */
  private async requireRecordedCohortSeat(
    accountId: string,
    course: Course,
    learnerId: string,
    scope: AccessScope,
  ): Promise<CourseAccess> {
    if (!recordedCourseLiveCohortEligible(course)) throw new AccessDeniedError()
    const now = this.clock()
    const open = await this.live.openLessons({ accountId, learnerId, courseId: course.id, now })
    if (open.length === 0) throw new AccessDeniedError()
    const target =
      scope === 'course' ? null : open.find((lesson) => lesson.lessonId === scope.lessonId)
    if (scope !== 'course' && !target) throw new LiveLessonClosedError()
    const endsAt =
      target?.endsAt ??
      open.reduce((latest, lesson) => (lesson.endsAt > latest ? lesson.endsAt : latest), now)
    return {
      course: { ...course, sequentialLock: false },
      entitlement: EntitlementAggregate.virtualLiveSeat(accountId, course.slug, now, endsAt),
      liveLessonIds: new Set(open.map((lesson) => lesson.lessonId)),
    }
  }
  /**
   * Curso AO VIVO. A equipe passa (o rascunho incluído: é ela que prepara a turma); quem não é
   * equipe precisa de vaga com grant ativo. No alcance de AULA, a aula precisa estar entre as
   * abertas pela vaga; no do curso, basta uma aberta.
   */
  private async assertLive(
    accountId: string,
    course: Course,
    privileged: boolean,
    learnerId: string,
    scope: AccessScope,
  ): Promise<CourseAccess> {
    const now = this.clock()
    if (privileged) {
      return { course, entitlement: EntitlementAggregate.virtualAllCourses(accountId, now) }
    }
    if (!isCourseAccessible(course.status)) throw new CourseNotFoundError()
    const open = await this.live.openLessons({
      accountId,
      learnerId,
      courseId: course.id,
      now,
    })
    if (open.length === 0) throw new LiveLessonClosedError()
    const target =
      scope === 'course' ? null : open.find((lesson) => lesson.lessonId === scope.lessonId)
    if (scope !== 'course' && !target) throw new LiveLessonClosedError()
    // O prazo que vale: o da aula pedida, ou o mais longo entre as abertas (alcance do curso).
    const endsAt =
      target?.endsAt ??
      open.reduce((latest, lesson) => (lesson.endsAt > latest ? lesson.endsAt : latest), now)
    return {
      course,
      entitlement: EntitlementAggregate.virtualLiveSeat(accountId, course.slug, now, endsAt),
      liveLessonIds: new Set(open.map((lesson) => lesson.lessonId)),
    }
  }
}
