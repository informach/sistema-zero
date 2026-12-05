import { isParentsCourse } from '@sistemazero/core/course/learner'
import { type Course, isCourseAccessible } from '../../domain/course/course'
import {
  CourseJourneyLockedError,
  CourseNotFoundError,
  LiveLessonClosedError,
} from '../../domain/course/course.errors'
import { type CourseSession, courseServesSession } from '../../domain/course/course-distribution'
import { AccessDeniedError } from '../../domain/entitlement/entitlement.errors'
import { EntitlementAccessUnavailableError } from '../../domain/entitlement/entitlement-access-definition'
import { EntitlementReadModel } from '../../domain/entitlement/entitlement-read-model'
import {
  independentCourseAccessReason,
  parentsCourseAccessReason,
} from '../../domain/entitlement/independent-course-access'
import { KidsJourneyUnavailableError } from '../../domain/kids-journey/kids-journey.errors'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { EntitlementRepository } from '../../domain/ports/entitlement-repository.port'
import type { LiveLessonAccessPort } from '../../domain/ports/live-lesson-access.port'
import type { ProfileScopedAccessService } from '../access-check/profile-scoped-access.service'
import type { AdultJourneyService } from '../adult-journey/adult-journey.service'
import type { KidsJourneyQueryService } from '../kids-journey/kids-journey-query.service'
import type { CourseAccessReason, CourseCurriculumView } from '../mappers/views'

/** O curso específico do Escola (as trilhas da formação, destino `escola`). */
function isSchoolCourse(course: Pick<Course, 'origin' | 'destination'>): boolean {
  return course.origin === 'app_specific' && course.destination === 'escola'
}

