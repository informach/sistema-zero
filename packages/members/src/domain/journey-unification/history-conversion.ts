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
  /** Colunas da chave que não mudam na conversão (o tipo do evento do XP). */
  keyStable?: readonly string[]
  /**
   * A coluna cujo alvo depende do tipo da linha: a origem do XP aponta para aula, módulo, bloco ou
   * curso conforme o tipo do evento. Tipo fora da lista não muda; tipo com origem derivada (sem
   * mapa possível) fica pendente.
   */
  byType?: {
    column: string
    typeColumn: string
    targets: Readonly<Record<string, ConversionTarget>>
    derived?: readonly string[]
  }
  /**
   * Tabela que nunca é varrida sozinha (a base da aula do Estúdio, que não tem dono e é
   * compartilhada por quem estuda o mesmo bloco): só planeja a base nova do vínculo.
   */
  companionOnly?: true
  /**
   * A linha de outra tabela a que esta aponta (o vínculo do projeto aponta para a base da aula).
   * A base original não muda, porque outros alunos podem usá-la: a conversão grava a base com os
   * ids canônicos (id novo, pelo mesmo hash) e o vínculo passa a apontar para ela.
   */
  companion?: { table: string; via: string }
  /**
   * O tipo do sujeito pode ser nulo em linhas antigas (o certificado emitido antes do tipo). Numa
   * cópia adulta, a linha sem tipo é do adulto: entra na conversão e ganha o tipo.
   */
  nullOwnerIsAdult?: true
  /**
   * Só contada, nunca convertida: a conversa com a equipe conserva o contexto em que nasceu (a
   * aula da cópia), como pede o aceite da Jornada compartilhada.
   */
  reportOnly?: true
}

/** Como a linha diz que é do adulto: o tipo do sujeito ou o público. */
export function ownerColumn(spec: HistoryConversionTable): 'subject_kind' | 'audience' {
  return spec.owner === 'audience' ? 'audience' : 'subject_kind'
}
export function ownerValue(spec: HistoryConversionTable): 'adult_account' | 'adult' {
  return spec.owner === 'audience' ? 'adult' : 'adult_account'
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
  // Recompensas e artefatos da Jornada adulta (J5b): o XP pela origem, sem recompensa dupla quando
  // o adulto repetir a aula no canônico; o certificado pelo curso (série e datas ficam); as
  // liberações da Jornada pelo curso; a evidência da maestria pela aula.
  {
    table: 'xp_events',
    columns: {},
    key: ['source_id'],
    keyStable: ['source_type'],
    owner: 'audience',
    subject: 'user_id',
    byType: {
      column: 'source_id',
      typeColumn: 'source_type',
      targets: {
        lesson_complete: 'lessons',
        unit_complete: 'modules',
        course_complete: 'course',
        course_rated: 'course',
        course_showcased: 'course',
        quiz_passed: 'blocks',
        quiz_perfect: 'blocks',
        studio_passed: 'blocks',
        studio_submitted: 'blocks',
      },
      derived: ['objective_extra'],
    },
  },
  {
    table: 'certificates_issued',
    columns: { course_id: 'course' },
    key: ['course_id'],
    owner: 'subject_kind',
    subject: 'user_id',
    nullOwnerIsAdult: true,
  },
  // "Minha lista" do adulto e as conversas com a equipe (estas só contadas).
  {
    table: 'learning_saved_courses',
    columns: { course_id: 'course' },
    key: ['course_id'],
    owner: 'subject_kind',
    subject: 'subject_id',
  },
  {
    table: 'learning_conversations',
    columns: { course_id: 'course', lesson_id: 'lessons' },
    key: [],
    owner: 'subject_kind',
    subject: 'subject_id',
    reportOnly: true,
  },
  {
    table: 'creator_journey_course_grants',
    columns: { course_id: 'course' },
    key: ['course_id'],
    owner: 'audience',
    subject: 'user_id',
  },
  // O vínculo do projeto do Estúdio (J5c) passa a apontar para a base canônica da aula.
  {
    table: 'studio_lesson_bindings',
    columns: { block_id: 'blocks' },
    key: ['block_id'],
    owner: 'subject_kind',
    subject: 'user_id',
    companion: { table: 'studio_lesson_baselines', via: 'baseline_id' },
  },
  {
    table: 'studio_lesson_baselines',
    columns: { block_id: 'blocks', lesson_id: 'lessons', course_id: 'course' },
    key: [],
    owner: 'subject_kind',
    subject: 'id',
    companionOnly: true,
  },
  {
    table: 'mastery_submissions',
    columns: { evidence_lesson_id: 'lessons' },
    key: [],
    owner: 'audience',
    subject: 'user_id',
  },
]

export type HistoryPendingReason =
  | 'unmapped'
  | 'ambiguous'
  | 'target_exists'
  | 'derived'
  | 'no_equivalence'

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
  const targets: [string, ConversionTarget][] = Object.entries(spec.columns)
  if (spec.byType) {
    const type = String(row[spec.byType.typeColumn] ?? '')
    if (spec.byType.derived?.includes(type))
      return { kind: 'pending', reason: 'derived', column: spec.byType.column }
    const target = spec.byType.targets[type]
    if (target) targets.push([spec.byType.column, target])
  }
  for (const [column, target] of targets) {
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
  if (!Object.keys(changes).length) return { kind: 'unchanged' }
  // A linha antiga sem tipo, numa cópia adulta, é do adulto.
  const owner = ownerColumn(spec)
  if (spec.nullOwnerIsAdult && (row[owner] === null || row[owner] === undefined))
    changes[owner] = ownerValue(spec)
  return { kind: 'convert', changes }
}
