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
  studio_student_test_runs: deleted,
  learning_preferences: deleted,
  pensa_boards: deleted,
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
  pedagogical_observations: deleted,
  pedagogical_creation_events: deleted,
  learning_conversation_messages: deleted,
  zappy_conversations: deleted,
  kids_journey_earned: deleted,
  kids_journey_preparation_owners: deleted,
  // Trilhas por faixa (T4): o retrato da faixa da criança.
  learner_band_snapshots: deleted,
  // Trilhas por faixa (T8): o que as faixas já liberaram para a criança.
  learner_retained_capabilities: deleted,
  learner_legacy_journey_capabilities: deleted,
  studio_ai_runs: deleted,
  // Lote M: o livro da junção do perfil da escola (as linhas inteiras dos dois perfis) sai com
  // qualquer um deles (as linhas antes da junção).
  profile_merge_rows: deleted,
  profile_merge_runs: deleted,
  help_requests: deleted,
  help_routes: deleted,
  help_route_events: deleted,
  // O que a criança escreveu ou falou na aula (a reflexão, a previsão e o "aprendi", 11/12/2026).
  lesson_learner_notes: deleted,
  // Os pedidos do Mural do Explorador para um adulto (nome, miniatura e decisão, 11/12/2026).
  mural_requests: deleted,
  // As imagens que a criança baixou das criações (formato e data, 11/12/2026).
  creation_exports: deleted,
  // O desenho como resposta na aula (11/12/2026): a linha sai aqui; o arquivo está em
  // `creations/<perfil>/aula-desenhos/`, retirado com a pasta pelo apagamento das criações.
  lesson_learner_drawings: deleted,
  // O diário de testes do Inventor (o caso, a hipótese e o resultado de cada teste, 11/12/2026).
  lesson_learner_investigations: deleted,
  // Os arquivos que o responsável mandou para a criança (Criações, 16/12/2026): a linha sai aqui;
  // o arquivo está em `creations/<perfil>/envios-do-responsavel/`, retirado com a pasta pelo
  // apagamento das criações. `created_by` é a conta do responsável, guardada só como autoria.
  guardian_creation_drops: deleted,
  // A nota do responsável no item c da 2ª fase da OBMEP (18/12/2026): sai com as tentativas da
  // criança. `graded_by` é a conta do responsável, guardada só como autoria.
  activity_assessment_grades: deleted,
  // O plano da prova do Arquiteto (18/12/2026): sai com as tentativas da criança.
  activity_assessment_plans: deleted,
  activity_assessment_share_links: deleted,
  realizador_placements: deleted,
  // As marcas dos jogos do Estúdio (tirado e nome novo, 18/12/2026). `created_by` do nome novo é
  // a conta do responsável, guardada só como autoria.
  studio_game_marks: deleted,

  // As criações: `eraseCanonicalSubjectCreationsOn` (virada, peça 1, members 0289/0290), na mesma
  // transação, nos dois armazenamentos. Com a fonte pausada, a operação volta sem recibo e o Auth
  // tenta de novo (`LEARNER_REMOVAL_CREATIONS_PENDING`).
  learning_creations: deleted,
  creations: deleted,
  creation_subject_bindings: deleted,
  creation_inventory_floors: deleted,
  studio_sealed_heads: deleted,
  studio_sealed_objects: deleted,
  pinta_causal_units: deleted,
  pinta_causal_objects: deleted,
  gallery_copy_attempts: deleted,
  studio_builder_jobs: deleted,
  studio_builder_project_deletions: held(
    'cerca curta do construtor do Estúdio: vence sozinha (`purgeExpired`); apagar ressuscitaria um pedido em voo',
  ),
  lesson_creation_intents: deleted,
  learning_lesson_creation_objects: deleted,
  creation_subject_generations: held(
    'âncora imutável das criações (gatilho); o perfil fica cercado pela `deleted_at`',
  ),
  subject_domain_origins: held(
    'âncora imutável das criações (gatilho); o perfil fica cercado pela `deleted_at`',
  ),
  creation_source_cut_items: held('livro da virada das criações: só chaves e hashes'),
  // Virada, lote V4: os livros da importação. As chaves do R2 levam o UUID do sujeito, mas
  // nenhum conteúdo (nome, miniatura, documento): só endereços, hashes e tamanhos.
  creation_history_precopies: held(
    'livro da virada (chaves e hashes): a chave do R2 leva o UUID do sujeito, sem conteúdo',
  ),
  creation_history_import_rows: held(
    'livro da virada (chaves e hashes): a chave da linha leva o id, sem conteúdo',
  ),
  creation_source_unfreezes: notChild('operador da equipe que voltou a fonte ao legado'),
  // Virada, lote V7a: o livro do selo (os pulados, com o motivo), a desativação e a renovação do
  // vínculo revisado. A renovação sai em cascata com o vínculo (`creation_subject_bindings`).
  creation_source_cut_skips: held(
    'livro da virada das criações: só chaves, hashes e o motivo do pulo',
  ),
  creation_source_deactivations: notChild('operador da equipe que desativou a fonte'),
  creation_subject_binding_renewals: deleted,
  pensa_projects: deleted,
  pensa_project_members: deleted,
  pensa_project_roles: deleted,
  pensa_project_messages: deleted,
  pensa_execution_events: held('evento da missão com o conteúdo esvaziado'),
  pensa_operations: held('operação de IA cancelada e guardada como registro de uso'),
  pensa_checkpoints: deleted,
  pensa_deletion_jobs: held('a fila de retirada dos arquivos do Pensa'),
  // O áudio fica em `creations/<perfil>/voice/`, retirado com a pasta pelo apagamento das criações.
  private_narrations: deleted,
  ai_usage_reservations: held('reserva de IA devolvida, guardada como registro de uso'),
  creation_profile_origins: held(
    'âncora imutável das criações (gatilho); o perfil fica cercado pela `deleted_at`',
  ),
  learning_creation_inventory_floors: deleted,
  learning_molda_objects: deleted,
  learning_sonora_objects: deleted,
  learning_pinta_causal_objects: deleted,
  learning_pinta_causal_units: deleted,
  learning_studio_sealed_heads: deleted,
  learning_studio_sealed_objects: deleted,
  numbered_creation_intents: deleted,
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
  learner_removal_peer_progress: held('o andamento da própria exclusão; sai com o recibo'),
  activity_attempt_objects: held('a fila de retirada dos arquivos das tentativas'),
  canonical_creation_retirement_receipts: held('recibo da retirada das criações'),
  creation_subject_erasures: held(
    'registro do apagamento das criações do sujeito e fila da retirada dos prefixos',
  ),
  learner_profile_erasure_fences: held('a cerca da exclusão (perfil sem linha canônica)'),
  legacy_creation_erasure_intents: held(
    'a intenção da purga da conta (registro da própria exclusão, só da purga)',
  ),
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
  // MP-47 (29/12/2026): o nome de quem convidou, pela conta que recebeu o presente e pela de quem
  // convidou (as duas adultas). Sai na purga da conta e na remoção adulta de qualquer uma.
  invite_gift_inviters: notChild('conta adulta que recebeu o presente e a de quem convidou'),
  // O próximo passo anotado pelo adulto no curso (redesenho do Família, 12/12/2026).
  adult_course_next_steps: notChild('conta adulta'),
  // A ideia para casa do adulto no curso (Mesa da família, lote 4, 16/12/2026).
  adult_plan_days: notChild('histórico privado da conta adulta'),
  adult_crisis_entries: notChild('ficha privada da conta adulta'),
  adult_crisis_photos: notChild('ficha privada da conta adulta'),
  adult_crisis_reminders: notChild('ficha privada da conta adulta'),
  adult_crisis_profiles: notChild('ficha privada da conta adulta'),
  adult_course_plans: notChild('plano privado da conta adulta'),
  adult_course_tools: notChild(
    'fichas, combinados e respostas privadas do responsável, removidos com a conta adulta',
  ),
  adult_course_home_ideas: notChild('conta adulta'),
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
  activity_manifest_libraries: notChild(STAFF),
  activity_manifest_activities: notChild(STAFF),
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
