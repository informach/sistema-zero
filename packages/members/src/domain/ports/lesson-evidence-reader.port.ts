import type { LessonEvidenceFacts, LessonEvidenceLessonRow } from '../lesson-sets/lesson-evidence'

/**
 * A leitura das evidências de vários perfis (lote 18, seção 3.3). SÓ LEITURA: a implementação usa
 * apenas `select` e nunca devolve o projeto da criança, as regras dos objetivos nem as respostas do
 * quiz (seção 3.5). Sempre pelo PERFIL (`user_id` = o perfil no Kids).
 */
export interface LessonEvidenceReader {
  /** As aulas pedidas que existem, com o curso, a estrutura publicada e os quizzes ativos. */
  lessons(lessonIds: readonly string[]): Promise<LessonEvidenceLessonRow[]>
  /** Os fatos dos perfis nas aulas, até `until` (a navegação não tem corte). */
  facts(input: {
    profileIds: readonly string[]
    lessonIds: readonly string[]
    quizBlockIds: readonly string[]
    until: Date
  }): Promise<LessonEvidenceFacts>
}
