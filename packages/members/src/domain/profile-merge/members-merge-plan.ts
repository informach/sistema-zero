import {
  type CreationStorageTool,
  PINTA_PALETTE_LIBRARY_ITEM_ID,
} from '@sistemazero/core/creations'
import { resolveCreationPartKey } from '@sistemazero/core/creations/studio-sealed-storage'

/**
 * Lote M do Sistema Zero Escola: o que o Members move na junção do perfil da escola (S) no perfil
 * da família (F), tabela a tabela, sem banco. O repositório lê as colunas de cada tabela no
 * `information_schema` (a conta criadora, o hash da origem da escola, as colunas geradas) e aplica
 * a mesma regra a todas; este arquivo diz QUAIS tabelas, COMO o dono aparece em cada uma e QUAL é
 * a chave natural que colide quando F já tem o mesmo fato.
 *
 * O dono, por forma:
 * - `user_kind`: `user_id` + `subject_kind = 'learner_profile'` (os fatos de aula da J2);
 * - `subject`: `subject_id` + `subject_kind = 'learner_profile'` (as tabelas `learning_*`);
 * - `user_audience`: `user_id` + `audience = 'kids'` (a gamificação e as recompensas);
 * - `profile`: `profile_id`;
 * - `user_only`: `user_id` sozinho (um por perfil).
 */
export type MergeOwnerShape = 'user_kind' | 'subject' | 'user_audience' | 'profile' | 'user_only'

export interface MergeFactTable {
  table: string
  owner: MergeOwnerShape
  /** A chave natural além do dono; vazia = a linha só tem id (nunca colide, só muda de dono). */
  key: readonly string[]
  /** O fato pertence a uma aula (`lesson_id`): a aula feita nos dois vira um item para escolher. */
  lesson?: boolean
  /**
   * `move`: vai para F; o que colide fica em S (sem recompensa dupla), salvo a escolha da aula.
   * `singleton`: um por perfil; vai só quando F não tem.
   */
  policy: 'move' | 'singleton'
  /** O total de F muda com o que vai (XP e moedas). */
  reward?: 'xp' | 'coins'
}

/** As tabelas de fatos que a junção move, na ordem em que o repositório as percorre. */
export const MEMBERS_MERGE_FACT_TABLES: readonly MergeFactTable[] = [
  // Fatos de aula (as dez tabelas com `lesson_id` da J2) e o vínculo da aula com o sujeito.
  {
    table: 'lesson_navigation',
    owner: 'user_kind',
    key: ['lesson_id'],
    lesson: true,
    policy: 'move',
  },
  {
    table: 'lesson_section_progress',
    owner: 'user_kind',
    key: ['lesson_id', 'section_id'],
    lesson: true,
    policy: 'move',
  },
  {
    table: 'lesson_block_progress',
    owner: 'user_kind',
    key: ['block_id'],
    lesson: true,
    policy: 'move',
  },
  { table: 'learning_attempts', owner: 'user_kind', key: [], lesson: true, policy: 'move' },
  {
    table: 'lesson_completions',
    owner: 'user_kind',
    key: ['lesson_id'],
    lesson: true,
    policy: 'move',
  },
  { table: 'quiz_attempts', owner: 'user_kind', key: [], lesson: true, policy: 'move' },
  {
    table: 'lesson_progress',
    owner: 'user_kind',
    key: ['lesson_id'],
    lesson: true,
    policy: 'move',
  },
  {
    table: 'studio_submissions',
    owner: 'user_kind',
    key: ['block_id'],
    lesson: true,
    policy: 'move',
  },
  { table: 'lesson_evidence', owner: 'user_kind', key: [], lesson: true, policy: 'move' },
  {
    table: 'lesson_material_downloads',
    owner: 'user_kind',
    key: ['lesson_id', 'attachment_id'],
    lesson: true,
    policy: 'move',
  },
  {
    table: 'learning_lesson_subjects',
    owner: 'subject',
    key: ['lesson_id'],
    lesson: true,
    policy: 'move',
  },
  // Opiniões, vínculos do Estúdio com a aula e a "Minha lista".
  { table: 'course_ratings', owner: 'user_kind', key: ['course_id'], policy: 'move' },
  { table: 'studio_lesson_bindings', owner: 'user_kind', key: ['block_id'], policy: 'move' },
  { table: 'learning_course_ratings', owner: 'subject', key: ['course_id'], policy: 'move' },
  { table: 'learning_saved_courses', owner: 'subject', key: ['course_id'], policy: 'move' },
  { table: 'learning_preferences', owner: 'subject', key: [], policy: 'singleton' },
  // Recompensas: pela chave de origem; o que F já ganhou fica em S.
  {
    table: 'xp_events',
    owner: 'user_audience',
    key: ['source_type', 'source_id'],
    policy: 'move',
    reward: 'xp',
  },
  {
    table: 'coin_events',
    owner: 'user_audience',
    key: ['source_type', 'source_id'],
    policy: 'move',
    reward: 'coins',
  },
  { table: 'user_badges', owner: 'user_audience', key: ['badge_slug'], policy: 'move' },
  {
    table: 'mission_claims',
    owner: 'user_audience',
    key: ['mission_slug', 'period_key'],
    policy: 'move',
  },
  { table: 'studio_block_grants', owner: 'user_audience', key: ['course_id'], policy: 'move' },
  {
    table: 'creator_journey_course_grants',
    owner: 'user_audience',
    key: ['course_id'],
    policy: 'move',
  },
  {
    table: 'mastery_submissions',
    owner: 'user_audience',
    key: ['mastery_id', 'level', 'evidence_id', 'rubric_version'],
    policy: 'move',
  },
  { table: 'mastery_awards', owner: 'user_audience', key: ['mastery_id', 'level'], policy: 'move' },
  { table: 'learner_retained_capabilities', owner: 'profile', key: ['capability'], policy: 'move' },
  { table: 'certificates_issued', owner: 'user_kind', key: ['course_id'], policy: 'move' },
  // O avatar, o quarto e a casa: o de F fica quando F tem; os inventários vão pelo item.
  { table: 'avatar_inventory', owner: 'user_audience', key: ['part_id'], policy: 'move' },
  { table: 'room_inventory', owner: 'user_audience', key: ['item_id'], policy: 'move' },
  { table: 'avatar_configs', owner: 'user_audience', key: [], policy: 'singleton' },
  { table: 'room_state', owner: 'user_audience', key: [], policy: 'singleton' },
  { table: 'morada_houses', owner: 'user_audience', key: [], policy: 'singleton' },
  { table: 'kids_journey_earned', owner: 'user_only', key: [], policy: 'singleton' },
]

