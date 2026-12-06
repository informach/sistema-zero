/**
 * O que a exclusão definitiva do perfil da criança faz com CADA tabela do members que guarda uma
 * pessoa (06/12/2026, revisão do lote 3). O teste `learner-removal-coverage.test.ts` lê os
 * arquivos de esquema e reprova tabela nova com coluna de pessoa que não esteja aqui: sem isso, a
 * finalização apagaria o perfil no Auth e deixaria dados da criança para trás, calados.
 *
 * - `deleted`: o par apaga (o repositório tem o passo).
 * - `retained`: fica e vai à revisão; o par conta as linhas da criança pela coluna dada.
 * - `held`: fica de propósito (registro de acesso, cobrança, migração ou da própria exclusão).
 * - `not_child`: a coluna guarda conta adulta, equipe ou algo que não é o perfil da criança.
 *
 * Só as tabelas do `schema.ts` (as que o Drizzle migra); arquivos de esquema soltos não contam.
 */
type RetainedBy = 'user_id' | 'profile_id' | 'assignee_profile_id' | 'subject'
export type LearnerRemovalCoverage =
  | { action: 'deleted' }
  | { action: 'retained'; by: RetainedBy }
  | { action: 'held'; why: string }
  | { action: 'not_child'; why: string }

const deleted = { action: 'deleted' } as const
const retained = (by: RetainedBy) => ({ action: 'retained', by }) as const
const held = (why: string) => ({ action: 'held', why }) as const
const notChild = (why: string) => ({ action: 'not_child', why }) as const

const MIGRATION = 'registro de migração de histórico'
const ACCESS = 'registro de acesso e cobrança da família'
const STAFF = 'autor ou ator da equipe'

