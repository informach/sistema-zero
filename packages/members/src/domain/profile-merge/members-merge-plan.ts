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
 * - `user_only`: `user_id` sozinho (um por perfil);
 * - `learner`: `learner_id` (as oficinas ao vivo);
 * - `actor`: `actor_id` (quem fez: a evidência da tentativa, as operações e as oficinas);
 * - `writer`: `writer_profile_id` (quem gravou a revisão do projeto da tentativa).
 */
export type MergeOwnerShape =
  | 'user_kind'
  | 'subject'
  | 'user_audience'
  | 'profile'
  | 'user_only'
  | 'learner'
  | 'actor'
  | 'writer'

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
  // O que a criança escreveu ou falou na aula (11/12/2026): vai para F; o registro que F já tem
  // na mesma aula, parte e tipo fica em S (vale o de F).
  {
    table: 'lesson_learner_notes',
    owner: 'profile',
    key: ['lesson_id', 'section_id', 'kind'],
    policy: 'move',
  },
  // O diário de testes do Inventor (11/12/2026): cada teste tem o id da tela, que nunca colide;
  // todos vão para F.
  {
    table: 'lesson_learner_investigations',
    owner: 'profile',
    key: [],
    policy: 'move',
  },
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
  // O que a Jornada antiga já tinha liberado (congelado na T8): vai pela capacidade, como o retido.
  {
    table: 'learner_legacy_journey_capabilities',
    owner: 'profile',
    key: ['capability'],
    policy: 'move',
  },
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
 * As tentativas da Biblioteca (a da escola e as de casa): sem chave natural, com a colisão própria
 * no repositório (a tentativa aberta na mesma atividade, ou a mesma dupla).
 */
export const MEMBERS_MERGE_ACTIVITY_ATTEMPTS: MergeFactTable = {
  table: 'activity_attempts',
  owner: 'profile',
  key: [],
  policy: 'move',
}

/** O que anda junto com a tentativa da Biblioteca que vai para F. */
export interface MergeAttemptDependent {
  table: string
  owner: MergeOwnerShape
  /** A chave natural além do dono (a volta confere que o lugar em S está livre). */
  key: readonly string[]
  /**
   * `attempt`: as linhas de S cuja tentativa foi para F; `attempt_or_session`: também as da dupla
   * dessa tentativa (a revisão do projeto compartilhado gravada por S).
   */
  follows: 'attempt' | 'attempt_or_session'
}

/**
 * Depois das tentativas, na ordem: a vaga de S na dupla da tentativa movida (sem ela, F ficaria
 * com a tentativa e S na dupla), a evidência que S registrou nela, as revisões do projeto que S
 * gravou (a autoria vai para F; o resto da linha fica igual) e a nota do responsável no item c.
 */
export const MEMBERS_MERGE_ATTEMPT_DEPENDENTS: readonly MergeAttemptDependent[] = [
  {
    table: 'shared_learning_participants',
    owner: 'profile',
    key: ['session_id'],
    follows: 'attempt',
  },
  { table: 'participation_evidence', owner: 'actor', key: [], follows: 'attempt' },
  { table: 'attempt_project_revisions', owner: 'writer', key: [], follows: 'attempt_or_session' },
  // A nota do responsável no item c (18/12/2026) vai com a tentativa; sem id, a volta acha a linha
  // pelo dono, a tentativa e o passo (a chave primária).
  {
    table: 'activity_assessment_grades',
    owner: 'profile',
    key: ['attempt_id', 'step_id'],
    follows: 'attempt',
  },
  // O plano da prova do Arquiteto (18/12/2026) vai com a tentativa; a chave é a tentativa.
  {
    table: 'activity_assessment_plans',
    owner: 'profile',
    key: ['attempt_id'],
    follows: 'attempt',
  },
]

/** Uma tabela que fica em S, só contada; `count` soma várias numa contagem só do recibo. */
export interface MergeKeptTable {
  table: string
  owner: MergeOwnerShape
  count?: string
}

