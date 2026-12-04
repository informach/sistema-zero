import type { EquivalenceKind, EquivalenceMaps } from './course-equivalence'

/**
 * Jornada única (J5): conversão do histórico dos adultos das cópias `-adulto` para os cursos
 * canônicos. Só a prova de equivalência (J1) decide o novo endereço de cada fato; o que ela não
 * cobre fica pendente, listado, sem inferência por título, slug, posição ou público.
 *
 * Cada tabela diz quais colunas guardam ids da cópia (`columns`) e qual é a chave única do fato
 * (`key`, sem o tipo do sujeito, que é sempre o adulto). Tabela sem chave natural (tentativas,
 * evidências) só troca os ids. Tabela com chave pode colidir com um fato que o adulto já tem no
 * canônico: aí o fato antigo fica pendente, sem juntar nem duplicar.
 */
export type ConversionTarget = EquivalenceKind | 'course'

export interface HistoryConversionTable {
  table: string
  columns: Readonly<Record<string, ConversionTarget>>
  /** Colunas da chave única, além do sujeito. Vazio = chave é o id da linha. */
  key: readonly string[]
  /** Como a linha diz que é do adulto. */
  owner: 'subject_kind' | 'audience'
  /** Coluna do sujeito (o UUID da conta adulta). */
  subject: string
  /**
   * A chave única da tabela não tem o tipo do sujeito (o vínculo de sujeito da aula, até a J2b-3):
   * a colisão é conferida sem o tipo.
   */
  keyWithoutKind?: true
}

export const HISTORY_CONVERSION_TABLES: readonly HistoryConversionTable[] = [
  {
    table: 'lesson_navigation',
    columns: { lesson_id: 'lessons', section_id: 'sections' },
    key: ['lesson_id'],
    owner: 'subject_kind',
    subject: 'user_id',
  },
  {
    table: 'lesson_section_progress',
    columns: { lesson_id: 'lessons', section_id: 'sections' },
    key: ['lesson_id', 'section_id'],
    owner: 'subject_kind',
    subject: 'user_id',
  },
  {
    table: 'lesson_block_progress',
    columns: { lesson_id: 'lessons', block_id: 'blocks' },
    key: ['block_id'],
    owner: 'subject_kind',
    subject: 'user_id',
  },
  {
    table: 'learning_attempts',
    columns: { lesson_id: 'lessons', block_id: 'blocks' },
    key: [],
    owner: 'subject_kind',
    subject: 'user_id',
  },
  {
    table: 'lesson_completions',
    columns: { lesson_id: 'lessons', course_id: 'course' },
    key: ['lesson_id'],
    owner: 'subject_kind',
    subject: 'user_id',
  },
  {
    table: 'lesson_progress',
    columns: { lesson_id: 'lessons', course_id: 'course' },
    key: ['lesson_id'],
    owner: 'subject_kind',
    subject: 'user_id',
  },
  {
    table: 'quiz_attempts',
    columns: { lesson_id: 'lessons', block_id: 'blocks', course_id: 'course' },
    key: [],
    owner: 'subject_kind',
    subject: 'user_id',
  },
  {
    table: 'studio_submissions',
    columns: { lesson_id: 'lessons', block_id: 'blocks', course_id: 'course' },
    key: ['block_id'],
    owner: 'subject_kind',
    subject: 'user_id',
  },
  {
    table: 'lesson_evidence',
    columns: { lesson_id: 'lessons', block_id: 'blocks', section_id: 'sections' },
    key: [],
    owner: 'subject_kind',
    subject: 'user_id',
  },
  {
    table: 'lesson_material_downloads',
    columns: { lesson_id: 'lessons', attachment_id: 'attachments', course_id: 'course' },
    key: ['lesson_id', 'attachment_id'],
    owner: 'subject_kind',
    subject: 'user_id',
  },
  {
    table: 'course_ratings',
    columns: { course_id: 'course' },
    key: ['course_id'],
    owner: 'subject_kind',
    subject: 'user_id',
  },
  {
    table: 'learning_course_ratings',
    columns: { course_id: 'course' },
    key: ['course_id'],
    owner: 'subject_kind',
    subject: 'subject_id',
  },
  {
    table: 'learning_lesson_subjects',
    columns: { lesson_id: 'lessons' },
    key: ['lesson_id'],
    owner: 'subject_kind',
    subject: 'subject_id',
    keyWithoutKind: true,
  },
]

export type HistoryPendingReason = 'unmapped' | 'ambiguous' | 'target_exists'

export type HistoryRowPlan =
  | { kind: 'unchanged' }
  | { kind: 'convert'; changes: Record<string, string> }
  | { kind: 'pending'; reason: HistoryPendingReason; column: string }

export interface HistoryConversionCourse {
  legacyCourseId: string
  canonicalCourseId: string
  maps: EquivalenceMaps
  ambiguousLegacyIds: Readonly<Record<EquivalenceKind, readonly string[]>>
}

/**
 * O novo endereço de um fato. Coluna nula fica como está; id que já é canônico fica como está;
 * id da cópia sem entrada no mapa fica pendente; id da cópia com mais de uma origem também.
 */
export function planHistoryRow(
  row: Readonly<Record<string, unknown>>,
  spec: HistoryConversionTable,
  course: HistoryConversionCourse,
): HistoryRowPlan {
  const changes: Record<string, string> = {}
  for (const [column, target] of Object.entries(spec.columns)) {
    const value = row[column]
    if (value === null || value === undefined) continue
    const id = String(value).toLowerCase()
    if (target === 'course') {
      if (id === course.legacyCourseId.toLowerCase()) changes[column] = course.canonicalCourseId
      continue
    }
    if (course.ambiguousLegacyIds[target].some((legacy) => legacy.toLowerCase() === id))
      return { kind: 'pending', reason: 'ambiguous', column }
    const mapped = Object.entries(course.maps[target]).find(
      ([legacy]) => legacy.toLowerCase() === id,
    )?.[1]
    if (mapped) {
      changes[column] = mapped
      continue
    }
    const alreadyCanonical = Object.values(course.maps[target]).some(
      (canonical) => canonical.toLowerCase() === id,
    )
    if (!alreadyCanonical) return { kind: 'pending', reason: 'unmapped', column }
  }
  return Object.keys(changes).length ? { kind: 'convert', changes } : { kind: 'unchanged' }
}