export interface CourseAccess {
  curriculum?: CourseCurriculumView
  accessReason?: CourseAccessReason
  course: Course
  entitlement: EntitlementReadModel
  accessWindow: Readonly<{ startsAt: string; endsAt: string | null }>
  /**
   * Curso AO VIVO visto por quem NÃO é equipe: as aulas que a vaga abre agora. Ausente = sem
   * restrição por aula (curso gravado, ou a equipe num curso ao vivo).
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
 * A checagem de acesso usa provas LOCAIS, sem chamar o provedor financeiro.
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
 * sequencial e a da Jornada não se aplicam: o grant já é por aula e por data.
 */
export class CheckAccessService {
  constructor(
    private readonly courses: CourseRepository,
    private readonly entitlements: Pick<
      EntitlementRepository,
      'resolveCourseAccess' | 'listActiveByUser'
    >,
    private readonly kidsJourney: Pick<KidsJourneyQueryService, 'courseState'>,
    private readonly clock: () => Date,
    private readonly live: LiveLessonAccessPort,
    private readonly adultJourney?: Pick<AdultJourneyService, 'courseState'>,
    private readonly adultCopies?: AdultJourneyCopies,
    private readonly schoolStaff?: SchoolStaffJourneyLicenses,
    private readonly profiles?: Pick<ProfileScopedAccessService, 'read'>,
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
    const now = new Date(this.clock().getTime())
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
        entitlement: EntitlementReadModel.staff(userId, now),
        accessWindow: { startsAt: now.toISOString(), endsAt: null },
        accessReason: 'staff',
      }
    }
    // Jornada única (J4c): o curso só vale no destino dele (app atestado, sujeito, equipe). O
    // canônico da Jornada, pedido pelo adulto, segue a régua do adulto.
    if (session && !courseServesSession(course, session)) throw new AccessDeniedError()
    if (isSchoolCourse(course)) return this.assertSchoolCourse(userId, course, session)
    if (session?.subjectKind === 'adult_account' && course.origin === 'shared_journey')
      return this.assertSharedJourneyAdult(userId, course, session)
    // Curso para pais (14/11/2026) é da CONTA do responsável (sessão sem perfil): o perfil de
    // uma criança não o abre. (O curso da criança pedido pela conta segue a régua de sempre:
    // a Jornada não acha o perfil e recusa.)
    const parentsCourse = isParentsCourse(course)
    if (parentsCourse && learnerId !== undefined && learnerId !== userId)
      throw new AccessDeniedError()
    if (course.audience === 'kids' && !parentsCourse && learnerId && this.profiles) {
      const scoped = await this.profiles.read(learnerId, [course.slug])
      if (scoped && !scoped.access.grants.includes(course.slug)) throw new AccessDeniedError()
    }
    // Chave-mestra da AUDIÊNCIA do curso: `all_courses` cobre só `adult`,
    // `all_kids_courses` só `kids`. A do outro tipo não entra no OR.
    const decision = await this.entitlements.resolveCourseAccess(userId, course.slug, now, {
      masterType: course.audience === 'adult' ? 'all_courses' : 'all_kids_courses',
    })
    if (decision.status === 'review') throw new EntitlementAccessUnavailableError()
    if (decision.status !== 'active') throw new AccessDeniedError()
    const { entitlement, window: accessWindow } = decision
    const active = await this.entitlements.listActiveByUser(userId, now)
    // Curso para pais fica fora da Jornada: sem trava de posto, sem currículo.
    if (parentsCourse)
      return {
        course,
        entitlement,
        accessWindow,
        accessReason: parentsCourseAccessReason(course.slug, active, now),
      }
    const directAccess = independentCourseAccessReason(course.slug, active, now)
    const state =
      course.audience === 'kids'
        ? await this.kidsJourney
            .courseState({ userId: learnerId ?? userId, accountId: userId }, [course.id])
            .catch((error: unknown) => {
              // A conta do responsável (sessão sem perfil) não estuda o curso da criança: a
              // Jornada não a reconhece como perfil. Recusa clara (403), e não o 503 de antes.
              if (
                error instanceof KidsJourneyUnavailableError &&
                (learnerId === undefined || learnerId === userId)
              )
                throw new AccessDeniedError()
              throw error
            })
        : await this.adultJourney?.courseState(userId, [course.id])
    const lock = state?.locks.get(course.id)
    if (!directAccess && lock?.locked && lock.reason)
      throw new CourseJourneyLockedError(
        lock.reason,
        lock.requiredLevel,
        state?.courseContexts.get(course.id),
      )
    return {
      course,
      entitlement,
      accessWindow,
      curriculum: state?.courseContexts.get(course.id),
      accessReason: directAccess ?? 'journey',
    }
  }

  /**
   * Jornada única (J4c): o adulto no curso canônico da Jornada. Vale a chave-mestra do adulto
   * (`all_courses`) ou a compra antiga da cópia `-adulto` (pela equivalência provada). A compra
   * pelo slug do canônico é a do Kids (para a criança) e não abre o curso para o adulto: os
   * produtos são vendidos à parte. A trava é a da Jornada adulta, lida pelo curso que o currículo
   * adulto cita: a cópia que deu o acesso até a conversão da J5, o canônico depois dela. Antes da
   * conversão, sem cópia provada o curso ainda não está na Jornada adulta e o adulto não o abre;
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
    const now = new Date(this.clock().getTime())
    const copies = (await this.adultCopies?.adultCopiesOf(course.id)) ?? []
    let entitlement: EntitlementReadModel | null = null
    let accessWindow: CourseAccess['accessWindow'] | undefined
    let via: { id: string; slug: string } | undefined
    for (const copy of copies) {
      const decision = await this.entitlements.resolveCourseAccess(userId, copy.slug, now, {
        masterType: 'all_courses',
      })
      if (decision.status === 'review') throw new EntitlementAccessUnavailableError()
      if (decision.status === 'active') {
        entitlement = decision.entitlement
        accessWindow = decision.window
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
      const master = active.find((item) => item.accessType === 'all_courses')
      if (master?.resolution.status === 'active') {
        entitlement = master
        accessWindow = master.resolution.window
      }
    }
    if (
      !entitlement &&
      session.app === 'escola' &&
      session.schoolStaff &&
      session.schoolStaffInstitutionIds?.length
    ) {
      // Revisão da E6: a licença do professor segue a régua do adulto. Antes da conversão, sem
      // cópia provada o curso não está na Jornada adulta (e a trava e o currículo são lidos pela
      // cópia); depois dela, pelo canônico.
      const copy = (await journeyConverted()) ? undefined : copies[0]
      if (
        (copy || converted) &&
        (await this.schoolStaff?.staffJourneyLicensed(
          userId,
          session.schoolStaffInstitutionIds,
          now,
        ))
      ) {
        entitlement = EntitlementReadModel.schoolStaff(userId, now)
        accessWindow =
          entitlement.resolution.status === 'active' ? entitlement.resolution.window : undefined
        via = copy
      }
    }
    if (!entitlement || !accessWindow) throw new AccessDeniedError()
    const directAccess = via ? independentCourseAccessReason(via.slug, active, now) : null
    const ids = via ? [via.id, course.id] : [course.id]
    const state = await this.adultJourney?.courseState(userId, ids)
    // O curso que o currículo adulto cita: a cópia antes da conversão, o canônico depois.
    const key = via && !state?.courseContexts.has(course.id) ? via.id : course.id
    const lock = state?.locks.get(key)
    const curriculum = state?.courseContexts.get(key)
    if (!directAccess && lock?.locked && lock.reason)
      throw new CourseJourneyLockedError(lock.reason, lock.requiredLevel, curriculum)
    return {
      course,
      entitlement,
      accessWindow,
      curriculum,
      accessReason: directAccess ?? 'journey',
    }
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
    return {
      course,
      entitlement: EntitlementReadModel.schoolStaff(userId, now),
      accessWindow: { startsAt: now.toISOString(), endsAt: null },
    }
  }

  /**
   * A licença do professor para o curso do Escola: a sessão do app Escola, da conta adulta, com o
   * vínculo de equipe atestado e a fonte `institution_link` vigente com o contrato em vigor agora.
   * Sem a sessão (pedido sem o app atestado), recusa. Devolve o instante da conferência.
   */
  private async assertSchoolLicense(userId: string, session?: CourseSession): Promise<Date> {
    const now = new Date(this.clock().getTime())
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
      return {
        course,
        entitlement: EntitlementReadModel.staff(accountId, now),
        accessWindow: { startsAt: now.toISOString(), endsAt: null },
      }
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
      entitlement: EntitlementReadModel.liveSeat(accountId, course.slug, now, endsAt),
      accessWindow: { startsAt: now.toISOString(), endsAt: endsAt.toISOString() },
      liveLessonIds: new Set(open.map((lesson) => lesson.lessonId)),
    }
  }
}