/**
 * O que fica em S, só contado na prévia e no recibo: conversas (guardam o contexto em que
 * nasceram), ajuda, acessos comerciais (nunca se transferem), a faixa e as execuções da trilha (a
 * faixa não muda neste lote), as chaves dos pais e o tempo de uso (vale o de F), a liga da semana e
 * as sugestões.
 */
export const MEMBERS_MERGE_KEPT_TABLES: readonly { table: string; owner: MergeOwnerShape }[] = [
  { table: 'teacher_threads', owner: 'user_audience' },
  { table: 'learning_conversations', owner: 'subject' },
  { table: 'zappy_conversations', owner: 'user_only' },
  { table: 'help_requests', owner: 'profile' },
  { table: 'entitlements', owner: 'user_only' },
  { table: 'journey_executions', owner: 'profile' },
  { table: 'learner_band_snapshots', owner: 'profile' },
  { table: 'league_membership', owner: 'user_audience' },
  { table: 'parent_controls', owner: 'user_only' },
  { table: 'profile_preferences', owner: 'user_only' },
  { table: 'usage_time_days', owner: 'user_only' },
  { table: 'activity_suggestions', owner: 'profile' },
]

/** As colunas do dono, por forma: a coluna do id e os filtros fixos. */
export function ownerColumns(shape: MergeOwnerShape): {
  id: string
  fixed: Record<string, string>
} {
  switch (shape) {
    case 'user_kind':
      return { id: 'user_id', fixed: { subject_kind: 'learner_profile' } }
    case 'subject':
      return { id: 'subject_id', fixed: { subject_kind: 'learner_profile' } }
    case 'user_audience':
      return { id: 'user_id', fixed: { audience: 'kids' } }
    case 'profile':
      return { id: 'profile_id', fixed: {} }
    case 'user_only':
      return { id: 'user_id', fixed: {} }
  }
}

// ── As criações canônicas ─────────────────────────────────────────────────────────────────────

/**
 * As ferramentas cujas criações a junção copia: todas. O Pinta livre (o grafo causal, com as unidades
 * e os objetos) e o Estúdio selado (a cabeça e os objetos selados) vão como a importação da V4 os
 * leva: a linha inteira, com as chaves trocadas para as de F.
 */
export const MERGE_COPIED_TOOLS = new Set([
  'lesson-studio',
  'lesson-pinta',
  'lesson-molda',
  'studio',
  'molda',
  'pinta',
])
export const MERGE_LESSON_TOOLS = new Set(['lesson-studio', 'lesson-pinta', 'lesson-molda'])

/** A biblioteca "Minhas paletas" do Pinta: um item por perfil, com a geração da paleta no piso. */
export function isMergePaletteRow(row: {
  tool: unknown
  item_id: unknown
  kind?: unknown
}): boolean {
  return (
    row.tool === 'pinta' &&
    (row.item_id === PINTA_PALETTE_LIBRARY_ITEM_ID || row.kind === 'palette-library')
  )
}