/**
 * O que fica em S, só contado na prévia e no recibo: conversas (guardam o contexto em que
 * nasceram), ajuda, acessos comerciais (nunca se transferem), a faixa e as execuções da trilha (a
 * faixa não muda neste lote), as chaves dos pais e o tempo de uso (vale o de F), a liga da semana,
 * as sugestões, os avisos recebidos, as oficinas ao vivo (a vaga e a sala são da turma em que S
 * entrou), o Pensa (projetos com outras crianças e o uso de IA pago pela conta), o armazenamento
 * antigo das criações (com a fonte em `canonical`, o histórico já foi importado) e o trabalho em
 * andamento das criações de S (intenções, cópias da galeria e o construtor, que vencem sozinhos).
 */
export const MEMBERS_MERGE_KEPT_TABLES: readonly MergeKeptTable[] = [
  { table: 'teacher_threads', owner: 'user_audience' },
  { table: 'learning_conversations', owner: 'subject' },
  // Historical event identity/band never changes during a profile merge.
  { table: 'pedagogical_creation_events', owner: 'subject', count: 'pedagogical_history' },
  { table: 'zappy_conversations', owner: 'user_only' },
  { table: 'help_requests', owner: 'profile' },
  // Os pedidos do Mural do Explorador ficam com as criações antigas de que falam (em S).
  { table: 'mural_requests', owner: 'profile' },
  // As imagens baixadas ficam com as criações de que falam (em S).
  { table: 'creation_exports', owner: 'profile' },
  // O desenho da aula fica com o arquivo, que está na pasta de S (`creations/<S>/aula-desenhos/`).
  { table: 'lesson_learner_drawings', owner: 'profile' },
  // Os arquivos que o responsável mandou ficam com o arquivo, que está na pasta de S
  // (`creations/<S>/envios-do-responsavel/`); o pendente que S não trouxe o responsável manda de novo.
  { table: 'guardian_creation_drops', owner: 'profile' },
  // As marcas dos jogos do Estúdio ficam com os jogos de que falam, que ficam em S.
  { table: 'studio_game_marks', owner: 'profile' },
  // Não transferir consentimento para compartilhar nem substituir a escolha do outro perfil.
  { table: 'activity_assessment_share_links', owner: 'profile' },
  { table: 'realizador_placements', owner: 'profile' },
  // O último resultado dos casos de teste fica com os projetos de que fala (em S); a próxima
  // rodada em F grava o dela.
  { table: 'studio_student_test_runs', owner: 'subject' },
  { table: 'entitlements', owner: 'user_only' },
  { table: 'journey_executions', owner: 'profile' },
  { table: 'learner_band_snapshots', owner: 'profile' },
  { table: 'league_membership', owner: 'user_audience' },
  { table: 'parent_controls', owner: 'user_only' },
  { table: 'profile_preferences', owner: 'user_only' },
  { table: 'usage_time_days', owner: 'user_only' },
  { table: 'usage_time_clocks', owner: 'user_only' },
  { table: 'activity_suggestions', owner: 'profile' },
  { table: 'activity_attempt_operations', owner: 'actor' },
  { table: 'teacher_broadcast_recipients', owner: 'profile' },
  { table: 'system_team_broadcast_recipients', owner: 'profile' },
  { table: 'kids_journey_preparation_owners', owner: 'user_only' },
  { table: 'studio_ai_runs', owner: 'user_audience' },
  // As oficinas ao vivo.
  { table: 'live_enrollments', owner: 'learner', count: 'live_workshops' },
  { table: 'live_audit', owner: 'actor', count: 'live_workshops' },
  { table: 'live_media_connections', owner: 'actor', count: 'live_workshops' },
  { table: 'live_workspaces', owner: 'learner', count: 'live_workshops' },
  { table: 'live_presence', owner: 'actor', count: 'live_workshops' },
  { table: 'live_replay_positions', owner: 'learner', count: 'live_workshops' },
  { table: 'live_learning_progress', owner: 'learner', count: 'live_workshops' },
  { table: 'live_learning_attempts', owner: 'learner', count: 'live_workshops' },
  // O Pensa, o antigo e o canônico, e as narrações dele.
  // Quadros privados conservam o sujeito e a geração de origem, como os demais dados do Pensa.
  { table: 'pensa_boards', owner: 'subject', count: 'pensa' },
  { table: 'pensa_projects', owner: 'user_audience', count: 'pensa' },
  { table: 'pensa_project_members', owner: 'profile', count: 'pensa' },
  { table: 'pensa_project_roles', owner: 'profile', count: 'pensa' },
  { table: 'pensa_project_messages', owner: 'profile', count: 'pensa' },
  { table: 'pensa_checkpoints', owner: 'profile', count: 'pensa' },
  { table: 'private_narrations', owner: 'profile', count: 'pensa' },
  { table: 'learning_pensa_bindings', owner: 'subject', count: 'pensa' },
  { table: 'learning_pensa_checkpoints', owner: 'subject', count: 'pensa' },
  { table: 'learning_pensa_cleanup_jobs', owner: 'subject', count: 'pensa' },
  { table: 'learning_pensa_commands', owner: 'subject', count: 'pensa' },
  { table: 'learning_pensa_effects', owner: 'subject', count: 'pensa' },
  { table: 'learning_pensa_messages', owner: 'subject', count: 'pensa' },
  { table: 'learning_pensa_narrations', owner: 'subject', count: 'pensa' },
  { table: 'learning_pensa_objects', owner: 'subject', count: 'pensa' },
  { table: 'learning_pensa_operations', owner: 'subject', count: 'pensa' },
  { table: 'learning_pensa_participants', owner: 'subject', count: 'pensa' },
  { table: 'learning_pensa_projects', owner: 'subject', count: 'pensa' },
  { table: 'learning_pensa_revisions', owner: 'subject', count: 'pensa' },
  // O armazenamento antigo das criações (V1).
  { table: 'creations', owner: 'user_audience', count: 'legacy_creations' },
  { table: 'creation_subject_bindings', owner: 'user_only', count: 'legacy_creations' },
  { table: 'creation_inventory_floors', owner: 'user_audience', count: 'legacy_creations' },
  { table: 'studio_sealed_heads', owner: 'user_audience', count: 'legacy_creations' },
  { table: 'studio_sealed_objects', owner: 'user_audience', count: 'legacy_creations' },
  { table: 'pinta_causal_units', owner: 'user_audience', count: 'legacy_creations' },
  { table: 'pinta_causal_objects', owner: 'user_audience', count: 'legacy_creations' },
  // O trabalho das criações em andamento.
  { table: 'lesson_creation_intents', owner: 'subject', count: 'pending_creation_work' },
  { table: 'numbered_creation_intents', owner: 'subject', count: 'pending_creation_work' },
  { table: 'gallery_copy_attempts', owner: 'user_only', count: 'pending_creation_work' },
  { table: 'studio_builder_jobs', owner: 'user_audience', count: 'pending_creation_work' },
]

