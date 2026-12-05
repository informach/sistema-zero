import type { AccessAction, ResourceRef } from '@sistemazero/core/access-rights'
import { playbackLessonStructure } from '@sistemazero/core/learning'
import { licenseCoverage } from '../../domain/access-rights/access-decision'
import { isCourseAccessible } from '../../domain/course/course'
import { LessonNotFoundError } from '../../domain/course/course.errors'
import type { AccessRightsRepository } from '../../domain/ports/access-rights-repository.port'
import type { CourseRepository } from '../../domain/ports/course-repository.port'
import type { LearningRepository } from '../../domain/ports/learning-repository.port'
import type {
  SchoolSeatAuthority,
  SchoolStudentLessonFacts,
} from '../../domain/ports/school-student-lessons.port'
import {
  SchoolLessonGatedError,
  SchoolSeatRequiredError,
} from '../../domain/school-access/school-access.errors'
import { schoolLessonGated } from '../../domain/school-access/school-lesson'
import { SCHOOL_JOURNEY_RESOURCE } from '../../domain/school-access/school-license'
import {
  buildLessonBaseView,
  decorateLessonDetailView,
} from '../get-lesson/lesson-detail-projection'

/** O aluno no tablet da escola, pelos cabeçalhos que só a borda injeta (`resolveSchoolStudent`). */
export interface SchoolStudent {
  profileId: string
  institutionId: string
}

/**
 * E6: a vaga da escola pelas fontes positivas. Lê as concessões do perfil para o recurso (a mesma
 * leitura da decisão de acesso) e fica só com as `institution_contract` da escola da sessão,
 * alocadas ao perfil. A régua é a `licenseCoverage` de sempre (vigência, revisão, revogação).
 */
export class SchoolSeatAccess implements SchoolSeatAuthority {
  constructor(
    private readonly deps: {
      grants: Pick<AccessRightsRepository, 'evidence'>
      clock: () => Date
    },
  ) {}

  async covers(input: {
    profileId: string
    institutionId: string
    resource: ResourceRef
    action: AccessAction
  }) {
    const selection = { profileId: input.profileId, resource: input.resource, action: input.action }
    const evidence = (await this.deps.grants.evidence(selection)).filter(
      (item) =>
        item.grant.source.kind === 'institution_contract' &&
        item.grant.beneficiary.kind === 'institution' &&
        item.grant.beneficiary.institutionId === input.institutionId &&
        item.allocation?.owner.kind === 'institution' &&
        item.allocation.owner.institutionId === input.institutionId,
    )
    const coverage = licenseCoverage(selection, evidence, this.deps.clock())
    if (coverage.state !== 'covered') return null
    return {
      grantIds: coverage.sourceGrantIds,
      validUntil: coverage.validUntil === null ? null : new Date(coverage.validUntil),
    }
  }
}

/**
 * E6: a aula da Jornada no tablet da escola (sessão do crachá, perfil sem conta). Só curso da
 * Jornada compartilhada (Kids, das crianças, gravado), publicado, e só com a vaga da escola da
 * sessão. Mostra a aula como o aluno a vê, com a conclusão e a posição do vídeo do perfil. Grava só
 * a posição e a conclusão (`school-lesson.ts` explica por quê), sem XP nem conquistas.
 */
export class SchoolStudentLessonService {
  constructor(
    private readonly deps: {
      courses: Pick<CourseRepository, 'findLessonWithContent' | 'findCourseById'>
      content: Pick<LearningRepository, 'getStructure'>
      seats: SchoolSeatAuthority
      facts: SchoolStudentLessonFacts
      clock: () => Date
    },
  ) {}

  private async authorize(student: SchoolStudent, lessonId: string, action: AccessAction) {
    const lesson = await this.deps.courses.findLessonWithContent(lessonId)
    if (!lesson?.isPublished) throw new LessonNotFoundError()
    const course = await this.deps.courses.findCourseById(lesson.courseId)
    if (
      !course ||
      !isCourseAccessible(course.status) ||
      course.origin !== 'shared_journey' ||
      course.audience !== 'kids' ||
      course.learner === 'parents' ||
      course.modality === 'live'
    )
      throw new LessonNotFoundError()
    const seat = await this.deps.seats.covers({
      profileId: student.profileId,
      institutionId: student.institutionId,
      resource: SCHOOL_JOURNEY_RESOURCE,
      action,
    })
    if (!seat) throw new SchoolSeatRequiredError()
    const structure = playbackLessonStructure(
      lesson,
      await this.deps.content.getStructure(lesson.id),
    )
    return { lesson, course, structure }
  }

  async read(student: SchoolStudent, lessonId: string) {
    const { lesson, course, structure } = await this.authorize(student, lessonId, 'read')
    const facts = await this.deps.facts.read(student.profileId, lesson.id)
    const completed = facts.completedAt !== null
    const view = buildLessonBaseView({
      lesson,
      course,
      completed,
      positionSeconds: facts.positionSeconds,
      summaries: new Map(),
      studioSummaries: new Map(),
      now: this.deps.clock(),
      privileged: false,
    })
    const detail = decorateLessonDetailView({
      view: { ...view, commerceAccessSource: null },
      lesson,
      course,
      completed,
      structure: { ...structure, progress: { sectionId: null, blocks: [] } },
      sectionProgress: undefined,
      accessible: null,
      certificateIssued: false,
      privileged: false,
    })
    return {
      ...detail,
      school: {
        institutionId: student.institutionId,
        completedAt: facts.completedAt?.toISOString() ?? null,
        // A aula que pede o que só a conta guarda abre para ler, sem concluir no tablet.
        completionAvailable: !schoolLessonGated(lesson, structure.sections),
      },
    }
  }

  async savePosition(student: SchoolStudent, lessonId: string, seconds: number) {
    const { lesson, course } = await this.authorize(student, lessonId, 'continue')
    const now = this.deps.clock()
    await this.deps.facts.savePosition({
      profileId: student.profileId,
      lessonId: lesson.id,
      courseId: course.id,
      seconds,
      now,
    })
    return { lessonId: lesson.id, positionSeconds: seconds, updatedAt: now.toISOString() }
  }

  async complete(student: SchoolStudent, lessonId: string) {
    const { lesson, course, structure } = await this.authorize(student, lessonId, 'continue')
    if (schoolLessonGated(lesson, structure.sections)) throw new SchoolLessonGatedError()
    const completedAt = await this.deps.facts.complete({
      profileId: student.profileId,
      lessonId: lesson.id,
      courseId: course.id,
      now: this.deps.clock(),
    })
    return { lessonId: lesson.id, completedAt: completedAt.toISOString() }
  }
}
