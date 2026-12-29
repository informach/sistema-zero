import type { LessonSection } from '@sistemazero/core/learning'
import type { LessonSetStatus } from '@sistemazero/core/lesson-sets'
import type {
  LessonSetCourseRecord,
  LessonSetOutlineLesson,
  LessonSetRecord,
} from '../lesson-sets/lesson-set'

/** O que muda numa gravação do conjunto (só os campos presentes; `lessonIds` troca a lista). */
export interface LessonSetChanges {
  title?: string
  description?: string | null
  meetings?: number | null
  status?: LessonSetStatus
  lessonIds?: string[]
  updatedBy: string
  updatedAt: Date
}

/**
 * Os conjuntos de aulas (lote 18) e as leituras do conteúdo de que eles precisam. A regra (o curso
 * certo, as aulas do curso, os estados, os avisos) mora no serviço e no domínio; o repositório só
 * guarda e lê.
 */
export interface LessonSetRepository {
  list(filter: { courseId?: string; status?: LessonSetStatus }): Promise<LessonSetRecord[]>
  find(id: string): Promise<LessonSetRecord | null>
  insert(set: LessonSetRecord): Promise<void>
  /** Grava as mudanças (troca as aulas quando `lessonIds` vem) e devolve o conjunto de agora. */
  update(id: string, changes: LessonSetChanges): Promise<LessonSetRecord | null>
  /** Apaga só o rascunho; devolve se apagou. */
  deleteDraft(id: string): Promise<boolean>
  /** Os cursos pedidos, em qualquer estado. */
  coursesByIds(ids: readonly string[]): Promise<LessonSetCourseRecord[]>
  /** Os cursos que podem ter conjunto: Kids, para crianças, gravados e fora do arquivo. */
  eligibleCourses(): Promise<LessonSetCourseRecord[]>
  /** Todas as aulas dos cursos (inclusive as arquivadas), com o módulo e a ordem. */
  outline(courseIds: readonly string[]): Promise<LessonSetOutlineLesson[]>
  /** A estrutura publicada das aulas (`lesson_structures`); sem estrutura, fora do mapa. */
  sections(lessonIds: readonly string[]): Promise<Map<string, LessonSection[]>>
}