/** Sem coluna de dono: as linhas seguem a mãe, que fica em S. */
export const MEMBERS_MERGE_FOLLOWING_TABLES: readonly { table: string; parent: string }[] = [
  { table: 'teacher_messages', parent: 'teacher_threads' },
  { table: 'learning_conversation_messages', parent: 'learning_conversations' },
  { table: 'pedagogical_observations', parent: 'learning_conversations' },
  { table: 'help_routes', parent: 'help_requests' },
  { table: 'help_route_events', parent: 'help_requests' },
  { table: 'creation_subject_binding_renewals', parent: 'creation_subject_bindings' },
]

/** As tabelas que andam com as criações canônicas (a régua da importação da V4). */
export const MERGE_CREATION_COMPANIONS = [
  'learning_creation_inventory_floors',
  'learning_studio_sealed_heads',
  'learning_studio_sealed_objects',
  'learning_pinta_causal_units',
  'learning_pinta_causal_objects',
] as const

/** As criações canônicas: COPIADAS para F (a linha nova, as filas e os pisos), nunca movidas. */
export const MEMBERS_MERGE_COPIED_TABLES: readonly string[] = [
  'learning_creations',
  ...MERGE_CREATION_COMPANIONS,
  'learning_lesson_creation_objects',
  'learning_molda_objects',
  'learning_sonora_objects',
]

