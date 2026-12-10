import { sql } from 'drizzle-orm'
import { HistoryClassificationConflictError } from '../../../domain/conversations/conversation-history-classification'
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
 * igual ao gravado. Desde o contrato (J2b-2) o mesmo UUID pode ter fatos dos dois tipos na mesma
 * aula (adulto e perfil de UUID igual): se o tipo decidido já tem fatos numa aula onde também há
 * fatos do outro tipo, a reclassificação juntaria dois sujeitos. Ela é recusada inteira, para a
 * equipe revisar, e nada é reescrito.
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
  for (const table of LESSON_FACT_TABLES) {
    const [mixed] = await tx.execute<{ mixed: boolean }>(sql`
      select exists (
        select 1 from ${sql.raw(`members.${table}`)} kept
          join ${sql.raw(`members.${table}`)} other
            on other.user_id = kept.user_id and other.lesson_id = kept.lesson_id
         where kept.user_id = ${subjectId}::uuid and kept.lesson_id = any(${lessons})
           and kept.subject_kind = ${kind} and other.subject_kind <> ${kind}
      ) as mixed`)
    if (mixed?.mixed) throw new HistoryClassificationConflictError()
  }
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
