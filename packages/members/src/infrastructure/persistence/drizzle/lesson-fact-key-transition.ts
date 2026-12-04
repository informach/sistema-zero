import { LearningConflictError } from '../../../domain/learning/learning.errors'
import type { Database } from './db'

type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0]
/** O banco ou uma transação (a transação abre um ponto de salvamento). */
export type LessonFactExecutor = Pick<Database, 'transaction'>

/**
 * Jornada única (J2b-1): os `ON CONFLICT DO UPDATE` das tabelas de fatos de aula miram a chave com
 * o tipo do sujeito `(subject_kind, user_id, ...)`, enquanto a chave antiga `(user_id, ...)`
 * continua valendo até o J2b-2. Duas situações esbarram na chave antiga, que não é a árbitra:
 * - duas primeiras gravações simultâneas do mesmo fato: gravar de novo resolve, porque a linha já
 *   existe nas duas chaves;
 * - uma linha do mesmo UUID e da mesma aula com o OUTRO tipo de sujeito: a versão do J2 juntava as
 *   duas; agora a gravação é recusada como conflito (409), sem misturar os sujeitos.
 * Cada tentativa roda num ponto de salvamento, para o erro não abortar a transação de quem chama.
 * Depois do contrato (J2b-2) as chaves antigas não existem e ele só repassa a gravação; sai na
 * J2b-2b, quando a versão da J2b-1 já não está em execução em nenhum ambiente.
 */
export async function upsertLessonFact<T>(
  executor: LessonFactExecutor,
  write: (fact: Transaction) => Promise<T>,
): Promise<T> {
  try {
    return await executor.transaction(write)
  } catch (error) {
    if (!legacyLessonFactKeyViolation(error)) throw error
  }
  try {
    return await executor.transaction(write)
  } catch (error) {
    if (legacyLessonFactKeyViolation(error)) throw new LearningConflictError()
    throw error
  }
}

/**
 * As chaves sem o tipo do sujeito que a J2b-1 ainda via ao lado das novas. Depois do contrato
 * (J2b-2, 0255) elas não existem, e nenhum 23505 cai aqui: o erro segue como veio.
 */
const LEGACY_LESSON_FACT_KEYS = new Set([
  'lesson_navigation_user_id_lesson_id_pk',
  'lesson_block_progress_user_id_block_id_pk',
  'lesson_section_progress_user_id_lesson_id_section_id_pk',
  'lesson_material_downloads_lesson_id_attachment_id_user_id_pk',
  'studio_lesson_bindings_user_id_block_id_pk',
  'lesson_completions_user_lesson_uq',
  'lesson_progress_user_lesson_uq',
  'studio_submissions_user_block_uq',
  'course_ratings_user_course_uq',
])

/** 23505 numa das chaves antigas, sem o tipo do sujeito. */
function legacyLessonFactKeyViolation(error: unknown): boolean {
  let current = error
  for (let depth = 0; depth < 5 && typeof current === 'object' && current !== null; depth++) {
    const candidate = current as { code?: unknown; constraint_name?: unknown; cause?: unknown }
    if (candidate.code === '23505')
      return (
        typeof candidate.constraint_name === 'string' &&
        LEGACY_LESSON_FACT_KEYS.has(candidate.constraint_name)
      )
    current = candidate.cause
  }
  return false
}
