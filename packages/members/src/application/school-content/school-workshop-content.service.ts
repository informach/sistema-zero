import type { SchoolWorkshopCourseView } from '@sistemazero/core/institutions'
import {
  SCHOOL_WORKSHOP_MAX_LESSONS,
  schoolWorkshopCourseFormats,
} from '@sistemazero/core/institutions'
import { type LiveQualificationMatrix, liveOnsiteQualificationIssue } from '@sistemazero/core/live'
import type { LiveCoursePort, LiveCourseRecord } from '../../domain/ports/live-course.port'

/**
 * Oficinas da escola, E-3: os cursos que a escola pode escolher para as oficinas (a leitura interna
 * do serviço das escolas). Só cursos AO VIVO das crianças, publicados, com 1 a 24 aulas publicadas;
 * o presencial só aparece com as ferramentas do curso qualificadas no tablet (a matriz da Etapa 4).
 * Nenhuma escrita de curso passa por aqui: a escola escolhe, não edita.
 */
export class SchoolWorkshopContentService {
  constructor(
    private readonly deps: {
      courses: Pick<LiveCoursePort, 'listLiveCourses' | 'findCourse'>
      qualification: { forCourse(courseId: string): Promise<LiveQualificationMatrix> }
    },
  ) {}

  private eligible(course: LiveCourseRecord | null): course is LiveCourseRecord {
    return (
      course !== null &&
      course.modality === 'live' &&
      course.status === 'published' &&
      course.audience === 'kids' &&
      course.lessons.length > 0 &&
      course.lessons.length <= SCHOOL_WORKSHOP_MAX_LESSONS
    )
  }

  private async view(course: LiveCourseRecord): Promise<SchoolWorkshopCourseView> {
    const onsiteIssue = liveOnsiteQualificationIssue(
      await this.deps.qualification.forCourse(course.id),
    )
    return {
      courseId: course.id,
      slug: course.slug,
      title: course.title,
      description: course.description,
      lessons: course.lessons.map((lesson) => ({ id: lesson.id, title: lesson.title })),
      formats: schoolWorkshopCourseFormats(onsiteIssue),
      onsiteIssue,
    }
  }

  /** Os cursos aptos, pelo título. */
  async courses(): Promise<{ courses: SchoolWorkshopCourseView[] }> {
    const all = await this.deps.courses.listLiveCourses({ audience: 'kids' })
    const views = await Promise.all(
      all.filter((course) => this.eligible(course)).map((course) => this.view(course)),
    )
    return { courses: views.sort((a, b) => a.title.localeCompare(b.title, 'pt-BR')) }
  }

  /** Um curso apto (`null` quando não existe ou não está apto agora). */
  async course(courseId: string): Promise<{ course: SchoolWorkshopCourseView | null }> {
    const found = await this.deps.courses.findCourse(courseId)
    return { course: this.eligible(found) ? await this.view(found) : null }
  }
}
