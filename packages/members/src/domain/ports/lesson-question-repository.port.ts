import type {
  LessonQuestionDecision,
  LessonQuestionGroupView,
  LessonQuestionLesson,
  LessonQuestionPage,
  LessonQuestionPageInput,
} from '@sistemazero/core/lesson-questions'

export interface LessonQuestionPerson {
  userId: string
  name: string
}

/** A aula da triagem com o que o item da Publicação precisa (curso pai e público). */
export type LessonQuestionLessonFacts = LessonQuestionLesson

export interface LessonQuestionRepository {
  /** Aulas com perguntas desde `since`, as que têm mais perguntas sem grupo primeiro. */
  lessons(input: {
    since: Date
    audience: 'kids' | 'adult' | null
    /** Só as aulas destes cursos (o professor, Lote 16), filtradas antes do teto. */
    courseIds?: readonly string[] | null
  }): Promise<LessonQuestionLesson[]>
  lesson(lessonId: string, since: Date): Promise<LessonQuestionLessonFacts | null>
  questions(
    lessonId: string,
    since: Date,
    page: LessonQuestionPageInput,
  ): Promise<LessonQuestionPage>
  /** Os grupos da aula com a contagem das últimas semanas (de segunda a domingo, em São Paulo). */
  groups(lessonId: string): Promise<LessonQuestionGroupView[]>
  group(id: string): Promise<LessonQuestionGroupView | null>
  /**
   * Cria o grupo com as perguntas (mensagens da pessoa nas partes desta aula, ainda sem grupo).
   * `null` quando alguma pergunta não é da aula ou já está em outro grupo.
   */
  createGroup(
    input: { lessonId: string; courseId: string; subject: string; messageIds: readonly string[] },
    by: LessonQuestionPerson,
    now: Date,
  ): Promise<string | null>
  /**
   * `conflict` quando a versão mudou ou alguma pergunta não pode entrar; `decided` quando o grupo
   * já tem decisão (fica como estava); `empty` quando a mudança deixaria o grupo sem perguntas.
   */
  updateGroup(
    id: string,
    patch: {
      version: number
      subject?: string
      addMessageIds?: readonly string[]
      removeMessageIds?: readonly string[]
    },
    now: Date,
  ): Promise<'ok' | 'conflict' | 'decided' | 'empty'>
  /** Grava a decisão uma vez só (com a versão atual); `false` quando não deu. */
  decide(
    id: string,
    version: number,
    decision: LessonQuestionDecision,
    by: LessonQuestionPerson,
    now: Date,
  ): Promise<boolean>
  /** Liga o item ao grupo (ou confirma o mesmo item); `false` quando já tinha outro. */
  linkItem(id: string, editorialItemId: string, now: Date): Promise<boolean>
}