/**
 * Os marcadores do gravador verificado (0220) que o comando precisa, como a importação da V4: o
 * Estúdio (linha e cabeça), a paleta (a linha da biblioteca e o piso com a geração) e o grafo do
 * Pinta (as linhas do Pinta que não são a paleta).
 */
export function mergeWriterMarkers(input: {
  table: string
  tool?: unknown
  itemId?: unknown
  kind?: unknown
  paletteGeneration?: unknown
}): { studio: boolean; palette: boolean; graph: boolean } {
  const creation = input.table === 'learning_creations'
  const palette =
    (creation &&
      isMergePaletteRow({ tool: input.tool, item_id: input.itemId, kind: input.kind })) ||
    (input.table === 'learning_creation_inventory_floors' &&
      input.paletteGeneration !== null &&
      input.paletteGeneration !== undefined)
  return {
    studio: (creation && input.tool === 'studio') || input.table === 'learning_studio_sealed_heads',
    palette,
    graph: creation && input.tool === 'pinta' && !palette,
  }
}

/** A unidade do Pinta em voo não entra viva em F: vira vencida, sem intenção nem páginas (a V4). */
export function mergePintaUnitCopy(row: Record<string, unknown>): Record<string, unknown> {
  return row.state === 'collecting' || row.state === 'reserved'
    ? { ...row, state: 'expired', intent: null, pages: null }
    : { ...row }
}

export interface MergeSubjectAddress {
  profileId: string
  /** O nascimento do sujeito nas criações (`creation_subject_generations.auth_created_at`). */
  generation: string
}

/**
 * A chave canônica de F para um objeto de S: o mesmo endereço físico, com o perfil de F (e, nos
 * rascunhos da aula, o nascimento de F). Recusa qualquer chave que não seja de S.
 */
export function mergeTargetObjectKey(
  sourceKey: string,
  from: MergeSubjectAddress,
  to: MergeSubjectAddress,
): string {
  const free = `subject-creations/v1/learner_profile/creations/${from.profileId}/`
  if (sourceKey.startsWith(free))
    return `subject-creations/v1/learner_profile/creations/${to.profileId}/${sourceKey.slice(free.length)}`
  const lesson = `subject-lesson-creations/v1/learner_profile/${from.generation}/creations/${from.profileId}/`
  if (sourceKey.startsWith(lesson))
    return `subject-lesson-creations/v1/learner_profile/${to.generation}/creations/${to.profileId}/${sourceKey.slice(lesson.length)}`
  throw new Error('Chave fora do perfil da escola.')
}

/**
 * A chave principal de F numa revisão nova (o rascunho da aula que existe nos dois, com a escolha
 * "Escola"): o endereço físico `…/<item>/<revisão>.json.gz` com a revisão trocada.
 */
export function mergeTargetObjectKeyAtRevision(targetKey: string, revision: number): string {
  const match = targetKey.match(/^(.*\/)([1-9]\d*)\.json\.gz$/)
  if (!match?.[1] || !Number.isInteger(revision) || revision < 1)
    throw new Error('Chave principal sem revisão.')
  return `${match[1]}${revision}.json.gz`
}

export interface MergeCreationRow {
  tool: string
  item_id: string
  storage_ref: string | null
  parts: unknown
}

/** Os objetos vivos de uma criação canônica de S: o principal e as partes da revisão. */
export function mergeCreationObjectKeys(row: MergeCreationRow, sourceProfileId: string): string[] {
  if (!row.storage_ref) return []
  const marker = `creations/${sourceProfileId}/`
  const at = row.storage_ref.indexOf(marker)
  if (at < 0) throw new Error('Criação fora do perfil da escola.')
  const prefix = row.storage_ref.slice(0, at)
  const parts = Array.isArray(row.parts)
    ? (row.parts as Parameters<typeof resolveCreationPartKey>[1][])
    : []
  return [
    row.storage_ref,
    ...parts.map(
      (part) =>
        prefix +
        resolveCreationPartKey(
          {
            userId: sourceProfileId,
            tool: row.tool as CreationStorageTool,
            itemId: row.item_id,
            audience: 'kids',
          },
          part,
        ),
    ),
  ]
}

/** O id de uma linha copiada para F: derivado da junção e da linha de S (repetir dá o mesmo). */
export function mergeCopiedRowId(runId: string, sourceRowId: string): string {
  const hex = new Bun.CryptoHasher('sha256')
    .update(`profile-merge:${runId}:${sourceRowId}`)
    .digest('hex')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-8${hex.slice(17, 20)}-${hex.slice(20, 32)}`
}

// ── Os itens da prévia ────────────────────────────────────────────────────────────────────────

/** A chave do item da aula feita nos dois perfis. */
export function lessonItemKey(lessonId: string) {
  return `members:lesson:${lessonId}`
}
/** A chave do item do rascunho da aula que existe nos dois perfis (ferramenta e bloco). */
export function creationItemKey(tool: string, itemId: string) {
  return `members:creation:${tool}.${itemId}`
}