/** A gamificação: os totais andam pelos eventos movidos (`reward_adjust` no livro). */
export const MEMBERS_MERGE_REWARD_TOTALS_TABLE = 'gamification_profiles'

/** O livro da própria junção (apagado com o perfil, nunca movido). */
export const MEMBERS_MERGE_LEDGER_TABLES = ['profile_merge_runs', 'profile_merge_rows'] as const

/**
 * O gasto de moedas preso a um item (a compra da peça do avatar, do quarto e da casa): a chave de
 * origem termina em `<comprador>:<item>`. O gasto vai para F só junto com o item; se F já tem o
 * item, o item e o gasto ficam em S (F não paga pelo que não recebe).
 */
export const MEMBERS_MERGE_ITEM_DEBITS: readonly {
  sourceType: string
  inventory: string
  item: string
}[] = [
  { sourceType: 'spend_cosmetic', inventory: 'avatar_inventory', item: 'part_id' },
  { sourceType: 'spend_room', inventory: 'room_inventory', item: 'item_id' },
]

// ── Os totais de XP e moedas ──────────────────────────────────────────────────────────────────

export interface MergeRewardTotals {
  xp: number
  coins: number
  lifetime: number
}

/** O que mudou de fato em cada lado (F e S), gravado no livro para a volta. */
export interface MergeRewardApplied {
  target: MergeRewardTotals
  source: MergeRewardTotals
}

const nonNegative = (delta: number, balance: number) => Math.max(delta, -Math.max(0, balance)) + 0

/**
 * A aplicação: F soma o XP e o total ganho que foram, e S perde o mesmo, sem ficar negativo. As
 * moedas são um saldo: só PASSAM de um lado para o outro (o que entra em F sai de S), limitadas ao
 * que o lado que paga tem. Nunca se cria nem se destrói moeda.
 */
export function mergeRewardApply(
  moved: MergeRewardTotals,
  target: MergeRewardTotals,
  source: MergeRewardTotals,
): MergeRewardApplied {
  const coins =
    moved.coins > 0
      ? Math.min(moved.coins, Math.max(0, source.coins))
      : Math.max(moved.coins, -Math.max(0, target.coins))
  return {
    target: {
      xp: nonNegative(moved.xp, target.xp),
      coins,
      lifetime: nonNegative(moved.lifetime, target.lifetime),
    },
    source: {
      xp: nonNegative(-moved.xp, source.xp),
      coins: 0 - coins,
      lifetime: nonNegative(-moved.lifetime, source.lifetime),
    },
  }
}

/**
 * A volta: cada lado desfaz o que mudou nele (o XP e o total ganho, sem ficar negativo); as moedas
 * voltam só até o que o lado que devolve ainda tem (F pode ter gastado depois): o que S recebe é o
 * que saiu de F, então a volta também não cria moeda.
 */
