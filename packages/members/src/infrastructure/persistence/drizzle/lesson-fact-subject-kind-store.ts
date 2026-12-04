import { sql } from 'drizzle-orm'
import type { LessonFactKind } from '../../../domain/learning/legacy-lesson-fact-kind'
import type { Database } from './db'

type Executor = Pick<Database, 'execute'>

/** Tabelas de fatos de aula com `lesson_id` e `subject_kind` (Jornada única, migration 0241). */
const LESSON_FACT_TABLES = [
  'lesson_navigation',
  'lesson_section_progress',
  'lesson_block_progress',
  'learning_attempts',
  'lesson_completions',
  'quiz_attempts',
  'lesson_progress',
  'studio_submissions',
  'lesson_evidence',
  'lesson_material_downloads',
] as const

/**
 * Classificação do histórico (Jornada única): quando a equipe decide que os fatos antigos de um
 * UUID numa aula são do perfil ou da conta adulta, os próprios fatos passam a ter esse tipo, junto
 * com o vínculo em `learning_lesson_subjects`. Sem isso o vínculo diria um sujeito e o fato outro
 * (o preenchimento da 0243 usou o público do curso, ou a conta no fato órfão).
 *
 * Quem chama passa só as aulas cujo curso já não existe: nas outras o tipo decidido é o do curso,
 * igual ao gravado. Até o contrato (J2b) a chave antiga, sem o tipo, impede que o mesmo UUID tenha
 * fatos dos dois tipos na mesma aula, então nada de outro sujeito é reescrito aqui.
 */
export async function relabelLessonFactsSubjectKind(
  tx: Executor,
  subjectId: string,
  lessonIds: readonly string[],
  kind: LessonFactKind,
): Promise<void> {
  if (!lessonIds.length) return
  const lessons = sql`array[${sql.join(
    lessonIds.map((id) => sql`${id}::uuid`),
    sql`, `,
  )}]`
  for (const table of LESSON_FACT_TABLES)
    await tx.execute(sql`
      update ${sql.raw(`members.${table}`)} set subject_kind = ${kind}
       where user_id = ${subjectId}::uuid and lesson_id = any(${lessons})
         and subject_kind <> ${kind}`)
  await tx.execute(sql`
    update members.studio_lesson_bindings b set subject_kind = ${kind}
      from members.studio_lesson_baselines s
     where s.id = b.baseline_id and b.user_id = ${subjectId}::uuid
       and s.lesson_id = any(${lessons}) and b.subject_kind <> ${kind}`)
  await tx.execute(sql`
    update members.gallery_copy_attempts g set subject_kind = ${kind}
      from members.lesson_blocks k
     where k.id = g.block_id and g.user_id = ${subjectId}::uuid
       and k.lesson_id = any(${lessons}) and g.subject_kind <> ${kind}`)
}