export const MEMBERS_LEARNER_COVERAGE: Record<string, LearnerRemovalCoverage> = {
  // Lições, tentativas, gamificação, jornada e oficinas: apagados.
  lesson_navigation: deleted,
  lesson_section_progress: deleted,
  lesson_block_progress: deleted,
  learning_attempts: deleted,
  lesson_evidence: deleted,
  lesson_completions: deleted,
  lesson_progress: deleted,
  quiz_attempts: deleted,
  studio_submissions: deleted,
  learning_preferences: deleted,
  learning_course_ratings: deleted,
  learning_saved_courses: deleted,
  course_ratings: deleted,
  certificates_issued: deleted,
  mastery_awards: deleted,
  mastery_submissions: deleted,
  creator_journey_course_grants: deleted,
  xp_events: deleted,
  coin_events: deleted,
  user_badges: deleted,
  mission_claims: deleted,
  league_membership: deleted,
  studio_block_grants: deleted,
  avatar_inventory: deleted,
  avatar_configs: deleted,
  room_inventory: deleted,
  room_state: deleted,
  morada_houses: deleted,
  gamification_profiles: deleted,
  journey_executions: deleted,
  activity_suggestions: deleted,
  activity_attempts: deleted,
  activity_attempt_operations: deleted,
  attempt_project_revisions: deleted,
  participation_evidence: deleted,
  shared_learning_participants: deleted,
  live_enrollments: deleted,
  live_audit: deleted,
  live_media_connections: deleted,
  live_workspaces: deleted,
  live_presence: deleted,
  live_replay_positions: deleted,
  live_learning_progress: deleted,
  live_learning_attempts: deleted,
  // Revisão do lote 3: o resto do que é da criança.
  profile_preferences: deleted,
  parent_controls: deleted,
  usage_time_days: deleted,
  usage_time_clocks: deleted,
  entitlements: deleted,
  studio_lesson_bindings: deleted,
  lesson_material_downloads: deleted,
  learning_lesson_subjects: deleted,
  // Só no modo `legacy` da fonte de conversas; fora dele, retido (gatilho da migração 0213).
  teacher_threads: deleted,
  teacher_messages: deleted,
  teacher_broadcast_recipients: deleted,
  system_team_broadcast_recipients: deleted,
  learning_conversations: deleted,
  learning_conversation_messages: deleted,
  zappy_conversations: deleted,
  kids_journey_earned: deleted,
  kids_journey_preparation_owners: deleted,
  studio_ai_runs: deleted,
  help_requests: deleted,
  help_routes: deleted,
  help_route_events: deleted,

  // Retidos, a operação vai à revisão: as criações (esperam a função da frente Escola), as
  // narrações e o Pensa canônico (`learning_pensa_*`, ainda sem escritor).
  learning_creations: retained('subject'),
  creations: retained('user_id'),
  creation_subject_bindings: retained('user_id'),
  creation_inventory_floors: retained('user_id'),
  studio_sealed_heads: retained('user_id'),
  studio_sealed_objects: retained('user_id'),
  pinta_causal_units: retained('user_id'),
  pinta_causal_objects: retained('user_id'),
  gallery_copy_attempts: retained('user_id'),
  studio_builder_jobs: retained('user_id'),
  studio_builder_project_deletions: retained('user_id'),
  lesson_creation_intents: retained('subject'),
  learning_lesson_creation_objects: retained('subject'),
  creation_subject_generations: held(
    'âncora imutável das criações (gatilho); o perfil fica cercado pela `deleted_at`',
  ),
  subject_domain_origins: held(
    'âncora imutável das criações (gatilho); o perfil fica cercado pela `deleted_at`',
  ),
  creation_source_cut_items: held('livro da virada das criações: só chaves e hashes'),
  pensa_projects: deleted,
  pensa_project_members: deleted,
  pensa_project_roles: deleted,
  pensa_project_messages: deleted,
  pensa_execution_events: held('evento da missão com o conteúdo esvaziado'),
  pensa_operations: held('operação de IA cancelada e guardada como registro de uso'),
  pensa_checkpoints: deleted,
  pensa_deletion_jobs: held('a fila de retirada dos arquivos do Pensa'),
  // O áudio fica em `creations/<perfil>/`, que a função de criações da frente Escola retira.
  private_narrations: retained('profile_id'),
  ai_usage_reservations: held('reserva de IA devolvida, guardada como registro de uso'),
  creation_profile_origins: held(
    'âncora imutável das criações (gatilho); o perfil fica cercado pela `deleted_at`',
  ),
  learning_creation_inventory_floors: retained('subject'),
  learning_molda_objects: retained('subject'),
  learning_pinta_causal_objects: retained('subject'),
  learning_pinta_causal_units: retained('subject'),
  learning_studio_sealed_heads: retained('subject'),
  learning_studio_sealed_objects: retained('subject'),
  numbered_creation_intents: retained('subject'),
  learning_pensa_bindings: retained('subject'),
  learning_pensa_checkpoints: retained('subject'),
  learning_pensa_cleanup_jobs: retained('subject'),
  learning_pensa_commands: retained('subject'),
  learning_pensa_effects: retained('subject'),
  learning_pensa_messages: retained('subject'),
  learning_pensa_narrations: retained('subject'),
  learning_pensa_objects: retained('subject'),
  learning_pensa_operations: retained('subject'),
  learning_pensa_participants: retained('subject'),
  learning_pensa_projects: retained('subject'),
  learning_pensa_revisions: retained('subject'),
  pensa_mission_progress: held(
    'progresso da missão no projeto de outro, sem a criança como responsável',
  ),

  // Ficam de propósito.
  canonical_learner_profiles: held('a cerca da exclusão (`deleted_at`)'),
  learner_removal_peer_receipts: held('o recibo da própria exclusão'),
  activity_attempt_objects: held('a fila de retirada dos arquivos das tentativas'),
  canonical_creation_retirement_receipts: held('recibo da retirada das criações'),
  creation_subject_erasures: held(
    'registro do apagamento das criações do sujeito e fila da retirada dos prefixos',
  ),
  learner_profile_erasure_fences: held('a cerca da exclusão (perfil sem linha canônica)'),
  subject_domain_review_receipts: held('recibo da revisão de domínio'),
  profile_allocations: held(ACCESS),
  learner_materialization_operations: held(ACCESS),
  access_decision_audit: held(ACCESS),
  access_work_starts: held(ACCESS),
  access_manual_sources: held(ACCESS),
  access_shadow_observations: held(ACCESS),
  learning_history_plans: held(MIGRATION),
  learning_history_items: held(MIGRATION),
  learning_history_decisions: held(MIGRATION),
  learning_history_heads: held(MIGRATION),
  journey_history_conversion_rows: held(MIGRATION),
  creation_history_plans: held(MIGRATION),
  creation_history_decisions: held(MIGRATION),
  creation_source_operations: held(MIGRATION),
  creation_source_cut_operations: held(MIGRATION),
  conversation_history_plans: held(MIGRATION),
  conversation_history_classifications: held(MIGRATION),
  conversation_source_operations: held(MIGRATION),
  conversation_history_backups: held(MIGRATION),
  conversation_history_imports: held(MIGRATION),
  creation_history_heads: held(MIGRATION),
  creation_history_items: held(MIGRATION),
  hub_moderation_delivery_receipts: held('recibo de entrega da moderação ao Hub'),
  showcase_publication_receipts: held('recibo de publicação no Hub (o par Hub apaga o jogo)'),

  // Não é o perfil da criança.
  activity_demo_private_operations: notChild('conta do responsável'),
  activity_demo_private_objects: notChild('conta do responsável'),
  activity_guardian_demos: notChild('conta do responsável'),
  account_deletion_fences: notChild('conta'),
  creation_cleanup_jobs: notChild('conta'),
  ai_usage_daily: notChild('conta'),
  parent_reports_sent: notChild('conta do responsável'),
  parent_report_prefs: notChild('conta do responsável'),
  pensa_provider_usage: notChild('conta'),
  studio_ai_accounts: notChild('conta do responsável'),
  studio_ai_oauth_states: notChild('conta do responsável'),
  adult_studio_builder_project_deletions: notChild('conta adulta'),
  adult_profiles: notChild('conta adulta'),
  adult_journey_grants: notChild('conta adulta'),
  adult_journey_reached: notChild('conta adulta'),
  course_publication_jobs: notChild(STAFF),
  lesson_draft_operations: notChild(STAFF),
  teacher_broadcasts: notChild(STAFF),
  system_team_broadcasts: notChild(STAFF),
  kids_journey_preparations: notChild(STAFF),
  kids_journey_revisions: notChild(STAFF),
  activity_library_operations: notChild(STAFF),
  activity_draft_authors: notChild(STAFF),
  scholarship_programs: notChild('programa de bolsas'),
  activities: notChild(STAFF),
  activity_libraries: notChild(STAFF),
  activity_materials: notChild(STAFF),
  activity_previews: notChild(STAFF),
  adult_help_tutorials: notChild(STAFF),
  help_tutorials: notChild(STAFF),
  creation_source_cuts: notChild(STAFF),
  lesson_sets: notChild(STAFF),
  live_project_templates: notChild(STAFF),
  content_roles: notChild('papéis da equipe'),
  scholarship_awards: notChild('quem pediu a bolsa'),
}