export function mergeRewardRevert(
  applied: MergeRewardApplied,
  target: MergeRewardTotals,
  source: MergeRewardTotals,
): MergeRewardApplied {
  const sent = applied.target.coins
  const back =
    sent > 0
      ? Math.min(sent, Math.max(0, target.coins))
      : Math.max(sent, -Math.max(0, source.coins))
  return {
    target: {
      xp: nonNegative(-applied.target.xp, target.xp),
      coins: 0 - back,
      lifetime: nonNegative(-applied.target.lifetime, target.lifetime),
    },
    source: {
      xp: nonNegative(-applied.source.xp, source.xp),
      coins: back,
      lifetime: nonNegative(-applied.source.lifetime, source.lifetime),
    },
  }
}

/** O formato plano do livro (`reward_adjust` e `reward_deltas`). */
export function mergeRewardRecord(applied: MergeRewardApplied): Record<string, number> {
  return {
    xp: applied.target.xp,
    coins: applied.target.coins,
    lifetime: applied.target.lifetime,
    source_xp: applied.source.xp,
    source_coins: applied.source.coins,
    source_lifetime: applied.source.lifetime,
  }
}

export function mergeRewardFromRecord(record: Record<string, unknown> | null): MergeRewardApplied {
  const n = (key: string) => {
    const value = Number(record?.[key] ?? 0)
    return Number.isFinite(value) ? value : 0
  }
  return {
    target: { xp: n('xp'), coins: n('coins'), lifetime: n('lifetime') },
    source: { xp: n('source_xp'), coins: n('source_coins'), lifetime: n('source_lifetime') },
  }
}

export function mergeRewardIsZero(applied: MergeRewardApplied): boolean {
  return [applied.target, applied.source].every(
    (side) => side.xp === 0 && side.coins === 0 && side.lifetime === 0,
  )
}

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
    case 'learner':
      return { id: 'learner_id', fixed: {} }
    case 'actor':
      return { id: 'actor_id', fixed: {} }
    case 'writer':
      return { id: 'writer_profile_id', fixed: {} }
  }
}

function movedSpec(tableName: string): MergeFactTable | MergeAttemptDependent | undefined {
  return [
    ...MEMBERS_MERGE_FACT_TABLES,
    MEMBERS_MERGE_ACTIVITY_ATTEMPTS,
    ...MEMBERS_MERGE_ATTEMPT_DEPENDENTS,
  ].find((candidate) => candidate.table === tableName)
}

/**
 * A chave natural de uma tabela que a junção move (o dono, os filtros fixos e a chave; no singular,
 * só o dono), ou `null` quando a linha só tem id e nunca colide. A volta acha por ela a linha sem
 * `id` e confere que o lugar de destino está livre.
 */
export function mergeNaturalKey(tableName: string): readonly string[] | null {
  const spec = movedSpec(tableName)
  if (!spec || (!spec.key.length && !('policy' in spec && spec.policy === 'singleton'))) return null
  const owner = ownerColumns(spec.owner)
  return [owner.id, ...Object.keys(owner.fixed), ...spec.key]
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
  'lesson-pensa',
  'studio',
  'molda',
  'sonora',
  'pinta',
])
export const MERGE_LESSON_TOOLS = new Set([
  'lesson-studio',
  'lesson-pinta',
  'lesson-molda',
  'lesson-pensa',
])

/** A identidade de uma criação: a ferramenta, o item e o tipo (as três colunas são NOT NULL). */
export interface MergeCreationIdentity {
  tool: string
  item_id: string
  kind: string
}

/**
 * A identidade lida de uma linha crua de `learning_creations` (`to_jsonb(s)` ou as colunas da
 * consulta). Sem as três como texto, a consulta está errada: recusa alto, nunca trata a linha como
 * criação comum (a paleta do Pinta de S copiada por cima da de F, por exemplo).
 */
export function mergeCreationIdentity(
  row: Readonly<Record<string, unknown>>,
): MergeCreationIdentity {
  const { tool, item_id, kind } = row
  if (typeof tool !== 'string' || typeof item_id !== 'string' || typeof kind !== 'string')
    throw new TypeError('A linha da criação na junção veio sem tool, item_id ou kind.')
  return { tool, item_id, kind }
}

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
