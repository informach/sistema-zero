import type { LessonSection } from '@sistemazero/core/learning'
import { isSkillList, SKILL_IDS, type SkillId } from '@sistemazero/core/skills'

/**
 * A cobertura do Mapa de habilidades por curso (Admin › Conteúdo › Mapa de habilidades, Famílias e
 * Escolas, lote 6): quantas partes, objetivos e questões das aulas PUBLICADAS já têm a marcação, e
 * quantas marcas cada habilidade recebeu. Serve para a equipe ver o que falta marcar; não mede
 * criança nenhuma.
 */
export interface SkillsCoverageCourse {
  courseId: string
  title: string
  slug: string
  status: 'draft' | 'published' | 'archived'
  publishedLessons: number
  sections: number
  markedSections: number
  objectives: number
  markedObjectives: number
  questions: number
  markedQuestions: number
  bySkill: Record<SkillId, number>
}

/** A porta da leitura (o members a monta sobre o banco; sem ela a rota responde 424). */
export interface SkillsCoverageReader {
  coverage(audience: 'kids' | 'adult'): Promise<SkillsCoverageCourse[]>
}

export interface SkillsCoverageRows {
  courses: {
    courseId: string
    title: string
    slug: string
    status: SkillsCoverageCourse['status']
  }[]
  lessons: { courseId: string; lessonId: string; sections: LessonSection[] | null }[]
  quizzes: { lessonId: string; content: unknown }[]
}

const emptyBySkill = (): Record<SkillId, number> =>
  Object.fromEntries(SKILL_IDS.map((id) => [id, 0])) as Record<SkillId, number>

export function buildSkillsCoverage(rows: SkillsCoverageRows): SkillsCoverageCourse[] {
  const byCourse = new Map<string, SkillsCoverageCourse>()
  for (const course of rows.courses)
    byCourse.set(course.courseId, {
      ...course,
      publishedLessons: 0,
      sections: 0,
      markedSections: 0,
      objectives: 0,
      markedObjectives: 0,
      questions: 0,
      markedQuestions: 0,
      bySkill: emptyBySkill(),
    })
  const lessonCourse = new Map<string, SkillsCoverageCourse>()
  const mark = (course: SkillsCoverageCourse, skills: SkillId[]) => {
    for (const skill of skills) course.bySkill[skill] += 1
  }
  for (const lesson of rows.lessons) {
    const course = byCourse.get(lesson.courseId)
    if (!course) continue
    lessonCourse.set(lesson.lessonId, course)
    course.publishedLessons += 1
    for (const section of lesson.sections ?? []) {
      course.sections += 1
      if (isSkillList(section.skills)) {
        course.markedSections += 1
        mark(course, section.skills)
      }
      const checks =
        (section.completion as { projectChecks?: unknown[] } | undefined)?.projectChecks ?? []
      for (const check of checks) {
        course.objectives += 1
        const skills = (check as { skills?: unknown } | null)?.skills
        if (isSkillList(skills)) {
          course.markedObjectives += 1
          mark(course, skills)
        }
      }
    }
  }
  for (const quiz of rows.quizzes) {
    const course = lessonCourse.get(quiz.lessonId)
    const questions = (quiz.content as { questions?: unknown } | null)?.questions
    if (!course || !Array.isArray(questions)) continue
    for (const question of questions) {
      course.questions += 1
      const skills = (question as { skills?: unknown } | null)?.skills
      if (isSkillList(skills)) {
        course.markedQuestions += 1
        mark(course, skills)
      }
    }
  }
  const collator = new Intl.Collator('pt-BR')
  return [...byCourse.values()].sort((a, b) => collator.compare(a.title, b.title))
}
