import type { LibraryLearnerPresentation } from '@sistemazero/core/activity-library'
import type { ToolConfig, ToolState } from '@sistemazero/core/course-tools'
import type {
  Agreement,
  Entry,
  Inputs,
  Routine,
  Trial,
} from '@sistemazero/core/course-tools/crises'
import type { PlanDay, PlanSettings } from '@sistemazero/core/course-tools/plan-commands'
import type { PedagogicalVerifiedContent } from '@sistemazero/core/pedagogical-events'
import { activityAttemptObjects } from './activity-attempt-objects.schema'
import {
  activityDemoPrivateObjects,
  activityDemoPrivateOperations,
} from './activity-demo-private.schema'
import {
  creationSubjectErasures,
  learnerProfileErasureFences,
  legacyCreationErasureIntents,
} from './creation-subject-erasure.schema'
import { creationToolEnum } from './creation-tool.schema'
import { editorialItems } from './editorial.schema'
import {
  learnerRemovalPeerProgress,
  learnerRemovalPeerReceipts,
} from './learner-removal-peer.schema'
import { liveHomeCopyRetirements } from './live-home-copy-retirement.schema'

export { activityAttemptObjects } from './activity-attempt-objects.schema'
export {
  activityDemoPrivateObjects,
  activityDemoPrivateOperations,
} from './activity-demo-private.schema'
export {
  creationSubjectErasures,
  learnerProfileErasureFences,
  legacyCreationErasureIntents,
} from './creation-subject-erasure.schema'
export { creationToolEnum } from './creation-tool.schema'
export {
  learnerRemovalPeerProgress,
  learnerRemovalPeerReceipts,
} from './learner-removal-peer.schema'
export { liveHomeCopyRetirements } from './live-home-copy-retirement.schema'

import {
  creationHistoryDecisions,
  creationHistoryHeads,
  creationHistoryItems,
  creationHistoryPlans,
  creationSourceControls,
  creationSourceOperations,
} from './creation-history.schema'

export {
  creationHistoryDecisions,
  creationHistoryHeads,
  creationHistoryItems,
  creationHistoryPlans,
  creationSourceControls,
  creationSourceOperations,
} from './creation-history.schema'

import {
  creationHistoryImportRows,
  creationHistoryPrecopies,
  creationSourceDeactivations,
  creationSourceUnfreezes,
} from './creation-history-import.schema'
import {
  creationSourceCutItems,
  creationSourceCutOperations,
  creationSourceCutSkips,
  creationSourceCuts,
  creationSourceImportObjects,
} from './creation-source-cut.schema'
import { creationSubjectGenerations } from './creation-subject-generation.schema'
import { storageOriginKeyColumn } from './storage-origin-key.schema'
import { subjectDomainOrigins, subjectDomainReviewReceipts } from './subject-domain-origin.schema'

export {
  creationHistoryImportRows,
  creationHistoryPrecopies,
  creationSourceDeactivations,
  creationSourceUnfreezes,
} from './creation-history-import.schema'
export {
  creationSourceCutItems,
  creationSourceCutOperations,
  creationSourceCutSkips,
  creationSourceCuts,
  creationSourceImportObjects,
} from './creation-source-cut.schema'

import { canonicalLearnerProfiles } from './canonical-learner-profile.schema'
import { learningMoldaObjects } from './canonical-molda-objects.schema'
import { learningSonoraObjects } from './canonical-sonora-objects.schema'
import {
  learningLessonCreationObjects,
  lessonCreationIntents,
} from './lesson-creation-intent.schema'
import * as pensaSubjectTables from './pensa-subject-schema'

export { canonicalLearnerProfiles } from './canonical-learner-profile.schema'
export { creationSubjectGenerations } from './creation-subject-generation.schema'
export * from './pensa-subject-schema'

import type { AccessAction, AccessDecision, ResourceRef } from '@sistemazero/core/access-rights'
import { AGE_BANDS, type AgeBand } from '@sistemazero/core/age-bands'
import type { StudioAiFundingSource } from '@sistemazero/core/ai-credits'
import {
  LEARNING_AREA_AUDIENCES,
  type LearningAreaAudience,
} from '@sistemazero/core/band-authoring'
import type { BandTrackItemKind, BandTrackStatus } from '@sistemazero/core/band-tracks'
import type { CourseLearner } from '@sistemazero/core/course/learner'
import type { CourseModality } from '@sistemazero/core/course/modality'
import type { ModuleAnimation } from '@sistemazero/core/course/module-animation'
import type {
  CoursePublicationOperation,
  CoursePublicationPreview,
  CoursePublicationStatus,
} from '@sistemazero/core/course/publication'
import {
  EXPORTACAO_FERRAMENTAS,
  EXPORTACAO_FORMATOS,
  type ExportacaoFerramenta,
  type ExportacaoFormato,
} from '@sistemazero/core/creations/exportacoes'
import type {
  PintaCausalAttestation,
  PintaCausalAuthoredFingerprint,
  PintaCausalBackfillBinding,
  PintaCausalBinding,
  PintaCausalIntent,
  PintaCausalManifest,
  PintaCausalReservePage,
  PintaCausalResult,
} from '@sistemazero/core/creations/pinta-causal'
import type {
  PintaPaletteCommitProof,
  PintaPaletteTicket,
} from '@sistemazero/core/creations/pinta-palette-writer'
import type {
  CreationStoragePartRef,
  StudioSealedReceipt,
} from '@sistemazero/core/creations/studio-sealed-storage'
import type { StudioSealedTicket } from '@sistemazero/core/creations/studio-sealed-writer'
import {
  CREATOR_CAPABILITIES as TOOL_CAPABILITIES,
  type CreatorCapability as ToolCapability,
} from '@sistemazero/core/creator-tools'
import type { HelpTutorialDocument } from '@sistemazero/core/help'
import { INSTITUTION_GRADES, type InstitutionGrade } from '@sistemazero/core/institutions'
import type {
  AdultCreatorCapability,
  AdultJourneyPolicy,
  CreatorCapability,
  CreatorJourneyCurriculum,
  CreatorMasteryId,
  CreatorMasteryLevel,
  JourneyCourseTier,
  JourneyLevelSlug,
  KidsCreatorCapability,
  KidsJourneyPolicy,
  MasteryReviewInput,
} from '@sistemazero/core/journey'
import type {
  LearningAnswers,
  LearningAttemptView,
  LearningBlockProgress,
  LearningResult,
  LessonDraftDocument,
  LessonSection,
  ProjectObjectiveResult,
} from '@sistemazero/core/learning'
import {
  LESSON_INVESTIGATION_LABELS,
  LESSON_INVESTIGATION_STATES,
  LESSON_INVESTIGATION_TEXT_MAX,
  type LessonInvestigationLabel,
  type LessonInvestigationState,
} from '@sistemazero/core/learning/lesson-learner-investigations'
import {
  LESSON_LEARNER_DRAWING_HEIGHT,
  LESSON_LEARNER_DRAWING_KINDS,
  LESSON_LEARNER_DRAWING_MAX_BYTES,
  LESSON_LEARNER_DRAWING_WIDTH,
  LESSON_LEARNER_NOTE_KINDS,
  LESSON_LEARNER_NOTE_MAX,
  type LessonLearnerDrawingKind,
  type LessonLearnerNoteKind,
} from '@sistemazero/core/learning/lesson-learner-notes'
import type { LearningSubject } from '@sistemazero/core/learning-identity'
import {
  LESSON_SET_MAX_LESSONS,
  LESSON_SET_MEETINGS_MAX,
  LESSON_SET_STATUSES,
  LESSON_SET_TITLE_MIN,
  type LessonSetStatus,
} from '@sistemazero/core/lesson-sets'
import type {
  LiveAssistanceRecord,
  LiveAssistanceView,
  LiveCohort,
  LiveEnrollment,
  LiveOccurrence,
  LiveProgram,
  LiveSession,
} from '@sistemazero/core/live'
import type { MoradaHouse } from '@sistemazero/core/morada'
import {
  PEDIDO_MURAL_ABERTOS,
  PEDIDO_MURAL_CAPA_MAX,
  PEDIDO_MURAL_DESCRICAO_MAX,
  PEDIDO_MURAL_ESTADOS,
  PEDIDO_MURAL_RECADO_MAX,
  PEDIDO_MURAL_TITULO_MAX,
  type PedidoMuralEstado,
} from '@sistemazero/core/mural/pedidos'
import type { Palette } from '@sistemazero/core/palette'
import { PINTA_PAPER_SIZES, type PintaPaperSize } from '@sistemazero/core/parent-controls'
import {
  GUARDIAN_CREATION_DROP_FILE_NAME_MAX,
  GUARDIAN_CREATION_DROP_MAX_BYTES,
  GUARDIAN_CREATION_TOOLS,
  type GuardianCreationTool,
} from '@sistemazero/core/parent-controls/guardian-creations'
import {
  STUDIO_GAME_MARK_KINDS,
  STUDIO_GAME_MARK_NAME_MAX,
  STUDIO_GAME_MARK_RESOLUTIONS,
  STUDIO_GAME_MARK_TOOLS,
  type StudioGameMarkKind,
  type StudioGameMarkResolution,
  type StudioGameMarkTool,
} from '@sistemazero/core/parent-controls/guardian-studio-games'
import type { PensaOperationStep, PensaOperationView } from '@sistemazero/core/pensa'
import type { ScholarshipRenewal, ScholarshipScope } from '@sistemazero/core/scholarships'
import { SOCIOEMOTIONAL_SKILLS, type SocioemotionalSkill } from '@sistemazero/core/socioemotional'
import type {
  StudioProAssistanceJournal,
  StudioProBuilderCost,
  StudioProBuilderPhase,
  StudioProBuilderResult,
  StudioProRevision,
} from '@sistemazero/core/studio'
import type { HelpOrigin } from '@sistemazero/core/support-routing'
import type {
  MimeDaPublicacao,
  PerfilDePublicacao,
} from '@sistemazero/molda-cenarios-core/publicacao'
import type {
  ComandoDeCenario,
  DocumentoDeCenario,
  FragmentoBasico,
  MetadadosDeTerreno,
} from '@sistemazero/molda-cenarios-core/v2'
import { isNotNull, isNull, type SQL, sql } from 'drizzle-orm'
import {
  type AnyPgColumn,
  bigint,
  boolean,
  check,
  customType,
  date,
  doublePrecision,
  foreignKey,
  index,
  integer,
  jsonb,
  pgSchema,
  primaryKey,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'
import type { ActivityInteractionPayload } from '../../../domain/activity-attempts/interactive-response'
import type { AvatarConfig } from '../../../domain/avatar/avatar-config'
import type { CourseAudience } from '../../../domain/course/course'
import type { CourseDestination, CourseOrigin } from '../../../domain/course/course-distribution'
import type { LessonBlockContent } from '../../../domain/course/lesson-block'
import type { QuizAnswers } from '../../../domain/course/quiz'
import type {
  PublicationTaskSeed,
  StoredPublicationSnapshot,
} from '../../../domain/course-publication/jobs'
import type { EntitlementSnapshot } from '../../../domain/entitlement/entitlement-snapshot'
import type { LiveRecordingSegmentTime } from '../../../domain/live/recording-chapters'
import type { CourseFeedbackAnswers } from '../../../domain/rating/course-rating'
import type { RoomState } from '../../../domain/room/room-catalog'

// Compartilha o MESMO Postgres do payments/auth/catalog/funnel, mas é dono do
// schema `members` (isolamento por `pgSchema`). Todo o DDL gerado fica em `members.*`.
// Sem FK cross-schema: `user_id`/`product_id`/`offer_id`/`subscription_id` são
// snapshots de outros serviços (auth/catalog/payments).
export const members = pgSchema('members')

/** Only a registry-backed institutional origin permits an absent creator. */
export function institutionalSubjectConstraints(
  name: string,
  t: {
    subjectId: AnyPgColumn
    creatorAccountSnapshotId: AnyPgColumn
    institutionProfileId: AnyPgColumn
    institutionOriginSha256: AnyPgColumn
  },
  learner: SQL,
) {
  return [
    foreignKey({
      name: `${name}_institution_origin_fk`,
      columns: [t.institutionProfileId, t.institutionOriginSha256],
      foreignColumns: [
        canonicalLearnerProfiles.profileId,
        canonicalLearnerProfiles.institutionOriginSha256,
      ],
    }).onDelete('restrict'),
    check(
      `${name}_institution_origin_ck`,
      sql`(
      (${t.creatorAccountSnapshotId} is not null and ${t.institutionProfileId} is null and ${t.institutionOriginSha256} is null)
      or (${learner} and ${t.creatorAccountSnapshotId} is null and
        ${t.institutionProfileId}=${t.subjectId} and ${t.institutionOriginSha256} is not null)
    ) is true`,
    ),
  ]
}

/** Profile and adult account IDs may coincide; their settings must remain independent. */
export const pensaBoards = members.table(
  'pensa_boards',
  {
    id: uuid('id').primaryKey(),
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    subjectId: uuid('subject_id').notNull(),
    subjectGeneration: text('subject_generation').notNull(),
    title: varchar('title', { length: 120 }).notNull(),
    revision: integer('revision').notNull(),
    requestId: uuid('request_id').notNull(),
    document: jsonb('document')
      .$type<import('@sistemazero/core/pensa').PensaBoardDocument>()
      .notNull(),
    /**
     * Marco C (C3b): a miniatura desenhada do quadro (`pensaBoardThumb`: os blocos e as ligações,
     * sem texto nem imagem), gerada ao salvar para as listas. Nula no quadro salvo antes dela.
     */
    thumb: text('thumb'),
    /**
     * Pensa Faísca (15/12/2026): o resumo do quadro de cinco lugares (`pensaFaiscaSummary`: os
     * lugares preenchidos e os ids da figura pronta do Quem e do cenário do Onde, nunca texto),
     * gerado ao salvar para a capa e os selos da galeria. Nulo fora da Faísca e no quadro salvo
     * antes dela.
     */
    faisca: jsonb('faisca').$type<import('@sistemazero/core/pensa').PensaFaiscaSummary>(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  (t) => [
    index('pensa_boards_subject_idx').on(t.subjectKind, t.subjectId, t.subjectGeneration),
    check(
      'pensa_boards_subject_ck',
      sql`${t.subjectKind} in ('adult_account','learner_profile') and ${t.revision} > 0`,
    ),
  ],
)
export const pensaBoardVersions = members.table(
  'pensa_board_versions',
  {
    boardId: uuid('board_id')
      .notNull()
      .references(() => pensaBoards.id, { onDelete: 'cascade' }),
    revision: integer('revision').notNull(),
    baseRevision: integer('base_revision').notNull(),
    requestId: uuid('request_id').notNull(),
    document: jsonb('document')
      .$type<import('@sistemazero/core/pensa').PensaBoardDocument>()
      .notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.boardId, t.revision] }),
    unique('pensa_board_versions_request_uq').on(t.boardId, t.requestId),
    check('pensa_board_versions_revision_ck', sql`${t.revision} > 0 and ${t.baseRevision} >= 0`),
  ],
)

/**
 * O último resultado dos casos de teste de cada projeto do Estúdio (proposta visual do Arquiteto,
 * 11/12/2026): o "Para retomar" do Início e o resumo no envio. Uma linha por dono e projeto, trocada
 * a cada rodada. Fora do documento do projeto: rodar testes não muda o projeto.
 */
export const studioStudentTestRuns = members.table(
  'studio_student_test_runs',
  {
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    subjectId: uuid('subject_id').notNull(),
    projectId: varchar('project_id', { length: 80 }).notNull(),
    projectName: varchar('project_name', { length: 120 }).notNull(),
    total: integer('total').notNull(),
    passed: integer('passed').notNull(),
    firstFailed: varchar('first_failed', { length: 60 }),
    ranAt: timestamp('ran_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.subjectKind, t.subjectId, t.projectId] }),
    index('studio_student_test_runs_recent_idx').on(t.subjectKind, t.subjectId, t.ranAt),
    check(
      'studio_student_test_runs_ck',
      sql`${t.subjectKind} in ('adult_account','learner_profile') and ${t.total} between 1 and 20 and ${t.passed} between 0 and ${t.total}`,
    ),
  ],
)

export const learningPreferences = members.table(
  'learning_preferences',
  {
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    subjectId: uuid('subject_id').notNull(),
    palette: varchar('palette', { length: 32 }).$type<Palette>(),
    // JSON bruto conserva chaves de versões futuras; o Core projeta a leitura conhecida.
    creatorToolPreferences: jsonb('creator_tool_preferences')
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{"version":1,"tools":{}}'::jsonb`),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.subjectKind, t.subjectId] }),
    check(
      'learning_preferences_subject_ck',
      sql`${t.subjectKind} in ('adult_account','learner_profile')`,
    ),
    check(
      'learning_preferences_palette_ck',
      sql`${t.palette} is null or ${t.palette} ~ '^[a-z0-9-]{1,32}$'`,
    ),
  ],
)

/** Old runtime table. No copying adapter: retire only after old writers leave every environment. */
export const profilePreferences = members.table(
  'profile_preferences',
  {
    userId: uuid('user_id').primaryKey(),
    accountId: uuid('account_id').notNull(),
    /**
     * `null` = nunca escolheu; quem renderiza pinta a cor da casa. ⚠️ O CHECK é de FORMA, não de
     * vocabulário: um `in ('a','b',…)` pediria uma migration por cor nova, e apertar um CHECK
     * VALIDA as linhas existentes — com todas as migrações pendentes numa transação só, uma
     * linha fora da lista derruba o lote inteiro (lição da `0063`). A régua de quais cores
     * existem mora em `@sistemazero/core/palette`, e a leitura é tolerante.
     */
    palette: varchar('palette', { length: 32 }).$type<Palette>(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    index('profile_preferences_account_idx').on(table.accountId),
    check(
      'profile_preferences_palette_shape_check',
      sql`${table.palette} is null or ${table.palette} ~ '^[a-z0-9-]{1,32}$'`,
    ),
  ],
)

/**
 * Chaves dos pais por criança (aba Limites da área dos pais; frente Famílias e Escolas, lote 2).
 * Sem linha = `DEFAULT_PARENT_CONTROLS` do core (tudo ligado, sem limite), que é a plataforma de
 * antes das chaves. Só a conta dona do perfil grava; a criança nunca escreve aqui.
 */
export const parentControls = members.table(
  'parent_controls',
  {
    userId: uuid('user_id').primaryKey(),
    /** Histórico legado: não autoriza guarda, não é pagador e não participa da purga por ator. */
    accountId: uuid('account_id'),
    aiChat: boolean('ai_chat').notNull().default(true),
    streak: boolean('streak').notNull().default(true),
    clube: boolean('clube').notNull().default(true),
    /** `null` = o padrão da faixa etária (trilhas por faixa, G1: desligado na Faísca). */
    ranking: boolean('ranking'),
    dailyLimitMinutes: integer('daily_limit_minutes'),
    limitWarning: boolean('limit_warning').notNull().default(true),
    /**
     * E6 (Sistema Zero Escola), "Feita antes": a escola vê as aulas da Jornada feitas antes da
     * atividade. Desligada por padrão; só a família liga.
     */
    shareJourneyCompletionsWithSchool: boolean('share_journey_completions_with_school')
      .notNull()
      .default(false),
    // Oficinas ao vivo (05/12/2026): microfone e chat da criança, conferidos no servidor da sala.
    liveVoice: boolean('live_voice').notNull().default(true),
    liveChat: boolean('live_chat').notNull().default(true),
    /** Trilhas por faixa (U2): falas gravadas nos projetos (Cena Viva), desligada por padrão. */
    recordedVoices: boolean('recorded_voices').notNull().default(false),
    /** Multiplayer (Etapa 5.2): entrar em salas de outras pessoas. Desligada por padrão. */
    multiplayerParticipate: boolean('multiplayer_participate').notNull().default(false),
    /** Multiplayer (Etapa 5.2): abrir salas com os próprios jogos. Desligada por padrão. */
    multiplayerHost: boolean('multiplayer_host').notNull().default(false),
    /**
     * Criações na área do responsável (16/12/2026): o tamanho da folha nova do Pinta da criança
     * (`pequena|media|grande`, `PINTA_PAPER_SIZES` do core). A média é a folha de sempre.
     */
    pintaPaperSize: text('pinta_paper_size').$type<PintaPaperSize>().notNull().default('media'),
    /** Quem gravou por último: a conta do responsável (ou quem fez o suporte). */
    updatedBy: uuid('updated_by').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    index('parent_controls_account_idx').on(table.accountId),
    check(
      'parent_controls_daily_limit_check',
      sql`${table.dailyLimitMinutes} is null or (${table.dailyLimitMinutes} between 15 and 720 and ${table.dailyLimitMinutes} % 15 = 0)`,
    ),
    check(
      'parent_controls_pinta_paper_size_check',
      sql`${table.pintaPaperSize} in (${sqlList(PINTA_PAPER_SIZES)})`,
    ),
  ],
)

/**
 * Tempo de uso da área da criança (Famílias e Escolas, lote 4; tela B12): segundos por PERFIL e
 * dia civil de São Paulo. Quem soma é o batimento do navegador (`@sistemazero/core/usage-time`).
 */
export const usageTimeDays = members.table(
  'usage_time_days',
  {
    userId: uuid('user_id').notNull(),
    accountId: uuid('account_id').notNull(),
    day: date('day', { mode: 'string' }).notNull(),
    seconds: integer('seconds').notNull().default(0),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.day] }),
    index('usage_time_days_account_idx').on(table.accountId),
    check('usage_time_days_seconds_check', sql`${table.seconds} between 0 and 86400`),
  ],
)

/**
 * O relógio de cada perfil: a hora do último batimento de QUALQUER aba (`null` = parado). Um só
 * por perfil é o que impede duas abas de contarem em dobro; a linha também serve de trava.
 */
export const usageTimeClocks = members.table(
  'usage_time_clocks',
  {
    userId: uuid('user_id').primaryKey(),
    accountId: uuid('account_id').notNull(),
    lastBeatAt: timestamp('last_beat_at', { withTimezone: true }),
    /** A aba que bateu por último: só a pausa DELA para o relógio (outra aba pode estar em uso). */
    lastTabId: varchar('last_tab_id', { length: 64 }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (table) => [index('usage_time_clocks_account_idx').on(table.accountId)],
)

const xid8 = customType<{ data: string; driverData: string }>({
  dataType: () => 'xid8',
})

export const courseStatusEnum = members.enum('course_status', ['draft', 'published', 'archived'])
// Audiência do curso: segmenta a VITRINE entre as plataformas (adulto = community,
// kids = community-kids). É coluna (não metadata) porque participa da AUTORIZAÇÃO:
// a chave-mestra `all_courses` cobre só cursos `adult` (ver CheckAccessService).
export const courseAudienceEnum = members.enum('course_audience', ['adult', 'kids'])
// Nível pedagógico do curso (dificuldade). Default `iniciante` (backfill dos cursos
// já existentes). Definido pelo professor no admin. O nível do ALUNO que ele alimentava
// (o posto da Jornada) saiu nos lotes FK e FC2.
export const courseLevelEnum = members.enum('course_level', [
  // Degrau de ENTRADA da jornada (14/08, migration `0063`): 1 posição só, o curso que a
  // Faísca faz. Antes o curso-base morava no `iniciante` e a divisão Faísca × Construtor(a)
  // era só apresentação — por isso a Faísca não podia ter curso bônus próprio.
  'primeiros-passos',
  'iniciante',
  'intermediario',
  'avancado',
  // `lenda` = categoria de curso FORA da jornada (bônus da formatura; não é degrau,
  // não conta p/ nível, não trava). Renderizado só na trilha da Lenda no kids.
  'lenda',
])
// Eixo 2D/3D do curso (ortogonal à dificuldade). Par (level, track) = o DEGRAU
// pedagógico ("Iniciante 2D" … "Avançado 3D") que alimenta a jornada de 8 níveis.
// Default `2d` (backfill dos existentes; a usuária re-tagueia os cursos 3D no admin).
export const courseTrackEnum = members.enum('course_track', ['2d', '3d'])
export const courseJourneyRoleEnum = members.enum('course_journey_role', [
  'positioned',
  'reward',
  'extra',
])
export const lessonBlockKindEnum = members.enum('lesson_block_kind', [
  'rich_text',
  'video',
  'image',
  'audio',
  'quiz',
  'embed',
  'ebook',
  'studio',
  'certificate',
  'coming_soon',
  // ⚠️ A ORDEM aqui espelha a FÍSICA do banco, não a lógica: `ALTER TYPE ADD VALUE` anexa ao FIM,
  // e o drizzle compara o array com o que existe. Inserir no meio faria um `db:generate` futuro
  // enxergar um enum divergente e propor recriá-lo — o que levaria junto a coluna que o usa.
  // Bloco do PINTA (migration `0065`) — o ateliê de desenho embarcado na aula.
  'pinta',
  'interactive',
  // Balão de fala do mascote (migration `0082`) — instrução para criança em vez de
  // contexto corrido.
  'dialogue',
  // Materiais complementares (migration `0090`) — a lista de arquivos/imagens/links que a autora
  // põe no ponto que quiser da seção. Substituiu o lugar `support_block_ids`, que saiu.
  'materials',
  'gift',
  'purchase',
  // Bloco do MOLDA (29/11/2026) — modelagem 3D dentro da aula, com entrega ao professor.
  'molda',
  // CONHEÇA A AULA (11/12/2026) — a experiência guiada do ambiente da aula; nunca trava.
  'conheca',
  'pensa',
])
export const accessTypeEnum = members.enum('access_type', [
  'download',
  'course',
  'community',
  'external',
  'none',
  // Chave-mestra ADULTA: 1 matrícula cobre TODOS os cursos `adult` (atuais e futuros).
  'all_courses',
  // Chave-mestra KIDS: idem para os cursos `kids` (cada chave cobre só a sua vitrine).
  'all_kids_courses',
])
export const entitlementStatusEnum = members.enum('entitlement_status', [
  'active',
  'revoked',
  'expired',
  'pending',
])
export const entitlementSourceKindEnum = members.enum('entitlement_source_kind', [
  'payment',
  'subscription',
  'manual',
])

// ── Conteúdo (Course → Module → Lesson → Block/Attachment) ──────────────────
export const courses = members.table(
  'courses',
  {
    id: uuid('id').primaryKey(),
    version: integer('version').notNull().default(0),
    slug: text('slug').notNull(),
    title: text('title').notNull(),
    subtitle: text('subtitle'),
    description: text('description'),
    coverImageUrl: text('cover_image_url'),
    trailBadge: text('trail_badge'),
    // Quem apresenta o curso (16/12/2026, Mesa da família, lote 4): o nome das capas ("com Helena")
    // e a foto do cabeçalho do curso na área da família. Anuláveis, sem default. Régua no core
    // (`course/presenter`); a foto segue a da capa (URL http(s)). Não viajam na sincronização.
    presenterName: varchar('presenter_name', { length: 80 }),
    presenterPhotoUrl: text('presenter_photo_url'),
    status: courseStatusEnum('status').notNull().default('draft'),
    audience: courseAudienceEnum('audience').notNull().default('adult'),
    // Dificuldade do curso (iniciante/intermediário/avançado). Default `iniciante`
    // (backfill dos existentes). Régua de autoria igual a `audience`: o UPDATE sem o
    // campo PRESERVA o valor atual (um PATCH de build antigo não rebaixa o curso).
    level: courseLevelEnum('level').notNull().default('iniciante'),
    // Eixo 2D/3D (par com `level` = degrau pedagógico). Mesma régua de autoria do
    // `audience`/`level`: UPDATE sem o campo PRESERVA o atual.
    track: courseTrackEnum('track').notNull().default('2d'),
    // Posição do curso na etapa da Jornada do Criador. NULL = curso bônus;
    // 1 = curso-base. O domínio e o banco garantem que só Kids ocupa a jornada
    // e aplicam o teto específico de cada etapa.
    careerSlot: smallint('career_slot'),
    journeyRole: courseJourneyRoleEnum('journey_role').notNull().default('reward'),
    // Trava sequencial estilo Duolingo: a próxima aula só libera quando a anterior
    // está concluída. Default `true` = backfill LIGADO p/ os cursos já existentes
    // (decisão da usuária: padrão ligado, com toggle por curso no admin).
    sequentialLock: boolean('sequential_lock').notNull().default(true),
    // Vídeo antes da atividade (03/10/2026): nas seções com vídeo e atividade, a atividade
    // abre depois que o aluno assiste ao vídeo uma vez. Desligado por padrão: a autora liga
    // nos cursos de quem está começando. Guia de interface, sem checagem no servidor.
    courseTools: jsonb('course_tools').$type<ToolConfig>(),
    videoBeforeActivity: boolean('video_before_activity').notNull().default(false),
    // Carga horária do certificado (30/11/2026, migration 0184): horas inteiras, 1 a 200, padrão 1.
    // Mesma régua de autoria do `videoBeforeActivity`: o UPDATE sem o campo PRESERVA o valor atual.
    workloadHours: smallint('workload_hours').notNull().default(1),
    // Modalidade (14/10/2026, migration 0113): GRAVADO (o curso de sempre) ou AO VIVO (só existe
    // em Oficinas; o acesso vem da vaga na turma). Texto + CHECK, não enum do Postgres: valor novo
    // de enum não pode ser usado na mesma transação que o cria. Mesma régua de autoria do
    // `audience`: o UPDATE sem o campo PRESERVA o valor atual.
    modality: text('modality').$type<CourseModality>().notNull().default('recorded'),
    // Para quem (14/11/2026, migration 0150): CRIANÇA (o curso de sempre) ou PAIS (feito pelo
    // responsável na área dos pais, fora da Jornada e da gamificação). Texto + CHECK, como a
    // modalidade; o UPDATE sem o campo PRESERVA o valor atual.
    learner: text('learner').$type<CourseLearner>().notNull().default('child'),
    // Jornada única (J4): distribuição explícita (ver `domain/course/course-distribution.ts`).
    // Curso criado sem destino (versão anterior durante o deploy) recebe o destino do gatilho da
    // 0250, pelo público e pelo tipo de aluno.
    origin: text('origin').$type<CourseOrigin>().notNull().default('app_specific'),
    destination: text('destination').$type<CourseDestination>(),
    metadata: jsonb('metadata').$type<Record<string, unknown>>(),
    // Trilhas por faixa (T5, migration 0292): a faixa do curso (nula = ainda sem faixa: não entra em
    // trilha das crianças), "para todas as idades", a área principal (slug permanente) e o curso de
    // apoio de uma faixa anterior. Gravados só pela rota das marcações (`band-markings`).
    ageBand: text('age_band').$type<AgeBand>(),
    allAges: boolean('all_ages').notNull().default(false),
    primaryAreaSlug: text('primary_area_slug').references(() => learningAreas.slug, {
      onDelete: 'restrict',
    }),
    supportCourseId: uuid('support_course_id').references((): AnyPgColumn => courses.id, {
      onDelete: 'set null',
    }),
    // Primeira ida ao ar (14/12/2026): gravada quando o curso passa a `published` pela primeira
    // vez e nunca mais trocada (republicar não muda). Nula = nunca publicado. É a ordem dos
    // "Últimos lançamentos" do Início Kids. Os antigos receberam o `created_at` no backfill.
    publishedAt: timestamp('published_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('courses_slug_uq').on(t.slug),
    check(
      'courses_age_band_check',
      sql`${t.ageBand} is null or ${t.ageBand} in (${sqlList(AGE_BANDS)})`,
    ),
    check('courses_support_course_check', sql`${t.supportCourseId} is distinct from ${t.id}`),
    index('courses_age_band_idx').on(t.ageBand),
    uniqueIndex('courses_career_slot_uq')
      .on(t.audience, t.level, t.track, t.careerSlot)
      .where(sql`${t.careerSlot} is not null`),
    check(
      // Espelha `assertJourneySlot`: Primeiros Passos existe só em 2D; Lenda nunca ocupa
      // posição; o teto é 1 no degrau de ENTRADA e 8 em todos os demais.
      // ⚠️ Compara `level::text`, não o literal do enum: a `0063` é quem o adiciona.
      // ⚠️ O Iniciante 2D teve teto 7 entre 14/08 e 15/08 (a `0063` apertou, a `0064`
      // alargou de volta a pedido da usuária). Alargar é seguro; apertar exige normalizar
      // antes, porque `ADD CONSTRAINT ... CHECK` valida as linhas existentes.
      'courses_career_slot_check',
      sql`(${t.level}::text <> 'primeiros-passos' or ${t.track}::text = '2d') and (${t.careerSlot} is null or (${t.audience} = 'kids' and ${t.level}::text <> 'lenda' and ${t.careerSlot} between 1 and (case when ${t.level}::text = 'primeiros-passos' then 1 else 8 end)))`,
    ),
    check(
      'courses_journey_role_slot_check',
      sql`(${t.journeyRole} = 'positioned') = (${t.careerSlot} is not null)`,
    ),
    check('courses_modality_check', sql`${t.modality} in ('recorded', 'live')`),
    check('courses_workload_hours_check', sql`${t.workloadHours} between 1 and 200`),
    // Curso ao vivo nunca ocupa posição na Jornada (espelha a validação do `CourseAdminService`).
    check(
      'courses_live_off_journey_check',
      sql`${t.modality} = 'recorded' or ${t.careerSlot} is null`,
    ),
    check('courses_learner_check', sql`${t.learner} in ('child', 'parents')`),
    check(
      'courses_distribution_check',
      // Sem `is not null` o destino nulo tornaria a expressão NULL, e CHECK com NULL passa. O curso
      // da Jornada é o canônico (Kids com criança); a cópia `-adulto` é sempre do público adulto.
      sql`(${t.origin} = 'shared_journey' and ${t.destination} is null and ${t.audience} = 'kids' and ${t.learner} = 'child') or (${t.origin} = 'journey_copy' and ${t.destination} is not null and ${t.destination} = 'familia' and ${t.audience} = 'adult') or (${t.origin} = 'app_specific' and ${t.destination} is not null and ${t.destination} in ('kids', 'familia', 'escola'))`,
    ),
    // Curso para pais: só Kids, só gravado e nunca na Jornada (espelha `assertParentsOffJourney`).
    check(
      'courses_parents_off_journey_check',
      sql`${t.learner} = 'child' or (${t.audience} = 'kids' and ${t.modality} = 'recorded' and ${t.careerSlot} is null)`,
    ),
  ],
)

// ── Trilhas por faixa (T5, migration 0292) ──────────────────────────────────────────────────────

/**
 * As áreas das trilhas (a trilha é área × faixa). O `slug` é permanente: revisões publicadas de
 * atividades o guardam. Área não se apaga, arquiva. As padrão (`DEFAULT_LEARNING_AREAS` do core)
 * entram pela migration 0292.
 */
export const learningAreas = members.table(
  'learning_areas',
  {
    slug: text('slug').primaryKey(),
    name: varchar('name', { length: 60 }).notNull(),
    fromBand: text('from_band').$type<AgeBand>().notNull(),
    toBand: text('to_band').$type<AgeBand>().notNull(),
    audience: text('audience').$type<LearningAreaAudience>().notNull(),
    sortOrder: smallint('sort_order').notNull().default(0),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    updatedBy: uuid('updated_by'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      'learning_areas_slug_check',
      sql`${t.slug} ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(${t.slug}) between 2 and 40`,
    ),
    check('learning_areas_name_check', sql`char_length(btrim(${t.name})) between 2 and 60`),
    check(
      'learning_areas_bands_check',
      sql`${t.fromBand} in (${sqlList(AGE_BANDS)}) and ${t.toBand} in (${sqlList(AGE_BANDS)}) and array_position(array[${sqlList(AGE_BANDS)}]::text[], ${t.fromBand}) <= array_position(array[${sqlList(AGE_BANDS)}]::text[], ${t.toBand})`,
    ),
    check(
      'learning_areas_audience_check',
      sql`${t.audience} in (${sqlList(LEARNING_AREA_AUDIENCES)}) and (${t.audience} = 'learners' or ${t.fromBand} = 'realizador')`,
    ),
    check('learning_areas_sort_check', sql`${t.sortOrder} between 0 and 999`),
  ],
)

/**
 * O que a equipe mudou em cada faixa (as idades são fixas). Nulo = o padrão do core
 * (`AGE_BAND_DEFINITIONS`); a vista junta os dois (`ageBandSettingsView`).
 */
export const ageBandSettings = members.table(
  'age_band_settings',
  {
    band: text('band').$type<AgeBand>().primaryKey(),
    displayName: varchar('display_name', { length: 30 }),
    color: varchar('color', { length: 7 }),
    phrase: varchar('phrase', { length: 200 }),
    suggestedGrades: jsonb('suggested_grades').$type<InstitutionGrade[]>(),
    guideCourseId: uuid('guide_course_id').references(() => courses.id, { onDelete: 'set null' }),
    updatedBy: uuid('updated_by').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('age_band_settings_band_check', sql`${t.band} in (${sqlList(AGE_BANDS)})`),
    check(
      'age_band_settings_color_check',
      sql`${t.color} is null or ${t.color} ~ '^#[0-9a-f]{6}$'`,
    ),
    check(
      'age_band_settings_grades_check',
      sql`${t.suggestedGrades} is null or (jsonb_typeof(${t.suggestedGrades}) = 'array' and ${t.suggestedGrades} <@ to_jsonb(array[${sqlList(INSTITUTION_GRADES)}]::text[]))`,
    ),
  ],
)

/**
 * Trilhas por faixa (T8, migration 0294): as ferramentas que cada faixa libera (Faixas › Recursos das
 * ferramentas). Sem linha, vale o padrão do core (`AGE_BAND_DEFAULT_CAPABILITIES`).
 */
export const ageBandToolPolicy = members.table(
  'age_band_tool_policy',
  {
    band: text('band').$type<AgeBand>().primaryKey(),
    capabilities: jsonb('capabilities').$type<ToolCapability[]>().notNull(),
    updatedBy: uuid('updated_by').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('age_band_tool_policy_band_check', sql`${t.band} in (${sqlList(AGE_BANDS)})`),
    check(
      'age_band_tool_policy_capabilities_check',
      sql`jsonb_typeof(${t.capabilities}) = 'array' and ${t.capabilities} <@ to_jsonb(array[${sqlList(TOOL_CAPABILITIES)}]::text[])`,
    ),
  ],
)

/** Immutable snapshots of accepted editorial tool-policy changes. */
export const ageBandToolPolicyHistory = members.table(
  'age_band_tool_policy_history',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    band: text('band').$type<AgeBand>().notNull(),
    capabilities: jsonb('capabilities').$type<ToolCapability[]>().notNull(),
    updatedBy: uuid('updated_by').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('age_band_tool_policy_history_band_at_idx').on(t.band, t.updatedAt)],
)

/**
 * Trilhas por faixa (T8): o que alguma faixa já liberou para a criança. Nada liberado é retirado: se
 * ela entra numa turma de faixa menor, continua com o que tinha. Apagado com a criança.
 */
export const learnerRetainedCapabilities = members.table(
  'learner_retained_capabilities',
  {
    profileId: uuid('profile_id').notNull(),
    capability: text('capability').$type<ToolCapability>().notNull(),
    /** A faixa que liberou primeiro. */
    band: text('band').$type<AgeBand>().notNull(),
    grantedAt: timestamp('granted_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ name: 'learner_retained_capabilities_pk', columns: [t.profileId, t.capability] }),
    check(
      'learner_retained_capabilities_capability_check',
      sql`${t.capability} in (${sqlList(TOOL_CAPABILITIES)})`,
    ),
    check('learner_retained_capabilities_band_check', sql`${t.band} in (${sqlList(AGE_BANDS)})`),
  ],
)

/**
 * Trilhas por faixa (T8): o que a Jornada do Criador tinha dado a cada criança, congelado na migração
 * `0300_legacy_journey_tools` a partir de `kids_journey_earned`. É a fonte do "nada ganho é
 * retirado" para a Jornada: o `kids_journey_earned` é histórico (lote FC2: nada o reprojeta mais) e
 * não pode liberar ferramenta. Só leitura depois da
 * migração; a remoção da criança apaga as linhas.
 */
export const learnerLegacyJourneyCapabilities = members.table(
  'learner_legacy_journey_capabilities',
  {
    profileId: uuid('profile_id').notNull(),
    capability: text('capability').$type<ToolCapability>().notNull(),
    frozenAt: timestamp('frozen_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({
      name: 'learner_legacy_journey_capabilities_pk',
      columns: [t.profileId, t.capability],
    }),
    check(
      'learner_legacy_journey_capabilities_capability_check',
      sql`${t.capability} in (${sqlList(TOOL_CAPABILITIES)})`,
    ),
  ],
)

/**
 * As habilidades da BNCC do curso todo (as das aulas ficam em `lesson_curriculum_refs` e entram
 * sozinhas). Só o código: o texto vem do catálogo oficial do core (`findBnccSkill`).
 */
export const courseCurriculumRefs = members.table(
  'course_curriculum_refs',
  {
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    code: varchar('code', { length: 16 }).notNull(),
    position: smallint('position').notNull(),
  },
  (t) => [
    primaryKey({ name: 'course_curriculum_refs_pk', columns: [t.courseId, t.code] }),
    uniqueIndex('course_curriculum_refs_position_uq').on(t.courseId, t.position),
    check(
      'course_curriculum_refs_code_check',
      sql`${t.code} ~ '^(EI|EF|EM)[0-9]{2}[A-Z]{2,3}[0-9]{2,3}$'`,
    ),
    check('course_curriculum_refs_position_check', sql`${t.position} between 0 and 19`),
  ],
)

/** As competências socioemocionais que o curso pede de verdade (prática, nunca nota). */
export const courseSocioSkills = members.table(
  'course_socio_skills',
  {
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    skill: text('skill').$type<SocioemotionalSkill>().notNull(),
  },
  (t) => [
    primaryKey({ name: 'course_socio_skills_pk', columns: [t.courseId, t.skill] }),
    check(
      'course_socio_skills_skill_check',
      sql`${t.skill} in (${sqlList(SOCIOEMOTIONAL_SKILLS)})`,
    ),
  ],
)

/** Private release payloads. Only the explicit sanitized view is returned to Admin. */
export const coursePublicationJobs = members.table(
  'course_publication_jobs',
  {
    id: uuid('id').primaryKey(),
    requestKey: uuid('request_key').notNull(),
    actorId: uuid('actor_id').notNull(),
    operation: text('operation').$type<CoursePublicationOperation>().notNull(),
    status: text('status').$type<CoursePublicationStatus>().notNull().default('preview'),
    version: integer('version').notNull().default(0),
    snapshot: jsonb('snapshot').$type<StoredPublicationSnapshot>().notNull(),
    snapshotHash: varchar('snapshot_hash', { length: 64 }).notNull(),
    sourceHash: varchar('source_hash', { length: 64 }),
    planHash: varchar('plan_hash', { length: 64 }).notNull(),
    preview: jsonb('preview').$type<CoursePublicationPreview>().notNull(),
    leaseToken: uuid('lease_token'),
    leaseUntil: timestamp('lease_until', { withTimezone: true }),
    availableAt: timestamp('available_at', { withTimezone: true }).notNull().defaultNow(),
    deadlineAt: timestamp('deadline_at', { withTimezone: true }),
    error: text('error'),
    result: jsonb('result').$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('course_publication_request_uq').on(table.actorId, table.requestKey),
    index('course_publication_queue_idx').on(
      table.status,
      table.availableAt,
      table.leaseUntil,
      table.createdAt,
    ),
    check(
      'course_publication_promotion_source',
      sql`${table.operation} <> 'promote-kids' or ${table.sourceHash} is not null`,
    ),
    check('course_publication_operation', sql`${table.operation} in ('copy-adult','promote-kids')`),
    check(
      'course_publication_status',
      sql`${table.status} in ('preview','queued','preparing','publishing','completed','failed','cancelled')`,
    ),
    check(
      'course_publication_lease',
      sql`(${table.leaseToken} is null) = (${table.leaseUntil} is null)`,
    ),
    check(
      'course_publication_payload_bound',
      sql`octet_length(${table.snapshot}::text) <= 64000000 and ${table.version} >= 0`,
    ),
  ],
)
export const coursePublicationTasks = members.table(
  'course_publication_tasks',
  {
    id: uuid('id').primaryKey(),
    jobId: uuid('job_id')
      .notNull()
      .references(() => coursePublicationJobs.id, { onDelete: 'cascade' }),
    taskKey: varchar('task_key', { length: 128 }).notNull(),
    kind: text('kind').$type<PublicationTaskSeed['kind']>().notNull(),
    input: jsonb('input').$type<Record<string, unknown>>().notNull(),
    status: text('status').$type<'pending' | 'completed' | 'failed'>().notNull().default('pending'),
    result: jsonb('result').$type<Record<string, unknown>>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex('course_publication_task_uq').on(table.jobId, table.taskKey),
    index('course_publication_task_queue_idx').on(table.jobId, table.status, table.createdAt),
    check(
      'course_publication_task_kind',
      sql`${table.kind} in ('media-plan','voice','video','knowledge','r2-copy','vimeo-copy')`,
    ),
    check(
      'course_publication_task_status',
      sql`${table.status} in ('pending','completed','failed')`,
    ),
    check(
      'course_publication_task_payload_bound',
      sql`octet_length(${table.input}::text) <= 2000000 and (${table.result} is null or octet_length(${table.result}::text) <= 2000000)`,
    ),
  ],
)

export const modules = members.table(
  'modules',
  {
    id: uuid('id').primaryKey(),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    summary: text('summary'),
    animation: jsonb('animation').$type<ModuleAnimation>(),
    sortOrder: integer('sort_order').notNull().default(0),
    /** Retired curriculum remains available to historical records, outside the active outline. */
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [uniqueIndex('modules_course_sort_order_uq').on(t.courseId, t.sortOrder)],
)

export const lessons = members.table(
  'lessons',
  {
    id: uuid('id').primaryKey(),
    moduleId: uuid('module_id')
      .notNull()
      .references(() => modules.id, { onDelete: 'cascade' }),
    // Denormalizado p/ agregação de progresso (FK ao curso, mesmo schema).
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    slug: text('slug').notNull(),
    title: text('title').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
    estimatedMinutes: integer('estimated_minutes'),
    // Default true = backfill das aulas já em produção (continuam visíveis).
    // A API admin sempre manda o valor explícito (aula NOVA nasce rascunho).
    isPublished: boolean('is_published').notNull().default(true),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('lessons_course_slug_uq').on(t.courseId, t.slug),
    uniqueIndex('lessons_module_sort_order_uq').on(t.moduleId, t.sortOrder),
  ],
)

export const lessonBlocks = members.table(
  'lesson_blocks',
  {
    id: uuid('id').primaryKey(),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    kind: lessonBlockKindEnum('kind').notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
    // União discriminada por `kind` (ver domain/course/lesson-block.ts).
    content: jsonb('content').$type<LessonBlockContent>().notNull(),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    // Token opaco da revisão do conteúdo. Muda somente em create/update do bloco;
    // ordenação não invalida extrações do Zappy.
    contentRevision: varchar('content_revision', { length: 32 })
      .notNull()
      .default(sql`md5(random()::text || clock_timestamp()::text)`),
  },
  (t) => [
    uniqueIndex('lesson_blocks_lesson_sort_order_uq')
      .on(t.lessonId, t.sortOrder)
      .where(isNull(t.archivedAt)),
  ],
)

/** Student/content reads use the active view; teacher history keeps the underlying rows. */
export const activeLessonBlocks = members
  .view('active_lesson_blocks')
  .as((qb) => qb.select().from(lessonBlocks).where(isNull(lessonBlocks.archivedAt)))

export const lessonDrafts = members.table('lesson_drafts', {
  lessonId: uuid('lesson_id')
    .primaryKey()
    .references(() => lessons.id, { onDelete: 'cascade' }),
  revision: uuid('revision').notNull(),
  publishedRevision: text('published_revision').notNull(),
  document: jsonb('document').$type<LessonDraftDocument>().notNull(),
  /**
   * O rascunho de ANTES da última restauração, para o "Desfazer" do painel.
   *
   * Vale só até a próxima alteração: todo write que não seja restauração limpa as duas colunas
   * (ver `lesson-draft.repository.ts`). Desfazer horas depois devolveria um documento velho por
   * cima de trabalho novo, que é o acidente que a restauração existe para consertar.
   */
  previousDocument: jsonb('previous_document').$type<LessonDraftDocument>(),
  updatedBy: uuid('updated_by'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const lessonDraftOperations = members.table(
  'lesson_draft_operations',
  {
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    operationId: uuid('operation_id').notNull(),
    authorId: uuid('author_id').notNull(),
    fingerprint: text('fingerprint').notNull(),
    revision: uuid('revision').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.lessonId, t.operationId] })],
)

/** The complete section layout is replaced atomically with optimistic concurrency. */
export const lessonStructures = members.table('lesson_structures', {
  lessonId: uuid('lesson_id')
    .primaryKey()
    .references(() => lessons.id, { onDelete: 'cascade' }),
  revision: uuid('revision').notNull(),
  sections: jsonb('sections').$type<LessonSection[]>().notNull(),
})

export const lessonNavigation = members.table(
  'lesson_navigation',
  {
    userId: uuid('user_id').notNull(),
    // Jornada única (J2): dono do fato. Obrigatório desde o contrato (J2b-2); o gatilho da 0243 ainda dá o
    // tipo às gravações que chegam sem ele (versão anterior durante o deploy).
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    accountId: uuid('account_id'),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    sectionId: uuid('section_id').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      'lesson_navigation_adult_creator_ck',
      sql`${t.subjectKind}<>'adult_account' or ${t.accountId} is not null`,
    ),
    check(
      'lesson_navigation_subject_kind_check',
      sql`${t.subjectKind} in ('learner_profile', 'adult_account')`,
    ),
    // Jornada única (J2b-2): a chave tem o tipo do sujeito (adulto e perfil com o mesmo UUID
    // convivem na mesma aula); o usuário vem na frente para as leituras por usuário.
    primaryKey({
      name: 'lesson_navigation_subject_pk',
      columns: [t.userId, t.subjectKind, t.lessonId],
    }),
    index('lesson_navigation_account_idx').on(t.accountId),
  ],
)

// ── Referências da BNCC de cada aula (Sistema Zero Escola, lote E6) ─────────
/**
 * As habilidades da BNCC que uma aula trabalha (o código oficial e o texto), cadastradas pela
 * equipe no editor de curso do Admin. Servem os relatórios da escola (G12) e o mapa do currículo do
 * professor (P4). Sem dado de criança: a exclusão de conta não muda. A régua do código e dos tetos
 * mora no core (`@sistemazero/core/learning/curriculum-refs`) e é repetida aqui em CHECK.
 */
export const lessonCurriculumRefs = members.table(
  'lesson_curriculum_refs',
  {
    id: uuid('id').primaryKey(),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    /** O código da habilidade (ex.: `EF05MA01`, `EM13MAT101`, `EI03ET01`). */
    code: varchar('code', { length: 16 }).notNull(),
    /** O texto da habilidade, como a equipe cadastrou. */
    text: varchar('text', { length: 600 }).notNull(),
    /** A ordem na aula (0 em diante). */
    position: smallint('position').notNull(),
    updatedBy: uuid('updated_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('lesson_curriculum_refs_lesson_code_uq').on(t.lessonId, t.code),
    uniqueIndex('lesson_curriculum_refs_lesson_position_uq').on(t.lessonId, t.position),
    check(
      'lesson_curriculum_refs_code_check',
      sql`${t.code} ~ '^(EI|EF|EM)[0-9]{2}[A-Z]{2,3}[0-9]{2,3}$'`,
    ),
    check(
      'lesson_curriculum_refs_text_check',
      sql`char_length(btrim(${t.text})) between 3 and 600`,
    ),
    check('lesson_curriculum_refs_position_check', sql`${t.position} between 0 and 19`),
  ],
)

// ── Conjuntos de aulas (Famílias e Escolas, lote 18) ────────────────────────
// Contrato: `docs/familias-e-escolas/contratos/lote-18-tarefas.md`, seções 2 e 7.1. O conjunto
// é montado pela equipe no Admin, de UM curso Kids gravado para crianças (a regra "as aulas são do
// curso do conjunto" mora no serviço: o banco não tem FK composta, que pediria índice novo em
// `lessons`). Sem dado de criança: a exclusão de conta não muda. ⚠️ Não confundir com
// `cenario_conjuntos` (Molda Cenários).
/** A lista de um CHECK a partir do vocabulário do core (valores literais, sem aspas). */
function sqlList(values: readonly string[]) {
  return sql.raw(values.map((value) => `'${value}'`).join(', '))
}

export const lessonSets = members.table(
  'lesson_sets',
  {
    id: uuid('id').primaryKey(),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 120 }).notNull(),
    description: varchar('description', { length: 300 }),
    meetings: smallint('meetings'),
    // Vocabulário do core (`LESSON_SET_STATUSES`): valor novo exige migration.
    status: text('status').$type<LessonSetStatus>().notNull().default('rascunho'),
    createdBy: uuid('created_by').notNull(),
    updatedBy: uuid('updated_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('lesson_sets_course_idx').on(t.courseId),
    index('lesson_sets_status_idx').on(t.status),
    check('lesson_sets_status_check', sql`${t.status} in (${sqlList(LESSON_SET_STATUSES)})`),
    check(
      'lesson_sets_title_check',
      sql`char_length(btrim(${t.title})) >= ${sql.raw(String(LESSON_SET_TITLE_MIN))}`,
    ),
    check(
      'lesson_sets_meetings_check',
      sql`${t.meetings} is null or ${t.meetings} between 1 and ${sql.raw(String(LESSON_SET_MEETINGS_MAX))}`,
    ),
  ],
)

/**
 * As aulas do conjunto, na ordem da equipe. A FK da aula é EM CASCATA: a aula apagada sai do
 * conjunto e nunca barra o apagar, sincronizar ou publicar de hoje (regra adotada 76).
 */
export const lessonSetItems = members.table(
  'lesson_set_items',
  {
    setId: uuid('set_id')
      .notNull()
      .references(() => lessonSets.id, { onDelete: 'cascade' }),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    position: smallint('position').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.setId, t.lessonId] }),
    unique('lesson_set_items_set_position_uq').on(t.setId, t.position),
    check(
      'lesson_set_items_position_check',
      sql`${t.position} between 1 and ${sql.raw(String(LESSON_SET_MAX_LESSONS))}`,
    ),
    index('lesson_set_items_lesson_idx').on(t.lessonId),
  ],
)

/** Immutable namespace of a physical (user_id, lesson_id) key; catalogue edits cannot reassign it. */
export const learningLessonSubjects = members.table(
  'learning_lesson_subjects',
  {
    subjectId: uuid('subject_id').notNull(),
    /** Historical snapshot: evidence/attempts/completions survive catalogue deletion. */
    lessonId: uuid('lesson_id').notNull(),
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id'),
    institutionProfileId: uuid('institution_profile_id').generatedAlwaysAs(
      sql`case when subject_kind='learner_profile' and creator_account_snapshot_id is null then subject_id else null end`,
    ),
    institutionOriginSha256: varchar('institution_origin_sha256', { length: 64 }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    ...institutionalSubjectConstraints(
      'learning_lesson_subjects',
      t,
      sql`${t.subjectKind}='learner_profile'`,
    ),
    primaryKey({ columns: [t.subjectKind, t.subjectId, t.lessonId] }),
    check(
      'learning_lesson_subjects_kind_ck',
      sql`${t.subjectKind} in ('adult_account','learner_profile')`,
    ),
    check(
      'learning_lesson_subjects_adult_provenance_ck',
      sql`${t.subjectKind} <> 'adult_account' or ${t.subjectId} = ${t.creatorAccountSnapshotId}`,
    ),
  ],
)

/** Section milestones are independent of navigation and survive later review. */
export const lessonSectionProgress = members.table(
  'lesson_section_progress',
  {
    userId: uuid('user_id').notNull(),
    // Jornada única (J2): dono do fato. Obrigatório desde o contrato (J2b-2); o gatilho da 0243 ainda dá o
    // tipo às gravações que chegam sem ele (versão anterior durante o deploy).
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    accountId: uuid('account_id'),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    sectionId: uuid('section_id').notNull(),
    revision: varchar('revision', { length: 32 }).notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    projectPassed: boolean('project_passed').notNull().default(false),
    /**
     * O último resultado de cada objetivo da parte (`{id, passed}`), da última verificação NESTA
     * revisão (18/10/2026). É o que faz a lista se lembrar ao reabrir a fase; `null` = nunca
     * verificou. Só a verificação escreve; concluir a parte não mexe.
     */
    objectiveResults: jsonb('objective_results').$type<ProjectObjectiveResult[]>(),
  },
  (t) => [
    check(
      'lesson_section_progress_adult_creator_ck',
      sql`${t.subjectKind}<>'adult_account' or ${t.accountId} is not null`,
    ),
    check(
      'lesson_section_progress_subject_kind_check',
      sql`${t.subjectKind} in ('learner_profile', 'adult_account')`,
    ),
    // Jornada única (J2b-2): a chave tem o tipo do sujeito (adulto e perfil com o mesmo UUID
    // convivem na mesma aula); o usuário vem na frente para as leituras por usuário.
    primaryKey({
      name: 'lesson_section_progress_subject_pk',
      columns: [t.userId, t.subjectKind, t.lessonId, t.sectionId],
    }),
    index('lesson_section_progress_account_idx').on(t.accountId),
  ],
)

export const lessonBlockProgress = members.table(
  'lesson_block_progress',
  {
    userId: uuid('user_id').notNull(),
    // Jornada única (J2): dono do fato. Obrigatório desde o contrato (J2b-2); o gatilho da 0243 ainda dá o
    // tipo às gravações que chegam sem ele (versão anterior durante o deploy).
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    accountId: uuid('account_id'),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    blockId: uuid('block_id')
      .notNull()
      .references(() => lessonBlocks.id, { onDelete: 'cascade' }),
    revision: varchar('revision', { length: 32 }).notNull(),
    positionSeconds: integer('position_seconds'),
    answers: jsonb('answers').$type<LearningAnswers>().notNull().default({}),
    hintsUsed: integer('hints_used').notNull().default(0),
    attemptsCount: integer('attempts_count').notNull().default(0),
    result: jsonb('result').$type<LearningResult>(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      'lesson_block_progress_adult_creator_ck',
      sql`${t.subjectKind}<>'adult_account' or ${t.accountId} is not null`,
    ),
    check(
      'lesson_block_progress_subject_kind_check',
      sql`${t.subjectKind} in ('learner_profile', 'adult_account')`,
    ),
    // Jornada única (J2b-2): a chave tem o tipo do sujeito (adulto e perfil com o mesmo UUID
    // convivem na mesma aula); o usuário vem na frente para as leituras por usuário.
    primaryKey({
      name: 'lesson_block_progress_subject_pk',
      columns: [t.userId, t.subjectKind, t.blockId],
    }),
    index('lesson_block_progress_account_lesson_idx').on(t.accountId, t.lessonId),
  ],
)

/** Historical snapshots survive content revisions; no FK to individual blocks. */
export const learningAttempts = members.table(
  'learning_attempts',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    // Jornada única (J2): dono do fato. Obrigatório desde o contrato (J2b-2); o gatilho da 0243 ainda dá o
    // tipo às gravações que chegam sem ele (versão anterior durante o deploy).
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    accountId: uuid('account_id'),
    lessonId: uuid('lesson_id').notNull(),
    blockId: uuid('block_id').notNull(),
    revision: varchar('revision', { length: 32 }).notNull(),
    answers: jsonb('answers').$type<LearningAnswers>().notNull(),
    hintsUsed: integer('hints_used').notNull(),
    result: jsonb('result').$type<LearningResult>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      'learning_attempts_adult_creator_ck',
      sql`${t.subjectKind}<>'adult_account' or ${t.accountId} is not null`,
    ),
    check(
      'learning_attempts_subject_kind_check',
      sql`${t.subjectKind} in ('learner_profile', 'adult_account')`,
    ),
    index('learning_attempts_owner_lesson_idx').on(t.userId, t.accountId, t.lessonId, t.createdAt),
  ],
)

export const lessonAttachments = members.table(
  'lesson_attachments',
  {
    id: uuid('id').primaryKey(),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    label: text('label').notNull(),
    url: text('url').notNull(),
    fileType: text('file_type'),
    sizeBytes: integer('size_bytes'),
    zappyStudentNotebook: boolean('zappy_student_notebook').notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [uniqueIndex('lesson_attachments_lesson_sort_order_uq').on(t.lessonId, t.sortOrder)],
)

// ── Matrícula / Entitlement (visão materializada de acesso) ─────────────────
export const entitlements = members.table(
  'entitlements',
  {
    id: uuid('id').primaryKey(),
    version: integer('version').notNull().default(0),
    userId: uuid('user_id').notNull(),
    productId: uuid('product_id').notNull(),
    productKind: text('product_kind').notNull(),
    accessType: accessTypeEnum('access_type').notNull(),
    courseRef: text('course_ref'),
    offerId: uuid('offer_id'),
    snapshot: jsonb('snapshot').$type<EntitlementSnapshot>().notNull(),
    status: entitlementStatusEnum('status').notNull().default('active'),
    sourceKind: entitlementSourceKindEnum('source_kind').notNull(),
    sourceId: text('source_id').notNull(),
    subscriptionId: text('subscription_id'),
    grantedAt: timestamp('granted_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    idempotencyKey: text('idempotency_key').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('entitlements_idem_uq').on(t.idempotencyKey),
    uniqueIndex('entitlements_user_product_source_uq').on(
      t.userId,
      t.productId,
      t.sourceKind,
      t.sourceId,
    ),
    index('entitlements_user_idx').on(t.userId),
    index('entitlements_user_courseref_idx').on(t.userId, t.courseRef),
    index('entitlements_subscription_idx').on(t.subscriptionId),
  ],
)

/**
 * MP-47 (29/12/2026): o PRIMEIRO NOME de quem convidou, guardado com a concessão do presente do
 * link de convite (`source_id` `scholarship:<resgate>`, o mesmo das matrículas que ele criou),
 * para o cartão das salas da criança dizer "pelo convite de Pedro". Só o primeiro nome (a régua
 * `inviterFirstNameOf` do Core); `inviter_account_id` é a conta de quem convidou, quando há uma,
 * e nunca sai do Members: serve só para o nome sair quando essa pessoa pede a exclusão da conta.
 * Sai também com a conta que recebeu o presente (`user_id`). Concessões antigas não têm linha.
 */
export const inviteGiftInviters = members.table(
  'invite_gift_inviters',
  {
    sourceId: varchar('source_id', { length: 120 }).primaryKey(),
    userId: uuid('user_id').notNull(),
    firstName: varchar('first_name', { length: 40 }).notNull(),
    inviterAccountId: uuid('inviter_account_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('invite_gift_inviters_user_idx').on(t.userId),
    index('invite_gift_inviters_inviter_idx')
      .on(t.inviterAccountId)
      .where(sql`inviter_account_id is not null`),
    check('invite_gift_inviters_source_ck', sql`${t.sourceId} like 'scholarship:%'`),
    check(
      'invite_gift_inviters_name_ck',
      sql`char_length(${t.firstName}) between 1 and 40 and ${t.firstName} = btrim(${t.firstName})`,
    ),
  ],
)

// ── Progresso (fato leve por aluno) ─────────────────────────────────────────
export const lessonCompletions = members.table(
  'lesson_completions',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    // Jornada única (J2): dono do fato. Obrigatório desde o contrato (J2b-2); o gatilho da 0243 ainda dá o
    // tipo às gravações que chegam sem ele (versão anterior durante o deploy).
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    lessonId: uuid('lesson_id').notNull(),
    courseId: uuid('course_id').notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }).notNull(),
    // Sistema Zero Escola, revisão da E6 (0262): a passada mais nova pela conclusão (a primeira
    // também). `completed_at` continua a primeira (prêmios e certificado não mudam); nulo nas linhas
    // de antes = só a primeira. O "Feita antes" usa a de depois de a escola atribuir a aula.
    lastCompletedAt: timestamp('last_completed_at', { withTimezone: true }),
  },
  (t) => [
    check(
      'lesson_completions_subject_kind_check',
      sql`${t.subjectKind} in ('learner_profile', 'adult_account')`,
    ),
    // Jornada única (J2b-2): a chave tem o tipo do sujeito; o usuário vem na frente.
    uniqueIndex('lesson_completions_user_subject_lesson_uq').on(
      t.userId,
      t.subjectKind,
      t.lessonId,
    ),
    index('lesson_completions_user_course_idx').on(t.userId, t.courseId),
  ],
)

// ── Tentativas de quiz (histórico; score calculado NO SERVIDOR) ─────────────
// Sem UNIQUE: cada submit é uma linha. O estado derivado (última nota, cooldown,
// já aprovou) é agregado por (user_id, block_id) ordenado por created_at.
export const quizAttempts = members.table(
  'quiz_attempts',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    // Jornada única (J2): dono do fato. Obrigatório desde o contrato (J2b-2); o gatilho da 0243 ainda dá o
    // tipo às gravações que chegam sem ele (versão anterior durante o deploy).
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    blockId: uuid('block_id')
      .notNull()
      .references(() => lessonBlocks.id, { onDelete: 'cascade' }),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    /** 0–100, inteiro. */
    score: integer('score').notNull(),
    passed: boolean('passed').notNull(),
    /** questionId → choiceIds marcados (auditoria/correção). */
    answers: jsonb('answers').$type<QuizAnswers>().notNull(),
    /**
     * "Explique em uma frase" (proposta visual do Arquiteto, 11/12/2026): a explicação opcional da
     * escolha, escrita ou falada, até 600 caracteres. Fora da nota.
     */
    explanation: text('explanation'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('quiz_attempts_user_block_idx').on(t.userId, t.blockId, t.createdAt),
    check(
      'quiz_attempts_subject_kind_check',
      sql`${t.subjectKind} in ('learner_profile', 'adult_account')`,
    ),
  ],
)

// ── Posição de reprodução / última aula acessada (1 linha por aluno+aula) ───
// `positionSeconds` = retomar o vídeo de onde parou; `updatedAt` = last-accessed
// do curso (alimenta o "continuar de onde parou" no detalhe do curso).
export const lessonProgress = members.table(
  'lesson_progress',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    // Jornada única (J2): dono do fato. Obrigatório desde o contrato (J2b-2); o gatilho da 0243 ainda dá o
    // tipo às gravações que chegam sem ele (versão anterior durante o deploy).
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    positionSeconds: integer('position_seconds').notNull().default(0),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      'lesson_progress_subject_kind_check',
      sql`${t.subjectKind} in ('learner_profile', 'adult_account')`,
    ),
    // Jornada única (J2b-2): a chave tem o tipo do sujeito; o usuário vem na frente.
    uniqueIndex('lesson_progress_user_subject_lesson_uq').on(t.userId, t.subjectKind, t.lessonId),
    index('lesson_progress_user_course_updated_idx').on(t.userId, t.courseId, t.updatedAt),
  ],
)

// ── Entrega do projeto do Estúdio (1 linha por aluno+bloco, upsert) ─────────
// O aluno faz a atividade no bloco `studio` e ENVIA o projeto (mesmo JSON do
// "Exportar projeto"). A existência da linha destrava a conclusão da aula —
// espelha o gate do quiz. Reenvio = upsert (último vence). Sem nota.
export const studioSubmissions = members.table(
  'studio_submissions',
  {
    id: uuid('id').primaryKey(),
    /** Quem ENTREGOU: o perfil da criança no kids; a própria conta no adulto. */
    userId: uuid('user_id').notNull(),
    // Jornada única (J2): dono do fato. Obrigatório desde o contrato (J2b-2); o gatilho da 0243 ainda dá o
    // tipo às gravações que chegam sem ele (versão anterior durante o deploy).
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    /** Conta RESPONSÁVEL (kids: o pai/responsável; adulto: = user_id). Null em linhas legadas. */
    accountId: uuid('account_id'),
    blockId: uuid('block_id')
      .notNull()
      .references(() => lessonBlocks.id, { onDelete: 'cascade' }),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    /** Snapshot `Project` do Estúdio enviado pelo aluno (importável no Estúdio do professor). */
    project: jsonb('project').$type<unknown>().notNull(),
    submittedAt: timestamp('submitted_at', { withTimezone: true }).notNull(),
    /**
     * Backup da versão SOBRESCRITA pelo último reenvio (upsert é último-vence): o
     * projeto e a data que estavam na linha ANTES do update. Undo de 1 passo,
     * restaurável pelo professor (`restore-previous`) — protege a entrega boa de
     * um reenvio acidental do template (editor semeado errado num navegador novo).
     * `null` = nunca houve reenvio. NÃO entra no `getOne` (payload das rotas
     * quentes de seed/carryover) — só `getPrevious` o carrega.
     */
    previousProject: jsonb('previous_project').$type<unknown>(),
    previousSubmittedAt: timestamp('previous_submitted_at', { withTimezone: true }),
    /**
     * Impressão digital do conteúdo ENVIADO (10/10/2026), a mesma régua do rascunho guardado na
     * conta (`creations.content_fingerprint`). `null` = envio antigo, galeria ou restaurado pelo
     * professor: o "envio em dia" deixa passar.
     */
    contentFingerprint: varchar('content_fingerprint', { length: 70 }),
    // ── Auto-correção (fase 2; null quando o bloco não tem atividade) ──────────
    /** Nota 0–100 da última entrega gradeada. */
    score: integer('score'),
    /** Resultado por checagem (StudioCheckResult[] — server+client). */
    results: jsonb('results').$type<unknown>(),
    /** Quando a correção rodou. */
    checkedAt: timestamp('checked_at', { withTimezone: true }),
    /** STICKY: 1ª vez que atingiu a nota de corte (gate "aprovou uma vez = destrava"). */
    passedAt: timestamp('passed_at', { withTimezone: true }),
    /**
     * Recado OPCIONAL do aluno ao professor, escrito no modal de envio. `null` = sem recado.
     * Capado em 1000 chars no DB (espelha o `maxLength` do DTO) — backstop caso um
     * futuro caminho de escrita não passe pela borda validada.
     */
    message: varchar('message', { length: 1000 }),
    /**
     * O recado acima foi FALADO pela criança e transcrito pelo servidor (14/10/2026). A equipe lê
     * com boa vontade um erro de transcrição. `false` = digitado, sem recado ou app antigo.
     */
    messageSpoken: boolean('message_spoken').notNull().default(false),
    /**
     * Quando o professor disse "já conferi". Comparado com `submitted_at` (>=), a
     * MESMA régua da resposta do professor: um reenvio da criança reabre a
     * pendência sozinho. `null` = nunca conferida.
     */
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    /** Qual staff carimbou (auditoria). */
    reviewedBy: uuid('reviewed_by'),
  },
  (t) => [
    check(
      'studio_submissions_subject_kind_check',
      sql`${t.subjectKind} in ('learner_profile', 'adult_account')`,
    ),
    // Jornada única (J2b-2): a chave tem o tipo do sujeito; o usuário vem na frente.
    uniqueIndex('studio_submissions_user_subject_block_uq').on(t.userId, t.subjectKind, t.blockId),
    index('studio_submissions_block_idx').on(t.blockId, t.submittedAt),
  ],
)

/** Immutable authoring snapshots are shared; a seed with large images is stored once per revision. */
/** Immutable environment per named course chain; null retires ambiguous legacy history. */
export const studioCourseChains = members.table(
  'studio_course_chains',
  {
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    chain: text('chain').notNull(),
    environment:
      jsonb('environment').$type<
        import('../../../domain/studio/chain-environment').StudioChainEnvironment
      >(),
  },
  (t) => [primaryKey({ columns: [t.courseId, t.chain] })],
)

export const studioLessonBaselines = members.table(
  'studio_lesson_baselines',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    blockId: uuid('block_id')
      .notNull()
      .references(() => lessonBlocks.id, { onDelete: 'cascade' }),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    configuration: jsonb('configuration')
      .$type<
        import('../../../domain/studio/lesson-baseline').StudioLessonBaseline['configuration']
      >()
      .notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('studio_lesson_baselines_block_idx').on(t.blockId),
    index('studio_lesson_baselines_course_idx').on(t.courseId),
  ],
)

/** Per actual block and learner, independent of the currently published template or chain name. */
export const studioLessonBindings = members.table(
  'studio_lesson_bindings',
  {
    userId: uuid('user_id').notNull(),
    // Jornada única (J2): dono do fato. Obrigatório desde o contrato (J2b-2); o gatilho da 0243 ainda dá o
    // tipo às gravações que chegam sem ele (versão anterior durante o deploy).
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    accountId: uuid('account_id'),
    blockId: uuid('block_id')
      .notNull()
      .references(() => lessonBlocks.id, { onDelete: 'cascade' }),
    baselineId: varchar('baseline_id', { length: 64 })
      .notNull()
      .references(() => studioLessonBaselines.id, { onDelete: 'cascade' }),
    workspaceId: uuid('workspace_id').references(() => liveWorkspaces.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      'studio_lesson_bindings_adult_creator_ck',
      sql`${t.subjectKind}<>'adult_account' or ${t.accountId} is not null`,
    ),
    check(
      'studio_lesson_bindings_subject_kind_check',
      sql`${t.subjectKind} in ('learner_profile', 'adult_account')`,
    ),
    // Jornada única (J2b-2): a chave tem o tipo do sujeito (adulto e perfil com o mesmo UUID
    // convivem na mesma aula); o usuário vem na frente para as leituras por usuário.
    primaryKey({
      name: 'studio_lesson_bindings_subject_pk',
      columns: [t.userId, t.subjectKind, t.blockId],
    }),
    index('studio_lesson_bindings_account_idx').on(t.accountId),
    index('studio_lesson_bindings_workspace_idx').on(t.workspaceId),
  ],
)

// ── Classificação do curso pelo aluno (1 linha por aluno+curso, upsert) ─────
// `rating_half` = nota×2 (inteiro 2..10 → 1.0..5.0 em passos de 0.5) — evita
// float/numeric-string. Cada passo do fluxo da UI persiste o estado acumulado.
export const courseRatings = members.table(
  'course_ratings',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    // Jornada única (J2): dono do fato. Obrigatório desde o contrato (J2b-2); o gatilho da 0243 ainda dá o
    // tipo às gravações que chegam sem ele (versão anterior durante o deploy).
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    ratingHalf: smallint('rating_half').notNull(),
    comment: text('comment'),
    feedbackAnswers: jsonb('feedback_answers').$type<CourseFeedbackAnswers>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    // Jornada única (J2b-2): a chave tem o tipo do sujeito; o usuário vem na frente.
    uniqueIndex('course_ratings_user_subject_course_uq').on(t.userId, t.subjectKind, t.courseId),
    check(
      'course_ratings_subject_kind_check',
      sql`${t.subjectKind} in ('learner_profile', 'adult_account')`,
    ),
  ],
)

/** Opinião nativa por sujeito. As candidatas V1 permanecem intocadas até classificação factual. */
export const learningCourseRatings = members.table(
  'learning_course_ratings',
  {
    id: uuid('id').notNull(),
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    subjectId: uuid('subject_id').notNull(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id'),
    institutionProfileId: uuid('institution_profile_id').generatedAlwaysAs(
      sql`case when subject_kind='learner_profile' and creator_account_snapshot_id is null then subject_id else null end`,
    ),
    institutionOriginSha256: varchar('institution_origin_sha256', { length: 64 }),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    ratingHalf: smallint('rating_half').notNull(),
    comment: text('comment'),
    feedbackAnswers: jsonb('feedback_answers').$type<CourseFeedbackAnswers>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    ...institutionalSubjectConstraints(
      'learning_course_ratings',
      t,
      sql`${t.subjectKind}='learner_profile'`,
    ),
    primaryKey({ columns: [t.subjectKind, t.subjectId, t.courseId] }),
    uniqueIndex('learning_course_ratings_id_uq').on(t.id),
    check(
      'learning_course_ratings_subject_ck',
      sql`${t.subjectKind} in ('adult_account','learner_profile') and (${t.subjectKind}<>'adult_account' or ${t.subjectId}=${t.creatorAccountSnapshotId})`,
    ),
    check('learning_course_ratings_value_ck', sql`${t.ratingHalf} between 2 and 10`),
    check('learning_course_ratings_time_ck', sql`${t.updatedAt}>=${t.createdAt}`),
    check(
      'learning_course_ratings_comment_ck',
      sql`${t.comment} is null or length(${t.comment})<=5000`,
    ),
  ],
)

// "Minha lista" (proposta Família 1.8, 04/12/2026): marcador privado do sujeito de estudo, no
// mesmo namespace nativo da classificação. Não concede acesso nem matrícula; curso apagado leva a
// linha junto, curso que ficou invisível só sai da leitura.
export const learningSavedCourses = members.table(
  'learning_saved_courses',
  {
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    subjectId: uuid('subject_id').notNull(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id'),
    institutionProfileId: uuid('institution_profile_id').generatedAlwaysAs(
      sql`case when subject_kind='learner_profile' and creator_account_snapshot_id is null then subject_id else null end`,
    ),
    institutionOriginSha256: varchar('institution_origin_sha256', { length: 64 }),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    savedAt: timestamp('saved_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    ...institutionalSubjectConstraints(
      'learning_saved_courses',
      t,
      sql`${t.subjectKind}='learner_profile'`,
    ),
    primaryKey({ columns: [t.subjectKind, t.subjectId, t.courseId] }),
    index('learning_saved_courses_subject_saved_idx').on(
      t.subjectKind,
      t.subjectId,
      t.savedAt.desc(),
      t.courseId,
    ),
    check(
      'learning_saved_courses_subject_ck',
      sql`${t.subjectKind} in ('adult_account','learner_profile') and (${t.subjectKind}<>'adult_account' or ${t.subjectId}=${t.creatorAccountSnapshotId})`,
    ),
  ],
)

/**
 * O próximo passo do adulto num curso (redesenho do Família pelo perfil Realizador, 12/12/2026):
 * a frase curta que a própria conta anota ao parar a aula ou no fim dela, para retomar depois de
 * uma pausa. Só a conta adulta, uma linha por curso; anotar de novo troca a frase. Privada.
 */
export const adultCourseNextSteps = members.table(
  'adult_course_next_steps',
  {
    accountId: uuid('account_id').notNull(),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    lessonId: uuid('lesson_id'),
    text: varchar('text', { length: 280 }).notNull(),
    spoken: boolean('spoken').notNull().default(false),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.accountId, t.courseId] }),
    check('adult_course_next_steps_text_ck', sql`char_length(btrim(${t.text})) between 1 and 280`),
  ],
)

/**
 * A ideia para casa do adulto num curso (Mesa da família, lote 4, 16/12/2026, migration 0335):
 * "Leve uma ideia para casa" da aula, uma por curso (a prancha mostra uma; guardar de novo troca
 * e volta a "por fazer"), com `done_at` para "Marcar como feita". Tabela própria e nova: a
 * `adult_course_next_steps` (o "onde parei") fica como está, sem troca de chave nem índice novo
 * em tabela ativa. Só a conta adulta. Privada.
 */
export const adultCourseTools = members.table(
  'adult_course_tools',
  {
    accountId: uuid('account_id').notNull(),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    state: jsonb('state').$type<ToolState>().notNull(),
    unlocked: jsonb('unlocked').$type<string[]>().notNull().default([]),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.accountId, t.courseId] })],
)

// O histórico fica fora da ficha compartilhada. A exclusão da ficha remove todas as datas.
const crisisOwner = () => ({
  accountId: uuid('account_id').notNull(),
  courseId: uuid('course_id').notNull(),
  childId: uuid('child_id').notNull(),
})
export const adultCrisisProfiles = members.table(
  'adult_crisis_profiles',
  {
    ...crisisOwner(),
    revision: uuid('revision').notNull(),
    person: text('person'),
    settings: jsonb('settings').$type<Omit<Inputs, 'entries'>>().notNull(),
    trial: jsonb('trial').$type<Trial>(),
    routine: jsonb('routine').$type<Routine>(),
    agreement: jsonb('agreement').$type<Agreement>(),
    shareDigest: text('share_digest').unique(),
    sharedAt: timestamp('shared_at', { withTimezone: true }),
    disabledAt: timestamp('disabled_at', { withTimezone: true }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.accountId, t.courseId, t.childId] }),
    foreignKey({
      columns: [t.accountId, t.courseId],
      foreignColumns: [adultCourseTools.accountId, adultCourseTools.courseId],
    }).onDelete('cascade'),
  ],
)
const crisisForeign = (t: {
  accountId: AnyPgColumn
  courseId: AnyPgColumn
  childId: AnyPgColumn
}) =>
  foreignKey({
    columns: [t.accountId, t.courseId, t.childId],
    foreignColumns: [
      adultCrisisProfiles.accountId,
      adultCrisisProfiles.courseId,
      adultCrisisProfiles.childId,
    ],
  }).onDelete('cascade')
export const adultCrisisEntries = members.table(
  'adult_crisis_entries',
  {
    ...crisisOwner(),
    id: uuid('id').notNull(),
    entry: jsonb('entry').$type<Entry>().notNull(),
  },
  (t) => [primaryKey({ columns: [t.accountId, t.courseId, t.childId, t.id] }), crisisForeign(t)],
)
const privateWebp = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => 'bytea' })
export const adultCrisisPhotos = members.table(
  'adult_crisis_photos',
  {
    ...crisisOwner(),
    id: uuid('id').notNull(),
    name: text('name').notNull(),
    webp: privateWebp('webp').notNull(),
  },
  (t) => [primaryKey({ columns: [t.accountId, t.courseId, t.childId, t.id] }), crisisForeign(t)],
)
export const adultCrisisReminders = members.table(
  'adult_crisis_reminders',
  {
    ...crisisOwner(),
    kind: text('kind').$type<'trial' | 'appointment' | 'evening'>().notNull(),
    sendAt: timestamp('send_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.accountId, t.courseId, t.childId, t.kind] }),
    crisisForeign(t),
    index('adult_crisis_due').on(t.sendAt),
  ],
)

export const adultCoursePlans = members.table(
  'adult_course_plans',
  {
    accountId: uuid('account_id').notNull(),
    courseId: uuid('course_id').notNull(),
    childId: uuid('child_id').notNull(),
    revision: uuid('revision').notNull(),
    settings: jsonb('settings').$type<PlanSettings>().notNull(),
    reminderMinute: smallint('reminder_minute'),
    nextReminderAt: timestamp('next_reminder_at', { withTimezone: true }),
    lastSentAt: timestamp('last_sent_at', { withTimezone: true }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.accountId, t.courseId, t.childId] }),
    foreignKey({
      columns: [t.accountId, t.courseId],
      foreignColumns: [adultCourseTools.accountId, adultCourseTools.courseId],
    }).onDelete('cascade'),
    index('adult_course_plan_reminders').on(t.nextReminderAt).where(isNotNull(t.nextReminderAt)),
  ],
)

export const adultPlanDays = members.table(
  'adult_plan_days',
  {
    accountId: uuid('account_id').notNull(),
    courseId: uuid('course_id').notNull(),
    childId: uuid('child_id').notNull(),
    day: date('day').notNull(),
    entry: jsonb('entry').$type<PlanDay>().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.accountId, t.courseId, t.childId, t.day] }),
    foreignKey({
      columns: [t.accountId, t.courseId, t.childId],
      foreignColumns: [
        adultCoursePlans.accountId,
        adultCoursePlans.courseId,
        adultCoursePlans.childId,
      ],
    }).onDelete('cascade'),
  ],
)

export const adultCourseHomeIdeas = members.table(
  'adult_course_home_ideas',
  {
    accountId: uuid('account_id').notNull(),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    lessonId: uuid('lesson_id'),
    text: varchar('text', { length: 280 }).notNull(),
    spoken: boolean('spoken').notNull().default(false),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
    doneAt: timestamp('done_at', { withTimezone: true }),
  },
  (t) => [
    primaryKey({ columns: [t.accountId, t.courseId] }),
    check('adult_course_home_ideas_text_ck', sql`char_length(btrim(${t.text})) between 1 and 280`),
  ],
)

// ── Gamificação (XP/streak/badges — fatia 06/2026, vitrine v1 = kids) ───────
export const xpSourceTypeEnum = members.enum('xp_source_type', [
  'lesson_complete',
  'quiz_passed',
  'unit_complete',
  // MARCOS (amount 0 — não movem XP/streak, só contam p/ badges):
  // curso 100% (course-complete/-2/-3) e quiz com nota 100 (quiz-perfect/-10/-30).
  'course_complete',
  'quiz_perfect',
  // Atividade do Estúdio aprovada (auto-correção, fase 2) — XP, não é marco.
  'studio_passed',
  // MARCO (amount 0): o aluno PUBLICOU o projeto do curso no Mural dos Criadores
  // (sourceId = courseId). Gravado pelo webhook hub→members; combinado com
  // `course_complete` define o curso "qualificado" p/ o nível do aluno.
  'course_showcased',
  // Financial source values remain stable. Native Pensa milestones use the
  // durable execution event ID; final verification grants the project reward.
  'pensa_stage_complete',
  'pensa_cycle_complete',
  // Desafio MENSAL (game jam, 07/2026): publicou no Mural com a tag do mês
  // (sourceId = uuid DETERMINÍSTICO do monthKey — `challengeSourceId`; o UNIQUE
  // do ledger deduplica 1 marco/mês). XP real (amount > 0) — move streak.
  'challenge_entry',
  // Clube dos Criadores (07/2026): tópico/comentário APROVADO pela equipe (sourceId =
  // id do conteúdo → 1 marco por conteúdo; premiar só na aprovação bloqueia farm).
  'clube_thread',
  'clube_comment',
  // Prêmio resgatado de missão. Registra o XP histórico para snapshots do ranking e
  // métricas semanais; o claim atualiza o perfil diretamente e não move o streak.
  'mission_reward',
  // MARCOS de missão (amount 0 — só contam p/ o progresso da missão; o prêmio vem
  // do claim). Idempotentes pelo sourceId natural (anti-farm): bloco (entregar ao
  // professor) / curso (classificar) / item (comprar cosmético) / comentário (Mural).
  'studio_submitted',
  'course_rated',
  'room_item_buy',
  'avatar_part_buy',
  'mural_comment',
  // Estúdio standalone no Mural (retenção pós-cursos, 07/2026): marco por publicação
  // (sourceId = playId), XP diário de publicar (sourceId = uuid determinístico do dia
  // civil SP — 1×/dia), marco de remix (sourceId = playId do jogo ORIGINAL) e marcos
  // de jogadas recebidas (o jogo do autor cruzou 10/100 plays; sourceId = playId).
  'studio_published',
  'studio_publish_day',
  // CRIOU/editou no Estúdio (retenção pós-cursos, 07/2026): XP diário (1×/dia pelo
  // sourceId determinístico do dia civil SP) que move o streak — âncora de quem já
  // terminou os cursos e cria sem publicar. Sem moeda.
  'studio_activity_day',
  'studio_remix',
  'play_milestone_10',
  'play_milestone_100',
  // Cursos AO VIVO (14/10/2026, migration 0113) — MARCOS (amount 0, nada de XP por presença):
  // a criança foi recebida num encontro (sourceId = ocorrência; conquista `live-first-encounter`
  // e missão `live_encounter`) e concluiu todas as aulas de um curso ao vivo (sourceId = curso;
  // conquista `live-course-complete` + troféu). Nenhum dos dois conta para a Jornada.
  'live_encounter',
  'live_course_complete',
  // Objetivo EXTRA da parte cumprido pela primeira vez (18/10/2026): XP puro (5), sem moeda.
  // sourceId = uuid determinístico de aula + parte + objetivo (1 vez por objetivo).
  'objective_extra',
  // Trilhas por faixa (G2, 07/12/2026): atividade da biblioteca concluída (sourceId = atividade;
  // vale como uma aula), trilha completa (sourceId = trilha) e o bônus do item feito como desafio
  // (sourceId = o curso ou a atividade; o XP e as moedas que o item rendeu, de novo).
  'activity_complete',
  'track_complete',
  'challenge_bonus',
  // O complemento do desafio (G2): o que o item feito como desafio rende DEPOIS da conclusão (o baú
  // da última unidade, um quiz ou projeto aprovado depois) conta de novo. sourceId = a fonte.
  'challenge_extra',
  // Marco B (B5, 12/12/2026): o baú da unidade da trilha que a criança abre (sourceId = a unidade;
  // na trilha sem unidades, a própria trilha). Um por unidade e perfil, pelo índice único do
  // ledger. Conta na missão "Abra 1 baú".
  'track_chest',
])

// Origem de um evento de moeda Zappy (carteira, fatia 06/2026). Faucets (ganho)
// espelham os tipos de XP + marco de streak/missão/liga; sinks (gasto, amount < 0)
// são cosméticos (avatar/quarto/streak-freeze). `admin_adjust` = ajuste manual de
// suporte. Regras/valores vivem em CÓDIGO (domain/gamification/coins.ts).
export const coinSourceTypeEnum = members.enum('coin_source_type', [
  'lesson_complete',
  'quiz_passed',
  'unit_complete',
  'studio_passed',
  'streak_milestone',
  'mission_reward',
  'league_reward',
  'spend_cosmetic',
  'spend_room',
  'spend_streak_freeze',
  'admin_adjust',
  // Pensa (07/2026): faucets de moeda das etapas/ciclos concluídos — o coin_event
  // reusa o MESMO (sourceType, sourceId) do XP (idempotência alinhada ao ledger).
  'pensa_stage_complete',
  'pensa_cycle_complete',
  // Publicou jogo standalone no Mural (retenção pós-cursos, 07/2026) — faucet
  // diário (1×/dia pelo sourceId do dia), dentro do teto DAILY_COIN_CAP.
  'studio_publish_day',
  'arquipelago_credit',
  'arquipelago_debit',
  // Adoção operacional de posse, sempre amount 0. Não é prêmio nem compra nova.
  'arquipelago_gallery_adoption',
  // Trilhas por faixa (G2, 07/12/2026): as moedas das fontes novas de XP (no teto diário) e o
  // presente da faixa nova por aniversário (sourceId = a faixa; sem XP e fora do teto).
  'activity_complete',
  'track_complete',
  'challenge_bonus',
  'challenge_extra',
  'band_gift',
  // Marco B (B5): as moedas do baú da unidade da trilha (fora do teto diário, como as do baú do curso).
  'track_chest',
])

// Perfil agregado (1 linha por aluno POR VITRINE — XP/streak kids e adult são
// SEPARADOS, decisão do usuário 06/2026). `last_activity_date` é a DATA CIVIL
// de São Paulo ('YYYY-MM-DD', calculada no app) — `mode: 'string'` é
// OBRIGATÓRIO: `mode: 'date'` faria round-trip via `Date` UTC e deslocaria o dia.
export const gamificationProfiles = members.table(
  'gamification_profiles',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    // CONTA do responsável dona do perfil (sessão de perfil estilo Netflix). É o
    // elo perfil→conta usado SÓ pela COORTE do ranking (perfis cuja conta tem
    // matrícula na audiência). Fora de sessão de perfil = o próprio `user_id` (a
    // conta É o id). IMUTÁVEL por perfil: gravado SÓ no INSERT do award (nunca no
    // update), backfilled = user_id nas linhas legadas (migration 0014). NOT NULL
    // (migration 0015): um `account_id` nulo derrubaria o perfil da própria coorte.
    accountId: uuid('account_id'),
    institutionProfileId: uuid('institution_profile_id').generatedAlwaysAs(
      sql`case when account_id is null then user_id else null end`,
    ),
    institutionOriginSha256: varchar('institution_origin_sha256', { length: 64 }),
    // Vitrine da atividade (audiência do CURSO que gerou o award).
    audience: courseAudienceEnum('audience').notNull().default('adult'),
    xp: integer('xp').notNull().default(0),
    streakCurrent: integer('streak_current').notNull().default(0),
    streakBest: integer('streak_best').notNull().default(0),
    lastActivityDate: date('last_activity_date', { mode: 'string' }),
    // Ator é EQUIPE (superadmin/admin/staff)? Snapshot do último award — o
    // ranking conta SÓ clientes (members não conhece roles; o gateway injeta).
    privileged: boolean('privileged').notNull().default(false),
    // ── Carteira Zappy Coins (moeda ganhável; v1 earn-only) ──────────────────
    // `coin_balance` = soma materializada do `coin_events` (leitura O(1)).
    // `coins_earned_today` + `coins_earned_date` (data civil SP) aplicam o TETO
    // DIÁRIO de GANHO (anti-grind) sob o MESMO advisory lock do award — o teto
    // limita o ganho, nunca o saldo. `lifetime_coins_earned` alimenta a badge de
    // poupador (nunca decresce com gasto). Tudo segregado por audiência (o perfil já é).
    coinBalance: integer('coin_balance').notNull().default(0),
    coinsEarnedToday: integer('coins_earned_today').notNull().default(0),
    coinsEarnedDate: date('coins_earned_date', { mode: 'string' }),
    lifetimeCoinsEarned: integer('lifetime_coins_earned').notNull().default(0),
    // ── Proteção de sequência (streak-freeze + modo férias — fatia 06/2026) ──
    // `streak_freezes`: protetores disponíveis (1 grátis/mês lazy + compráveis); o
    // award consome 1 por dia perdido fora de férias. `freeze_granted_month`: 'YYYY-MM'
    // do último grátis (idempotência sem cron). Férias [from,to]: pausa a sequência
    // (dias na janela não quebram nem estendem). Ética: nunca envergonha a quebra.
    streakFreezes: integer('streak_freezes').notNull().default(0),
    freezeGrantedMonth: text('freeze_granted_month'),
    vacationFrom: date('vacation_from', { mode: 'string' }),
    vacationTo: date('vacation_to', { mode: 'string' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    ...institutionalSubjectConstraints(
      'gamification_profiles',
      { ...t, subjectId: t.userId, creatorAccountSnapshotId: t.accountId },
      sql`${t.audience}='kids'`,
    ),
    uniqueIndex('gamification_profiles_user_audience_uq').on(t.userId, t.audience),
    // Ranking (página de perfil): a coorte filtra por audiência + `privileged=false`
    // e ordena/conta por `xp` — sem este índice cada cálculo varria a tabela inteira
    // da vitrine (o `user_audience_uq` tem audience como 2ª coluna, não serve ao filtro).
    index('gamification_profiles_ranking_idx').on(t.audience, t.privileged, t.xp),
    // Coorte do ranking = perfis cuja CONTA tem matrícula na audiência
    // (`account_id IN (...)`); sem índice em account_id o `IN (subquery)` varre tudo.
    index('gamification_profiles_account_idx').on(t.accountId),
  ],
)

// Ledger de XP. O UNIQUE (user, source_type, source_id) é a IDEMPOTÊNCIA:
// re-complete/replay nunca duplica XP. `source_id` (lessonId|blockId|moduleId|
// courseId) é snapshot SEM FK — aula deletada não pode apagar o XP histórico.
// `audience` segmenta as contagens por vitrine (um source pertence a UM curso
// → uma audiência; por isso o UNIQUE não precisa dela).
export const xpEvents = members.table(
  'xp_events',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    audience: courseAudienceEnum('audience').notNull().default('adult'),
    sourceType: xpSourceTypeEnum('source_type').notNull(),
    sourceId: uuid('source_id').notNull(),
    amount: integer('amount').notNull(),
    // SNAPSHOT da dificuldade do curso, gravado SÓ nos marcos de curso
    // (`course_complete`/`course_showcased`; null nos demais e nas linhas legadas).
    // Congela o nível no momento do award p/ o RANK DO ALUNO NUNCA REGREDIR se o
    // professor re-nivelar ou apagar o curso depois (XP/badges já são snapshot —
    // a dificuldade passa a ser também). O posto que lia isto saiu (lotes FK e FC2): histórico.
    sourceLevel: courseLevelEnum('source_level'),
    // SNAPSHOT do eixo 2D/3D (par do `source_level`, mesma régua). NULL nas linhas
    // anteriores à migration 0044 DE PROPÓSITO (sem backfill): a contagem usa
    // `coalesce(source_track, courses.track, '2d')` — re-taggear um curso 3D no
    // admin corrige os marcos legados sozinho; congelar '2d' aqui impediria isso.
    sourceTrack: courseTrackEnum('source_track'),
    // Snapshot do slot da jornada nos marcos de curso. Linhas anteriores ficam
    // NULL e usam `courses.career_slot` como fallback até o primeiro snapshot.
    sourceCareerSlot: smallint('source_career_slot'),
    // XID 64-bit da transação que criou o evento. Diferente de `created_at`,
    // preserva a visibilidade MVCC mesmo quando uma transação confirma fora de ordem.
    transactionId: xid8('transaction_id').default(sql`pg_current_xact_id()`).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    // Jornada única (J2b-2b): a recompensa é do sujeito inteiro (UUID e público). O mesmo curso
    // da Jornada rende XP ao adulto e ao perfil de UUID igual, cada um no seu público.
    uniqueIndex('xp_events_user_audience_source_uq').on(
      t.userId,
      t.audience,
      t.sourceType,
      t.sourceId,
    ),
    index('xp_events_user_created_idx').on(t.userId, t.createdAt),
    // Trilhas por faixa (G1): o ranking do mês soma o XP do público no mês.
    index('xp_events_audience_created_idx').on(t.audience, t.createdAt),
    // Replay do ranking: audiência + XIDs que não eram visíveis no snapshot original.
    index('xp_events_ranking_snapshot_idx').on(t.audience, t.transactionId, t.userId),
  ],
)

// Badges destravadas POR VITRINE (catálogo vive EM CÓDIGO — domain/gamification/
// badges.ts): a "1ª aula" do kids é independente da do adult.
export const userBadges = members.table(
  'user_badges',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    audience: courseAudienceEnum('audience').notNull().default('adult'),
    badgeSlug: text('badge_slug').notNull(),
    unlockedAt: timestamp('unlocked_at', { withTimezone: true }).notNull(),
  },
  (t) => [uniqueIndex('user_badges_user_audience_badge_uq').on(t.userId, t.audience, t.badgeSlug)],
)

// Ledger da moeda Zappy. O UNIQUE (user, audience, source_type, source_id) é a
// IDEMPOTÊNCIA: faucet usa o MESMO sourceId do xp_event (lessonId/blockId/moduleId);
// marco de streak usa `streak:<dias>` (one-time); SINK (gasto) usa a idempotencyKey
// da compra. `source_id` é TEXT (não uuid) p/ caber esses formatos. `amount` é
// + (faucet) ou − (sink); `balance_after` materializa o saldo p/ auditoria. A
// `audience` ENTRA no UNIQUE: ao contrário do `xp_events` (sourceId = uuid, único por
// curso → audiência), aqui o sourceId textual (`streak:7`) poderia colidir entre
// vitrines do mesmo userId.
export const coinEvents = members.table(
  'coin_events',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    audience: courseAudienceEnum('audience').notNull().default('adult'),
    sourceType: coinSourceTypeEnum('source_type').notNull(),
    sourceId: text('source_id').notNull(),
    amount: integer('amount').notNull(),
    balanceAfter: integer('balance_after').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('coin_events_user_source_uq').on(t.userId, t.audience, t.sourceType, t.sourceId),
    index('coin_events_user_created_idx').on(t.userId, t.createdAt),
  ],
)

// ── Avatar (guarda-roupa por camadas — fatia 06/2026) ───────────────────────
// Config EQUIPADA (1 linha/perfil POR VITRINE) + inventário de peças PAGAS possuídas.
// Peça grátis é IMPLICITAMENTE possuída (não vai ao inventário). `account_id` é
// IMUTÁVEL (gravado só no INSERT, como em gamification_profiles). O catálogo de peças
// vive EM CÓDIGO (domain/avatar/parts-catalog.ts) → `part_id` é snapshot sem FK.
export const avatarConfigs = members.table(
  'avatar_configs',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    accountId: uuid('account_id'),
    institutionProfileId: uuid('institution_profile_id').generatedAlwaysAs(
      sql`case when account_id is null then user_id else null end`,
    ),
    institutionOriginSha256: varchar('institution_origin_sha256', { length: 64 }),
    audience: courseAudienceEnum('audience').notNull().default('kids'),
    equipped: jsonb('equipped').$type<AvatarConfig>().notNull(),
    // URL pública do snapshot 3D (a "foto" do avatar, mostrada em todo o app). NULL até
    // a criança salvar a 1ª foto. O BFF (member-shell) sobe o PNG p/ o R2 e grava a URL.
    photoUrl: text('photo_url'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    ...institutionalSubjectConstraints(
      'avatar_configs',
      { ...t, subjectId: t.userId, creatorAccountSnapshotId: t.accountId },
      sql`${t.audience}='kids'`,
    ),
    uniqueIndex('avatar_configs_user_audience_uq').on(t.userId, t.audience),
  ],
)

export const avatarInventory = members.table(
  'avatar_inventory',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    audience: courseAudienceEnum('audience').notNull().default('kids'),
    partId: text('part_id').notNull(),
    acquiredAt: timestamp('acquired_at', { withTimezone: true }).notNull(),
  },
  // Âncora de idempotência da COMPRA: re-comprar a mesma peça é no-op (onConflictDoNothing).
  (t) => [uniqueIndex('avatar_inventory_user_part_uq').on(t.userId, t.audience, t.partId)],
)

// ── Blocos do Estúdio liberados por CURSO (currículo, 08/2026) ──────────────
// A paleta do Estúdio livre deixou de ser fixa por NÍVEL e passou a ser a UNIÃO dos
// blocos dos cursos elegíveis do aluno (`metadata.studioUnlockBlocks`): gravado Kids com posição
// concluído + Mural; bônus Kids e Adult concluído; oficina com `live_course_complete`. Esta tabela é o
// **SNAPSHOT congelado** do que cada curso deu ao aluno quando ele recebeu a ferramenta.
//
// ⚠️ Ela existe por UMA razão: **bloco liberado não é revogado**. A união calculada ao
// vivo sobre o `metadata` atual tiraria a ferramenta da mão de quem já a tinha assim que
// a professora editasse o JSON, despublicasse ou apagasse o curso — inclusive de projetos
// que já a usam. É o mesmo remédio do `xp_events.source_level`, que existe para o rank
// nunca regredir num re-nivelamento. A LEITURA é `ao vivo ∪ snapshot`: acréscimo no JSON
// chega sozinho em quem já atende ao critério atual; remoção não tira de ninguém.
//
// `course_id` é SNAPSHOT sem FK (o curso pode ser apagado e a conquista permanece), e
// `blocks` guarda a lista literal daquele momento.
export const studioBlockGrants = members.table(
  'studio_block_grants',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    audience: courseAudienceEnum('audience').notNull().default('kids'),
    courseId: uuid('course_id'),
    sourceBand: text('source_band').$type<AgeBand>(),
    sourceVersion: integer('source_version').notNull().default(1),
    blocks: jsonb('blocks').$type<string[]>().notNull(),
    grantedAt: timestamp('granted_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('studio_block_grants_user_course_uq').on(t.userId, t.audience, t.courseId),
    uniqueIndex('studio_block_grants_user_band_version_uq').on(
      t.userId,
      t.audience,
      t.sourceBand,
      t.sourceVersion,
    ),
    check(
      'studio_block_grants_origin_check',
      sql`(${t.courseId} is not null and ${t.sourceBand} is null) or (${t.courseId} is null and ${t.sourceBand} is not null and ${t.sourceBand} in (${sqlList(AGE_BANDS)}))`,
    ),
    check('studio_block_grants_source_version_check', sql`${t.sourceVersion} > 0`),
    index('studio_block_grants_user_idx').on(t.userId, t.audience),
  ],
)

// ── Missões (diárias/semanais — claim idempotente, fatia 06/2026) ───────────
// O PROGRESSO é DERIVADO do `xp_events` na leitura (sem hook no award); esta tabela
// só registra o RESGATE (1 linha por missão+período resgatado = idempotência do prêmio).
// `period_key` = dia civil SP ('YYYY-MM-DD') na diária, 'w:<segunda>' na semanal.
export const missionClaims = members.table(
  'mission_claims',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    audience: courseAudienceEnum('audience').notNull().default('kids'),
    missionSlug: text('mission_slug').notNull(),
    periodKey: text('period_key').notNull(),
    claimedAt: timestamp('claimed_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('mission_claims_user_mission_period_uq').on(
      t.userId,
      t.audience,
      t.missionSlug,
      t.periodKey,
    ),
    index('mission_claims_user_period_idx').on(t.userId, t.audience, t.periodKey),
  ],
)

// ── Ligas/divisões semanais (fatia 06/2026) ─────────────────────────────────
// 1 linha por (perfil, vitrine, SEMANA) guardando SÓ o `tier` daquela semana — o XP
// da semana é DERIVADO do `xp_events` na leitura (sem coluna acumulada/hook no award).
// O tier é resolvido LAZY (sem cron) na 1ª leitura da semana. `account_id` IMUTÁVEL.
export const leagueMembership = members.table(
  'league_membership',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    accountId: uuid('account_id'),
    institutionProfileId: uuid('institution_profile_id').generatedAlwaysAs(
      sql`case when account_id is null then user_id else null end`,
    ),
    institutionOriginSha256: varchar('institution_origin_sha256', { length: 64 }),
    audience: courseAudienceEnum('audience').notNull().default('kids'),
    weekKey: text('week_key').notNull(),
    tier: text('tier').notNull(),
    /**
     * Trilhas por faixa (G1): a faixa da pessoa quando entrou na liga da semana; a coorte é por
     * faixa. Nula nas semanas de antes das faixas.
     */
    band: text('band').$type<AgeBand>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    ...institutionalSubjectConstraints(
      'league_membership',
      { ...t, subjectId: t.userId, creatorAccountSnapshotId: t.accountId },
      sql`${t.audience}='kids'`,
    ),
    uniqueIndex('league_membership_user_week_uq').on(t.userId, t.audience, t.weekKey),
    // Coorte da semana (audiência, semana, faixa, tier): o board e o fechamento varrem por aqui.
    index('league_membership_band_cohort_idx').on(t.audience, t.weekKey, t.band, t.tier),
    check(
      'league_membership_band_check',
      sql`${t.band} is null or ${t.band} in (${sqlList(AGE_BANDS)})`,
    ),
  ],
)

// ── Report semanal dos pais (Fase 5, 07/2026) ────────────────────────────────
// Dedupe de ENVIO por (conta, semana): o job marca APÓS o envio (crash-safety —
// o dedupe do messaging por idempotencyKey `weekly-report:<conta>:<semana>`
// absorve o retry de um crash entre enviar e marcar; at-most-once efetivo).
export const parentReportsSent = members.table(
  'parent_reports_sent',
  {
    accountId: uuid('account_id').notNull(),
    weekKey: text('week_key').notNull(),
    sentAt: timestamp('sent_at', { withTimezone: true }).notNull(),
  },
  (t) => [uniqueIndex('parent_reports_sent_account_week_uq').on(t.accountId, t.weekKey)],
)

// Opt-out do report semanal (toggle na área dos pais + link no rodapé do e-mail).
// ⚠️ NÃO usar a supressão do messaging (semântica de BOUNCE — mataria transacionais).
export const parentReportPrefs = members.table('parent_report_prefs', {
  accountId: uuid('account_id').primaryKey(),
  disabled: boolean('disabled').notNull().default(false),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
})

// ── Quarto virtual (decore-do-seu-jeito — fatia 06/2026) ────────────────────
// Estado decorado (1 linha/perfil POR VITRINE; tema + itens posicionados + pet) +
// inventário de itens/temas PAGOS possuídos (grátis é implícito). `account_id` IMUTÁVEL
// (só no INSERT). Catálogo de itens/temas EM CÓDIGO (domain/room/room-catalog.ts) →
// `item_id` é snapshot sem FK. Last-write-wins (sem version — dono único).
export const roomState = members.table(
  'room_state',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    accountId: uuid('account_id'),
    institutionProfileId: uuid('institution_profile_id').generatedAlwaysAs(
      sql`case when account_id is null then user_id else null end`,
    ),
    institutionOriginSha256: varchar('institution_origin_sha256', { length: 64 }),
    audience: courseAudienceEnum('audience').notNull().default('kids'),
    state: jsonb('state').$type<RoomState>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    ...institutionalSubjectConstraints(
      'room_state',
      { ...t, subjectId: t.userId, creatorAccountSnapshotId: t.accountId },
      sql`${t.audience}='kids'`,
    ),
    uniqueIndex('room_state_user_audience_uq').on(t.userId, t.audience),
  ],
)

/** Documento canônico independente do acesso ao jogo. Escrita por revisão (CAS). */
export const moradaHouses = members.table(
  'morada_houses',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    accountId: uuid('account_id'),
    institutionProfileId: uuid('institution_profile_id').generatedAlwaysAs(
      sql`case when account_id is null then user_id else null end`,
    ),
    institutionOriginSha256: varchar('institution_origin_sha256', { length: 64 }),
    audience: courseAudienceEnum('audience').notNull(),
    house: jsonb('house').$type<MoradaHouse>().notNull(),
    revision: integer('revision').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    ...institutionalSubjectConstraints(
      'morada_houses',
      { ...t, subjectId: t.userId, creatorAccountSnapshotId: t.accountId },
      sql`${t.audience}='kids'`,
    ),
    uniqueIndex('morada_houses_user_audience_uq').on(t.userId, t.audience),
  ],
)

export const roomInventory = members.table(
  'room_inventory',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    audience: courseAudienceEnum('audience').notNull().default('kids'),
    itemId: text('item_id').notNull(),
    acquiredAt: timestamp('acquired_at', { withTimezone: true }).notNull(),
  },
  // Âncora de idempotência da COMPRA (re-comprar = no-op via onConflictDoNothing).
  (t) => [uniqueIndex('room_inventory_user_item_uq').on(t.userId, t.audience, t.itemId)],
)

// ── Certificado de conclusão emitido (1 linha por aluno+curso, imutável) ────
// Emitido quando o aluno conclui as aulas publicadas ANTERIORES ao bloco `certificate`.
// `student_name`/`course_title` são SNAPSHOTS congelados na
// 1ª emissão (renome posterior não altera o cert — espelha o authorDisplayName do hub).
// `id` é o identificador PÚBLICO de validação (vai no QR). `serial` é o nº legível UNIQUE.
// `course_id` é SNAPSHOT (SEM FK p/ `courses`, ao contrário das demais tabelas): um
// certificado é uma credencial PERMANENTE referenciada externamente (QR em `/validar/:id`)
// — apagar o curso NÃO pode destruir o diploma já emitido (a validação roda só sobre os
// snapshots `course_ref`/`course_title`/`student_name`/`serial`; nenhuma query faz join em
// `courses`). Espelha a convenção "user_id/product_id são snapshots, sem FK" do package.
export const certificatesIssued = members.table(
  'certificates_issued',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    accountId: uuid('account_id'),
    institutionProfileId: uuid('institution_profile_id').generatedAlwaysAs(
      sql`case when account_id is null then user_id else null end`,
    ),
    institutionOriginSha256: varchar('institution_origin_sha256', { length: 64 }),
    // Null conserva emissão histórica sem classificação; nunca infere o namespace de adulto ou criança.
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>(),
    courseId: uuid('course_id').notNull(),
    courseRef: text('course_ref').notNull(),
    serial: text('serial').notNull(),
    studentName: text('student_name').notNull(),
    courseTitle: text('course_title').notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }).notNull(),
    issuedAt: timestamp('issued_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    // Carga horária do curso NA EMISSÃO (30/11/2026, migration 0184). NULL = certificado emitido
    // antes do campo: a leitura usa a carga ATUAL do curso (decisão da dona: os antigos também
    // passam a mostrar a carga). Emissões novas gravam o valor e não mudam mais.
    workloadHours: smallint('workload_hours'),
  },
  (t) => [
    ...institutionalSubjectConstraints(
      'certificates_issued',
      { ...t, subjectId: t.userId, creatorAccountSnapshotId: t.accountId },
      sql`${t.subjectKind}='learner_profile'`,
    ),
    uniqueIndex('certificates_issued_native_subject_course_uq')
      .on(t.subjectKind, t.userId, t.courseId)
      .where(isNotNull(t.subjectKind)),
    uniqueIndex('certificates_issued_legacy_user_course_uq')
      .on(t.userId, t.courseId)
      .where(isNull(t.subjectKind)),
    uniqueIndex('certificates_issued_serial_uq').on(t.serial),
    check(
      'certificates_issued_subject_kind_check',
      sql`${t.subjectKind} is null or ${t.subjectKind} in ('adult_account','learner_profile')`,
    ),
    check(
      'certificates_issued_workload_hours_check',
      sql`${t.workloadHours} is null or ${t.workloadHours} between 1 and 200`,
    ),
  ],
)

// ── Pensa (planejador de jogos — metodologia ZERO) ─────────────────────────
// A execução não vive aqui: cada Cartão de Criação aponta para Pinta ou Estúdio
// e sincroniza apenas o progresso/resultados. A migração 0060 apaga o formato
// anterior integralmente antes de criar este contrato.
export const pensaProjectKindEnum = members.enum('pensa_project_kind', ['game'])
export const pensaProjectStatusEnum = members.enum('pensa_project_status', ['active', 'archived'])
export const pensaProjects = members.table(
  'pensa_projects',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    // Conta responsável (kids: o pai; adulto: = user_id). Imutável (só no INSERT).
    accountId: uuid('account_id').notNull(),
    audience: courseAudienceEnum('audience').notNull().default('kids'),
    kind: pensaProjectKindEnum('kind').notNull(),
    name: varchar('name', { length: 120 }).notNull(),
    status: pensaProjectStatusEnum('status').notNull().default('active'),
    // O código do plano (equipe, 26/09/2026): 6 símbolos sem ambíguos; `null` = desligado.
    shareCode: varchar('share_code', { length: 8 }),
    paused: boolean('paused').notNull().default(false),
    activeRevisionId: uuid('active_revision_id'),
    revisionNumber: integer('revision_number').notNull().default(0),
    metadataRevision: integer('metadata_revision').notNull().default(0),
    teamRevision: integer('team_revision').notNull().default(0),
    executionRevision: integer('execution_revision').notNull().default(0),
    gameProfileId: uuid('game_profile_id'),
    gameAccountId: uuid('game_account_id'),
    gameCreationId: varchar('game_creation_id', { length: 120 }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('pensa_projects_user_idx').on(t.userId, t.status),
    uniqueIndex('pensa_projects_share_code_uq')
      .on(t.shareCode)
      .where(sql`${t.shareCode} is not null`),
  ],
)

/**
 * A EQUIPE de um plano (26/09/2026): quem entrou pelo código. O dono é o `user_id` do
 * projeto (não há papel além de "membro"). Cai na cascata do projeto.
 */
export const pensaProjectMembers = members.table(
  'pensa_project_members',
  {
    projectId: uuid('project_id')
      .notNull()
      .references(() => pensaProjects.id, { onDelete: 'cascade' }),
    // O perfil da criança convidada e a conta responsável dela (o gate de produto é da conta).
    profileId: uuid('profile_id').notNull(),
    accountId: uuid('account_id').notNull(),
    invitedBy: uuid('invited_by').notNull(),
    joinedAt: timestamp('joined_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.projectId, t.profileId] }),
    index('pensa_project_members_profile_idx').on(t.profileId),
  ],
)

/**
 * As FUNÇÕES da equipe no Pensa (14/10/2026): `code` = quem programa (o Estúdio, UMA pessoa
 * por plano, o índice parcial garante) e `art` = quem faz as artes (Pinta e Molda, zero ou
 * mais). Sem linha `code`, programa a dona; sem linhas `art`, quem programa também desenha.
 * The aggregate resolves current members and pins ownership of a started game.
 * Leaving a team removes assignments and invalidates unavailable art and dependents.
 */
export const pensaProjectRoles = members.table(
  'pensa_project_roles',
  {
    projectId: uuid('project_id')
      .notNull()
      .references(() => pensaProjects.id, { onDelete: 'cascade' }),
    profileId: uuid('profile_id').notNull(),
    role: varchar('role', { length: 8 }).$type<'code' | 'art'>().notNull(),
    // Quem definiu (a dona): auditoria.
    assignedBy: uuid('assigned_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ columns: [t.projectId, t.profileId, t.role] }),
    uniqueIndex('pensa_project_roles_code_uq').on(t.projectId).where(sql`${t.role} = 'code'`),
    index('pensa_project_roles_profile_idx').on(t.profileId),
    check('pensa_project_roles_role_check', sql`${t.role} in ('code', 'art')`),
  ],
)

/** Immutable accepted definition, plan and technical decision. */
export const pensaProjectRevisions = members.table(
  'pensa_project_revisions',
  {
    id: uuid('id').primaryKey(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => pensaProjects.id, { onDelete: 'cascade' }),
    number: integer('number').notNull(),
    previousRevisionId: uuid('previous_revision_id'),
    snapshot: jsonb('snapshot').notNull(),
    acceptedByProfileId: uuid('accepted_by_profile_id').notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }).notNull(),
  },
  (t) => [uniqueIndex('pensa_project_revisions_number_uq').on(t.projectId, t.number)],
)
export const pensaPlanDrafts = members.table(
  'pensa_plan_drafts',
  {
    id: uuid('id').primaryKey(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => pensaProjects.id, { onDelete: 'cascade' }),
    revision: integer('revision').notNull().default(0),
    status: varchar('status', { length: 24 }).notNull(),
    data: jsonb('data').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('pensa_plan_drafts_active_uq')
      .on(t.projectId)
      .where(sql`${t.status} in ('collecting', 'needs_choice', 'ready')`),
  ],
)
export const pensaMissionProgress = members.table(
  'pensa_mission_progress',
  {
    missionId: uuid('mission_id').primaryKey(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => pensaProjects.id, { onDelete: 'cascade' }),
    progressRevision: integer('progress_revision').notNull().default(0),
    status: varchar('status', { length: 24 }).notNull().default('planned'),
    validity: varchar('validity', { length: 24 }).notNull().default('current'),
    assigneeProfileId: uuid('assignee_profile_id'),
    data: jsonb('data').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('pensa_mission_progress_project_idx').on(t.projectId, t.status),
    check(
      'pensa_mission_progress_status_check',
      sql`${t.status} in ('planned', 'in_progress', 'completed')`,
    ),
    check(
      'pensa_mission_progress_validity_check',
      sql`${t.validity} in ('current', 'needs_review')`,
    ),
  ],
)
export const pensaProjectMessages = members.table(
  'pensa_project_messages',
  {
    id: uuid('id').primaryKey(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => pensaProjects.id, { onDelete: 'cascade' }),
    profileId: uuid('profile_id').notNull(),
    context: varchar('context', { length: 24 }).notNull(),
    revision: integer('revision').notNull().default(1),
    data: jsonb('data').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('pensa_project_messages_project_idx').on(t.projectId, t.createdAt)],
)
/** Minimal reward receipts survive deletion; private command data is redacted. */
export const pensaExecutionEvents = members.table(
  'pensa_execution_events',
  {
    id: uuid('id').primaryKey(),
    projectId: uuid('project_id').references(() => pensaProjects.id, { onDelete: 'set null' }),
    projectKey: uuid('project_key').notNull(),
    requestId: uuid('request_id').notNull(),
    requestHash: varchar('request_hash', { length: 64 }).notNull(),
    profileId: uuid('profile_id').notNull(),
    accountId: uuid('account_id').notNull(),
    kind: varchar('kind', { length: 64 }).notNull(),
    data: jsonb('data').notNull(),
    reward: jsonb('reward'),
    rewardStatus: varchar('reward_status', { length: 16 }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('pensa_execution_events_request_uq').on(t.requestId),
    uniqueIndex('pensa_execution_events_milestone_uq')
      .on(t.projectKey, t.kind)
      .where(sql`${t.reward} is not null`),
    index('pensa_execution_events_rewards_idx').on(t.rewardStatus),
  ],
)
export const pensaOperations = members.table(
  'pensa_operations',
  {
    id: uuid('id').primaryKey(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => pensaProjects.id, { onDelete: 'cascade' }),
    draftId: uuid('draft_id'),
    profileId: uuid('profile_id').notNull(),
    accountId: uuid('account_id').notNull(),
    kind: varchar('kind', { length: 24 }).$type<PensaOperationView['kind']>().notNull(),
    step: varchar('step', { length: 24 }).$type<PensaOperationStep>().notNull(),
    status: varchar('status', { length: 24 }).notNull(),
    inputRevision: integer('input_revision').notNull(),
    attempts: integer('attempts').notNull().default(0),
    calls: integer('calls').notNull().default(0),
    input: jsonb('input').$type<Record<string, unknown>>().notNull(),
    output: jsonb('output').$type<Record<string, unknown>>().notNull().default({}),
    leaseId: uuid('lease_id'),
    leaseUntil: timestamp('lease_until', { withTimezone: true }),
    error: text('error'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('pensa_operations_project_idx').on(t.projectId, t.status),
    index('pensa_operations_lease_idx').on(t.status, t.leaseUntil),
  ],
)

/** Holds count against the shared account quota; only committed delivery increments usage. */
export const aiUsageReservations = members.table(
  'ai_usage_reservations',
  {
    id: uuid('id').primaryKey(),
    accountId: uuid('account_id').notNull(),
    profileId: uuid('profile_id').notNull(),
    projectId: uuid('project_id').references(() => pensaProjects.id, { onDelete: 'set null' }),
    day: date('day').notNull(),
    feature: varchar('feature', { length: 40 }).notNull(),
    status: varchar('status', { length: 16 })
      .$type<'reserved' | 'committed' | 'released'>()
      .notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    privileged: boolean('privileged').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('ai_usage_reservations_account_idx').on(t.accountId, t.status, t.expiresAt)],
)

export const pensaCheckpoints = members.table(
  'pensa_checkpoints',
  {
    id: uuid('id').primaryKey(),
    projectId: uuid('project_id')
      .notNull()
      .references(() => pensaProjects.id, { onDelete: 'cascade' }),
    projectRevisionId: uuid('project_revision_id').notNull(),
    profileId: uuid('profile_id').notNull(),
    accountId: uuid('account_id').notNull(),
    creationId: varchar('creation_id', { length: 120 }).notNull(),
    saveRevision: varchar('save_revision', { length: 120 }).notNull(),
    snapshot: jsonb('snapshot').notNull(),
    manifest: jsonb('manifest').$type<Record<string, unknown>>().notNull(),
    status: varchar('status', { length: 20 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('pensa_checkpoints_project_idx').on(t.projectId)],
)

export const privateNarrations = members.table(
  'private_narrations',
  {
    id: varchar('id', { length: 64 }).primaryKey(),
    projectId: uuid('project_id'),
    profileId: uuid('profile_id').notNull(),
    accountId: uuid('account_id').notNull(),
    chars: integer('chars').notNull(),
    attempts: integer('attempts').notNull().default(1),
    status: varchar('status', { length: 20 }).$type<'generating' | 'ready' | 'failed'>().notNull(),
    leaseId: uuid('lease_id').notNull(),
    leaseUntil: timestamp('lease_until', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('private_narrations_account_date_idx').on(t.accountId, t.createdAt)],
)

/** Tombstone mínimo do plano + limpeza adiada: nenhuma narrativa permanece aqui. */
export const pensaDeletionJobs = members.table(
  'pensa_deletion_jobs',
  {
    id: uuid('id').primaryKey(),
    accountId: uuid('account_id').notNull(),
    profileId: uuid('profile_id').notNull(),
    prefixes: jsonb('prefixes').$type<string[]>().notNull(),
    notBefore: timestamp('not_before', { withTimezone: true }).notNull(),
    attempts: integer('attempts').notNull().default(0),
    lockedAt: timestamp('locked_at', { withTimezone: true }),
    lastError: text('last_error'),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('pensa_deletion_jobs_due_idx').on(t.completedAt, t.notBefore)],
)

/** Custo externo tentado, separado dos créditos entregues; sobrevive ao cancelamento do plano. */
export const pensaProviderUsage = members.table(
  'pensa_provider_usage',
  {
    accountId: uuid('account_id').notNull(),
    day: date('day').notNull(),
    calls: integer('calls').notNull().default(0),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.accountId, t.day] })],
)

export const teacherThreadContextEnum = members.enum('teacher_thread_context', [
  'studio_submission',
  'mural_publication',
  'general',
  'lesson_section',
  // Ajuda do Pinta (23/11/2026): o pedido do aviso de recuperação da galeria, sem aula (0176).
  'pinta_recovery',
  // Ajuda pedida numa oficina ao vivo (05/12/2026): a equipe do encontro responde.
  'workshop_occurrence',
])
export const teacherMessageRoleEnum = members.enum('teacher_message_role', ['teacher', 'student'])
export const lessonEvidence = members.table(
  'lesson_evidence',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    // Jornada única (J2): dono do fato. Obrigatório desde o contrato (J2b-2); o gatilho da 0243 ainda dá o
    // tipo às gravações que chegam sem ele (versão anterior durante o deploy).
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    accountId: uuid('account_id'),
    lessonId: uuid('lesson_id').notNull(),
    blockId: uuid('block_id'),
    sectionId: uuid('section_id'),
    kind: text('kind').$type<'section_project' | 'platform_action' | 'quiz' | 'studio'>().notNull(),
    revision: text('revision').notNull(),
    payload: jsonb('payload').$type<unknown>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('lesson_evidence_owner_idx').on(t.userId, t.lessonId, t.createdAt),
    check(
      'lesson_evidence_subject_kind_check',
      sql`${t.subjectKind} in ('learner_profile', 'adult_account')`,
    ),
  ],
)

/** Frozen pedagogical submissions. Later lesson edits or re-submissions cannot replace evidence. */
export const masterySubmissions = members.table(
  'mastery_submissions',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    accountId: uuid('account_id'),
    institutionProfileId: uuid('institution_profile_id').generatedAlwaysAs(
      sql`case when account_id is null then user_id else null end`,
    ),
    institutionOriginSha256: varchar('institution_origin_sha256', { length: 64 }),
    audience: text('audience').$type<'kids' | 'adult'>().notNull(),
    masteryId: text('mastery_id').$type<CreatorMasteryId>().notNull(),
    level: integer('level').$type<1 | 2 | 3>().notNull(),
    areaTitle: text('area_title').notNull(),
    policyVersion: integer('policy_version').notNull(),
    rubricVersion: integer('rubric_version').notNull(),
    definition: jsonb('definition').$type<CreatorMasteryLevel>().notNull(),
    evidenceId: uuid('evidence_id').notNull(),
    evidenceTitle: text('evidence_title').notNull(),
    evidenceLessonId: uuid('evidence_lesson_id').notNull(),
    evidenceKind: text('evidence_kind').notNull(),
    evidenceRevision: text('evidence_revision').notNull(),
    evidencePayload: jsonb('evidence_payload').$type<unknown>().notNull(),
    evidenceCreatedAt: timestamp('evidence_created_at', { withTimezone: true }).notNull(),
    message: text('message'),
    submittedAt: timestamp('submitted_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    ...institutionalSubjectConstraints(
      'mastery_submissions',
      { ...t, subjectId: t.userId, creatorAccountSnapshotId: t.accountId },
      sql`${t.audience}='kids'`,
    ),
    uniqueIndex('mastery_submission_evidence_uq').on(
      t.userId,
      t.audience,
      t.masteryId,
      t.level,
      t.evidenceId,
      t.rubricVersion,
    ),
    index('mastery_submission_owner_idx').on(t.userId, t.accountId, t.audience),
    index('mastery_submission_queue_idx').on(t.audience, t.submittedAt),
    check('mastery_submission_level_check', sql`${t.level} between 1 and 3`),
    check('mastery_submission_audience_check', sql`${t.audience} in ('kids', 'adult')`),
  ],
)

export const masteryReviews = members.table(
  'mastery_reviews',
  {
    id: uuid('id').primaryKey(),
    submissionId: uuid('submission_id')
      .notNull()
      .references(() => masterySubmissions.id, { onDelete: 'cascade' }),
    reviewerId: uuid('reviewer_id').notNull(),
    criteria: jsonb('criteria').$type<MasteryReviewInput['criteria']>().notNull(),
    credits: jsonb('credits').$type<MasteryReviewInput['credits']>().notNull(),
    feedback: text('feedback').notNull(),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }).notNull(),
  },
  (t) => [uniqueIndex('mastery_review_submission_uq').on(t.submissionId)],
)

export const masteryAwards = members.table(
  'mastery_awards',
  {
    userId: uuid('user_id').notNull(),
    accountId: uuid('account_id'),
    institutionProfileId: uuid('institution_profile_id').generatedAlwaysAs(
      sql`case when account_id is null then user_id else null end`,
    ),
    institutionOriginSha256: varchar('institution_origin_sha256', { length: 64 }),
    audience: text('audience').$type<'kids' | 'adult'>().notNull(),
    masteryId: text('mastery_id').$type<CreatorMasteryId>().notNull(),
    level: integer('level').$type<1 | 2 | 3>().notNull(),
    submissionId: uuid('submission_id')
      .notNull()
      .references(() => masterySubmissions.id, { onDelete: 'cascade' }),
    reviewId: uuid('review_id')
      .notNull()
      .references(() => masteryReviews.id, { onDelete: 'cascade' }),
    capabilities: jsonb('capabilities').$type<readonly CreatorCapability[]>().notNull().default([]),
    awardedAt: timestamp('awarded_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    ...institutionalSubjectConstraints(
      'mastery_awards',
      { ...t, subjectId: t.userId, creatorAccountSnapshotId: t.accountId },
      sql`${t.audience}='kids'`,
    ),
    primaryKey({ columns: [t.userId, t.audience, t.masteryId, t.level] }),
    check('mastery_award_level_check', sql`${t.level} between 1 and 3`),
  ],
)

/** Base para rebase exato dos rascunhos existentes na migração dos critérios. */
export const lessonCriteriaMigrationSnapshots = members.table(
  'lesson_criteria_migration_snapshots',
  {
    lessonId: uuid('lesson_id').primaryKey(),
    previousSections: jsonb('previous_sections').$type<LessonSection[]>().notNull(),
    migratedSections: jsonb('migrated_sections').$type<LessonSection[]>().notNull(),
  },
)

export const teacherBroadcasts = members.table('teacher_broadcasts', {
  id: uuid('id').primaryKey(),
  authorId: uuid('author_id').notNull(),
  authorName: text('author_name').notNull(),
  audience: jsonb('audience')
    .$type<import('../../../domain/ports/teacher-broadcast-repository.port').TeacherAudience>()
    .notNull(),
  title: varchar('title', { length: 160 }).notNull(),
  body: varchar('body', { length: 8000 }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  sentAt: timestamp('sent_at', { withTimezone: true }),
})

export const teacherBroadcastRecipients = members.table(
  'teacher_broadcast_recipients',
  {
    broadcastId: uuid('broadcast_id')
      .notNull()
      .references(() => teacherBroadcasts.id, { onDelete: 'cascade' }),
    profileId: uuid('profile_id').notNull(),
    accountId: uuid('account_id').notNull(),
    name: text('name').notNull(),
    accountName: text('account_name').notNull(),
    accountEmail: text('account_email').notNull(),
    threadId: uuid('thread_id').notNull(),
    status: text('status').$type<'pending' | 'delivered' | 'failed'>().notNull().default('pending'),
    deliveredAt: timestamp('delivered_at', { withTimezone: true }),
  },
  (t) => [
    primaryKey({ columns: [t.broadcastId, t.profileId] }),
    uniqueIndex('teacher_delivery_thread_uq').on(t.threadId),
    index('teacher_delivery_pending_idx').on(t.status, t.broadcastId),
  ],
)

export const teacherThreads = members.table(
  'teacher_threads',
  {
    id: uuid('id').primaryKey(),
    /** Aluno dono da conversa (perfil da criança no kids; a conta no adulto). */
    userId: uuid('user_id').notNull(),
    /** Conta responsável (kids: o pai; adulto: = user_id). Snapshot; null = legado/sem conta. */
    accountId: uuid('account_id'),
    audience: courseAudienceEnum('audience').notNull().default('kids'),
    contextType: teacherThreadContextEnum('context_type').notNull(),
    /** Snapshot SEM FK: blockId (entrega) | threadId do hub (Mural) | null (geral). */
    contextRef: text('context_ref'),
    broadcastId: uuid('broadcast_id').references(() => teacherBroadcasts.id, {
      onDelete: 'set null',
    }),
    workflowStatus: text('workflow_status')
      .$type<'waiting_teacher' | 'waiting_student' | 'resolved'>()
      .notNull()
      .default('waiting_student'),
    // Denormalizados p/ renderizar mesmo se a origem sumir (snapshot).
    courseId: uuid('course_id'),
    lessonId: uuid('lesson_id'),
    title: text('title'),
    lastMessageAt: timestamp('last_message_at', { withTimezone: true }).notNull(),
    studentLastReadAt: timestamp('student_last_read_at', { withTimezone: true }),
    teacherLastReadAt: timestamp('teacher_last_read_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    // Entrega/Mural = 1 conversa por (aluno, contexto, ref). O `general` fica FORA do
    // UNIQUE (NULL é distinto no índice único do Postgres → cada recado geral é sua
    // própria conversa). Índice PARCIAL `WHERE context_type <> 'general'`.
    // Jornada única (J2b-2b): o público entra na chave (adulto e perfil de UUID igual).
    uniqueIndex('teacher_threads_audience_context_uq')
      .on(t.userId, t.audience, t.contextType, t.contextRef)
      .where(sql`${t.contextType} <> 'general'`),
    // Caixa de entrada do ALUNO (por vitrine, mais recente primeiro).
    index('teacher_threads_user_lastmsg_idx').on(t.userId, t.audience, t.lastMessageAt),
    // Caixa de entrada do PROFESSOR (todas as conversas, mais recente primeiro).
    index('teacher_threads_lastmsg_idx').on(t.lastMessageAt),
  ],
)

export const teacherMessages = members.table(
  'teacher_messages',
  {
    id: uuid('id').primaryKey(),
    threadId: uuid('thread_id')
      .notNull()
      .references(() => teacherThreads.id, { onDelete: 'cascade' }),
    authorRole: teacherMessageRoleEnum('author_role').notNull(),
    /** Quem escreveu (staff userId no `teacher`; = user_id no `student`). Null tolerado. */
    authorId: uuid('author_id'),
    /** Nome de EXIBIÇÃO no envio (snapshot; renomear a equipe não reescreve o histórico). */
    authorName: text('author_name'),
    // 8000: o professor escreve markdown com print (URL) + trecho de código; o recado curto
    // do aluno cabe de sobra. Espelha os DTOs `TeacherThreadReplyBody`/`AdminTeacherThreadPostBody`.
    body: varchar('body', { length: 8000 }).notNull(),
    /**
     * Turno FALADO pela criança e transcrito pelo servidor (14/10/2026): o Admin avisa a equipe
     * para ler um erro de transcrição com boa vontade. `false` = digitado (e todo o legado).
     */
    spoken: boolean('spoken').notNull().default(false),
    helpContext:
      jsonb('help_context').$type<
        import('../../../domain/ports/teacher-thread-repository.port').TeacherHelpContext
      >(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  // Cobre o EXISTS de não-lido (thread + papel + data), a paginação do histórico
  // (`thread, created_at, id`) e a última mensagem por conversa da caixa.
  (t) => [
    index('teacher_messages_thread_idx').on(t.threadId, t.authorRole, t.createdAt),
    index('teacher_messages_thread_created_idx').on(t.threadId, t.createdAt, t.id),
  ],
)

/** Watermark de leitura por membro da equipe (não compartilhado entre professores). */
export const teacherThreadStaffReads = members.table(
  'teacher_thread_staff_reads',
  {
    threadId: uuid('thread_id')
      .notNull()
      .references(() => teacherThreads.id, { onDelete: 'cascade' }),
    staffUserId: uuid('staff_user_id').notNull(),
    readAt: timestamp('read_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.threadId, t.staffUserId] }),
    index('teacher_thread_staff_reads_staff_idx').on(t.staffUserId, t.readAt),
  ],
)

/** Canonical conversation replacement. Legacy threads remain inactive only after qualified cutover. */
export const learningConversations = members.table(
  'learning_conversations',
  {
    id: uuid('id').primaryKey(),
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    subjectId: uuid('subject_id').notNull(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id'),
    institutionProfileId: uuid('institution_profile_id').generatedAlwaysAs(
      sql`case when creator_account_snapshot_id is null then subject_id else null end`,
    ),
    institutionOriginSha256: varchar('institution_origin_sha256', { length: 64 }),
    audience: courseAudienceEnum('audience').notNull(),
    scopeKey: varchar('scope_key', { length: 200 }).notNull(),
    contextType: teacherThreadContextEnum('context_type').notNull(),
    contextRef: varchar('context_ref', { length: 500 }),
    broadcastId: uuid('broadcast_id'),
    workflowStatus: text('workflow_status')
      .$type<'waiting_teacher' | 'waiting_student' | 'resolved'>()
      .notNull(),
    lastMessageSequence: integer('last_message_sequence').notNull(),
    studentReadSequence: integer('student_read_sequence').notNull(),
    courseId: uuid('course_id'),
    lessonId: uuid('lesson_id'),
    title: text('title'),
    lastMessageAt: timestamp('last_message_at', { withTimezone: true }).notNull(),
    studentLastReadAt: timestamp('student_last_read_at', { withTimezone: true }),
    teacherLastReadAt: timestamp('teacher_last_read_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    ...institutionalSubjectConstraints(
      'learning_conversations',
      { ...t, subjectId: t.subjectId, creatorAccountSnapshotId: t.creatorAccountSnapshotId },
      sql`${t.subjectKind}='learner_profile'`,
    ),
    check(
      'learning_conversations_subject_check',
      sql`${t.subjectKind} in ('adult_account','learner_profile') and (${t.subjectKind}<>'adult_account' or ${t.creatorAccountSnapshotId}=${t.subjectId}) and (${t.subjectKind}<>'learner_profile' or ${t.audience}='kids')`,
    ),
    check(
      'learning_conversations_context_check',
      sql`(${t.contextType}='general' and ${t.contextRef} is null) or (${t.contextType}<>'general' and ${t.contextRef} is not null and length(${t.contextRef})>0)`,
    ),
    check('learning_conversations_scope_check', sql`${t.scopeKey} ~ '^[a-z0-9][a-z0-9:._/-]*$'`),
    check(
      'learning_conversations_workflow_check',
      sql`${t.workflowStatus} in ('waiting_teacher','waiting_student','resolved')`,
    ),
    check(
      'learning_conversations_sequence_check',
      sql`${t.lastMessageSequence}>=0 and ${t.studentReadSequence}>=0 and ${t.studentReadSequence}<=${t.lastMessageSequence}`,
    ),
    uniqueIndex('learning_conversations_context_uq')
      .on(t.subjectKind, t.subjectId, t.audience, t.scopeKey, t.contextType, t.contextRef)
      .where(sql`${t.contextType}<>'general'`),
    index('learning_conversations_subject_latest_idx').on(
      t.subjectKind,
      t.subjectId,
      t.audience,
      t.lastMessageAt,
    ),
    index('learning_conversations_latest_idx').on(t.lastMessageAt),
  ],
)

export const pedagogicalCreationEvents = members.table(
  'pedagogical_creation_events',
  {
    eventKey: varchar('event_key', { length: 64 }).primaryKey(),
    subjectKind: text('subject_kind').$type<'adult_account' | 'learner_profile'>().notNull(),
    subjectId: uuid('subject_id').notNull(),
    subjectGeneration: timestamp('subject_generation', {
      withTimezone: true,
      precision: 6,
      mode: 'string',
    }).notNull(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id'),
    tool: text('tool').$type<'pensa' | 'molda' | 'studio' | 'pinta'>().notNull(),
    itemId: varchar('item_id', { length: 64 }).notNull(),
    revision: integer('revision').notNull(),
    occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull(),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow(),
    source: text('source').$type<'native_commit' | 'pensa_board' | 'pensa_backfill'>().notNull(),
    sessionKey: varchar('session_key', { length: 64 }),
    effectiveBand: text('effective_band').$type<import('@sistemazero/core/age-bands').AgeBand>(),
    chronologicalBand:
      text('chronological_band').$type<import('@sistemazero/core/age-bands').AgeBand>(),
    bandSnapshotAt: timestamp('band_snapshot_at', { withTimezone: true }),
    guideEdition: text('guide_edition'),
    presentationVersion: integer('presentation_version'),
    documentVersion: integer('document_version').notNull(),
    policyRevision: text('policy_revision'),
    documentSha256: varchar('document_sha256', { length: 64 }),
    extensionVersions:
      jsonb('extension_versions').$type<readonly { id: string; version: string }[]>(),
    semanticSha256: varchar('semantic_sha256', { length: 64 }),
    hasContent: boolean('has_content'),
    contentChanged: boolean('content_changed'),
    firstProjectSave: boolean('first_project_save'),
    serverRevision: text('server_revision'),
    criteriaVersion: integer('criteria_version').notNull(),
  },
  (t) => [
    index('pedagogical_creation_events_subject_idx').on(
      t.subjectKind,
      t.subjectId,
      t.subjectGeneration,
      t.tool,
      t.itemId,
    ),
    index('pedagogical_creation_events_period_idx').on(t.occurredAt, t.tool, t.effectiveBand),
    check(
      'pedagogical_creation_events_revision_check',
      sql`${t.revision} >= 1 and ${t.documentVersion} >= 1 and ${t.criteriaVersion} >= 1`,
    ),
    check(
      'pedagogical_creation_events_subject_check',
      sql`${t.subjectKind} in ('adult_account','learner_profile')`,
    ),
    check(
      'pedagogical_creation_events_bands_check',
      sql`(${t.effectiveBand} is null or ${t.effectiveBand} in (${sqlList(AGE_BANDS)})) and (${t.chronologicalBand} is null or ${t.chronologicalBand} in (${sqlList(AGE_BANDS)}))`,
    ),
    check(
      'pedagogical_creation_events_tool_check',
      sql`${t.tool} in ('pensa','molda','studio','pinta')`,
    ),
  ],
)

export const pedagogicalObservations = members.table(
  'pedagogical_observations',
  {
    id: uuid().notNull(),
    revision: integer().notNull(),
    conversationId: uuid()
      .notNull()
      .references(() => learningConversations.id, { onDelete: 'cascade' }),
    record: jsonb()
      .$type<import('@sistemazero/core/pedagogical-observations').PedagogicalObservationRevision>()
      .notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.id, t.revision] }),
    index('pedagogical_observations_conversation_idx').on(t.conversationId),
    check('pedagogical_observations_revision_check', sql`${t.revision} >= 1`),
  ],
)

export const learningConversationMessages = members.table(
  'learning_conversation_messages',
  {
    id: uuid('id').primaryKey(),
    sequence: integer('sequence').notNull(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => learningConversations.id, { onDelete: 'cascade' }),
    authorRole: teacherMessageRoleEnum('author_role').notNull(),
    authorId: uuid('author_id'),
    authorName: text('author_name'),
    body: varchar('body', { length: 8000 }).notNull(),
    spoken: boolean('spoken').notNull(),
    helpContext:
      jsonb('help_context').$type<
        import('../../../domain/ports/teacher-thread-repository.port').TeacherHelpContext
      >(),
    /**
     * O segundo do vídeo da parte quando a pessoa perguntou (Lote 10 da melhoria do admin). Só a
     * triagem da equipe lê; o contrato da conversa que os apps leem não muda. Sem CHECK no banco
     * de propósito: validar um CHECK novo varreria a tabela inteira com trava; o comando da
     * conversa já confere 0 a 86400.
     */
    videoSecond: integer('video_second'),
    /** Purpose-specific receipt; imports have NULL. Each writer checks role and the full command. */
    request: jsonb('request').$type<
      | import('../../../domain/conversations/learning-conversation').LearningConversationPost
      | import('../../../domain/conversations/learning-conversation').StaffConversationReply
      | import('../../../domain/conversations/learning-conversation').StaffConversationStart
      | import('../../../domain/conversations/learning-conversation').StaffConversationSubmissionStart
      | import('../../../domain/conversations/system-team-broadcast').SystemTeamBroadcastMessageRequest
      | import('../../../domain/learning/hub-moderation-delivery').HubModerationMessageRequest
    >(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check('learning_conversation_messages_sequence_check', sql`${t.sequence}>0`),
    uniqueIndex('learning_conversation_messages_sequence_uq').on(t.conversationId, t.sequence),
    index('learning_conversation_messages_role_idx').on(t.conversationId, t.authorRole, t.sequence),
  ],
)

export const learningConversationStaffReads = members.table(
  'learning_conversation_staff_reads',
  {
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => learningConversations.id, { onDelete: 'cascade' }),
    staffUserId: uuid('staff_user_id').notNull(),
    readAt: timestamp('read_at', { withTimezone: true }).notNull(),
    readSequence: integer('read_sequence').notNull(),
  },
  (t) => [
    check('learning_conversation_staff_reads_sequence_check', sql`${t.readSequence}>=0`),
    primaryKey({ columns: [t.conversationId, t.staffUserId] }),
    index('learning_conversation_staff_reads_staff_idx').on(t.staffUserId, t.readAt),
  ],
)

/** Explicit durable purpose. No FK to a creator login or canonical identity that erasure may remove. */
export const systemTeamBroadcasts = members.table(
  'system_team_broadcasts',
  {
    id: uuid('id').primaryKey(),
    purpose: text('purpose').notNull(),
    actorId: uuid('actor_id').notNull(),
    command: jsonb('command')
      .$type<
        import('../../../domain/conversations/system-team-broadcast').PrepareSystemTeamBroadcast
      >()
      .notNull(),
    requestHash: varchar('request_hash', { length: 64 }).notNull(),
    state: text('state').$type<'draft' | 'confirmed' | 'cancelled'>().notNull(),
    preparedAuthority: jsonb('prepared_authority')
      .$type<import('@sistemazero/core/staff').ResolvedStaffConversationAuthorization>()
      .notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    confirmedAuthority:
      jsonb('confirmed_authority').$type<
        import('@sistemazero/core/staff').ResolvedStaffConversationAuthorization
      >(),
    confirmation:
      jsonb('confirmation').$type<
        import('../../../domain/conversations/system-team-broadcast').ConfirmSystemTeamBroadcast
      >(),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
  },
  (t) => [
    check(
      'system_team_broadcasts_state_check',
      sql`${t.purpose}='system_team_broadcast_v1' and ${t.state} in ('draft','confirmed','cancelled') and (${t.state}<>'draft' or (${t.confirmedAt} is null and ${t.confirmedAuthority} is null and ${t.confirmation} is null)) and ((${t.confirmedAt} is null and ${t.confirmedAuthority} is null and ${t.confirmation} is null) or (${t.confirmedAt} is not null and ${t.confirmedAuthority} is not null and ${t.confirmation} is not null)) and (${t.state}<>'confirmed' or ${t.confirmedAt} is not null) and ((${t.state}='cancelled')=(${t.cancelledAt} is not null))`,
    ),
    check('system_team_broadcasts_hash_check', sql`${t.requestHash} ~ '^[a-f0-9]{64}$'`),
    index('system_team_broadcasts_queue_idx').on(t.state, t.confirmedAt, t.id),
  ],
)

export const systemTeamBroadcastRecipients = members.table(
  'system_team_broadcast_recipients',
  {
    broadcastId: uuid('broadcast_id').notNull(),
    profileId: uuid('profile_id').notNull(),
    profileSnapshot: jsonb('profile_snapshot')
      .$type<
        import('../../../domain/conversations/system-team-broadcast').SystemTeamBroadcastProfile
      >()
      .notNull(),
    displayName: text('display_name').notNull(),
    conversationId: uuid('conversation_id').notNull(),
    messageId: uuid('message_id').notNull(),
    status: text('status').$type<'pending' | 'delivered' | 'cancelled'>().notNull(),
    cancellationReason:
      text('cancellation_reason').$type<
        import('../../../domain/conversations/system-team-broadcast').SystemTeamBroadcastCancellation
      >(),
    deliveredAt: timestamp('delivered_at', { withTimezone: true }),
  },
  (t) => [
    primaryKey({ columns: [t.broadcastId, t.profileId] }),
    foreignKey({
      name: 'system_team_broadcast_recipients_broadcast_fk',
      columns: [t.broadcastId],
      foreignColumns: [systemTeamBroadcasts.id],
    }).onDelete('cascade'),
    unique('system_team_broadcast_recipients_conversation_uq').on(t.conversationId),
    unique('system_team_broadcast_recipients_message_uq').on(t.messageId),
    check(
      'system_team_broadcast_recipients_state_check',
      sql`${t.status} in ('pending','delivered','cancelled') and ((${t.status}='delivered')=(${t.deliveredAt} is not null)) and ((${t.status}='cancelled')=(${t.cancellationReason} is not null))`,
    ),
    check(
      'system_team_broadcast_recipients_reason_check',
      sql`${t.cancellationReason} is null or ${t.cancellationReason} in ('profile_missing','profile_archived','admission_pending','custody_changed','identity_changed','profile_erased','author_removed','cancelled_by_author','license_ended','course_unavailable','learning_locked')`,
    ),
    index('system_team_broadcast_recipients_pending_idx').on(t.broadcastId, t.status, t.profileId),
  ],
)

/** Immutable administrative source captures. No learner classification is implied by these rows. */
export const conversationHistoryPlans = members.table(
  'conversation_history_plans',
  {
    id: uuid('id').primaryKey(),
    sourceVersion: varchar('source_version', { length: 40 }).notNull(),
    actorId: uuid('actor_id').notNull(),
    actorSessionSnapshotId: uuid('actor_session_snapshot_id').notNull(),
    actorVersion: integer('actor_version').notNull(),
    command: jsonb('command')
      .$type<
        import('../../../domain/conversations/conversation-history').CaptureConversationHistory
      >()
      .notNull(),
    requestHash: varchar('request_hash', { length: 64 }).notNull(),
    afterId: uuid('after_id'),
    upperBound: uuid('upper_bound'),
    itemCount: integer('item_count').notNull(),
    sourceHash: varchar('source_hash', { length: 64 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      'conversation_history_plans_source_check',
      sql`${t.sourceVersion}='teacher-conversations-v1'`,
    ),
    check('conversation_history_plans_actor_version_check', sql`${t.actorVersion}>=0`),
    check('conversation_history_plans_count_check', sql`${t.itemCount} between 0 and 200`),
    check(
      'conversation_history_plans_bounds_check',
      sql`(${t.itemCount}=0 and ${t.upperBound} is null) or (${t.itemCount}>0 and ${t.upperBound} is not null and (${t.afterId} is null or ${t.upperBound}>${t.afterId}))`,
    ),
    check(
      'conversation_history_plans_hash_check',
      sql`${t.requestHash} ~ '^[a-f0-9]{64}$' and ${t.sourceHash} ~ '^[a-f0-9]{64}$'`,
    ),
  ],
)

export const conversationHistoryItems = members.table(
  'conversation_history_items',
  {
    planId: uuid('plan_id')
      .notNull()
      .references(() => conversationHistoryPlans.id, { onDelete: 'cascade' }),
    conversationId: uuid('conversation_id').notNull(),
    sourceUserId: uuid('source_user_id').notNull(),
    historicalAccountId: uuid('historical_account_id'),
    audience: courseAudienceEnum('audience').notNull(),
    sourceHash: varchar('source_hash', { length: 64 }).notNull(),
    messageCount: integer('message_count').notNull(),
    staffReadCount: integer('staff_read_count').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.planId, t.conversationId] }),
    check('conversation_history_items_hash_check', sql`${t.sourceHash} ~ '^[a-f0-9]{64}$'`),
    check(
      'conversation_history_items_counts_check',
      sql`${t.messageCount}>=0 and ${t.staffReadCount}>=0`,
    ),
  ],
)

/** Immutable explicit review decisions. No message payload or automatic ownership inference. */
export const conversationHistoryClassifications = members.table(
  'conversation_history_classifications',
  {
    id: uuid('id').primaryKey(),
    planId: uuid('plan_id').notNull(),
    conversationId: uuid('conversation_id').notNull(),
    sourceUserId: uuid('source_user_id').notNull(),
    requestHash: varchar('request_hash', { length: 64 }).notNull(),
    planHash: varchar('plan_hash', { length: 64 }).notNull(),
    sourceHash: varchar('source_hash', { length: 64 }).notNull(),
    identityHash: varchar('identity_hash', { length: 64 }).notNull(),
    identityRecords: jsonb('identity_records')
      .$type<import('@sistemazero/core/learning-identity').HistoryIdentityInspection['records']>()
      .notNull(),
    state: text('state').$type<'classified' | 'needs_review'>().notNull(),
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id'),
    audience: courseAudienceEnum('audience').notNull(),
    scopeKey: varchar('scope_key', { length: 200 }),
    reason: varchar('reason', { length: 2000 }).notNull(),
    replacesId: uuid('replaces_id'),
    actorId: uuid('actor_id').notNull(),
    actorSessionSnapshotId: uuid('actor_session_snapshot_id').notNull(),
    actorVersion: integer('actor_version').notNull(),
    actorRole: text('actor_role').notNull(),
    authorityCheckedAt: timestamp('authority_checked_at', { withTimezone: true }).notNull(),
    authorityValidUntil: timestamp('authority_valid_until', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    foreignKey({
      name: 'conversation_history_classifications_item_fk',
      columns: [t.planId, t.conversationId],
      foreignColumns: [conversationHistoryItems.planId, conversationHistoryItems.conversationId],
    }).onDelete('restrict'),
    unique('conversation_history_classifications_identity_uq').on(t.planId, t.conversationId, t.id),
    index('conversation_history_classifications_subject_idx').on(t.subjectKind, t.sourceUserId),
    check(
      'conversation_history_classifications_state_check',
      sql`(${t.state}='needs_review' and ${t.subjectKind} is null and ${t.creatorAccountSnapshotId} is null and ${t.scopeKey} is null) or (${t.state}='classified' and ${t.subjectKind} is not null and ${t.subjectKind} in ('adult_account','learner_profile') and ${t.creatorAccountSnapshotId} is not null and ${t.scopeKey} is not null and ${t.scopeKey}='profile' and (${t.subjectKind}<>'adult_account' or ${t.creatorAccountSnapshotId}=${t.sourceUserId}) and (${t.subjectKind}<>'learner_profile' or ${t.audience}='kids'))`,
    ),
    check(
      'conversation_history_classifications_hash_check',
      sql`${t.requestHash} ~ '^[a-f0-9]{64}$' and ${t.planHash} ~ '^[a-f0-9]{64}$' and ${t.sourceHash} ~ '^[a-f0-9]{64}$' and ${t.identityHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      'conversation_history_classifications_evidence_check',
      sql`jsonb_typeof(${t.identityRecords})='array' and jsonb_array_length(${t.identityRecords})=1`,
    ),
    check(
      'conversation_history_classifications_actor_check',
      sql`${t.actorVersion}>=0 and ${t.actorRole} in ('admin','superadmin') and ${t.createdAt}>=${t.authorityCheckedAt} and ${t.createdAt}<${t.authorityValidUntil} and ${t.authorityValidUntil}<=${t.authorityCheckedAt}+interval '2 seconds'`,
    ),
    check('conversation_history_classifications_reason_check', sql`char_length(${t.reason})>0`),
  ],
)

/** One current decision per actual legacy conversation, across all captured cohorts. */
export const conversationHistoryClassificationHeads = members.table(
  'conversation_history_classification_heads',
  {
    conversationId: uuid('conversation_id').primaryKey(),
    planId: uuid('plan_id').notNull(),
    classificationId: uuid('classification_id').notNull(),
  },
  (t) => [
    foreignKey({
      name: 'conversation_history_classification_heads_decision_fk',
      columns: [t.planId, t.conversationId, t.classificationId],
      foreignColumns: [
        conversationHistoryClassifications.planId,
        conversationHistoryClassifications.conversationId,
        conversationHistoryClassifications.id,
      ],
    }).onDelete('restrict'),
  ],
)

/** Durable source transition evidence; does not classify or import any conversation. */
export const conversationSourceOperations = members.table(
  'conversation_source_operations',
  {
    id: uuid('id').primaryKey(),
    source: text('source').notNull(),
    expectedVersion: integer('expected_version').notNull(),
    version: integer('version').notNull(),
    mode: text('mode').$type<'legacy' | 'frozen' | 'canonical'>().notNull(),
    command: jsonb('command')
      .$type<
        import('../../../domain/conversations/conversation-source-control').ConversationSourceCommand
      >()
      .notNull(),
    requestHash: varchar('request_hash', { length: 64 }).notNull(),
    actorId: uuid('actor_id').notNull(),
    actorSessionSnapshotId: uuid('actor_session_snapshot_id').notNull(),
    actorVersion: integer('actor_version').notNull(),
    actorRole: text('actor_role').notNull(),
    authorityCheckedAt: timestamp('authority_checked_at', { withTimezone: true }).notNull(),
    authorityValidUntil: timestamp('authority_valid_until', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    unique('conversation_source_operations_version_uq').on(t.source, t.version, t.mode, t.id),
    unique('conversation_source_operations_source_version_uq').on(t.source, t.version),
    check(
      'conversation_source_operations_state_check',
      sql`${t.source}='teacher-conversations-v1' and ${t.mode} in ('legacy','frozen','canonical') and ${t.expectedVersion}>=0 and ${t.version}>0 and ${t.version}=${t.expectedVersion}+1`,
    ),
    check('conversation_source_operations_hash_check', sql`${t.requestHash} ~ '^[a-f0-9]{64}$'`),
    check(
      'conversation_source_operations_actor_check',
      sql`${t.actorVersion}>=0 and ${t.actorRole} in ('admin','superadmin') and ${t.createdAt}>=${t.authorityCheckedAt} and ${t.createdAt}<${t.authorityValidUntil} and ${t.authorityValidUntil}<=${t.authorityCheckedAt}+interval '2 seconds'`,
    ),
  ],
)
export const conversationSourceControls = members.table(
  'conversation_source_controls',
  {
    source: text('source').primaryKey(),
    mode: text('mode').$type<'legacy' | 'frozen' | 'canonical'>().notNull(),
    version: integer('version').notNull(),
    operationId: uuid('operation_id'),
  },
  (t) => [
    foreignKey({
      name: 'conversation_source_controls_operation_fk',
      columns: [t.source, t.version, t.mode, t.operationId],
      foreignColumns: [
        conversationSourceOperations.source,
        conversationSourceOperations.version,
        conversationSourceOperations.mode,
        conversationSourceOperations.id,
      ],
    }).onDelete('restrict'),
    check(
      'conversation_source_controls_state_check',
      sql`${t.source}='teacher-conversations-v1' and ${t.mode} in ('legacy','frozen','canonical') and ((${t.version}=0 and ${t.mode}='legacy' and ${t.operationId} is null) or (${t.version}>0 and ${t.operationId} is not null))`,
    ),
  ],
)

/** Private migration copy, not a disaster backup. Retention erases payload and preserves its receipt. */
export const conversationHistoryBackups = members.table(
  'conversation_history_backups',
  {
    id: uuid('id').primaryKey(),
    sourceVersion: text('source_version').notNull(),
    planId: uuid('plan_id').notNull(),
    conversationId: uuid('conversation_id').notNull(),
    sourceUserId: uuid('source_user_id').notNull(),
    classificationPlanId: uuid('classification_plan_id').notNull(),
    classificationId: uuid('classification_id').notNull(),
    freezeVersion: integer('freeze_version').notNull(),
    sourceHash: varchar('source_hash', { length: 64 }).notNull(),
    requestHash: varchar('request_hash', { length: 64 }).notNull(),
    identityHash: varchar('identity_hash', { length: 64 }).notNull(),
    identityRecords: jsonb('identity_records')
      .$type<import('@sistemazero/core/learning-identity').HistoryIdentityInspection['records']>()
      .notNull(),
    command: jsonb('command')
      .$type<
        import('../../../domain/conversations/conversation-history-backup').BackupConversationHistory
      >()
      .notNull(),
    payload: jsonb('payload').$type<unknown>(),
    messageCount: integer('message_count').notNull(),
    staffReadCount: integer('staff_read_count').notNull(),
    actorId: uuid('actor_id').notNull(),
    actorSessionSnapshotId: uuid('actor_session_snapshot_id').notNull(),
    actorVersion: integer('actor_version').notNull(),
    actorRole: text('actor_role').notNull(),
    authorityCheckedAt: timestamp('authority_checked_at', { withTimezone: true }).notNull(),
    authorityValidUntil: timestamp('authority_valid_until', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    purgedAt: timestamp('purged_at', { withTimezone: true }),
    purgeReason: text('purge_reason').$type<'retention' | 'erasure'>(),
    purgeOperationId: uuid('purge_operation_id'),
  },
  (t) => [
    foreignKey({
      name: 'conversation_history_backups_item_fk',
      columns: [t.planId, t.conversationId],
      foreignColumns: [conversationHistoryItems.planId, conversationHistoryItems.conversationId],
    }).onDelete('restrict'),
    foreignKey({
      name: 'conversation_history_backups_classification_fk',
      columns: [t.classificationPlanId, t.conversationId, t.classificationId],
      foreignColumns: [
        conversationHistoryClassifications.planId,
        conversationHistoryClassifications.conversationId,
        conversationHistoryClassifications.id,
      ],
    }).onDelete('restrict'),
    index('conversation_history_backups_expiry_idx')
      .on(t.expiresAt, t.id)
      .where(sql`${t.payload} is not null`),
    check(
      'conversation_history_backups_state_check',
      sql`${t.sourceVersion}='teacher-conversations-v1' and ${t.freezeVersion}>0 and ${t.messageCount}>=0 and ${t.staffReadCount}>=0 and ((${t.payload} is not null and ${t.purgedAt} is null and ${t.purgeReason} is null and ${t.purgeOperationId} is null) or (${t.payload} is null and ${t.purgedAt} is not null and ${t.purgeReason} is not null and ((${t.purgeReason}='retention' and ${t.purgeOperationId} is null and ${t.purgedAt}>=${t.expiresAt}) or (${t.purgeReason}='erasure' and ${t.purgeOperationId} is not null and ${t.purgedAt}>=${t.createdAt}))))`,
    ),
    check(
      'conversation_history_backups_retention_check',
      sql`${t.expiresAt}>=${t.createdAt}+interval '24 hours' and ${t.expiresAt}<=${t.createdAt}+interval '720 hours'`,
    ),
    check(
      'conversation_history_backups_hash_check',
      sql`${t.requestHash} ~ '^[a-f0-9]{64}$' and ${t.sourceHash} ~ '^[a-f0-9]{64}$' and ${t.identityHash} ~ '^[a-f0-9]{64}$' and (${t.payload} is null or encode(sha256(convert_to(${t.payload}::text,'UTF8')),'hex')=${t.sourceHash})`,
    ),
    check(
      'conversation_history_backups_payload_check',
      sql`${t.payload} is null or (coalesce(jsonb_typeof(${t.payload}),'')='object' and coalesce(jsonb_typeof(${t.payload}->'thread'),'')='object' and coalesce(${t.payload}->'thread'->>'id','')=${t.conversationId}::text and coalesce(${t.payload}->'thread'->>'user_id','')=${t.sourceUserId}::text and coalesce(jsonb_typeof(${t.payload}->'messages'),'')='array' and coalesce(jsonb_typeof(${t.payload}->'staffReads'),'')='array' and jsonb_array_length(${t.payload}->'messages')=${t.messageCount} and jsonb_array_length(${t.payload}->'staffReads')=${t.staffReadCount})`,
    ),
    check(
      'conversation_history_backups_identity_check',
      sql`jsonb_typeof(${t.identityRecords})='array' and jsonb_array_length(${t.identityRecords})=1`,
    ),
    check(
      'conversation_history_backups_actor_check',
      sql`${t.actorVersion}>=0 and ${t.actorRole} in ('admin','superadmin') and ${t.createdAt}>=${t.authorityCheckedAt} and ${t.createdAt}<${t.authorityValidUntil} and ${t.authorityValidUntil}<=${t.authorityCheckedAt}+interval '2 seconds'`,
    ),
  ],
)

/** Completed one-item import receipt. No FK to canonical rows that V2 may erase later. */
export const conversationHistoryImports = members.table(
  'conversation_history_imports',
  {
    id: uuid('id').primaryKey(),
    sourceVersion: text('source_version').notNull(),
    targetVersion: text('target_version').notNull(),
    planId: uuid('plan_id').notNull(),
    conversationId: uuid('conversation_id').notNull(),
    sourceUserId: uuid('source_user_id').notNull(),
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id').notNull(),
    audience: courseAudienceEnum('audience').notNull(),
    scopeKey: text('scope_key').notNull(),
    classificationPlanId: uuid('classification_plan_id').notNull(),
    classificationId: uuid('classification_id').notNull(),
    backupId: uuid('backup_id').notNull(),
    freezeVersion: integer('freeze_version').notNull(),
    sourceHash: varchar('source_hash', { length: 64 }).notNull(),
    targetHash: varchar('target_hash', { length: 64 }).notNull(),
    resultHash: varchar('result_hash', { length: 64 }).notNull(),
    requestHash: varchar('request_hash', { length: 64 }).notNull(),
    identityHash: varchar('identity_hash', { length: 64 }).notNull(),
    identityRecords: jsonb('identity_records')
      .$type<import('@sistemazero/core/learning-identity').HistoryIdentityInspection['records']>()
      .notNull(),
    command: jsonb('command')
      .$type<
        import('../../../domain/conversations/conversation-history-import').ImportConversationHistory
      >()
      .notNull(),
    messageCount: integer('message_count').notNull(),
    staffReadCount: integer('staff_read_count').notNull(),
    actorId: uuid('actor_id').notNull(),
    actorSessionSnapshotId: uuid('actor_session_snapshot_id').notNull(),
    actorVersion: integer('actor_version').notNull(),
    actorRole: text('actor_role').notNull(),
    authorityCheckedAt: timestamp('authority_checked_at', { withTimezone: true }).notNull(),
    authorityValidUntil: timestamp('authority_valid_until', { withTimezone: true }).notNull(),
    importedAt: timestamp('imported_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    unique('conversation_history_imports_conversation_uq').on(t.conversationId),
    foreignKey({
      name: 'conversation_history_imports_backup_fk',
      columns: [t.backupId],
      foreignColumns: [conversationHistoryBackups.id],
    }).onDelete('restrict'),
    foreignKey({
      name: 'conversation_history_imports_item_fk',
      columns: [t.planId, t.conversationId],
      foreignColumns: [conversationHistoryItems.planId, conversationHistoryItems.conversationId],
    }).onDelete('restrict'),
    foreignKey({
      name: 'conversation_history_imports_classification_fk',
      columns: [t.classificationPlanId, t.conversationId, t.classificationId],
      foreignColumns: [
        conversationHistoryClassifications.planId,
        conversationHistoryClassifications.conversationId,
        conversationHistoryClassifications.id,
      ],
    }).onDelete('restrict'),
    check(
      'conversation_history_imports_namespace_check',
      sql`${t.subjectKind} in ('adult_account','learner_profile') and ${t.scopeKey}='profile' and (${t.subjectKind}<>'adult_account' or ${t.creatorAccountSnapshotId}=${t.sourceUserId}) and (${t.subjectKind}<>'learner_profile' or ${t.audience}='kids')`,
    ),
    check(
      'conversation_history_imports_source_check',
      sql`${t.sourceVersion}='teacher-conversations-v1' and ${t.targetVersion}='learning-conversations-v1' and ${t.freezeVersion}>0 and ${t.messageCount}>=0 and ${t.staffReadCount}>=0`,
    ),
    check(
      'conversation_history_imports_hash_check',
      sql`${t.sourceHash} ~ '^[a-f0-9]{64}$' and ${t.targetHash} ~ '^[a-f0-9]{64}$' and ${t.resultHash} ~ '^[a-f0-9]{64}$' and ${t.requestHash} ~ '^[a-f0-9]{64}$' and ${t.identityHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      'conversation_history_imports_identity_check',
      sql`jsonb_typeof(${t.identityRecords})='array' and jsonb_array_length(${t.identityRecords})=1`,
    ),
    check(
      'conversation_history_imports_actor_check',
      sql`${t.actorVersion}>=0 and ${t.actorRole} in ('admin','superadmin') and ${t.importedAt}>=${t.authorityCheckedAt} and ${t.importedAt}<${t.authorityValidUntil} and ${t.authorityValidUntil}<=${t.authorityCheckedAt}+interval '2 seconds'`,
    ),
  ],
)

// ── Zappy do Studio: histórico por PERFIL + projeto local ───────────────────
// O snapshot do projeto NUNCA é persistido. Só pergunta, resposta validada e
// metadados agregáveis; `expires_at` é renovado no uso (retenção deslizante 30d).
export const zappyConversations = members.table(
  'zappy_conversations',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    accountId: uuid('account_id').notNull(),
    projectId: varchar('project_id', { length: 128 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('zappy_conversations_profile_project_uq').on(t.userId, t.projectId),
    index('zappy_conversations_account_idx').on(t.accountId),
    index('zappy_conversations_expiry_idx').on(t.expiresAt),
  ],
)

export const zappyMessages = members.table(
  'zappy_messages',
  {
    id: uuid('id').primaryKey(),
    conversationId: uuid('conversation_id')
      .notNull()
      .references(() => zappyConversations.id, { onDelete: 'cascade' }),
    replyToId: uuid('reply_to_id').references((): AnyPgColumn => zappyMessages.id, {
      onDelete: 'cascade',
    }),
    clientMessageId: uuid('client_message_id'),
    role: varchar('role', { length: 16 }).notNull(),
    programmingLanguage: varchar('programming_language', {
      length: 16,
      enum: ['javascript', 'python'],
    })
      .notNull()
      .default('javascript'),
    content: text('content').notNull(),
    response: jsonb('response').$type<Record<string, unknown> | null>(),
    scope: varchar('scope', { length: 40 }),
    latencyMs: integer('latency_ms'),
    outcome: varchar('outcome', { length: 24 }),
    useful: boolean('useful'),
    feedbackAt: timestamp('feedback_at', { withTimezone: true }),
    processingUntil: timestamp('processing_until', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('zappy_messages_conversation_created_idx').on(t.conversationId, t.createdAt, t.id),
    uniqueIndex('zappy_messages_client_id_uq')
      .on(t.conversationId, t.clientMessageId)
      .where(sql`${t.clientMessageId} is not null`),
    uniqueIndex('zappy_messages_reply_uq').on(t.replyToId).where(sql`${t.replyToId} is not null`),
    check('zappy_messages_role_ck', sql`${t.role} in ('user', 'assistant')`),
    check('zappy_messages_language_ck', sql`${t.programmingLanguage} in ('javascript', 'python')`),
  ],
)

// Fontes didáticas pesquisáveis. Conteúdo publicado (não conversa infantil).
export const zappyKnowledgeSources = members.table(
  'zappy_knowledge_sources',
  {
    id: uuid('id').primaryKey(),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    blockId: uuid('block_id').references(() => lessonBlocks.id, { onDelete: 'cascade' }),
    blockRevision: varchar('block_revision', { length: 32 }),
    sourceType: varchar('source_type', { length: 32 }).notNull(),
    sourceRef: text('source_ref').notNull(),
    contentHash: varchar('content_hash', { length: 64 }).notNull(),
    status: varchar('status', { length: 24 }).notNull(),
    error: text('error'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('zappy_knowledge_source_uq').on(t.lessonId, t.sourceType, t.sourceRef),
    index('zappy_knowledge_course_lesson_idx').on(t.courseId, t.lessonId),
    index('zappy_knowledge_block_idx').on(t.blockId),
    index('zappy_knowledge_status_idx').on(t.status),
  ],
)

export const zappyKnowledgeChunks = members.table(
  'zappy_knowledge_chunks',
  {
    id: uuid('id').primaryKey(),
    sourceId: uuid('source_id')
      .notNull()
      .references(() => zappyKnowledgeSources.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
    content: text('content').notNull(),
    normalizedText: text('normalized_text').notNull(),
  },
  (t) => [
    uniqueIndex('zappy_knowledge_chunk_position_uq').on(t.sourceId, t.position),
    index('zappy_knowledge_chunk_source_idx').on(t.sourceId),
  ],
)

// ── Uso de IA por CONTA (quota diária/mensal — 07/2026) ─────────────────────
// Contador do uso de IA paga pelo SERVIDOR (Pensa chat/sínteses, descrição do
// Mural, recursos futuros), keyado pela CONTA (kids: a conta responsável — irmãos
// da mesma conta dividem o teto; adulto: a própria conta). 1 linha por
// (conta, dia civil SP, feature); o teto MENSAL é derivado por SUM do mês (≤ ~93
// linhas/conta/mês — barato). `feature` na PK dá o breakdown de custo por recurso
// no admin sem tabela extra. Os LIMITES vivem no use case (env AI_LIMIT_*), não
// no banco — padrão da casa (ver MAX_ACTIVE_PROJECTS do Pensa). `privileged`
// espelha o snapshot de equipe da gamificação: equipe NUNCA é recusada, mas o
// consumo fica visível/filtrável no admin.
export const aiUsageDaily = members.table(
  'ai_usage_daily',
  {
    accountId: uuid('account_id').notNull(),
    // Dia civil de São Paulo `YYYY-MM-DD` — MESMA régua do streak. ⚠️ mode:'string'
    // (como `last_activity_date`): mode:'date' deslocaria o dia no round-trip UTC.
    day: date('day', { mode: 'string' }).notNull(),
    feature: varchar('feature', { length: 40 }).notNull(),
    used: integer('used').notNull().default(0),
    privileged: boolean('privileged').notNull().default(false),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ name: 'ai_usage_daily_pk', columns: [t.accountId, t.day, t.feature] }),
    // Agregados do admin (totais do dia/mês varrem por `day`, não por conta).
    index('ai_usage_daily_day_idx').on(t.day),
  ],
)

// ── Lembrete de renovação (anual à vista) ───────────────────────────────────
// Dedupe do e-mail "seu acesso vence em breve": 1 lembrete por (matrícula, data
// de vencimento). Keyar TAMBÉM na data faz um EXTEND admin (validade nova) gerar
// um lembrete novo — comportamento desejado. Marcado APÓS o envio (crash-safety;
// o dedupe do messaging por idempotencyKey absorve o retry).
export const renewalRemindersSent = members.table(
  'renewal_reminders_sent',
  {
    entitlementId: uuid('entitlement_id').notNull(),
    // Data (UTC `YYYY-MM-DD`) do vencimento LEMBRADO. mode:'string' (regra da casa).
    expiresOn: date('expires_on', { mode: 'string' }).notNull(),
    sentAt: timestamp('sent_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ name: 'renewal_reminders_sent_pk', columns: [t.entitlementId, t.expiresOn] }),
  ],
)

// ── Ciclo de vida de acessos fixos ──────────────────────────────────────────
// Diferente do lembrete anual, um mesmo vencimento pode gerar mais de uma
// mensagem (7 dias, 3 dias, expirou e marcos comportamentais). A terceira parte
// da chave preserva cada envio sem sobrecarregar `renewal_reminders_sent`.
export const entitlementLifecycleMessagesSent = members.table(
  'entitlement_lifecycle_messages_sent',
  {
    entitlementId: uuid('entitlement_id')
      .notNull()
      .references(() => entitlements.id, { onDelete: 'cascade' }),
    expiresOn: date('expires_on', { mode: 'string' }).notNull(),
    messageKind: text('message_kind').notNull(),
    sentAt: timestamp('sent_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({
      name: 'entitlement_lifecycle_messages_sent_pk',
      columns: [t.entitlementId, t.expiresOn, t.messageKind],
    }),
  ],
)

// ── Desafio do mês — tema gerenciável pelo admin (07/2026) ──────────────────
// Biblioteca de temas CUSTOM criados pelo professor + override do tema por mês.
// Sem override, o tema vem do sorteio determinístico em código (fallback,
// domain/gamification/challenges.ts). Temas custom NUNCA entram no pool do
// sorteio (decisão da usuária: o módulo % 12 fica estável).
export const challengeCustomThemes = members.table('challenge_custom_themes', {
  id: uuid('id').primaryKey(),
  emoji: text('emoji').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  // Arquivado sai da lista de ESCOLHA, mas segue valendo em mês que o referencia.
  archived: boolean('archived').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
})

export const challengeMonthOverrides = members.table(
  'challenge_month_overrides',
  {
    // `m:YYYY-MM` (mês civil de SP) — a MESMA régua do ledger e do hub.
    monthKey: text('month_key').primaryKey(),
    // Snapshot do slug do catálogo EM CÓDIGO (sem FK: o catálogo não é tabela).
    builtinSlug: text('builtin_slug'),
    // RESTRICT (default): tema custom referenciado não é deletável — só arquiva.
    customThemeId: uuid('custom_theme_id').references(() => challengeCustomThemes.id),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
    // Auditoria leve (quem definiu por último; o audit do gateway é a trilha real).
    updatedByUserId: uuid('updated_by_user_id'),
  },
  (t) => [
    check(
      'challenge_month_overrides_one_theme',
      sql`(${t.builtinSlug} IS NULL) <> (${t.customThemeId} IS NULL)`,
    ),
  ],
)

// ── "Como fazer": a biblioteca de ajuda do Kids (26/09/2026) ─────────────────
// Tutoriais curtos por TAREFA ("Como ver meu jogo na Pré-visualização"), separados dos
// cursos de propósito: SEM FK para `lessons`, sem progresso, sem XP, sem quiz. Guardar como
// aula puxaria o ledger de XP, a contagem de aulas publicadas, a trava de matrícula e a
// reconciliação do Zappy (que apaga fonte sem bloco publicado). Qualquer conta ATIVA lê o
// publicado (gate no gateway, não aqui). A coleção mora no banco (decisão da dona): o admin
// cria, renomeia, reordena e arquiva; ícone e cor são allowlists do core.
export const helpCollections = members.table(
  'help_collections',
  {
    id: uuid('id').primaryKey(),
    slug: varchar('slug', { length: 80 }).notNull(),
    title: varchar('title', { length: 60 }).notNull(),
    description: varchar('description', { length: 240 }).notNull().default(''),
    icon: varchar('icon', { length: 32 }).notNull(),
    tone: varchar('tone', { length: 32 }).notNull(),
    position: integer('position').notNull().default(0),
    status: varchar('status', { length: 16 }).notNull().default('active'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('help_collections_slug_uq').on(t.slug),
    check('help_collections_status_check', sql`${t.status} in ('active', 'archived')`),
  ],
)

// O tutorial é um JSON inteiro em duas cópias: o admin edita `draft`; "Publicar" copia para
// `published` (a criança lê SÓ essa) e grava `published_search_text`, o texto achatado e
// normalizado que a busca do kids (no navegador) e a do Zappy (tsvector, índice criado à mão
// na migration) leem. `revision` é o lock otimista do PATCH (`expectedRevision`), inteiro
// porque viaja no corpo. RESTRICT na coleção: coleção com tutorial não é apagável, só arquiva.
export const helpTutorials = members.table(
  'help_tutorials',
  {
    id: uuid('id').primaryKey(),
    slug: varchar('slug', { length: 80 }).notNull(),
    collectionId: uuid('collection_id')
      .notNull()
      .references(() => helpCollections.id),
    status: varchar('status', { length: 16 }).notNull().default('draft'),
    draft: jsonb('draft').$type<HelpTutorialDocument>().notNull(),
    published: jsonb('published').$type<HelpTutorialDocument>(),
    publishedSearchText: text('published_search_text'),
    revision: integer('revision').notNull().default(1),
    position: integer('position').notNull().default(0),
    createdBy: uuid('created_by'),
    updatedBy: uuid('updated_by'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
    publishedAt: timestamp('published_at', { withTimezone: true }),
  },
  (t) => [
    uniqueIndex('help_tutorials_slug_uq').on(t.slug),
    index('help_tutorials_status_collection_idx').on(t.status, t.collectionId, t.position),
    check('help_tutorials_status_check', sql`${t.status} in ('draft', 'published', 'archived')`),
    check(
      'help_tutorials_published_pair',
      sql`(${t.status} = 'published') = (${t.published} is not null)`,
    ),
  ],
)

// Biblioteca adulta: mesmo contrato editorial, dados independentes do Kids.
export const adultHelpCollections = members.table(
  'adult_help_collections',
  {
    id: uuid('id').primaryKey(),
    slug: varchar('slug', { length: 80 }).notNull(),
    title: varchar('title', { length: 60 }).notNull(),
    description: varchar('description', { length: 240 }).notNull().default(''),
    icon: varchar('icon', { length: 32 }).notNull(),
    tone: varchar('tone', { length: 32 }).notNull(),
    position: integer('position').notNull().default(0),
    status: varchar('status', { length: 16 }).notNull().default('active'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('adult_help_collections_slug_uq').on(t.slug),
    check('adult_help_collections_status_check', sql`${t.status} in ('active', 'archived')`),
  ],
)

// O tutorial é um JSON inteiro em duas cópias: o admin edita `draft`; "Publicar" copia para
// `published` (a criança lê SÓ essa) e grava `published_search_text`, o texto achatado e
// normalizado que a busca do kids (no navegador) e a do Zappy (tsvector, índice criado à mão
// na migration) leem. `revision` é o lock otimista do PATCH (`expectedRevision`), inteiro
// porque viaja no corpo. RESTRICT na coleção: coleção com tutorial não é apagável, só arquiva.
export const adultHelpTutorials = members.table(
  'adult_help_tutorials',
  {
    id: uuid('id').primaryKey(),
    slug: varchar('slug', { length: 80 }).notNull(),
    collectionId: uuid('collection_id')
      .notNull()
      .references(() => adultHelpCollections.id),
    status: varchar('status', { length: 16 }).notNull().default('draft'),
    draft: jsonb('draft').$type<HelpTutorialDocument>().notNull(),
    published: jsonb('published').$type<HelpTutorialDocument>(),
    publishedSearchText: text('published_search_text'),
    revision: integer('revision').notNull().default(1),
    position: integer('position').notNull().default(0),
    createdBy: uuid('created_by'),
    updatedBy: uuid('updated_by'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
    publishedAt: timestamp('published_at', { withTimezone: true }),
  },
  (t) => [
    index('adult_help_tutorials_search_idx').using(
      'gin',
      sql`to_tsvector('portuguese', coalesce(${t.publishedSearchText}, ''))`,
    ),
    uniqueIndex('adult_help_tutorials_slug_uq').on(t.slug),
    index('adult_help_tutorials_status_collection_idx').on(t.status, t.collectionId, t.position),
    check(
      'adult_help_tutorials_status_check',
      sql`${t.status} in ('draft', 'published', 'archived')`,
    ),
    check(
      'adult_help_tutorials_published_pair',
      sql`(${t.status} = 'published') = (${t.published} is not null)`,
    ),
  ],
)

// ── "Guardado na sua conta": criações do Estúdio Completo e do Pinta (18/08/2026) ──
// ÍNDICE das criações que os editores LIVRES sobem sozinhos depois do autosave. O
// blob (o `Project` do Estúdio / o `.pinta.json` do desenho, gzip) vive no R2 UGC
// privado (chave em `storage_ref`); aqui só metadados. Uma linha por (perfil,
// ferramenta, id do item — preservado, é o vínculo com o IndexedDB e com o
// `pensa-<id>`); reenvio = reserva (`pending_*`) + commit, com `revision` crescente.
// `deleted_at` = lixeira lógica (a linha fica para um restauro futuro do índice; o blob é solto
// — `storage_ref` zerado, o BFF apaga do R2 — e a lista não devolve).
//
// ⚠️ As colunas que a lista MOSTRA (name, kind, item_updated_at, thumb, deleted_at,
// revision, bytes, storage_ref) só mudam no COMMIT. A reserva escreve só em `pending_*`
// e em `last_reserved_revision`.
// ⚠️ Espelho de `CREATION_TOOLS` (domínio): valor novo SEMPRE no fim + migration própria com
// `ADD VALUE IF NOT EXISTS` (`0065_pinta_block`, `0072_molda_creation_tool`).
// `lesson-studio`/`lesson-pinta` (10/10/2026, `0100`): o rascunho do Estúdio e do Pinta DENTRO
// da fase, um item por bloco.

/**
 * Identidade imutável da chave física, separada da audiência histórica e do catálogo.
 * Não depende da sobrevivência do item: a compactação de uma lápide não libera seu sujeito.
 * Nenhuma linha antiga é adotada por leitura ou por uma reserva posterior.
 */
export const creationSubjectBindings = members.table(
  'creation_subject_bindings',
  {
    userId: uuid('user_id').notNull(),
    physicalAudience: text('physical_audience').$type<CourseAudience>().notNull(),
    scope: text('scope').$type<'item' | 'inventory' | 'causal_unit'>().notNull(),
    tool: creationToolEnum('tool').notNull(),
    scopeRef: varchar('scope_ref', { length: 64 }).notNull(),
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id').notNull(),
    source: text('source').$type<'native_reservation' | 'reviewed_history'>().notNull(),
    decisionId: uuid('decision_id'),
    sourceHash: varchar('source_hash', { length: 64 }),
    boundAt: timestamp('bound_at', { withTimezone: true, precision: 6 }).notNull(),
    bindingHash: varchar('binding_hash', { length: 64 }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.physicalAudience, t.scope, t.tool, t.scopeRef] }),
    check(
      'creation_subject_bindings_audience_check',
      sql`${t.physicalAudience} in ('adult','kids')`,
    ),
    check(
      'creation_subject_bindings_kind_check',
      sql`${t.subjectKind} in ('adult_account','learner_profile')`,
    ),
    check(
      'creation_subject_bindings_origin_check',
      sql`${t.subjectKind}<>'adult_account' or ${t.creatorAccountSnapshotId}=${t.userId}`,
    ),
    check(
      'creation_subject_bindings_scope_check',
      sql`(
      (${t.scope}='item' and length(${t.scopeRef})>0)
      or (${t.scope}='inventory' and ${t.scopeRef}='')
      or (${t.scope}='causal_unit' and ${t.tool}='pinta' and ${t.scopeRef} ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')
    ) is true`,
    ),
    check(
      'creation_subject_bindings_source_check',
      sql`(
      (${t.source}='native_reservation' and ${t.decisionId} is null and ${t.sourceHash} is null)
      or (${t.source}='reviewed_history' and ${t.decisionId} is not null and ${t.sourceHash} ~ '^[0-9a-f]{64}$')
    ) is true`,
    ),
    check('creation_subject_bindings_hash_check', sql`${t.bindingHash} ~ '^[0-9a-f]{64}$'`),
    foreignKey({
      name: 'creation_binding_decision_fk',
      columns: [
        t.decisionId,
        t.userId,
        t.physicalAudience,
        t.scope,
        t.tool,
        t.scopeRef,
        t.subjectKind,
        t.creatorAccountSnapshotId,
        t.sourceHash,
      ],
      foreignColumns: [
        creationHistoryDecisions.id,
        creationHistoryDecisions.userId,
        creationHistoryDecisions.physicalAudience,
        creationHistoryDecisions.scope,
        creationHistoryDecisions.tool,
        creationHistoryDecisions.scopeRef,
        creationHistoryDecisions.targetKind,
        creationHistoryDecisions.targetCreatorAccountSnapshotId,
        creationHistoryDecisions.sourceHash,
      ],
    }),
  ],
)

/**
 * Virada, lote V7a: a renovação de um vínculo revisado. Num freeze novo depois de uma volta ao
 * legado, a chave cujo V1 mudou ganha uma decisão nova; o vínculo antigo fica imutável e a
 * renovação registra a decisão e o hash novos. O vínculo efetivo é a renovação mais nova. Mesmo
 * sujeito e criador sempre (trocar de dono é outra classificação). Sai junto com o vínculo.
 */
export const creationSubjectBindingRenewals = members.table(
  'creation_subject_binding_renewals',
  {
    userId: uuid('user_id').notNull(),
    physicalAudience: text('physical_audience').$type<CourseAudience>().notNull(),
    scope: text('scope').$type<'item' | 'inventory' | 'causal_unit'>().notNull(),
    tool: creationToolEnum('tool').notNull(),
    scopeRef: varchar('scope_ref', { length: 64 }).notNull(),
    renewalSeq: integer('renewal_seq').notNull(),
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id').notNull(),
    decisionId: uuid('decision_id').notNull(),
    sourceHash: varchar('source_hash', { length: 64 }).notNull(),
    previousBindingHash: varchar('previous_binding_hash', { length: 64 }).notNull(),
    freezeOperationId: uuid('freeze_operation_id').notNull(),
    freezeMode: text('freeze_mode').$type<'frozen'>().notNull(),
    freezeVersion: integer('freeze_version').notNull(),
    unfreezeId: uuid('unfreeze_id').notNull(),
    renewedAt: timestamp('renewed_at', { withTimezone: true, precision: 6 }).notNull(),
    renewalHash: varchar('renewal_hash', { length: 64 }).notNull(),
  },
  (t) => [
    primaryKey({
      name: 'creation_subject_binding_renewals_pk',
      columns: [t.userId, t.physicalAudience, t.scope, t.tool, t.scopeRef, t.renewalSeq],
    }),
    foreignKey({
      name: 'creation_binding_renewal_binding_fk',
      columns: [t.userId, t.physicalAudience, t.scope, t.tool, t.scopeRef],
      foreignColumns: [
        creationSubjectBindings.userId,
        creationSubjectBindings.physicalAudience,
        creationSubjectBindings.scope,
        creationSubjectBindings.tool,
        creationSubjectBindings.scopeRef,
      ],
    }).onDelete('cascade'),
    foreignKey({
      name: 'creation_binding_renewal_decision_fk',
      columns: [
        t.decisionId,
        t.userId,
        t.physicalAudience,
        t.scope,
        t.tool,
        t.scopeRef,
        t.subjectKind,
        t.creatorAccountSnapshotId,
        t.sourceHash,
      ],
      foreignColumns: [
        creationHistoryDecisions.id,
        creationHistoryDecisions.userId,
        creationHistoryDecisions.physicalAudience,
        creationHistoryDecisions.scope,
        creationHistoryDecisions.tool,
        creationHistoryDecisions.scopeRef,
        creationHistoryDecisions.targetKind,
        creationHistoryDecisions.targetCreatorAccountSnapshotId,
        creationHistoryDecisions.sourceHash,
      ],
    }),
    foreignKey({
      name: 'creation_binding_renewal_freeze_fk',
      columns: [t.freezeOperationId, t.freezeMode, t.freezeVersion],
      foreignColumns: [
        creationSourceOperations.id,
        creationSourceOperations.mode,
        creationSourceOperations.version,
      ],
    }),
    foreignKey({
      name: 'creation_binding_renewal_unfreeze_fk',
      columns: [t.unfreezeId],
      foreignColumns: [creationSourceUnfreezes.id],
    }),
    check(
      'creation_subject_binding_renewals_check',
      sql`(${t.renewalSeq}>=1 and ${t.subjectKind} in ('adult_account','learner_profile') and (${t.subjectKind}<>'adult_account' or ${t.creatorAccountSnapshotId}=${t.userId}) and ${t.freezeMode}='frozen' and ${t.freezeVersion}=1 and ${t.sourceHash} ~ '^[0-9a-f]{64}$' and ${t.previousBindingHash} ~ '^[0-9a-f]{64}$' and ${t.renewalHash} ~ '^[0-9a-f]{64}$') is true`,
    ),
  ],
)

function creationFields() {
  return {
    id: uuid('id').primaryKey(),
    audience: text('audience').$type<CourseAudience>().notNull().default('kids'),
    /** Dono: o perfil da criança no kids; a própria conta no adulto. */
    userId: uuid('user_id').notNull(),
    /** Conta responsável (kids: o pai; adulto: = user_id). */
    accountId: uuid('account_id').notNull(),
    tool: creationToolEnum('tool').notNull(),
    /** Id do projeto/desenho no editor (ulid/id do Pinta). Preservado de ponta a ponta. */
    itemId: varchar('item_id', { length: 64 }).notNull(),
    name: varchar('name', { length: 120 }).notNull(),
    /** `kind` do Pinta (`pixel-sprite`…) ou o do Estúdio (`classic`/`pro`). */
    kind: varchar('kind', { length: 40 }).notNull(),
    /** `updatedAt` do ITEM (relógio do cliente): a régua de "quem é mais novo" na sincronia. */
    itemUpdatedAt: timestamp('item_updated_at', { withTimezone: true }).notNull(),
    /** Revisão corrente (a que `storage_ref` aponta). Cresce a cada commit. */
    revision: integer('revision').notNull().default(0),
    /** Documento legado = 1. Promovido somente no commit, nunca rebaixado. */
    formatVersion: integer('format_version').notNull().default(1),
    /**
     * Maior revisão JÁ RESERVADA — contador monotônico (nunca volta, nem no delete):
     * é o que garante chave nova no R2 para toda reserva, mesmo concorrente.
     */
    lastReservedRevision: integer('last_reserved_revision').notNull().default(0),
    /** Reserva em voo (a chave já foi assinada). `null` = nada reservado. */
    pendingRevision: integer('pending_revision'),
    pendingFormatVersion: integer('pending_format_version'),
    /** The revision binds the reader even if an older server replaces pending_* during rollout. */
    causalManifest: jsonb('causal_manifest').$type<PintaCausalManifest>(),
    causalSha256: varchar('causal_sha256', { length: 64 }),
    layoutRevision: bigint('layout_revision', { mode: 'bigint' }),
    pendingUnit: uuid('pending_unit'),
    pendingBinding: jsonb('pending_binding').$type<PintaCausalBinding>(),
    pendingAttestation: jsonb('pending_attestation').$type<PintaCausalAttestation>(),
    pendingPedagogicalContent: jsonb(
      'pending_pedagogical_content',
    ).$type<PedagogicalVerifiedContent>(),
    backfillTicket: jsonb('backfill_ticket').$type<{
      binding: PintaCausalBackfillBinding
      storageRef: string
    }>(),
    pendingInventoryReader: jsonb('pending_inventory_reader').$type<{
      revision: number
      version: number
    }>(),
    pendingPaletteWrite: jsonb('pending_palette_write').$type<PintaPaletteTicket>(),
    paletteWriteReceipt: jsonb('palette_write_receipt').$type<PintaPaletteCommitProof>(),
    studioSealReceipt: jsonb('studio_seal_receipt').$type<StudioSealedReceipt>(),
    pendingStudioSeal: jsonb('pending_studio_seal').$type<StudioSealedTicket>(),
    studioSealProofSha256: varchar('studio_seal_proof_sha256', { length: 64 }),
    /** Bytes reservados (o BFF assina exatamente esse Content-Length; o commit promove). */
    pendingBytes: integer('pending_bytes'),
    /** Nome/kind/updatedAt/thumb que o commit vai promover — a lista NÃO vê. */
    pendingName: varchar('pending_name', { length: 120 }),
    pendingKind: varchar('pending_kind', { length: 40 }),
    pendingItemUpdatedAt: timestamp('pending_item_updated_at', { withTimezone: true }),
    pendingThumb: text('pending_thumb'),
    /** Bytes COMPRIMIDOS da revisão corrente (quota por perfil). */
    bytes: integer('bytes').notNull().default(0),
    /** Chave do objeto no R2 UGC (revisão corrente). `null` = nunca commitou. */
    storageRef: text('storage_ref'),
    /** Miniatura pequena (PNG data URL) opcional, para a lista sem baixar o blob. */
    thumb: text('thumb'),
    /**
     * PARTES da revisão CORRENTE (`[{hash, bytes}]`): assets do Estúdio endereçados por
     * conteúdo, cada um um objeto próprio no R2 (o manifesto em `storage_ref` só aponta os
     * hashes). `[]` = blob único (Pinta, legado). `bytes` da linha = TOTAL (manifesto + partes).
     */
    parts: jsonb('parts').$type<CreationStoragePartRef[]>().notNull().default(sql`'[]'::jsonb`),
    /** As partes da reserva em voo (todas as que a revisão reservada referencia). */
    pendingParts: jsonb('pending_parts').$type<CreationStoragePartRef[]>(),
    /**
     * Impressão digital do CONTEÚDO da revisão corrente (`v1:<sha256>`, calculada no navegador
     * pela régua do core): é o que o "envio em dia" compara com a do envio. Texto opaco aqui;
     * `null` = cliente antigo ou sem `crypto.subtle` (o critério deixa passar).
     */
    contentFingerprint: varchar('content_fingerprint', { length: 70 }),
    pendingContentFingerprint: varchar('pending_content_fingerprint', { length: 70 }),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    /** Última sincronia bem-sucedida (commit) ou remoção. */
    syncedAt: timestamp('synced_at', { withTimezone: true }).notNull(),
  }
}

export const creations = members.table('creations', creationFields(), (t) => [
  check('creations_audience_check', sql`${t.audience} in ('adult', 'kids')`),
  uniqueIndex('creations_user_audience_tool_item_uq').on(t.userId, t.audience, t.tool, t.itemId),
  index('creations_user_tool_idx').on(t.userId, t.audience, t.tool, t.deletedAt),
  index('creations_tombstone_cleanup_idx').on(t.deletedAt).where(sql`${t.deletedAt} is not null`),
  // Quota por perfil (`usageWith`: count + sum(bytes) dos vivos já confirmados) a cada
  // reserva E commit, sob o advisory lock do perfil: índice PARCIAL com `bytes` como
  // coluna final → index-only scan, sem heap fetch por linha (até 4.000 linhas/perfil).
  index('creations_usage_idx')
    .on(t.userId, t.tool, t.bytes)
    .where(sql`${t.deletedAt} is null and ${t.storageRef} is not null`),
])

/** Survives tombstones and abandoned reservations. Scoped to the inventory where IDs resolve. */
/** Durable per-item write authority survives physical compaction of a Studio tombstone. */
function studioSealedHeadFields() {
  return {
    userId: uuid('user_id').notNull(),
    accountId: uuid('account_id').notNull(),
    audience: text('audience').$type<CourseAudience>().notNull(),
    itemId: varchar('item_id', { length: 64 }).notNull(),
    generation: uuid('generation').notNull(),
  }
}

export const studioSealedHeads = members.table(
  'studio_sealed_heads',
  studioSealedHeadFields(),
  (t) => [
    primaryKey({ columns: [t.userId, t.audience, t.itemId] }),
    index('studio_sealed_heads_account_idx').on(t.accountId),
    check('studio_sealed_heads_audience_check', sql`${t.audience} in ('adult', 'kids')`),
  ],
)

/** Exact staged/immutable addresses, registered before a presign may exist. */
function studioSealedObjectFields() {
  return {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    accountId: uuid('account_id').notNull(),
    audience: text('audience').$type<CourseAudience>().notNull(),
    itemId: varchar('item_id', { length: 64 }).notNull(),
    objectKey: text('object_key').notNull(),
    partNonce: uuid('part_nonce'),
    partHash: varchar('part_hash', { length: 64 }),
    notBefore: timestamp('not_before', { withTimezone: true }).notNull(),
    lockedAt: timestamp('locked_at', { withTimezone: true }),
    attempts: integer('attempts').notNull().default(0),
  }
}

export const studioSealedObjects = members.table(
  'studio_sealed_objects',
  studioSealedObjectFields(),
  (t) => [
    uniqueIndex('studio_sealed_objects_key_uq').on(t.objectKey),
    index('studio_sealed_objects_due_idx').on(t.notBefore),
    index('studio_sealed_objects_account_idx').on(t.accountId),
    check('studio_sealed_objects_audience_check', sql`${t.audience} in ('adult', 'kids')`),
  ],
)

function creationInventoryFloorFields() {
  return {
    userId: uuid('user_id').notNull(),
    accountId: uuid('account_id').notNull(),
    audience: text('audience').$type<CourseAudience>().notNull(),
    tool: creationToolEnum('tool').notNull(),
    requiredVersion: integer('required_version').notNull(),
    graphEpoch: bigint('graph_epoch', { mode: 'bigint' }).notNull().default(sql`0`),
    requiresCausalRead: boolean('requires_causal_read').notNull().default(false),
    /** Sticky writer authority for the reserved item, independent of the graph and format floor. */
    paletteGeneration: uuid('palette_generation'),
  }
}

export const creationInventoryFloors = members.table(
  'creation_inventory_floors',
  creationInventoryFloorFields(),
  (t) => [
    primaryKey({ columns: [t.userId, t.audience, t.tool] }),
    index('creation_inventory_floors_account_idx').on(t.accountId),
  ],
)

/** Idempotency metadata and pending descriptors only. The current document lives in creations. */
function pintaCausalUnitFields() {
  return {
    userId: uuid('user_id').notNull(),
    accountId: uuid('account_id').notNull(),
    audience: text('audience').$type<CourseAudience>().notNull(),
    opId: uuid('op_id').notNull(),
    intentHash: varchar('intent_hash', { length: 64 }).notNull(),
    state: text('state')
      .$type<'collecting' | 'reserved' | 'committed' | 'aborted' | 'expired'>()
      .notNull(),
    pages: jsonb('pages').$type<PintaCausalReservePage[] | { proofBytes: number }>(),
    intent: jsonb('intent').$type<PintaCausalIntent>(),
    result: jsonb('result').$type<{
      receipt: PintaCausalResult
      undoGuards?: Record<string, { rowId: string; slots?: number[] }>
      priorDigests: Record<string, string | null>
      priorAuthored?: Record<string, PintaCausalAuthoredFingerprint>
    }>(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  }
}

export const pintaCausalUnits = members.table(
  'pinta_causal_units',
  pintaCausalUnitFields(),
  (t) => [
    primaryKey({ columns: [t.userId, t.audience, t.opId] }),
    index('pinta_causal_units_expiry_idx').on(t.expiresAt),
    index('pinta_causal_units_account_idx').on(t.accountId),
  ],
)

/** Exact immutable keys awaiting retirement; a live pointer is never eligible. */
function pintaCausalObjectFields() {
  return {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    accountId: uuid('account_id').notNull(),
    audience: text('audience').$type<CourseAudience>().notNull(),
    itemId: varchar('item_id', { length: 64 }).notNull(),
    objectKey: text('object_key').notNull(),
    requiresFence: boolean('requires_fence').notNull(),
    notBefore: timestamp('not_before', { withTimezone: true }).notNull(),
    lockedAt: timestamp('locked_at', { withTimezone: true }),
    attempts: integer('attempts').notNull().default(0),
  }
}

export const pintaCausalObjects = members.table(
  'pinta_causal_objects',
  pintaCausalObjectFields(),
  (t) => [
    uniqueIndex('pinta_causal_objects_key_uq').on(t.objectKey),
    index('pinta_causal_objects_due_idx').on(t.notBefore),
  ],
)

/**
 * Store canônico por sujeito: os mesmos campos e protocolos, sem ocupar chaves do legado.
 * subject_id é UUID real; audience é apenas o espaço lógico do protocolo, conferido pelo CHECK.
 */
function canonicalCreationOwnerFields() {
  return {
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    userId: uuid('subject_id').notNull(),
    accountId: uuid('creator_account_snapshot_id'),
    storageOriginKey: storageOriginKeyColumn(),
    ...canonicalCreationProvenanceFields(),
  }
}

/**
 * Virada, lote V4: de onde veio a linha canônica. `native_intent` (o padrão: todo gravador nativo)
 * ou `history_import` (a importação do histórico V1, com a admissão que a escreveu). O CHECK e a FK
 * entram NOT VALID na custom 0306 e são validados num lote posterior, numa custom própria.
 */
function canonicalCreationProvenanceFields() {
  return {
    provenance: text('provenance')
      .$type<'native_intent' | 'history_import' | 'profile_merge'>()
      .notNull()
      .default('native_intent'),
    importAdmissionId: uuid('import_admission_id'),
    /**
     * Lote M: a cópia que a junção do perfil da escola gravou em F (`provenance = 'profile_merge'`).
     * O CHECK da proveniência entra NOT VALID na custom do lote M.
     */
    profileMergeRunId: uuid('profile_merge_run_id'),
  }
}

function creationGenerationForeignKey(
  name: string,
  t: { subjectKind: AnyPgColumn; userId: AnyPgColumn; storageOriginKey: AnyPgColumn },
) {
  return foreignKey({
    name,
    columns: [t.subjectKind, t.userId, t.storageOriginKey],
    foreignColumns: [
      creationSubjectGenerations.subjectKind,
      creationSubjectGenerations.subjectId,
      creationSubjectGenerations.storageOriginKey,
    ],
  })
}

export const learningCreations = members.table(
  'learning_creations',
  {
    ...creationFields(),
    ...canonicalCreationOwnerFields(),
  },
  (t) => [
    creationGenerationForeignKey('learning_creations_generation_fk', t),
    uniqueIndex('learning_creations_subject_item_uq').on(t.subjectKind, t.userId, t.tool, t.itemId),
    index('learning_creations_subject_tool_idx').on(t.subjectKind, t.userId, t.tool, t.deletedAt),
    index('learning_creations_cleanup_idx').on(t.deletedAt).where(sql`${t.deletedAt} is not null`),
    index('learning_creations_usage_idx')
      .on(t.subjectKind, t.userId, t.tool, t.bytes)
      .where(sql`${t.deletedAt} is null and ${t.storageRef} is not null`),
    check(
      'learning_creations_subject_check',
      sql`((${t.subjectKind}='adult_account' and ${t.audience}='adult' and ${t.accountId}=${t.userId}) or (${t.subjectKind}='learner_profile' and ${t.audience}='kids')) is true`,
    ),
  ],
)

export const learningCreationInventoryFloors = members.table(
  'learning_creation_inventory_floors',
  {
    ...creationInventoryFloorFields(),
    ...canonicalCreationOwnerFields(),
  },
  (t) => [
    creationGenerationForeignKey('learning_creation_floors_generation_fk', t),
    primaryKey({ name: 'learning_creation_floors_pk', columns: [t.subjectKind, t.userId, t.tool] }),
    check(
      'learning_creation_floors_subject_check',
      sql`((${t.subjectKind}='adult_account' and ${t.audience}='adult' and ${t.accountId}=${t.userId}) or (${t.subjectKind}='learner_profile' and ${t.audience}='kids')) is true`,
    ),
  ],
)

export const learningStudioSealedHeads = members.table(
  'learning_studio_sealed_heads',
  {
    ...studioSealedHeadFields(),
    ...canonicalCreationOwnerFields(),
  },
  (t) => [
    creationGenerationForeignKey('learning_studio_heads_generation_fk', t),
    primaryKey({ name: 'learning_studio_heads_pk', columns: [t.subjectKind, t.userId, t.itemId] }),
    check(
      'learning_studio_heads_subject_check',
      sql`((${t.subjectKind}='adult_account' and ${t.audience}='adult' and ${t.accountId}=${t.userId}) or (${t.subjectKind}='learner_profile' and ${t.audience}='kids')) is true`,
    ),
  ],
)

export const learningStudioSealedObjects = members.table(
  'learning_studio_sealed_objects',
  {
    ...studioSealedObjectFields(),
    ...canonicalCreationOwnerFields(),
  },
  (t) => [
    creationGenerationForeignKey('learning_studio_objects_generation_fk', t),
    uniqueIndex('learning_studio_objects_key_uq').on(t.objectKey),
    index('learning_studio_objects_due_idx').on(t.notBefore),
    index('learning_studio_objects_subject_idx').on(t.subjectKind, t.userId),
    check(
      'learning_studio_objects_subject_check',
      sql`((${t.subjectKind}='adult_account' and ${t.audience}='adult' and ${t.accountId}=${t.userId}) or (${t.subjectKind}='learner_profile' and ${t.audience}='kids')) is true`,
    ),
  ],
)

export const learningPintaCausalUnits = members.table(
  'learning_pinta_causal_units',
  {
    ...pintaCausalUnitFields(),
    ...canonicalCreationOwnerFields(),
  },
  (t) => [
    creationGenerationForeignKey('learning_pinta_units_generation_fk', t),
    primaryKey({ name: 'learning_pinta_units_pk', columns: [t.subjectKind, t.userId, t.opId] }),
    index('learning_pinta_units_expiry_idx').on(t.expiresAt),
    check(
      'learning_pinta_units_subject_check',
      sql`((${t.subjectKind}='adult_account' and ${t.audience}='adult' and ${t.accountId}=${t.userId}) or (${t.subjectKind}='learner_profile' and ${t.audience}='kids')) is true`,
    ),
  ],
)

export const learningPintaCausalObjects = members.table(
  'learning_pinta_causal_objects',
  {
    ...pintaCausalObjectFields(),
    ...canonicalCreationOwnerFields(),
  },
  (t) => [
    creationGenerationForeignKey('learning_pinta_objects_generation_fk', t),
    uniqueIndex('learning_pinta_objects_key_uq').on(t.objectKey),
    index('learning_pinta_objects_due_idx').on(t.notBefore),
    index('learning_pinta_objects_subject_idx').on(t.subjectKind, t.userId),
    check(
      'learning_pinta_objects_subject_check',
      sql`((${t.subjectKind}='adult_account' and ${t.audience}='adult' and ${t.accountId}=${t.userId}) or (${t.subjectKind}='learner_profile' and ${t.audience}='kids')) is true`,
    ),
  ],
)

/** Cerca durável: uma conta em exclusão nunca mais pode reservar uploads de criação. */
export const accountDeletionFences = members.table('account_deletion_fences', {
  accountId: uuid('account_id').primaryKey(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
})

/**
 * Recibo da remoção adulta V2 neste serviço (P1-02). Uma linha por operação confirmada no Auth;
 * gravada na MESMA transação que apaga o namespace adulto. Replay devolve o recibo original.
 */
export const adultRemovalPeerReceipts = members.table('adult_removal_peer_receipts', {
  operationId: uuid('operation_id').primaryKey(),
  targetAccountId: uuid('target_account_id').notNull(),
  purposeHash: text('purpose_hash').notNull(),
  requestHash: text('request_hash').notNull(),
  record: jsonb('record')
    .$type<import('@sistemazero/core/account-removal/peer').AdultRemovalPeerRecord>()
    .notNull(),
  receiptHash: text('receipt_hash').notNull(),
  completedAt: timestamp('completed_at', { withTimezone: true, precision: 6 }).notNull(),
})

/** Limpeza final pós-TTL dos objetos R2, com lease distribuído e retry durável. */
export const galleryCopyAttempts = members.table(
  'gallery_copy_attempts',
  {
    generation: uuid('generation').primaryKey(),
    accountId: uuid('account_id'),
    userId: uuid('user_id').notNull(),
    // Jornada única (J2): dono do fato. Obrigatório desde o contrato (J2b-2); o gatilho da 0243 ainda dá o
    // tipo às gravações que chegam sem ele (versão anterior durante o deploy).
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    blockId: uuid('block_id').notNull(),
    snapshot: jsonb('snapshot')
      .$type<import('@sistemazero/core/learning').LessonCopySnapshot>()
      .notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    notBefore: timestamp('not_before', { withTimezone: true }).notNull(),
    retainedAt: timestamp('retained_at', { withTimezone: true }),
    retiredAt: timestamp('retired_at', { withTimezone: true }),
    lockedAt: timestamp('locked_at', { withTimezone: true }),
    attempts: integer('attempts').notNull().default(0),
    lastError: text('last_error'),
    completedAt: timestamp('completed_at', { withTimezone: true }),
  },
  (t) => [
    check(
      'gallery_copy_attempts_adult_creator_ck',
      sql`${t.subjectKind}<>'adult_account' or ${t.accountId} is not null`,
    ),
    check(
      'gallery_copy_attempts_subject_kind_check',
      sql`${t.subjectKind} in ('learner_profile', 'adult_account')`,
    ),
    index('gallery_copy_attempts_owner_idx').on(t.userId, t.expiresAt),
    index('gallery_copy_attempts_due_idx')
      .on(t.notBefore, t.lockedAt)
      .where(sql`${t.retainedAt} is null and ${t.completedAt} is null`),
  ],
)

export const creationCleanupJobs = members.table(
  'creation_cleanup_jobs',
  {
    id: uuid('id').primaryKey(),
    accountId: uuid('account_id').notNull(),
    userIds: jsonb('user_ids').$type<string[]>().notNull().default([]),
    prefixes: jsonb('prefixes').$type<string[]>().notNull(),
    notBefore: timestamp('not_before', { withTimezone: true }).notNull(),
    attempts: integer('attempts').notNull().default(0),
    lockedAt: timestamp('locked_at', { withTimezone: true }),
    lastError: text('last_error'),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('creation_cleanup_jobs_account_uq').on(t.accountId),
    index('creation_cleanup_jobs_due_idx').on(t.completedAt, t.notBefore, t.lockedAt),
  ],
)

// ── Deduplicação de webhooks de entrada ─────────────────────────────────────
export const processedWebhooks = members.table(
  'processed_webhooks',
  {
    deliveryId: text('delivery_id').primaryKey(),
    eventName: text('event_name').notNull(),
    processedAt: timestamp('processed_at', { withTimezone: true }).notNull().defaultNow(),
  },
  // Cobre o prune da retenção (`processed_at < cutoff`) — sem ele cada ciclo
  // faria seq scan da tabela inteira no banco compartilhado.
  (t) => [index('processed_webhooks_processed_at_idx').on(t.processedAt)],
)

// Live workshops keep their own commercial clock and immutable lesson snapshots.
// Never create recorded-course entitlements as a side effect of a workshop seat.
export const livePrograms = members.table('live_programs', {
  id: uuid('id').primaryKey(),
  document: jsonb('document').$type<LiveProgram>().notNull(),
})

export const liveCohorts = members.table(
  'live_cohorts',
  {
    id: uuid('id').primaryKey(),
    /** Roteiro antigo (`live_programs`). Turma de curso ao vivo (0114) não tem roteiro. */
    programId: uuid('program_id').references(() => livePrograms.id),
    /**
     * O curso AO VIVO da turma (0114). Sem FK de propósito: o curso é lido pela porta
     * `LiveCoursePort` e a turma guarda o resumo dele no documento. Nulo = turma antiga do
     * roteiro, arquivada pela 0114 e ignorada pelo serviço.
     */
    courseId: uuid('course_id'),
    document: jsonb('document').$type<LiveCohort>().notNull(),
  },
  (t) => [
    index('live_cohorts_program_idx').on(t.programId),
    index('live_cohorts_course_idx').on(t.courseId),
  ],
)

export const liveSessions = members.table(
  'live_sessions',
  {
    id: uuid('id').primaryKey(),
    cohortId: uuid('cohort_id')
      .notNull()
      .references(() => liveCohorts.id),
    document: jsonb('document').$type<LiveSession>().notNull(),
  },
  (t) => [index('live_sessions_cohort_idx').on(t.cohortId)],
)

export const liveOccurrences = members.table(
  'live_occurrences',
  {
    id: uuid('id').primaryKey(),
    cohortId: uuid('cohort_id')
      .notNull()
      .references(() => liveCohorts.id),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => liveSessions.id),
    document: jsonb('document').$type<LiveOccurrence>().notNull(),
  },
  (t) => [
    index('live_occurrences_session_idx').on(t.sessionId),
    index('live_occurrences_cohort_idx').on(t.cohortId),
  ],
)

export const liveEnrollments = members.table(
  'live_enrollments',
  {
    id: uuid('id').primaryKey(),
    cohortId: uuid('cohort_id')
      .notNull()
      .references(() => liveCohorts.id),
    accountId: uuid('account_id').notNull(),
    learnerId: uuid('learner_id'),
    status: text('status').$type<LiveEnrollment['status']>().notNull(),
    document: jsonb('document').$type<LiveEnrollment>().notNull(),
  },
  (t) => [
    index('live_enrollments_account_idx').on(t.accountId),
    index('live_enrollments_cohort_idx').on(t.cohortId),
    uniqueIndex('live_enrollments_active_learner_uq')
      .on(t.cohortId, t.learnerId)
      .where(sql`${t.status} = 'active'`),
    // Vaga da oficina vendida (05/12/2026): reservada na compra (`held`), confirmada no pagamento
    // (`active`) ou liberada (`released`). Uma reserva por operação de cotação.
    check(
      'live_enrollments_status_check',
      sql`${t.status} in ('active', 'revoked', 'held', 'released')`,
    ),
    uniqueIndex('live_enrollments_hold_operation_uq')
      .on(sql`(${t.document}->'hold'->>'operationId')`)
      .where(sql`${t.document}->'hold'->>'operationId' is not null`),
  ],
)

export const liveAccessGrants = members.table(
  'live_access_grants',
  {
    id: uuid('id').primaryKey(),
    enrollmentId: uuid('enrollment_id')
      .notNull()
      .references(() => liveEnrollments.id),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => liveSessions.id),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
  },
  (t) => [
    uniqueIndex('live_grants_enrollment_session_uq').on(t.enrollmentId, t.sessionId),
    index('live_grants_session_idx').on(t.sessionId),
    check('live_grants_interval_check', sql`${t.endsAt} > ${t.startsAt}`),
  ],
)

export const liveAudit = members.table(
  'live_audit',
  {
    id: uuid('id').primaryKey(),
    cohortId: uuid('cohort_id')
      .notNull()
      .references(() => liveCohorts.id),
    actorId: uuid('actor_id').notNull(),
    action: varchar('action', { length: 80 }).notNull(),
    targetId: uuid('target_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('live_audit_cohort_idx').on(t.cohortId, t.createdAt)],
)

export const liveMediaConnections = members.table(
  'live_media_connections',
  {
    id: uuid('id').primaryKey(),
    occurrenceId: uuid('occurrence_id')
      .notNull()
      .references(() => liveOccurrences.id),
    participationId: text('participation_id').notNull(),
    actorId: uuid('actor_id').notNull(),
    deviceId: uuid('device_id').notNull(),
    generation: integer('generation').notNull(),
    state: jsonb('state').$type<Record<string, unknown>>().notNull(),
  },
  (t) => [index('live_media_occurrence_actor_idx').on(t.occurrenceId, t.actorId)],
)

export const liveWorkspaces = members.table(
  'live_workspaces',
  {
    id: uuid('id').primaryKey(),
    sessionId: uuid('session_id')
      .notNull()
      .references(() => liveSessions.id),
    learnerId: uuid('learner_id').notNull(),
    accountId: uuid('account_id').notNull(),
    revision: integer('revision').notNull().default(0),
    writerEpoch: integer('writer_epoch').notNull().default(0),
    writerId: uuid('writer_id').notNull(),
    writerDeviceId: text('writer_device_id'),
    leaseExpiresAt: timestamp('lease_expires_at', { withTimezone: true }),
    project: jsonb('project').$type<Record<string, unknown>>().notNull(),
    assistance: jsonb('assistance').$type<LiveAssistanceView | null>(),
    /**
     * Ajudas que já aconteceram neste projeto (05/12/2026, decisão 13): quem operou, entre quais
     * versões, como terminou. Só cresce (as 50 mais recentes).
     */
    assistanceLog: jsonb('assistance_log').$type<LiveAssistanceRecord[]>().notNull().default([]),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
    /**
     * Chave do projeto ao vivo por BLOCO (0114): curso + `chain` do bloco Estúdio, ou curso +
     * id do bloco sem chain. Única por criança. Nula só nos projetos do roteiro antigo.
     */
    projectKey: text('project_key'),
    /** Aulas do curso em que este projeto já abriu (o acesso vale nos encontros delas). */
    lessonIds: jsonb('lesson_ids').$type<string[]>().notNull().default([]),
  },
  (t) => [
    uniqueIndex('live_workspace_session_learner_uq')
      .on(t.sessionId, t.learnerId)
      .where(sql`${t.projectKey} is null`),
    uniqueIndex('live_workspace_learner_key_uq')
      .on(t.learnerId, t.projectKey)
      .where(sql`${t.projectKey} is not null`),
    index('live_workspaces_account_idx').on(t.accountId),
  ],
)

/**
 * Presence in an encounter (0114): when the teacher and each child were last seen, and when the
 * child last confirmed what she is doing. A heartbeat writes this small row, never the
 * occurrence document; every read of the room overlays it on `teachers`, `seenAt` and
 * `activity.reportedAt`.
 */
export const livePresence = members.table(
  'live_presence',
  {
    occurrenceId: uuid('occurrence_id')
      .notNull()
      .references(() => liveOccurrences.id, { onDelete: 'cascade' }),
    actorId: uuid('actor_id').notNull(),
    accountId: uuid('account_id').notNull(),
    seenAt: timestamp('seen_at', { withTimezone: true }).notNull(),
    activityAt: timestamp('activity_at', { withTimezone: true }),
  },
  (t) => [
    primaryKey({ columns: [t.occurrenceId, t.actorId] }),
    index('live_presence_account_idx').on(t.accountId),
    index('live_presence_actor_idx').on(t.actorId),
  ],
)

export const liveWorkspaceRevisions = members.table(
  'live_workspace_revisions',
  {
    workspaceId: uuid('workspace_id')
      .notNull()
      .references(() => liveWorkspaces.id),
    revision: integer('revision').notNull(),
    project: jsonb('project').$type<Record<string, unknown>>().notNull(),
    writerId: uuid('writer_id').notNull(),
    mutationId: uuid('mutation_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.revision] }),
    uniqueIndex('live_workspace_mutation_uq').on(t.workspaceId, t.mutationId),
  ],
)

export const liveProjectTemplates = members.table('live_project_templates', {
  id: uuid('id').primaryKey(),
  project: jsonb('project').$type<Record<string, unknown>>().notNull(),
  createdBy: uuid('created_by').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
})

export const liveRecordingJobs = members.table(
  'live_recording_jobs',
  {
    occurrenceId: uuid('occurrence_id')
      .primaryKey()
      .references(() => liveOccurrences.id),
    jobId: uuid('job_id').notNull(),
    generation: integer('generation').notNull().default(1),
    desiredState: text('desired_state').$type<'paused' | 'recording' | 'stopped'>().notNull(),
    confirmedState: text('confirmed_state')
      .$type<
        | 'not_started'
        | 'starting'
        | 'recording'
        | 'paused'
        | 'processing'
        | 'review'
        | 'failed'
        | 'empty'
      >()
      .notNull()
      .default('not_started'),
    version: integer('version').notNull().default(0),
    leaseEndsAt: timestamp('lease_ends_at', { withTimezone: true }).notNull(),
    commandVersion: integer('command_version').notNull().default(0),
    manifestKey: text('manifest_key'),
    replayKey: text('replay_key'),
    error: text('error'),
    /** Consecutive failed syncs; reset by any acknowledgement from the recorder. */
    attempts: integer('attempts').notNull().default(0),
    /** Exponential backoff: the loop skips the job until this instant. */
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }),
    /** Last acknowledgement (command response or event) from the private recorder. */
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    /**
     * Lease of the newest command sent with desired `recording`. The recorder stops capturing
     * when its lease ends, so once this passed (plus a margin) nothing can be recording.
     */
    recordingLeaseEndsAt: timestamp('recording_lease_ends_at', { withTimezone: true }),
    /** Terminal: review, empty (no segments) or failed after the retry budget. Never retried. */
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    /**
     * Linha do tempo dos trechos que o gravador confirmou (0114): instantes de parede e duração
     * de cada arquivo. É o que transforma a abertura de uma parte em capítulo do vídeo.
     */
    segments: jsonb('segments').$type<LiveRecordingSegmentTime[]>(),
  },
  (t) => [uniqueIndex('live_recording_job_uq').on(t.jobId)],
)

/**
 * Cross-replica serialization of the media reconcile of one occurrence. A short lease row
 * (never a connection held across provider calls); expired leases are taken over.
 */
export const liveMediaReconcileLeases = members.table('live_media_reconcile_leases', {
  occurrenceId: uuid('occurrence_id').primaryKey(),
  holder: uuid('holder').notNull(),
  expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
})

export const liveReplayPositions = members.table(
  'live_replay_positions',
  {
    sessionId: uuid('session_id')
      .notNull()
      .references(() => liveSessions.id),
    learnerId: uuid('learner_id').notNull(),
    accountId: uuid('account_id').notNull(),
    version: integer('version').notNull(),
    positionSeconds: integer('position_seconds').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.sessionId, t.learnerId, t.version] }),
    index('live_replay_positions_account_idx').on(t.accountId),
  ],
)

export const liveMaterials = members.table('live_materials', {
  id: uuid('id').primaryKey(),
  storageKey: text('storage_key').notNull().unique(),
  fileName: text('file_name').notNull(),
  title: text('title').notNull(),
  contentType: text('content_type').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  sha256: text('sha256').notNull(),
  uploadedBy: uuid('uploaded_by').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
})

export const liveLearningProgress = members.table(
  'live_learning_progress',
  {
    sessionId: uuid('session_id')
      .notNull()
      .references(() => liveSessions.id),
    learnerId: uuid('learner_id').notNull(),
    accountId: uuid('account_id').notNull(),
    blockId: uuid('block_id').notNull(),
    revision: uuid('revision').notNull(),
    document: jsonb('document').$type<LearningBlockProgress>().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.sessionId, t.learnerId, t.blockId, t.revision] }),
    index('live_learning_progress_account_idx').on(t.accountId),
  ],
)
export const liveLearningAttempts = members.table(
  'live_learning_attempts',
  {
    sessionId: uuid('session_id')
      .notNull()
      .references(() => liveSessions.id),
    learnerId: uuid('learner_id').notNull(),
    accountId: uuid('account_id').notNull(),
    id: uuid('id').notNull(),
    document: jsonb('document').$type<LearningAttemptView>().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.sessionId, t.learnerId, t.id] }),
    index('live_learning_attempts_account_idx').on(t.accountId),
  ],
)

export const studioAiAccounts = members.table(
  'studio_ai_accounts',
  {
    accountId: uuid('account_id').primaryKey(),
    source: varchar('source', { length: 16 })
      .$type<StudioAiFundingSource>()
      .notNull()
      .default('platform'),
    credential: text('credential'),
    keyHash: varchar('key_hash', { length: 64 }),
    connectedAt: timestamp('connected_at', { withTimezone: true }),
    externalDailyLimitMicroUsd: integer('external_daily_limit_micro_usd'),
    externalMonthlyLimitMicroUsd: integer('external_monthly_limit_micro_usd'),
    revision: integer('revision').notNull().default(0),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    check('studio_ai_source_check', sql`${table.source} in ('platform', 'openrouter')`),
    check(
      'studio_ai_daily_limit_check',
      sql`${table.externalDailyLimitMicroUsd} is null or ${table.externalDailyLimitMicroUsd} between 1 and 1000000000`,
    ),
    check(
      'studio_ai_monthly_limit_check',
      sql`${table.externalMonthlyLimitMicroUsd} is null or ${table.externalMonthlyLimitMicroUsd} between 1 and 1000000000`,
    ),
  ],
)

export const studioAiOAuthStates = members.table(
  'studio_ai_oauth_states',
  {
    stateHash: varchar('state_hash', { length: 64 }).primaryKey(),
    accountId: uuid('account_id')
      .notNull()
      .references(() => studioAiAccounts.accountId, { onDelete: 'cascade' }),
    bindingHash: varchar('binding_hash', { length: 64 }).notNull(),
    verifier: text('verifier').notNull(),
    callbackUrl: text('callback_url').notNull(),
    revision: integer('revision').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    uniqueIndex('studio_ai_oauth_account_idx').on(table.accountId),
    index('studio_ai_oauth_expiry_idx').on(table.expiresAt),
  ],
)

export const studioAiRuns = members.table(
  'studio_ai_runs',
  {
    id: uuid('id').primaryKey(),
    audience: text('audience').$type<CourseAudience>().notNull().default('kids'),
    accountId: uuid('account_id')
      .notNull()
      .references(() => studioAiAccounts.accountId, { onDelete: 'cascade' }),
    userId: uuid('user_id').notNull(),
    projectId: varchar('project_id', { length: 128 }).notNull(),
    purpose: varchar('purpose', { length: 16 }).$type<'tutor' | 'builder'>().notNull(),
    model: varchar('model', { length: 160 }).notNull(),
    source: varchar('source', { length: 16 }).$type<StudioAiFundingSource>().notNull(),
    keyHash: varchar('key_hash', { length: 64 }),
    day: date('day', { mode: 'string' }).notNull(),
    inputBytes: integer('input_bytes').notNull(),
    maxOutputTokens: integer('max_output_tokens').notNull(),
    maxAttempts: smallint('max_attempts').notNull(),
    estimateMicroUsd: bigint('estimate_micro_usd', { mode: 'number' }).notNull(),
    spentMicroUsd: bigint('spent_micro_usd', { mode: 'number' }).notNull().default(0),
    priceCaps: jsonb('price_caps')
      .$type<{ prompt: number; completion: number; request: 0 }>()
      .notNull(),
    dispatched: smallint('dispatched').notNull().default(0),
    allowanceCharged: boolean('allowance_charged').notNull().default(false),
    privileged: boolean('privileged').notNull(),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    index('studio_ai_runs_account_day_idx').on(table.accountId, table.day),
    index('studio_ai_runs_day_idx').on(table.day),
    index('studio_ai_runs_active_idx')
      .on(table.accountId, table.expiresAt)
      .where(isNull(table.finishedAt)),
    check(
      'studio_ai_runs_bounds',
      sql`${table.maxAttempts} between 1 and 6 and ${table.dispatched} between 0 and ${table.maxAttempts} and ${table.estimateMicroUsd} > 0 and ${table.spentMicroUsd} >= 0`,
    ),
    check('studio_ai_runs_source', sql`${table.source} in ('platform', 'openrouter')`),
    check(
      'studio_ai_runs_request',
      sql`${table.purpose} in ('tutor', 'builder') and ${table.inputBytes} between 1 and 256000 and ${table.maxOutputTokens} between 1 and 8000`,
    ),
  ],
)

export const studioAiAttempts = members.table(
  'studio_ai_attempts',
  {
    runId: uuid('run_id')
      .notNull()
      .references(() => studioAiRuns.id, { onDelete: 'cascade' }),
    attempt: smallint('attempt').notNull(),
    status: varchar('status', { length: 16 })
      .$type<'dispatched' | 'uncertain' | 'confirmed' | 'rejected'>()
      .notNull(),
    actualMicroUsd: bigint('actual_micro_usd', { mode: 'number' }),
    generationId: varchar('generation_id', { length: 128 }),
    promptTokens: integer('prompt_tokens'),
    completionTokens: integer('completion_tokens'),
    // Quem de fato respondeu (o serviço de IA escolhe na fila do uso; 05/12/2026). Nulo nas
    // tentativas antigas e nas que não chegaram a um fornecedor.
    provider: varchar('provider', { length: 16 }),
    model: varchar('model', { length: 160 }),
    reconcileAttempts: smallint('reconcile_attempts').notNull().default(0),
    reconcileClaimId: uuid('reconcile_claim_id'),
    reconcileAfter: timestamp('reconcile_after', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.runId, table.attempt] }),
    uniqueIndex('studio_ai_attempt_generation_idx').on(table.generationId),
    index('studio_ai_attempt_reconcile_idx')
      .on(table.reconcileAfter, table.createdAt)
      .where(
        sql`${table.generationId} is not null and ${table.status} in ('dispatched', 'uncertain')`,
      ),
    check(
      'studio_ai_attempt_state',
      sql`${table.status} in ('dispatched', 'uncertain', 'confirmed', 'rejected')`,
    ),
    check(
      'studio_ai_attempt_cost',
      sql`(${table.status} = 'confirmed' and ${table.actualMicroUsd} is not null and ${table.actualMicroUsd} between 0 and 1000000000) or (${table.status} <> 'confirmed' and ${table.actualMicroUsd} is null)`,
    ),
    check(
      'studio_ai_attempt_provider',
      sql`${table.provider} is null or ${table.provider} in ('openai', 'anthropic', 'openrouter')`,
    ),
    check(
      'studio_ai_attempt_bounds',
      sql`${table.attempt} between 1 and 6 and ${table.reconcileAttempts} between 0 and 8 and (${table.promptTokens} is null or ${table.promptTokens} between 0 and 10000000) and (${table.completionTokens} is null or ${table.completionTokens} between 0 and 10000000)`,
    ),
  ],
)

export const studioBuilderJobs = members.table(
  'studio_builder_jobs',
  {
    id: uuid('id').primaryKey(),
    audience: text('audience').$type<CourseAudience>().notNull().default('kids'),
    accountId: uuid('account_id').notNull(),
    userId: uuid('user_id').notNull(),
    projectId: varchar('project_id', { length: 128 }).notNull(),
    execution: jsonb('execution')
      .$type<{
        parentOrigin: string
        privileged: boolean
        studioGrant?: import('@sistemazero/core/studio/session-access').StudioGrant
      }>()
      .notNull(),
    objective: text('objective').notNull(),
    model: varchar('model', { length: 160 }).notNull(),
    binaries: jsonb('binaries')
      .$type<Record<string, { base64: string; sha256: string }>>()
      .notNull(),
    notes: jsonb('notes').$type<string[]>().notNull().default([]),
    assistance: jsonb('assistance').$type<StudioProAssistanceJournal>(),
    base: jsonb('base').$type<StudioProRevision>().notNull(),
    phase: varchar('phase', { length: 16 }).$type<StudioProBuilderPhase>().notNull(),
    version: integer('version').notNull().default(0),
    modelCalls: smallint('model_calls').notNull().default(0),
    validationCalls: smallint('validation_calls').notNull().default(0),
    leaseToken: uuid('lease_token'),
    leaseUntil: timestamp('lease_until', { withTimezone: true }),
    result: jsonb('result').$type<StudioProBuilderResult>(),
    error: text('error'),
    cost: jsonb('cost').$type<StudioProBuilderCost>(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    deadlineAt: timestamp('deadline_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    index('studio_builder_owner_idx').on(
      table.accountId,
      table.userId,
      table.projectId,
      table.createdAt,
    ),
    index('studio_builder_expiry_idx').on(table.expiresAt),
    index('studio_builder_queue_idx')
      .on(table.phase, table.leaseUntil, table.deadlineAt)
      .where(sql`${table.phase} in ('queued','generating','validating')`),
    check(
      'studio_builder_phase',
      sql`${table.phase} in ('queued','generating','validating','review','failed','cancelled')`,
    ),
    check(
      'studio_builder_bounds',
      sql`${table.modelCalls} between 0 and 3 and ${table.validationCalls} between 0 and 3 and ${table.version} >= 0 and char_length(${table.objective}) between 1 and 2000 and octet_length(${table.base}::text) <= 3000000 and (${table.result} is null or octet_length(${table.result}::text) <= 3000000)`,
    ),
    check(
      'studio_builder_lease',
      sql`(${table.leaseToken} is null) = (${table.leaseUntil} is null)`,
    ),
    check(
      'studio_builder_assistance_bounds',
      sql`${table.assistance} is null or (octet_length(${table.assistance}::text) <= 150000 and jsonb_array_length(${table.assistance}->'events') <= 128)`,
    ),
  ],
)

/** Short deletion fence: an in-flight create cannot resurrect a removed project's jobs. */
export const studioBuilderProjectDeletions = members.table(
  'studio_builder_project_deletions',
  {
    accountId: uuid('account_id').notNull(),
    userId: uuid('user_id').notNull(),
    projectId: varchar('project_id', { length: 128 }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.accountId, table.userId, table.projectId] }),
    index('studio_builder_project_deletion_expiry_idx').on(table.expiresAt),
  ],
)

export const adultStudioBuilderProjectDeletions = members.table(
  'adult_studio_builder_project_deletions',
  {
    accountId: uuid('account_id').notNull(),
    userId: uuid('user_id').notNull(),
    projectId: varchar('project_id', { length: 128 }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.accountId, table.userId, table.projectId] }),
    index('adult_studio_builder_project_deletion_expiry_idx').on(table.expiresAt),
  ],
)

export const adultChallengeCustomThemes = members.table('adult_challenge_custom_themes', {
  id: uuid('id').primaryKey(),
  emoji: text('emoji').notNull(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  // Arquivado sai da lista de ESCOLHA, mas segue valendo em mês que o referencia.
  archived: boolean('archived').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
})

export const adultChallengeMonthOverrides = members.table(
  'adult_challenge_month_overrides',
  {
    // `m:YYYY-MM` (mês civil de SP) — a MESMA régua do ledger e do hub.
    monthKey: text('month_key').primaryKey(),
    // Snapshot do slug do catálogo EM CÓDIGO (sem FK: o catálogo não é tabela).
    builtinSlug: text('builtin_slug'),
    // RESTRICT (default): tema custom referenciado não é deletável — só arquiva.
    customThemeId: uuid('custom_theme_id').references(() => adultChallengeCustomThemes.id),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
    // Auditoria leve (quem definiu por último; o audit do gateway é a trilha real).
    updatedByUserId: uuid('updated_by_user_id'),
  },
  (t) => [
    check(
      'adult_challenge_month_overrides_one_theme',
      sql`(${t.builtinSlug} IS NULL) <> (${t.customThemeId} IS NULL)`,
    ),
  ],
)

export const adultProfiles = members.table('adult_profiles', {
  userId: uuid('user_id').primaryKey(),
  displayName: varchar('display_name', { length: 60 }).notNull(),
  publicEnabled: boolean('public_enabled').notNull().default(false),
  voiceEnabled: boolean('voice_enabled').notNull().default(false),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
})

export const adultJourneyPolicy = members.table(
  'adult_journey_policy',
  {
    id: text('id').primaryKey().default('adult'),
    version: integer('version').notNull(),
    policy: jsonb('policy').$type<AdultJourneyPolicy>().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    check('adult_journey_policy_id_check', sql`${table.id} = 'adult'`),
    check('adult_journey_policy_version_check', sql`${table.version} >= 1`),
  ],
)

export const adultJourneyGrants = members.table(
  'adult_journey_grants',
  {
    userId: uuid('user_id').notNull(),
    capability: text('capability').$type<AdultCreatorCapability>().notNull(),
    policyVersion: integer('policy_version').notNull(),
    grantedAt: timestamp('granted_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.capability] }),
    check(
      'adult_journey_capability_check',
      sql`${table.capability} in ('studio', 'pinta', 'molda', 'bridge', 'pro', 'ai', 'pensa', 'molda-intermediate', 'molda-professional')`,
    ),
  ],
)

/**
 * Piso da jornada adulta: a posição mais alta que a pessoa já alcançou. Só sobe (`greatest` no
 * upsert), gravado junto com o congelamento das capacidades; a leitura usa max(calculada, piso),
 * então editar a política (curso novo numa etapa concluída) não faz ninguém voltar de etapa.
 */
export const adultJourneyReached = members.table(
  'adult_journey_reached',
  {
    userId: uuid('user_id').primaryKey(),
    position: integer('position').notNull(),
    policyVersion: integer('policy_version').notNull(),
    reachedAt: timestamp('reached_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (table) => [check('adult_journey_reached_position_check', sql`${table.position} >= 1`)],
)

// Canonical policy: initializing V0 is explicit; normal readers require published V>=1.
export const kidsJourneyPolicy = members.table(
  'kids_journey_policy',
  {
    id: text('id').primaryKey().default('kids'),
    version: integer('version').notNull(),
    phase: text('phase').$type<'initializing' | 'published'>().notNull(),
    policy: jsonb('policy').$type<KidsJourneyPolicy>().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check('kids_journey_policy_id_check', sql`${t.id} = 'kids'`),
    check(
      'kids_journey_policy_version_check',
      sql`(${t.phase} = 'initializing' and ${t.version} = 0) or (${t.phase} = 'published' and ${t.version} >= 1)`,
    ),
    check(
      'kids_journey_policy_shape_check',
      sql`jsonb_typeof(${t.policy}) = 'object' and ${t.policy}->>'schemaVersion' = '1' and ${t.policy}->>'mode' in ('active','paused') and jsonb_typeof(${t.policy}->'steps') = 'array' and jsonb_typeof(${t.policy}->'tierAccess') = 'array'`,
    ),
  ],
)

export const kidsJourneyPreparations = members.table(
  'kids_journey_preparations',
  {
    id: uuid('id').primaryKey(),
    expectedVersion: integer('expected_version').notNull(),
    sourcePolicy: jsonb('source_policy').$type<KidsJourneyPolicy>().notNull(),
    candidatePolicy: jsonb('candidate_policy').$type<KidsJourneyPolicy>().notNull(),
    draftHash: varchar('draft_hash', { length: 64 }).notNull(),
    catalogHash: varchar('catalog_hash', { length: 64 }).notNull(),
    cohortHash: varchar('cohort_hash', { length: 64 }),
    origin: text('origin').$type<'seed' | 'configuration'>().notNull(),
    captureStage: text('capture_stage').$type<'auth' | 'members' | 'hashing' | 'done'>().notNull(),
    captureCursor: uuid('capture_cursor'),
    authCapture: jsonb('auth_capture').$type<{
      upperBound: string | null
      cursor: string | null
    }>(),
    // Histórico do bootstrap da Jornada Kids (saiu no lote FC2): ninguém lê mais o catálogo.
    catalog: jsonb('catalog').$type<readonly unknown[]>().notNull(),
    cursor: uuid('cursor'),
    upperBound: uuid('upper_bound'),
    processed: integer('processed').notNull().default(0),
    status: text('status')
      .$type<'capturing' | 'preparing' | 'ready' | 'stale' | 'published'>()
      .notNull(),
    actorKind: text('actor_kind').$type<'system' | 'user'>().notNull(),
    actorId: uuid('actor_id'),
    reason: varchar('reason', { length: 500 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('kids_journey_preparations_status_idx').on(t.status, t.updatedAt),
    check('kids_journey_preparations_version_check', sql`${t.expectedVersion} >= 0`),
    check('kids_journey_preparations_count_check', sql`${t.processed} >= 0`),
    check(
      'kids_journey_preparations_status_check',
      sql`${t.status} in ('capturing','preparing','ready','stale','published')`,
    ),
    check(
      'kids_journey_preparations_reason_check',
      sql`length(btrim(${t.reason})) between 1 and 500`,
    ),
    check(
      'kids_journey_preparations_hash_check',
      sql`${t.draftHash} ~ '^[a-f0-9]{64}$' and ${t.catalogHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check('kids_journey_preparations_catalog_check', sql`jsonb_typeof(${t.catalog}) = 'array'`),
    check(
      'kids_journey_preparations_auth_capture_check',
      sql`${t.authCapture} is null or jsonb_typeof(${t.authCapture}) = 'object'`,
    ),
    check(
      'kids_journey_preparations_actor_check',
      sql`(${t.actorKind} = 'system' and ${t.actorId} is null and ${t.origin} = 'seed' and ${t.expectedVersion} = 0) or (${t.actorKind} = 'user' and ${t.actorId} is not null and ${t.origin} = 'configuration' and ${t.expectedVersion} >= 1)`,
    ),
    check(
      'kids_journey_preparations_capture_check',
      sql`${t.captureStage} in ('auth','members','hashing','done') and (${t.status} not in ('preparing','ready','published') or (${t.captureStage} = 'done' and ${t.cohortHash} is not null and ${t.cohortHash} ~ '^[a-f0-9]{64}$'))`,
    ),
    check(
      'kids_journey_preparations_cursor_check',
      sql`${t.cursor} is null or (${t.upperBound} is not null and ${t.cursor} <= ${t.upperBound})`,
    ),
  ],
)

export const kidsJourneyPreparationOwners = members.table(
  'kids_journey_preparation_owners',
  {
    preparationId: uuid('preparation_id')
      .notNull()
      .references(() => kidsJourneyPreparations.id, { onDelete: 'cascade' }),
    userId: uuid('user_id').notNull(),
    accountId: uuid('account_id'),
  },
  (t) => [
    primaryKey({ columns: [t.preparationId, t.userId] }),
    index('kids_journey_preparation_owners_account_idx').on(t.accountId),
  ],
)

export const kidsJourneyRevisions = members.table(
  'kids_journey_revisions',
  {
    version: integer('version').primaryKey(),
    previousVersion: integer('previous_version').notNull(),
    preparationId: uuid('preparation_id')
      .notNull()
      .references(() => kidsJourneyPreparations.id),
    policy: jsonb('policy').$type<KidsJourneyPolicy>().notNull(),
    draftHash: varchar('draft_hash', { length: 64 }).notNull(),
    catalogHash: varchar('catalog_hash', { length: 64 }).notNull(),
    cohortHash: varchar('cohort_hash', { length: 64 }).notNull(),
    actorKind: text('actor_kind').$type<'system' | 'user'>().notNull(),
    actorId: uuid('actor_id'),
    reason: varchar('reason', { length: 500 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('kids_journey_revisions_preparation_uq').on(t.preparationId),
    check(
      'kids_journey_revisions_version_check',
      sql`${t.version} >= 1 and ${t.previousVersion} = ${t.version} - 1`,
    ),
    check('kids_journey_revisions_reason_check', sql`length(btrim(${t.reason})) between 1 and 500`),
    check(
      'kids_journey_revisions_actor_check',
      sql`(${t.actorKind} = 'system' and ${t.actorId} is null and ${t.version} = 1) or (${t.actorKind} = 'user' and ${t.actorId} is not null and ${t.version} >= 2)`,
    ),
    check(
      'kids_journey_revisions_hash_check',
      sql`${t.draftHash} ~ '^[a-f0-9]{64}$' and ${t.catalogHash} ~ '^[a-f0-9]{64}$' and ${t.cohortHash} ~ '^[a-f0-9]{64}$'`,
    ),
  ],
)

export const kidsJourneyEarned = members.table(
  'kids_journey_earned',
  {
    userId: uuid('user_id').primaryKey(),
    accountId: uuid('account_id'),
    institutionProfileId: uuid('institution_profile_id').generatedAlwaysAs(
      sql`case when account_id is null then user_id else null end`,
    ),
    institutionOriginSha256: varchar('institution_origin_sha256', { length: 64 }),
    level: text('level').$type<JourneyLevelSlug>().notNull(),
    capabilities: jsonb('capabilities').$type<readonly KidsCreatorCapability[]>().notNull(),
    entryTiers: text('entry_tiers')
      .array()
      .$type<JourneyCourseTier[]>()
      .notNull()
      .default(sql`array[]::text[]`),
    expandedTiers: text('expanded_tiers')
      .array()
      .$type<JourneyCourseTier[]>()
      .notNull()
      .default(sql`array[]::text[]`),
    rewardTiers: text('reward_tiers')
      .array()
      .$type<JourneyCourseTier[]>()
      .notNull()
      .default(sql`array[]::text[]`),
    policyVersion: integer('policy_version').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    ...institutionalSubjectConstraints(
      'kids_journey_earned',
      { ...t, subjectId: t.userId, creatorAccountSnapshotId: t.accountId },
      sql`true`,
    ),
    index('kids_journey_earned_account_idx').on(t.accountId),
    check(
      'kids_journey_earned_level_check',
      sql`${t.level} in ('noob','coder','hacker','explorer','elite','architect','champion','god')`,
    ),
    check('kids_journey_earned_version_check', sql`${t.policyVersion} >= 0`),
    check(
      'kids_journey_earned_access_check',
      sql`${t.entryTiers} <@ array['primeiros-passos-2d','iniciante-2d','iniciante-3d','intermediario-2d','intermediario-3d','avancado-2d','avancado-3d']::text[] and ${t.rewardTiers} <@ array['primeiros-passos-2d','iniciante-2d','iniciante-3d','intermediario-2d','intermediario-3d','avancado-2d','avancado-3d']::text[] and ${t.expandedTiers} <@ ${t.entryTiers} and cardinality(${t.entryTiers}) <= 7 and cardinality(${t.expandedTiers}) <= 7 and cardinality(${t.rewardTiers}) <= 7`,
    ),
    check(
      'kids_journey_earned_capabilities_check',
      sql`jsonb_typeof(${t.capabilities}) = 'array' and ${t.capabilities} <@ '["studio","pinta","bridge","pro","ai","pensa","molda","molda-intermediate","molda-professional"]'::jsonb`,
    ),
  ],
)

/** Monotonic pedagogical course rights. Commercial entitlements remain independent. */
export const creatorJourneyCourseGrants = members.table(
  'creator_journey_course_grants',
  {
    userId: uuid('user_id').notNull(),
    accountId: uuid('account_id'),
    institutionProfileId: uuid('institution_profile_id').generatedAlwaysAs(
      sql`case when account_id is null then user_id else null end`,
    ),
    institutionOriginSha256: varchar('institution_origin_sha256', { length: 64 }),
    audience: text('audience').$type<'kids' | 'adult'>().notNull(),
    // No cascade to mutable course content: preserve an earned right through editorial changes.
    courseId: uuid('course_id').notNull(),
    policyVersion: integer('policy_version').notNull(),
    grantedAt: timestamp('granted_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    ...institutionalSubjectConstraints(
      'creator_journey_course_grants',
      { ...t, subjectId: t.userId, creatorAccountSnapshotId: t.accountId },
      sql`${t.audience}='kids'`,
    ),
    primaryKey({ columns: [t.userId, t.audience, t.courseId] }),
    index('creator_journey_course_grants_account_idx').on(t.accountId),
    check('creator_journey_course_grants_audience_check', sql`${t.audience} in ('kids', 'adult')`),
    check('creator_journey_course_grants_version_check', sql`${t.policyVersion} >= 1`),
    check(
      'creator_journey_course_grants_adult_owner_check',
      sql`${t.audience} <> 'adult' or ${t.userId} = ${t.accountId}`,
    ),
  ],
)

// ─────────────────────────────────────────────────────────────────────────────
// Molda Cenários (16/11/2026): a oficina de cenários 3D.
//   espaço (da conta ou da equipe) → bibliotecas → modelos
//                                   → mundos → cenários → lotes
// Os arquivos (GLB, retratos, capas) moram no bucket UGC, por conteúdo e por espaço;
// aqui fica só o registro de cada um, que é o que conta na cota.
// ─────────────────────────────────────────────────────────────────────────────

export const cenarioEspacos = members.table(
  'cenario_espacos',
  {
    id: uuid('id').primaryKey(),
    tipo: text('tipo').$type<'conta' | 'equipe' | 'oficial'>().notNull(),
    /** A conta dona. Nulo só no espaço da equipe. */
    contaId: uuid('conta_id'),
    limiteBytes: bigint('limite_bytes', { mode: 'number' }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      'cenario_espacos_tipo_check',
      sql`(${t.tipo} = 'conta' and ${t.contaId} is not null) or (${t.tipo} in ('equipe', 'oficial') and ${t.contaId} is null)`,
    ),
    uniqueIndex('cenario_espacos_conta_uq').on(t.contaId).where(sql`${t.tipo} = 'conta'`),
    // Um espaço da equipe só.
    uniqueIndex('cenario_espacos_oficial_uq').on(t.tipo).where(sql`${t.tipo} = 'oficial'`),
    uniqueIndex('cenario_espacos_equipe_uq').on(t.tipo).where(sql`${t.tipo} = 'equipe'`),
  ],
)

export const cenarioBlobs = members.table(
  'cenario_blobs',
  {
    espacoId: uuid('espaco_id')
      .notNull()
      .references(() => cenarioEspacos.id, { onDelete: 'cascade' }),
    /** SHA-256 do conteúdo: com o espaço, é o endereço do arquivo no bucket. */
    digest: varchar('digest', { length: 64 }).notNull(),
    tipo: text('tipo')
      .$type<
        | 'modelo'
        | 'miniatura'
        | 'capa'
        | 'textura'
        | 'terreno'
        | 'manifesto-compilado'
        | 'recurso-compilado'
      >()
      .notNull(),
    tipoDoConteudo: varchar('tipo_do_conteudo', { length: 80 }).$type<
      | 'model/gltf-binary'
      | 'image/webp'
      | 'image/png'
      | 'application/octet-stream'
      | 'application/vnd.sistemazero.cena-compilada+json'
    >(),
    terreno: jsonb('terreno').$type<MetadadosDeTerreno>(),
    bytes: integer('bytes').notNull(),
    /** Nulo enquanto a reserva espera o envio; preenchido quando o BFF confere o arquivo. */
    confirmadoEm: timestamp('confirmado_em', { withTimezone: true }),
    /** Até quando uma reserva não confirmada segura espaço na cota. */
    venceEm: timestamp('vence_em', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.espacoId, t.digest] }),
    check(
      'cenario_blobs_tipo_check',
      sql`${t.tipo} in ('modelo', 'miniatura', 'capa', 'textura', 'terreno', 'manifesto-compilado', 'recurso-compilado')`,
    ),
    check(
      'cenario_blobs_conteudo_check',
      sql`(${t.tipoDoConteudo} is null and ${t.tipo} not in ('manifesto-compilado', 'recurso-compilado')) or (${t.tipo} = 'modelo' and ${t.tipoDoConteudo} = 'model/gltf-binary') or (${t.tipo} in ('miniatura', 'capa', 'textura') and ${t.tipoDoConteudo} in ('image/webp', 'image/png')) or (${t.tipo} = 'terreno' and ${t.tipoDoConteudo} = 'application/octet-stream') or (${t.tipo} = 'manifesto-compilado' and ${t.tipoDoConteudo} = 'application/vnd.sistemazero.cena-compilada+json') or (${t.tipo} = 'recurso-compilado' and ${t.tipoDoConteudo} in ('model/gltf-binary', 'image/webp', 'image/png', 'application/octet-stream'))`,
    ),
    check(
      'cenario_blobs_terreno_check',
      sql`case when ${t.tipo} = 'terreno' then
        ${t.bytes} in (8474, 520, 4233, 8458, 12683, 16908, 21133, 25358, 29583, 33808)
        and (${t.confirmadoEm} is null or (
          ${t.terreno} is not null and (
            (${t.bytes} = 8474 and not (${t.terreno} ? 'tipo') and
              jsonb_typeof(${t.terreno} -> 'min') = 'number' and jsonb_typeof(${t.terreno} -> 'max') = 'number' and
              (${t.terreno} ->> 'min')::numeric >= -10000 and (${t.terreno} ->> 'max')::numeric <= 10000 and
              (${t.terreno} ->> 'min')::numeric < (${t.terreno} ->> 'max')::numeric) or
            (${t.bytes} = 520 and ${t.terreno} ->> 'tipo' = 'buracos') or
            (${t.terreno} ->> 'tipo' = 'pintura' and jsonb_typeof(${t.terreno} -> 'camadas') = 'number' and
              (${t.terreno} ->> 'camadas')::numeric between 1 and 8 and
              (${t.terreno} ->> 'camadas')::numeric = trunc((${t.terreno} ->> 'camadas')::numeric) and
              ${t.bytes} = 8 + 4225 * (${t.terreno} ->> 'camadas')::numeric)
          )
        ) is true) else ${t.terreno} is null end`,
    ),
    check('cenario_blobs_digest_check', sql`${t.digest} ~ '^[a-f0-9]{64}$'`),
    check('cenario_blobs_bytes_check', sql`${t.bytes} > 0`),
    check(
      'cenario_blobs_compilado_mime_check',
      sql`${t.tipo} not in ('manifesto-compilado', 'recurso-compilado') or ${t.tipoDoConteudo} is not null`,
    ),
    check(
      'cenario_blobs_compilado_bytes_check',
      sql`(${t.tipo} <> 'manifesto-compilado' or ${t.bytes} <= 16777216) and (${t.tipo} <> 'recurso-compilado' or ${t.bytes} <= 268435456)`,
    ),
  ],
)

/**
 * Arquivo sem dono saindo do armazenamento (`cenario_blobs` já apagado): o BFF apaga o objeto
 * depois da resposta e só então retira esta linha. Enquanto ela existe, uma reserva do mesmo
 * hash espera em vez de confiar num objeto que pode sumir no meio do caminho.
 */
export const cenarioBlobsSaindo = members.table(
  'cenario_blobs_saindo',
  {
    espacoId: uuid('espaco_id')
      .notNull()
      .references(() => cenarioEspacos.id, { onDelete: 'cascade' }),
    digest: varchar('digest', { length: 64 }).notNull(),
    desde: timestamp('desde', { withTimezone: true }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.espacoId, t.digest] })],
)

export const cenarioBibliotecas = members.table(
  'cenario_bibliotecas',
  {
    id: uuid('id').primaryKey(),
    espacoId: uuid('espaco_id')
      .notNull()
      .references(() => cenarioEspacos.id, { onDelete: 'cascade' }),
    nome: varchar('nome', { length: 120 }).notNull(),
    /** Biblioteca derivada de uma fonte da própria conta; só o serviço atribui. */
    fonte: varchar('fonte', { length: 120 }),
    descricao: varchar('descricao', { length: 1000 }).notNull().default(''),
    /** Miniatura de um modelo existente, sem duplicar imagens nem criar arquivos órfãos. */
    capaModelo: uuid('capa_modelo').references((): AnyPgColumn => cenarioModelos.id, {
      onDelete: 'set null',
    }),
    licenca: text('licenca').$type<'livre' | 'propria' | 'restrita'>().notNull(),
    criadoPor: uuid('criado_por').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      'cenario_bibliotecas_licenca_check',
      sql`${t.licenca} in ('livre', 'propria', 'restrita')`,
    ),
    index('cenario_bibliotecas_espaco_idx').on(t.espacoId),
    uniqueIndex('cenario_bibliotecas_fonte_unica').on(t.espacoId, t.fonte),
  ],
)

export const cenarioModelos = members.table(
  'cenario_modelos',
  {
    id: uuid('id').primaryKey(),
    bibliotecaId: uuid('biblioteca_id')
      .notNull()
      .references(() => cenarioBibliotecas.id, { onDelete: 'cascade' }),
    nome: varchar('nome', { length: 120 }).notNull(),
    /** Caminho dentro da biblioteca, com `/` entre os níveis. Vazio = raiz. */
    pasta: varchar('pasta', { length: 240 }).notNull().default(''),
    etiquetas: jsonb('etiquetas').$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    /** Nome, pasta e etiquetas sem acento e em minúsculas: é onde a busca procura. */
    busca: varchar('busca', { length: 600 }).notNull(),
    digest: varchar('digest', { length: 64 }).notNull(),
    bytes: integer('bytes').notNull(),
    triangulos: integer('triangulos').notNull(),
    /** Caixa do modelo: `[minX, minY, minZ, maxX, maxY, maxZ]`. */
    caixa: jsonb('caixa').$type<[number, number, number, number, number, number]>().notNull(),
    miniatura: varchar('miniatura', { length: 64 }),
    criadoPor: uuid('criado_por').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    // O mesmo conteúdo não entra duas vezes na mesma biblioteca.
    uniqueIndex('cenario_modelos_biblioteca_digest_uq').on(t.bibliotecaId, t.digest),
    index('cenario_modelos_lista_idx').on(t.bibliotecaId, t.nome, t.id),
    index('cenario_modelos_digest_idx').on(t.digest),
  ],
)

export const cenarioTexturas = members.table(
  'cenario_texturas',
  {
    id: uuid('id').primaryKey(),
    bibliotecaId: uuid('biblioteca_id')
      .notNull()
      .references(() => cenarioBibliotecas.id, { onDelete: 'cascade' }),
    nome: varchar('nome', { length: 120 }).notNull(),
    pasta: varchar('pasta', { length: 240 }).notNull().default(''),
    etiquetas: jsonb('etiquetas').$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    busca: varchar('busca', { length: 600 }).notNull(),
    digest: varchar('digest', { length: 64 }).notNull(),
    bytes: integer('bytes').notNull(),
    largura: integer('largura').notNull(),
    altura: integer('altura').notNull(),
    repeticaoMetros: doublePrecision('repeticao_metros').notNull().default(2),
    criadoPor: uuid('criado_por').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('cenario_texturas_biblioteca_digest_uq').on(t.bibliotecaId, t.digest),
    index('cenario_texturas_lista_idx').on(t.bibliotecaId, t.nome, t.id),
    check(
      'cenario_texturas_dimensoes_check',
      sql`${t.largura} between 1 and 4096 and ${t.altura} between 1 and 4096 and ${t.largura}::bigint * ${t.altura} <= 8388608`,
    ),
    check('cenario_texturas_repeticao_check', sql`${t.repeticaoMetros} between 0.05 and 1000`),
    check('cenario_texturas_bytes_check', sql`${t.bytes} > 0 and ${t.bytes} <= 4194304`),
    check('cenario_texturas_digest_check', sql`${t.digest} ~ '^[a-f0-9]{64}$'`),
  ],
)

export const cenarioConjuntos = members.table(
  'cenario_conjuntos',
  {
    id: uuid('id').primaryKey(),
    operacaoId: varchar('operacao_id', { length: 64 }).notNull(),
    bibliotecaId: uuid('biblioteca_id')
      .notNull()
      .references(() => cenarioBibliotecas.id, { onDelete: 'cascade' }),
    nome: varchar('nome', { length: 120 }).notNull(),
    pasta: varchar('pasta', { length: 240 }).notNull().default(''),
    etiquetas: jsonb('etiquetas').$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    busca: varchar('busca', { length: 600 }).notNull(),
    revisao: integer('revisao').notNull().default(1),
    cenarioDeEdicaoId: uuid('cenario_de_edicao_id').references(
      (): AnyPgColumn => cenarioCenarios.id,
    ),
    revisaoPublicadaDoCenario: integer('revisao_publicada_do_cenario'),
    criadoPor: uuid('criado_por').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('cenario_conjuntos_lista_idx').on(t.bibliotecaId, t.busca, t.id),
    uniqueIndex('cenario_conjuntos_operacao_uq').on(t.bibliotecaId, t.operacaoId),
    uniqueIndex('cenario_conjuntos_edicao_uq').on(t.cenarioDeEdicaoId),
    check(
      'cenario_conjuntos_edicao_check',
      sql`(${t.cenarioDeEdicaoId} is null and ${t.revisaoPublicadaDoCenario} is null) or (${t.cenarioDeEdicaoId} is not null and ${t.revisaoPublicadaDoCenario} is not null and ${t.revisaoPublicadaDoCenario} >= 0)`,
    ),
    check('cenario_conjuntos_revisao_check', sql`${t.revisao} > 0`),
  ],
)

/** Conteúdo fixado por revisão; o catálogo aponta para a corrente e nunca reescreve as antigas. */
export const cenarioConjuntoVersoes = members.table(
  'cenario_conjunto_versoes',
  {
    conjuntoId: uuid('conjunto_id')
      .notNull()
      .references(() => cenarioConjuntos.id, { onDelete: 'cascade' }),
    revisao: integer('revisao').notNull(),
    operacaoId: varchar('operacao_id', { length: 64 }).notNull(),
    nome: varchar('nome', { length: 120 }).notNull(),
    conteudo: jsonb('conteudo').$type<FragmentoBasico>().notNull(),
    miniatura: varchar('miniatura', { length: 64 }),
    bytes: integer('bytes').notNull(),
    objetos: integer('objetos').notNull(),
    autorId: uuid('autor_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.conjuntoId, t.revisao] }),
    uniqueIndex('cenario_conjunto_versoes_operacao_uq').on(t.conjuntoId, t.operacaoId),
    check('cenario_conjunto_versoes_revisao_check', sql`${t.revisao} > 0`),
    check('cenario_conjunto_versoes_bytes_check', sql`${t.bytes} between 1 and 8388608`),
    check('cenario_conjunto_versoes_objetos_check', sql`${t.objetos} between 1 and 2000`),
    check(
      'cenario_conjunto_versoes_miniatura_check',
      sql`${t.miniatura} is null or ${t.miniatura} ~ '^[a-f0-9]{64}$'`,
    ),
  ],
)

export const cenarioMundos = members.table(
  'cenario_mundos',
  {
    id: uuid('id').primaryKey(),
    espacoId: uuid('espaco_id')
      .notNull()
      .references(() => cenarioEspacos.id, { onDelete: 'cascade' }),
    bibliotecaConjuntosId: uuid('biblioteca_conjuntos_id').references(() => cenarioBibliotecas.id, {
      onDelete: 'cascade',
    }),
    nome: varchar('nome', { length: 120 }).notNull(),
    /** Quem criou: o perfil da criança no Kids, a conta no adulto. */
    criadoPor: uuid('criado_por').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('cenario_mundos_espaco_idx').on(t.espacoId),
    uniqueIndex('cenario_mundos_conjuntos_biblioteca_uq').on(t.bibliotecaConjuntosId),
  ],
)

export const cenarioMundoBibliotecas = members.table(
  'cenario_mundo_bibliotecas',
  {
    mundoId: uuid('mundo_id')
      .notNull()
      .references(() => cenarioMundos.id, { onDelete: 'cascade' }),
    bibliotecaId: uuid('biblioteca_id')
      .notNull()
      .references(() => cenarioBibliotecas.id, { onDelete: 'cascade' }),
  },
  (t) => [
    primaryKey({ columns: [t.mundoId, t.bibliotecaId] }),
    index('cenario_mundo_bibliotecas_biblioteca_idx').on(t.bibliotecaId),
  ],
)

export const cenarioCenarios = members.table(
  'cenario_cenarios',
  {
    id: uuid('id').primaryKey(),
    mundoId: uuid('mundo_id')
      .notNull()
      .references(() => cenarioMundos.id, { onDelete: 'cascade' }),
    nome: varchar('nome', { length: 120 }).notNull(),
    /** Cresce um a cada lote aplicado. Quem edita precisa conhecer a corrente. */
    revisao: integer('revisao').notNull().default(0),
    /** O cenário como está agora (formato `molda-cenario`, versão 2). */
    documento: jsonb('documento').$type<DocumentoDeCenario>().notNull(),
    historico: jsonb('historico')
      .$type<{ passado: number[]; futuro: number[] }>()
      .notNull()
      .default({ passado: [], futuro: [] }),
    capa: varchar('capa', { length: 64 }),
    criadoPor: uuid('criado_por').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('cenario_cenarios_mundo_idx').on(t.mundoId)],
)

/** Só as cabeças participam das atualizações vivas; revisões antigas conservam snapshots próprios. */
export const cenarioConjuntoUsos = members.table(
  'cenario_conjunto_usos',
  {
    cenarioId: uuid('cenario_id')
      .notNull()
      .references(() => cenarioCenarios.id, { onDelete: 'cascade' }),
    montagemId: varchar('montagem_id', { length: 160 }).notNull(),
    conjuntoId: uuid('conjunto_id').notNull(),
    revisao: integer('revisao').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.cenarioId, t.montagemId] }),
    foreignKey({
      columns: [t.conjuntoId, t.revisao],
      foreignColumns: [cenarioConjuntoVersoes.conjuntoId, cenarioConjuntoVersoes.revisao],
      name: 'cenario_conjunto_usos_versao_fk',
    }).onDelete('cascade'),
    index('cenario_conjunto_usos_conjunto_idx').on(t.conjuntoId, t.cenarioId),
    check('cenario_conjunto_usos_revisao_check', sql`${t.revisao} > 0`),
  ],
)

/** O registro de cada lote aplicado: o histórico do cenário e a prova da operação repetida. */
export const cenarioLotes = members.table(
  'cenario_lotes',
  {
    cenarioId: uuid('cenario_id')
      .notNull()
      .references(() => cenarioCenarios.id, { onDelete: 'cascade' }),
    /** A revisão que este lote produziu. */
    revisao: integer('revisao').notNull(),
    operacaoId: varchar('operacao_id', { length: 80 }).notNull(),
    comandos: jsonb('comandos').$type<ComandoDeCenario[]>().notNull(),
    inversos: jsonb('inversos').$type<ComandoDeCenario[]>(),
    autorId: uuid('autor_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.cenarioId, t.revisao] }),
    uniqueIndex('cenario_lotes_operacao_uq').on(t.cenarioId, t.operacaoId),
  ],
)

/** Fotografias esparsas: inicial e a cada 50 lotes. O restante é reconstruído pelo registro. */
export const cenarioRevisoes = members.table(
  'cenario_revisoes',
  {
    cenarioId: uuid('cenario_id')
      .notNull()
      .references(() => cenarioCenarios.id, { onDelete: 'cascade' }),
    revisao: integer('revisao').notNull(),
    documento: jsonb('documento').$type<DocumentoDeCenario>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.cenarioId, t.revisao] })],
)

/** Imagem fixada na revisão fotografada, independente dos snapshots JSON esparsos. */
export const cenarioRetratos = members.table(
  'cenario_retratos',
  {
    cenarioId: uuid('cenario_id')
      .notNull()
      .references(() => cenarioCenarios.id, { onDelete: 'cascade' }),
    revisao: integer('revisao').notNull(),
    espacoId: uuid('espaco_id').notNull(),
    digest: varchar('digest', { length: 64 }).notNull(),
    autorId: uuid('autor_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.cenarioId, t.revisao] }),
    foreignKey({
      columns: [t.espacoId, t.digest],
      foreignColumns: [cenarioBlobs.espacoId, cenarioBlobs.digest],
      name: 'cenario_retratos_blob_fk',
    }),
    index('cenario_retratos_blob_idx').on(t.espacoId, t.digest),
    check('cenario_retratos_revisao_check', sql`${t.revisao} >= 0`),
  ],
)

/** Versões de execução imutáveis. A fonte é proveniência, sem FK que apague a publicação. */
export const cenarioPublicacoes = members.table(
  'cenario_publicacoes',
  {
    id: uuid('id').primaryKey(),
    espacoId: uuid('espaco_id')
      .notNull()
      .references(() => cenarioEspacos.id, { onDelete: 'restrict' }),
    perfil: text('perfil').$type<PerfilDePublicacao['tipo']>().notNull(),
    ilha: text('ilha').$type<PerfilDePublicacao['ilha']>().notNull(),
    versao: integer('versao').notNull(),
    fonteCenarioId: uuid('fonte_cenario_id').notNull(),
    fonteRevisao: integer('fonte_revisao').notNull(),
    fonteDigest: varchar('fonte_digest', { length: 64 }).notNull(),
    manifestoDigest: varchar('manifesto_digest', { length: 64 }).notNull(),
    manifestoBytes: integer('manifesto_bytes').notNull(),
    operacaoId: uuid('operacao_id').notNull(),
    digestDaOperacao: varchar('digest_da_operacao', { length: 64 }).notNull(),
    autorId: uuid('autor_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('cenario_publicacoes_operacao_uq').on(t.operacaoId),
    uniqueIndex('cenario_publicacoes_versao_uq').on(t.perfil, t.ilha, t.versao),
    unique('cenario_publicacoes_espaco_uq').on(t.id, t.espacoId),
    unique('cenario_publicacoes_destino_uq').on(t.id, t.perfil, t.ilha),
    foreignKey({
      name: 'cenario_publicacoes_manifesto_fk',
      columns: [t.espacoId, t.manifestoDigest],
      foreignColumns: [cenarioBlobs.espacoId, cenarioBlobs.digest],
    }).onDelete('restrict'),
    check(
      'cenario_publicacoes_perfil_check',
      sql`${t.perfil} = 'arquipelago-v2' and ${t.ilha} in ('sua-ilha', 'bosque', 'vila-doce', 'recife', 'pico', 'vale-dos-dinos', 'nuvens')`,
    ),
    check('cenario_publicacoes_versao_check', sql`${t.versao} > 0 and ${t.fonteRevisao} >= 0`),
    check(
      'cenario_publicacoes_digest_check',
      sql`${t.fonteDigest} ~ '^[a-f0-9]{64}$' and ${t.manifestoDigest} ~ '^[a-f0-9]{64}$' and ${t.digestDaOperacao} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      'cenario_publicacoes_manifesto_bytes_check',
      sql`${t.manifestoBytes} between 1 and 16777216`,
    ),
  ],
)

/** Referências de todas as versões, não apenas a corrente. Participam da cota e da limpeza. */
export const cenarioPublicacaoArquivos = members.table(
  'cenario_publicacao_arquivos',
  {
    publicacaoId: uuid('publicacao_id').notNull(),
    espacoId: uuid('espaco_id').notNull(),
    digest: varchar('digest', { length: 64 }).notNull(),
    bytes: integer('bytes').notNull(),
    mime: varchar('mime', { length: 80 }).$type<MimeDaPublicacao>().notNull(),
    papel: text('papel').$type<'manifesto' | 'recurso'>().notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.publicacaoId, t.digest] }),
    foreignKey({
      name: 'cenario_publicacao_arquivos_versao_fk',
      columns: [t.publicacaoId, t.espacoId],
      foreignColumns: [cenarioPublicacoes.id, cenarioPublicacoes.espacoId],
    }).onDelete('cascade'),
    foreignKey({
      name: 'cenario_publicacao_arquivos_blob_fk',
      columns: [t.espacoId, t.digest],
      foreignColumns: [cenarioBlobs.espacoId, cenarioBlobs.digest],
    }).onDelete('restrict'),
    index('cenario_publicacao_arquivos_blob_idx').on(t.espacoId, t.digest),
    check('cenario_publicacao_arquivos_bytes_check', sql`${t.bytes} between 1 and 268435456`),
    check(
      'cenario_publicacao_arquivos_tipo_check',
      sql`(${t.papel} = 'manifesto' and ${t.mime} = 'application/vnd.sistemazero.cena-compilada+json') or (${t.papel} = 'recurso' and ${t.mime} in ('model/gltf-binary', 'image/png', 'image/webp', 'application/octet-stream'))`,
    ),
  ],
)

export const cenarioPerfisPublicados = members.table(
  'cenario_perfis_publicados',
  {
    perfil: text('perfil').$type<PerfilDePublicacao['tipo']>().notNull(),
    ilha: text('ilha').$type<PerfilDePublicacao['ilha']>().notNull(),
    publicacaoId: uuid('publicacao_id').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.perfil, t.ilha] }),
    foreignKey({
      name: 'cenario_perfis_publicados_destino_fk',
      columns: [t.publicacaoId, t.perfil, t.ilha],
      foreignColumns: [cenarioPublicacoes.id, cenarioPublicacoes.perfil, cenarioPublicacoes.ilha],
    }).onDelete('restrict'),
  ],
)

// P1: concessões positivas em sombra. Nenhuma FK para o schema Auth.
export const accessGrantSources = members.table(
  'access_grant_sources',
  {
    kind: text('kind').notNull(),
    id: uuid('id').notNull(),
    version: integer('version').notNull(),
    state: text('state').notNull(),
    beneficiaryKind: text('beneficiary_kind').notNull(),
    beneficiaryId: uuid('beneficiary_id').notNull(),
    profileCapacity: integer('profile_capacity'),
    /** Versão factual da matrícula V1 qualificada pela migração explícita (P1-05). */
    legacyEntitlementVersion: integer('legacy_entitlement_version'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.kind, t.id] }),
    unique('access_sources_owner_uq').on(t.kind, t.id, t.beneficiaryKind, t.beneficiaryId),
    check('access_sources_version_check', sql`${t.version} > 0`),
    check(
      'access_sources_legacy_version_check',
      sql`${t.legacyEntitlementVersion} is null or (${t.kind} = 'legacy' and ${t.legacyEntitlementVersion} >= 0)`,
    ),
    check(
      'access_sources_kind_check',
      sql`${t.kind} in ('purchase', 'scholarship', 'manual', 'legacy', 'work_continuity', 'institution_contract', 'institution_link')`,
    ),
    check('access_sources_state_check', sql`${t.state} in ('confirmed', 'revoked')`),
    check(
      'access_sources_capacity_check',
      sql`(${t.beneficiaryKind} = 'profile' and ${t.profileCapacity} is null) or (${t.beneficiaryKind} in ('family', 'institution') and ${t.profileCapacity} is not null and ${t.profileCapacity} between 1 and 100000)`,
    ),
    index('access_sources_beneficiary_idx').on(t.beneficiaryKind, t.beneficiaryId),
  ],
)

export const accessGrants = members.table(
  'access_grants',
  {
    id: uuid('id').primaryKey(),
    sourceKind: text('source_kind').notNull(),
    sourceId: uuid('source_id').notNull(),
    sourceVersion: integer('source_version').notNull(),
    beneficiaryKind: text('beneficiary_kind').notNull(),
    beneficiaryId: uuid('beneficiary_id').notNull(),
    resource: jsonb('resource').$type<ResourceRef>().notNull(),
    actions: jsonb('actions').$type<readonly AccessAction[]>().notNull(),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true }),
    policyVersion: text('policy_version').notNull(),
    status: text('status').notNull(),
    /** P1-03: quando a concessão deixou de valer (revisão ou revogação da fonte). */
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
  },
  (t) => [
    foreignKey({
      columns: [t.sourceKind, t.sourceId, t.beneficiaryKind, t.beneficiaryId],
      foreignColumns: [
        accessGrantSources.kind,
        accessGrantSources.id,
        accessGrantSources.beneficiaryKind,
        accessGrantSources.beneficiaryId,
      ],
      name: 'access_grants_source_owner_fk',
    }),
    check('access_grants_version_check', sql`${t.sourceVersion} > 0`),
    check('access_grants_state_check', sql`${t.status} in ('active', 'revoked')`),
    check('access_grants_interval_check', sql`${t.endsAt} is null or ${t.endsAt} > ${t.startsAt}`),
    check(
      'access_grants_actions_check',
      sql`jsonb_typeof(${t.actions}) = 'array' and jsonb_array_length(${t.actions}) between 1 and 10`,
    ),
    check(
      'access_grants_resource_check',
      sql`jsonb_typeof(${t.resource}) = 'object' and ${t.resource}->>'kind' <> 'profile_native'`,
    ),
    index('access_grants_beneficiary_idx').on(t.beneficiaryKind, t.beneficiaryId),
    index('access_grants_source_idx').on(t.sourceKind, t.sourceId),
  ],
)

export const profileAllocations = members.table(
  'profile_allocations',
  {
    id: uuid('id').primaryKey(),
    sourceKind: text('source_kind').notNull(),
    sourceId: uuid('source_id').notNull(),
    beneficiaryKind: text('beneficiary_kind').notNull(),
    beneficiaryId: uuid('beneficiary_id').notNull(),
    profileId: uuid('profile_id').notNull(),
    version: integer('version').notNull(),
    state: text('state').notNull(),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true }),
  },
  (t) => [
    foreignKey({
      columns: [t.sourceKind, t.sourceId, t.beneficiaryKind, t.beneficiaryId],
      foreignColumns: [
        accessGrantSources.kind,
        accessGrantSources.id,
        accessGrantSources.beneficiaryKind,
        accessGrantSources.beneficiaryId,
      ],
      name: 'profile_allocations_source_owner_fk',
    }),
    check(
      'profile_allocations_owner_check',
      sql`${t.beneficiaryKind} in ('family', 'institution')`,
    ),
    check(
      'profile_allocations_state_check',
      sql`(${t.state} = 'active' and ${t.endsAt} is null) or (${t.state} = 'ended' and ${t.endsAt} is not null)`,
    ),
    check('profile_allocations_version_check', sql`${t.version} > 0`),
    check(
      'profile_allocations_interval_check',
      sql`${t.endsAt} is null or ${t.endsAt} >= ${t.startsAt}`,
    ),
    uniqueIndex('profile_allocations_active_uq')
      .on(t.sourceKind, t.sourceId, t.profileId)
      .where(sql`${t.state} = 'active'`),
    index('profile_allocations_profile_idx').on(t.profileId, t.state),
  ],
)

export const accessRightsOperations = members.table('access_rights_operations', {
  id: uuid('id').primaryKey(),
  requestHash: varchar('request_hash', { length: 64 }).notNull(),
  resultVersion: integer('result_version').notNull(),
  /** Complete durable receipt for operations whose result is not just a source revision. */
  result: jsonb('result').$type<unknown>(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
})

/** Terminal cancellation fences a late reservation RPC; it never adds a capacity counter. */
export const profileReservationCancellations = members.table(
  'profile_reservation_cancellations',
  {
    reservationOperationId: uuid('reservation_operation_id').primaryKey(),
    allocationId: uuid('allocation_id').notNull(),
    reservationHash: varchar('reservation_hash', { length: 64 }).notNull(),
    cancellationOperationId: uuid('cancellation_operation_id')
      .notNull()
      .references(() => accessRightsOperations.id, { onDelete: 'restrict' }),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    unique('profile_reservation_cancellations_allocation_uq').on(t.allocationId),
    unique('profile_reservation_cancellations_operation_uq').on(t.cancellationOperationId),
    check(
      'profile_reservation_cancellations_hash_ck',
      sql`${t.reservationHash} ~ '^[0-9a-f]{64}$'`,
    ),
    check(
      'profile_reservation_cancellations_distinct_ck',
      sql`${t.reservationOperationId} <> ${t.cancellationOperationId}`,
    ),
  ],
)

/** Immutable command binding plus the first successful pedagogical materialization checkpoint. */
export const learnerMaterializationOperations = members.table(
  'learner_materialization_operations',
  {
    id: uuid('id').primaryKey(),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => canonicalLearnerProfiles.profileId, { onDelete: 'restrict' }),
    requestHash: varchar('request_hash', { length: 64 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    firstPolicyVersion: integer('first_policy_version'),
    completedAt: timestamp('completed_at', { withTimezone: true }),
  },
  (t) => [
    check('learner_materialization_operations_hash_ck', sql`${t.requestHash} ~ '^[0-9a-f]{64}$'`),
    check(
      'learner_materialization_operations_completion_ck',
      sql`(${t.firstPolicyVersion} is null and ${t.completedAt} is null) or (${t.firstPolicyVersion} is not null and ${t.firstPolicyVersion} >= 1 and ${t.completedAt} is not null and ${t.completedAt} >= ${t.createdAt})`,
    ),
  ],
)

export const accessDecisionAudit = members.table(
  'access_decision_audit',
  {
    id: uuid('id').primaryKey(),
    actorUserId: uuid('actor_user_id').notNull(),
    profileId: uuid('profile_id').notNull(),
    resource: jsonb('resource').$type<ResourceRef>().notNull(),
    action: text('action').notNull(),
    decision: jsonb('decision').$type<AccessDecision>().notNull(),
    decidedAt: timestamp('decided_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('access_decision_audit_profile_idx').on(t.profileId, t.decidedAt),
    index('access_decision_audit_decided_idx').on(t.decidedAt),
  ],
)

/**
 * P1-03: o primeiro encerramento comercial ou de segurança de cada fonte, gravado na mesma
 * transação da revogação. A causa decide a continuidade (segurança não gera 30/90).
 */
export const accessSourceEndings = members.table(
  'access_source_endings',
  {
    sourceKind: text('source_kind').notNull(),
    sourceId: uuid('source_id').notNull(),
    sourceVersion: integer('source_version').notNull(),
    cause: text('cause').notNull(),
    endedAt: timestamp('ended_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.sourceKind, t.sourceId], name: 'access_source_endings_pk' }),
    foreignKey({
      columns: [t.sourceKind, t.sourceId],
      foreignColumns: [accessGrantSources.kind, accessGrantSources.id],
      name: 'access_source_endings_source_fk',
    }),
    check(
      'access_source_endings_cause_check',
      sql`${t.cause} in ('commercial_end', 'security_revoked')`,
    ),
    check('access_source_endings_version_check', sql`${t.sourceVersion} > 0`),
  ],
)

/**
 * Proposta Família (04/12/2026): cada período pago da base familiar e das crianças extras, gravado
 * na entrega do componente. A criança extra que entra depois acompanha a periodicidade e o término
 * da base e paga a fração dos dias restantes: a cotação lê daqui o período vigente da base e
 * quantas extras já estão ligadas a ela. `base_source_id` só existe na linha do extra.
 */
export const purchaseSourcePeriods = members.table(
  'purchase_source_periods',
  {
    sourceKind: text('source_kind').notNull(),
    sourceId: uuid('source_id').notNull(),
    periodStartsAt: timestamp('period_starts_at', { withTimezone: true }).notNull(),
    periodEndsAt: timestamp('period_ends_at', { withTimezone: true }).notNull(),
    pricingMode: text('pricing_mode').notNull(),
    baseSourceId: uuid('base_source_id'),
    additionalProfiles: integer('additional_profiles'),
    operationId: uuid('operation_id').notNull(),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({
      columns: [t.sourceKind, t.sourceId, t.periodStartsAt],
      name: 'purchase_source_periods_pk',
    }),
    foreignKey({
      columns: [t.sourceKind, t.sourceId],
      foreignColumns: [accessGrantSources.kind, accessGrantSources.id],
      name: 'purchase_source_periods_source_fk',
    }),
    check('purchase_source_periods_kind_check', sql`${t.sourceKind} = 'purchase'`),
    check('purchase_source_periods_interval_check', sql`${t.periodEndsAt} > ${t.periodStartsAt}`),
    check(
      'purchase_source_periods_mode_check',
      sql`${t.pricingMode} in ('one_time', 'subscription')`,
    ),
    check(
      'purchase_source_periods_extra_check',
      sql`(${t.baseSourceId} is null and ${t.additionalProfiles} is null) or (${t.baseSourceId} is not null and ${t.baseSourceId} <> ${t.sourceId} and ${t.additionalProfiles} between 1 and 100)`,
    ),
    index('purchase_source_periods_base_idx').on(t.baseSourceId, t.periodEndsAt),
  ],
)

/**
 * MP-56: a assinatura da base familiar encerrada a pedido (renovação parada). Gravada na PRIMEIRA
 * notícia do encerramento, mesmo antes de a base chegar, e nunca apagada: o ciclo pago antes do
 * encerramento que chega DEPOIS dele (reentrega fora de ordem) entra na fonte e termina no fim
 * pago, sem a carência, em vez de conflitar para sempre ou devolver a carência.
 */
export const purchaseSubscriptionEnds = members.table('purchase_subscription_ends', {
  baseSourceId: uuid('base_source_id').primaryKey(),
  orderId: uuid('order_id').notNull(),
  componentId: uuid('component_id').notNull(),
  operationId: uuid('operation_id').notNull(),
  recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull(),
})

/**
 * Decisão 5 (24/12/2026): estorno TOTAL do pagamento que financiou uma entrega do pedido familiar.
 * Uma linha por entrega estornada, gravada sob a trava da fonte e nunca apagada: a entrega que
 * chegar depois (estorno fora de ordem) não concede nada, e o período estornado sai das contas
 * seguintes. `effect`: o que a revogação fez (ou `not_delivered`, `needs_review`).
 */
export const purchaseRefunds = members.table(
  'purchase_refunds',
  {
    fulfillmentOperationId: uuid('fulfillment_operation_id').primaryKey(),
    sourceId: uuid('source_id').notNull(),
    orderId: uuid('order_id').notNull(),
    componentId: uuid('component_id').notNull(),
    operationId: uuid('operation_id').notNull(),
    periodStartsAt: timestamp('period_starts_at', { withTimezone: true }).notNull(),
    periodEndsAt: timestamp('period_ends_at', { withTimezone: true }),
    effect: text('effect').notNull(),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('purchase_refunds_source_idx').on(t.sourceId),
    check(
      'purchase_refunds_effect_check',
      sql`${t.effect} in ('revoked', 'cut', 'unchanged', 'not_delivered', 'needs_review')`,
    ),
  ],
)

/**
 * Decisão 5 (24/12/2026): estorno TOTAL de um pagamento do fluxo antigo (matrícula pela compra do
 * lead). Gravado ANTES de revogar e conferido DEPOIS de conceder: a concessão que corre junto com
 * o estorno (ou chega depois dele) vê a marca e é desfeita. `period`: o ciclo da assinatura
 * estornado, quando o Payments o conferiu.
 */
export const paymentRefunds = members.table('payment_refunds', {
  paymentId: text('payment_id').primaryKey(),
  subscriptionId: text('subscription_id'),
  periodStartsAt: timestamp('period_starts_at', { withTimezone: true }),
  periodEndsAt: timestamp('period_ends_at', { withTimezone: true }),
  recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull(),
})

/**
 * P1-03: início de um trabalho próprio coberto por uma fonte, conferido no servidor contra as
 * concessões atuais. É a prova de cobertura que a continuidade 30/90 usa depois do fim.
 */
export const accessWorkStarts = members.table(
  'access_work_starts',
  {
    id: uuid('id').primaryKey(),
    profileId: uuid('profile_id').notNull(),
    /** Null is the existing child work. Adult demo ownership never changes the beneficiary. */
    owner: jsonb('owner').$type<Readonly<{ kind: 'adult_account'; accountId: string }>>(),
    work: jsonb('work').$type<ResourceRef>().notNull(),
    licensedResource: jsonb('licensed_resource').$type<ResourceRef>().notNull(),
    sourceKind: text('source_kind').notNull(),
    sourceId: uuid('source_id').notNull(),
    firstGrantId: uuid('first_grant_id').notNull(),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
    allowedActions: jsonb('allowed_actions').$type<AccessAction[]>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.sourceKind, t.sourceId],
      foreignColumns: [accessGrantSources.kind, accessGrantSources.id],
      name: 'access_work_starts_source_fk',
    }),
    check(
      'access_work_starts_work_check',
      sql`(jsonb_typeof(${t.work}) = 'object' and ${t.work}->>'kind' in ('created_work', 'activity_attempt', 'activity_demo', 'journey_execution', 'assignment_variation_response')) is true`,
    ),
    check(
      'access_work_starts_owner_check',
      sql`(
      (${t.owner} is null and ${t.work}->>'kind' <> 'activity_demo') or
      (jsonb_typeof(${t.owner}) = 'object' and ${t.owner}->>'kind' = 'adult_account'
       and ${t.owner}->>'accountId' ~ '^[0-9a-fA-F-]{36}$'
       and ${t.work}->>'kind' = 'activity_demo' and ${t.work}->>'accountId' = ${t.owner}->>'accountId')
    ) is true`,
    ),
    check('access_work_starts_source_check', sql`${t.sourceKind} <> 'work_continuity'`),
    check(
      'access_work_starts_actions_check',
      sql`jsonb_typeof(${t.allowedActions}) = 'array' and jsonb_array_length(${t.allowedActions}) between 1 and 5`,
    ),
    uniqueIndex('access_work_starts_uq').on(t.profileId, t.work, t.sourceKind, t.sourceId),
    index('access_work_starts_source_idx').on(t.sourceKind, t.sourceId),
  ],
)

/**
 * P1-03: um recibo de continuidade por início e trecho de cobertura encerrado (concessão e, na
 * licença familiar, a alocação do perfil); ids estáveis no retry.
 */
export const accessWorkContinuity = members.table(
  'access_work_continuity',
  {
    receiptId: uuid('receipt_id').primaryKey(),
    workStartId: uuid('work_start_id')
      .notNull()
      .references(() => accessWorkStarts.id, { onDelete: 'restrict' }),
    grantId: uuid('grant_id').notNull(),
    /** Alocação do trecho (licença familiar/institucional); `null` na fonte do próprio perfil. */
    allocationId: uuid('allocation_id'),
    cause: text('cause').notNull(),
    coveredFrom: timestamp('covered_from', { withTimezone: true }).notNull(),
    coveredUntil: timestamp('covered_until', { withTimezone: true }).notNull(),
    issuedGrantIds: jsonb('issued_grant_ids').$type<string[]>().notNull(),
    issuedAt: timestamp('issued_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      'access_work_continuity_cause_check',
      sql`${t.cause} in ('period_ended', 'commercial_end', 'security_revoked')`,
    ),
    check('access_work_continuity_interval_check', sql`${t.coveredUntil} >= ${t.coveredFrom}`),
    index('access_work_continuity_work_idx').on(t.workStartId, t.grantId),
  ],
)

/** P1-03: concessão manual da equipe (homologação e suporte), com motivo e autoria. */
export const accessManualSources = members.table(
  'access_manual_sources',
  {
    sourceKind: text('source_kind').notNull().default('manual'),
    sourceId: uuid('source_id').primaryKey(),
    profileId: uuid('profile_id').notNull(),
    reason: text('reason').notNull(),
    createdBy: uuid('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    revokedBy: uuid('revoked_by'),
    revokeReason: text('revoke_reason'),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
  },
  (t) => [
    foreignKey({
      columns: [t.sourceKind, t.sourceId],
      foreignColumns: [accessGrantSources.kind, accessGrantSources.id],
      name: 'access_manual_sources_source_fk',
    }),
    check('access_manual_sources_kind_check', sql`${t.sourceKind} = 'manual'`),
    check('access_manual_sources_reason_check', sql`char_length(${t.reason}) between 3 and 500`),
    check(
      'access_manual_sources_revocation_check',
      sql`((${t.revokedAt} is null and ${t.revokedBy} is null and ${t.revokeReason} is null) or (${t.revokedAt} is not null and ${t.revokedBy} is not null and ${t.revokeReason} is not null and char_length(${t.revokeReason}) between 3 and 500)) is true`,
    ),
    index('access_manual_sources_profile_idx').on(t.profileId, t.createdAt),
  ],
)

/** P1-03: comparação em sombra (amostrada e com retenção curta) entre o guard antigo e a licença. */
export const accessShadowObservations = members.table(
  'access_shadow_observations',
  {
    id: uuid('id').primaryKey(),
    surface: text('surface').notNull(),
    profileId: uuid('profile_id').notNull(),
    resource: jsonb('resource').$type<ResourceRef>().notNull(),
    action: text('action').notNull(),
    legacyAllowed: boolean('legacy_allowed').notNull(),
    licenseState: text('license_state').notNull(),
    outcome: text('outcome').notNull(),
    observedAt: timestamp('observed_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      'access_shadow_outcome_check',
      sql`${t.outcome} in ('agree_allowed', 'agree_denied', 'legacy_only', 'license_only', 'license_unavailable')`,
    ),
    index('access_shadow_observed_idx').on(t.observedAt),
    index('access_shadow_outcome_idx').on(t.outcome, t.observedAt),
  ],
)

/**
 * P1-09: bolsas próprias. Programa, orçamento, concessão e períodos são canônicos aqui; o acesso
 * sai por uma fonte positiva `scholarship` (P1-03). Nenhuma linha vira venda, pagamento ou nota.
 */
export const scholarshipPrograms = members.table(
  'scholarship_programs',
  {
    id: uuid('id').primaryKey(),
    ownerKind: text('owner_kind').notNull(),
    ownerInstitutionId: uuid('owner_institution_id'),
    name: text('name').notNull(),
    criteria: text('criteria').notNull(),
    eligibility: text('eligibility').notNull(),
    scope: jsonb('scope').$type<ScholarshipScope>().notNull(),
    renewal: jsonb('renewal').$type<ScholarshipRenewal>().notNull(),
    state: text('state').notNull(),
    version: integer('version').notNull(),
    createdBy: uuid('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      'scholarship_programs_owner_check',
      sql`(${t.ownerKind} = 'platform' and ${t.ownerInstitutionId} is null) or (${t.ownerKind} = 'institution' and ${t.ownerInstitutionId} is not null)`,
    ),
    check('scholarship_programs_state_check', sql`${t.state} in ('draft', 'active', 'closed')`),
    check('scholarship_programs_version_check', sql`${t.version} > 0`),
    check(
      'scholarship_programs_text_check',
      sql`char_length(${t.name}) between 3 and 120 and char_length(${t.criteria}) between 10 and 2000 and char_length(${t.eligibility}) between 3 and 1000`,
    ),
    index('scholarship_programs_state_idx').on(t.state, t.updatedAt),
  ],
)

export const scholarshipBudgets = members.table(
  'scholarship_budgets',
  {
    id: uuid('id').primaryKey(),
    programId: uuid('program_id')
      .notNull()
      .references(() => scholarshipPrograms.id, { onDelete: 'restrict' }),
    startsOn: date('starts_on', { mode: 'string' }).notNull(),
    endsOn: date('ends_on', { mode: 'string' }).notNull(),
    placesLimit: integer('places_limit'),
    amountLimitCents: bigint('amount_limit_cents', { mode: 'number' }),
    awardValueCents: bigint('award_value_cents', { mode: 'number' }),
    placesReserved: integer('places_reserved').notNull().default(0),
    amountReservedCents: bigint('amount_reserved_cents', { mode: 'number' }).notNull().default(0),
    version: integer('version').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      'scholarship_budgets_limit_check',
      sql`${t.placesLimit} is not null or ${t.amountLimitCents} is not null`,
    ),
    check(
      'scholarship_budgets_value_check',
      sql`(${t.amountLimitCents} is null) = (${t.awardValueCents} is null) and (${t.awardValueCents} is null or ${t.awardValueCents} > 0)`,
    ),
    check('scholarship_budgets_window_check', sql`${t.endsOn} > ${t.startsOn}`),
    check(
      'scholarship_budgets_places_check',
      sql`${t.placesReserved} >= 0 and (${t.placesLimit} is null or (${t.placesLimit} > 0 and ${t.placesReserved} <= ${t.placesLimit}))`,
    ),
    check(
      'scholarship_budgets_amount_check',
      sql`${t.amountReservedCents} >= 0 and (${t.amountLimitCents} is null or (${t.amountLimitCents} > 0 and ${t.amountReservedCents} <= ${t.amountLimitCents}))`,
    ),
    check('scholarship_budgets_version_check', sql`${t.version} > 0`),
    index('scholarship_budgets_program_idx').on(t.programId, t.startsOn),
  ],
)

export const scholarshipAwards = members.table(
  'scholarship_awards',
  {
    id: uuid('id').primaryKey(),
    programId: uuid('program_id')
      .notNull()
      .references(() => scholarshipPrograms.id, { onDelete: 'restrict' }),
    familyId: uuid('family_id').notNull(),
    profileIds: uuid('profile_ids').array().notNull(),
    /** Termos congelados na indicação: mudar o programa não muda concessões existentes. */
    scope: jsonb('scope').$type<ScholarshipScope>().notNull(),
    renewal: jsonb('renewal').$type<ScholarshipRenewal>().notNull(),
    state: text('state').notNull(),
    version: integer('version').notNull(),
    requestedBy: uuid('requested_by').notNull(),
    decidedBy: uuid('decided_by'),
    decidedAt: timestamp('decided_at', { withTimezone: true }),
    renewalsUsed: integer('renewals_used').notNull().default(0),
    sourceVersion: integer('source_version').notNull().default(0),
    periodIndex: integer('period_index'),
    periodStartsAt: timestamp('period_starts_at', { withTimezone: true }),
    periodEndsAt: timestamp('period_ends_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      'scholarship_awards_state_check',
      sql`${t.state} in ('pending', 'active', 'rejected', 'canceled', 'revoked', 'ended')`,
    ),
    check('scholarship_awards_version_check', sql`${t.version} > 0`),
    check('scholarship_awards_profiles_check', sql`cardinality(${t.profileIds}) between 1 and 100`),
    check(
      'scholarship_awards_decision_check',
      sql`(${t.state} = 'pending') = (${t.decidedBy} is null) and (${t.decidedBy} is null) = (${t.decidedAt} is null)`,
    ),
    // Quem indica não aprova: segunda barreira da regra da direção.
    check(
      'scholarship_awards_four_eyes_check',
      sql`${t.state} not in ('active', 'revoked', 'ended') or ${t.decidedBy} <> ${t.requestedBy}`,
    ),
    check(
      'scholarship_awards_period_check',
      sql`((${t.periodIndex} is null) = (${t.state} in ('pending', 'rejected', 'canceled'))) and (${t.periodIndex} is null) = (${t.periodEndsAt} is null) and (${t.periodIndex} is null) = (${t.periodStartsAt} is null) and (${t.periodEndsAt} is null or ${t.periodEndsAt} > ${t.periodStartsAt})`,
    ),
    check(
      'scholarship_awards_counters_check',
      sql`${t.renewalsUsed} >= 0 and ${t.sourceVersion} >= 0`,
    ),
    index('scholarship_awards_state_idx').on(t.state, t.periodEndsAt, t.id),
    index('scholarship_awards_list_idx').on(t.state, t.updatedAt, t.id),
    index('scholarship_awards_family_idx').on(t.familyId),
    index('scholarship_awards_program_idx').on(t.programId, t.state),
  ],
)

/** Texto restrito (justificativa e motivos): tabela própria, lida só pelo detalhe restrito. */
export const scholarshipAwardNotes = members.table(
  'scholarship_award_notes',
  {
    id: uuid('id').primaryKey(),
    awardId: uuid('award_id')
      .notNull()
      .references(() => scholarshipAwards.id, { onDelete: 'restrict' }),
    kind: text('kind').notNull(),
    text: text('text').notNull(),
    authorUserId: uuid('author_user_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      'scholarship_award_notes_kind_check',
      sql`${t.kind} in ('nomination', 'rejection', 'cancellation', 'revocation', 'renewal')`,
    ),
    check('scholarship_award_notes_text_check', sql`char_length(${t.text}) between 10 and 2000`),
    index('scholarship_award_notes_award_idx').on(t.awardId, t.createdAt),
  ],
)

export const scholarshipAwardPeriods = members.table(
  'scholarship_award_periods',
  {
    awardId: uuid('award_id')
      .notNull()
      .references(() => scholarshipAwards.id, { onDelete: 'restrict' }),
    periodIndex: integer('period_index').notNull(),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true }).notNull(),
    sourceVersion: integer('source_version').notNull(),
    budgetId: uuid('budget_id')
      .notNull()
      .references(() => scholarshipBudgets.id, { onDelete: 'restrict' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.awardId, t.periodIndex] }),
    check('scholarship_award_periods_index_check', sql`${t.periodIndex} >= 1`),
    check('scholarship_award_periods_window_check', sql`${t.endsAt} > ${t.startsAt}`),
  ],
)

/** Uma reserva por concessão e período: replay, ACK perdido e corrida não consomem duas vezes. */
export const scholarshipBudgetReservations = members.table(
  'scholarship_budget_reservations',
  {
    id: uuid('id').primaryKey(),
    budgetId: uuid('budget_id')
      .notNull()
      .references(() => scholarshipBudgets.id, { onDelete: 'restrict' }),
    awardId: uuid('award_id')
      .notNull()
      .references(() => scholarshipAwards.id, { onDelete: 'restrict' }),
    periodIndex: integer('period_index').notNull(),
    places: integer('places').notNull(),
    amountCents: bigint('amount_cents', { mode: 'number' }).notNull(),
    state: text('state').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    releasedAt: timestamp('released_at', { withTimezone: true }),
  },
  (t) => [
    unique('scholarship_budget_reservations_period_uq').on(t.awardId, t.periodIndex),
    check(
      'scholarship_budget_reservations_state_check',
      sql`${t.state} in ('consumed', 'released')`,
    ),
    check(
      'scholarship_budget_reservations_release_check',
      sql`(${t.state} = 'released') = (${t.releasedAt} is not null)`,
    ),
    check(
      'scholarship_budget_reservations_values_check',
      sql`${t.places} = 1 and ${t.amountCents} >= 0 and ${t.periodIndex} >= 1`,
    ),
    index('scholarship_budget_reservations_budget_idx').on(t.budgetId, t.state),
  ],
)

/** Livro de idempotência e histórico (sem texto restrito): o mesmo operationId devolve o recibo. */
export const scholarshipOperations = members.table(
  'scholarship_operations',
  {
    id: uuid('id').primaryKey(),
    kind: text('kind').notNull(),
    requestHash: varchar('request_hash', { length: 64 }).notNull(),
    actorUserId: uuid('actor_user_id'),
    programId: uuid('program_id'),
    awardId: uuid('award_id'),
    result: jsonb('result').$type<unknown>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check('scholarship_operations_hash_check', sql`${t.requestHash} ~ '^[0-9a-f]{64}$'`),
    index('scholarship_operations_award_idx').on(t.awardId, t.createdAt),
    index('scholarship_operations_program_idx').on(t.programId, t.createdAt),
  ],
)

/** Saída durável dos avisos à família: uma linha por concessão, período e tipo. */
export const scholarshipNotifications = members.table(
  'scholarship_notifications',
  {
    id: uuid('id').primaryKey(),
    awardId: uuid('award_id')
      .notNull()
      .references(() => scholarshipAwards.id, { onDelete: 'restrict' }),
    periodIndex: integer('period_index').notNull(),
    kind: text('kind').notNull(),
    state: text('state').notNull(),
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }).notNull(),
    leaseUntil: timestamp('lease_until', { withTimezone: true }),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    unique('scholarship_notifications_uq').on(t.awardId, t.periodIndex, t.kind),
    check(
      'scholarship_notifications_kind_check',
      sql`${t.kind} in ('awarded', 'expiring', 'renewed', 'ended')`,
    ),
    check(
      'scholarship_notifications_state_check',
      sql`${t.state} in ('pending', 'sent', 'skipped')`,
    ),
    check(
      'scholarship_notifications_sent_check',
      sql`(${t.state} = 'sent') = (${t.sentAt} is not null) and ${t.attempts} >= 0`,
    ),
    index('scholarship_notifications_due_idx').on(t.state, t.nextAttemptAt),
  ],
)

/** P1-02 A1+A2: immutable cohort of legacy lesson facts without a subject binding. Not a decision. */
export const learningHistoryPlans = members.table(
  'learning_history_plans',
  {
    id: uuid('id').primaryKey(),
    sourceVersion: varchar('source_version', { length: 40 }).notNull(),
    actorId: uuid('actor_id').notNull(),
    actorSessionSnapshotId: uuid('actor_session_snapshot_id').notNull(),
    actorVersion: integer('actor_version').notNull(),
    command: jsonb('command')
      .$type<import('@sistemazero/core/learning-identity').CaptureLessonHistory>()
      .notNull(),
    requestHash: varchar('request_hash', { length: 64 }).notNull(),
    afterId: uuid('after_id'),
    upperBound: uuid('upper_bound'),
    itemCount: integer('item_count').notNull(),
    sourceHash: varchar('source_hash', { length: 64 }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check('learning_history_plans_source_check', sql`${t.sourceVersion}='learning-lessons-v1'`),
    check('learning_history_plans_actor_version_check', sql`${t.actorVersion}>=0`),
    check('learning_history_plans_count_check', sql`${t.itemCount} between 0 and 200`),
    check(
      'learning_history_plans_bounds_check',
      sql`(${t.itemCount}=0 and ${t.upperBound} is null) or (${t.itemCount}>0 and ${t.upperBound} is not null and (${t.afterId} is null or ${t.upperBound}>${t.afterId}))`,
    ),
    check(
      'learning_history_plans_hash_check',
      sql`${t.requestHash} ~ '^[a-f0-9]{64}$' and ${t.sourceHash} ~ '^[a-f0-9]{64}$'`,
    ),
  ],
)

export const learningHistoryItems = members.table(
  'learning_history_items',
  {
    planId: uuid('plan_id')
      .notNull()
      .references(() => learningHistoryPlans.id, { onDelete: 'cascade' }),
    subjectId: uuid('subject_id').notNull(),
    lessonCount: integer('lesson_count').notNull(),
    lessons: jsonb('lessons')
      .$type<import('@sistemazero/core/learning-identity').LessonHistoryLesson[]>()
      .notNull(),
    sourceHash: varchar('source_hash', { length: 64 }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.planId, t.subjectId] }),
    check('learning_history_items_hash_check', sql`${t.sourceHash} ~ '^[a-f0-9]{64}$'`),
    check(
      'learning_history_items_lessons_check',
      sql`${t.lessonCount}>0 and jsonb_typeof(${t.lessons})='array' and jsonb_array_length(${t.lessons})=${t.lessonCount}`,
    ),
  ],
)

/** Immutable reviewed decisions. The effect (bindings, NULL provenance fill) commits with the row. */
export const learningHistoryDecisions = members.table(
  'learning_history_decisions',
  {
    id: uuid('id').primaryKey(),
    planId: uuid('plan_id').notNull(),
    subjectId: uuid('subject_id').notNull(),
    requestHash: varchar('request_hash', { length: 64 }).notNull(),
    resultHash: varchar('result_hash', { length: 64 }).notNull(),
    planHash: varchar('plan_hash', { length: 64 }).notNull(),
    sourceHash: varchar('source_hash', { length: 64 }).notNull(),
    identityHash: varchar('identity_hash', { length: 64 }).notNull(),
    identityRecords: jsonb('identity_records')
      .$type<import('@sistemazero/core/learning-identity').HistoryIdentityInspection['records']>()
      .notNull(),
    state: text('state').$type<'classified' | 'needs_review'>().notNull(),
    creatorAccountSnapshotId: uuid('creator_account_snapshot_id'),
    adultLessonCount: integer('adult_lesson_count').notNull(),
    learnerLessonCount: integer('learner_lesson_count').notNull(),
    assignments: jsonb('assignments')
      .$type<
        import('@sistemazero/core/learning-identity').LessonHistoryDecisionView['assignments']
      >()
      .notNull(),
    effects: jsonb('effects')
      .$type<import('@sistemazero/core/learning-identity').LessonHistoryDecisionView['effects']>()
      .notNull(),
    learnerGate: boolean('learner_gate').notNull(),
    reason: varchar('reason', { length: 2000 }).notNull(),
    replacesId: uuid('replaces_id'),
    actorId: uuid('actor_id').notNull(),
    actorSessionSnapshotId: uuid('actor_session_snapshot_id').notNull(),
    actorVersion: integer('actor_version').notNull(),
    actorRole: text('actor_role').notNull(),
    authorityCheckedAt: timestamp('authority_checked_at', { withTimezone: true }).notNull(),
    authorityValidUntil: timestamp('authority_valid_until', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    foreignKey({
      name: 'learning_history_decisions_item_fk',
      columns: [t.planId, t.subjectId],
      foreignColumns: [learningHistoryItems.planId, learningHistoryItems.subjectId],
    }).onDelete('restrict'),
    unique('learning_history_decisions_identity_uq').on(t.planId, t.subjectId, t.id),
    index('learning_history_decisions_subject_idx').on(t.subjectId),
    check(
      'learning_history_decisions_state_check',
      sql`(${t.state}='needs_review' and ${t.adultLessonCount}=0 and ${t.learnerLessonCount}=0 and ${t.creatorAccountSnapshotId} is null and not ${t.learnerGate} and ${t.assignments}='[]'::jsonb and ${t.effects}='[]'::jsonb) or (${t.state}='classified' and ${t.adultLessonCount}>=0 and ${t.learnerLessonCount}>=0 and ${t.adultLessonCount}+${t.learnerLessonCount} between 1 and 2000 and jsonb_typeof(${t.assignments})='array' and jsonb_array_length(${t.assignments}) between 1 and 2 and jsonb_array_length(${t.effects})=${t.adultLessonCount}+${t.learnerLessonCount} and ${t.learnerGate}=(${t.learnerLessonCount}>0) and (${t.learnerLessonCount}=0)=(${t.creatorAccountSnapshotId} is null))`,
    ),
    check(
      'learning_history_decisions_hash_check',
      sql`${t.requestHash} ~ '^[a-f0-9]{64}$' and ${t.planHash} ~ '^[a-f0-9]{64}$' and ${t.sourceHash} ~ '^[a-f0-9]{64}$' and ${t.identityHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check('learning_history_decisions_result_hash_check', sql`${t.resultHash} ~ '^[a-f0-9]{64}$'`),
    check(
      'learning_history_decisions_evidence_check',
      sql`jsonb_typeof(${t.identityRecords})='array' and jsonb_array_length(${t.identityRecords})=1`,
    ),
    check(
      'learning_history_decisions_actor_check',
      sql`${t.actorVersion}>=0 and ${t.actorRole} in ('admin','superadmin') and ${t.createdAt}>=${t.authorityCheckedAt} and ${t.createdAt}<${t.authorityValidUntil} and ${t.authorityValidUntil}<=${t.authorityCheckedAt}+interval '2 seconds'`,
    ),
    check('learning_history_decisions_reason_check', sql`char_length(${t.reason})>0`),
  ],
)

/** One current decision per physical subject, across all captured cohorts. */
export const learningHistoryHeads = members.table(
  'learning_history_heads',
  {
    subjectId: uuid('subject_id').primaryKey(),
    planId: uuid('plan_id').notNull(),
    decisionId: uuid('decision_id').notNull(),
  },
  (t) => [
    foreignKey({
      name: 'learning_history_heads_decision_fk',
      columns: [t.planId, t.subjectId, t.decisionId],
      foreignColumns: [
        learningHistoryDecisions.planId,
        learningHistoryDecisions.subjectId,
        learningHistoryDecisions.id,
      ],
    }).onDelete('restrict'),
  ],
)

// ── P1-10: bibliotecas de atividades (autoria, prévia, revisão editorial e revisões) ──────────
// A biblioteca é livre (qualquer assunto) e nomeada por um slug imutável. Revisões publicadas
// são imutáveis por contrato do código (nenhum caminho faz UPDATE em `activity_revisions`);
// a retirada é uma linha própria. Material só existe com licença e audiência declaradas.
export const activityLibraries = members.table(
  'activity_libraries',
  {
    id: uuid('id').primaryKey(),
    slug: varchar('slug', { length: 60 }).notNull().unique(),
    title: varchar('title', { length: 120 }).notNull(),
    description: varchar('description', { length: 2000 }).notNull(),
    /** O que a criança lê no lugar do nome interno (`LibraryLearnerPresentation`). */
    learner: jsonb('learner').$type<LibraryLearnerPresentation>(),
    curriculumFramework: varchar('curriculum_framework', { length: 200 }),
    trailBadge: text('trail_badge'),
    state: text('state').notNull(),
    version: integer('version').notNull(),
    publishedAt: timestamp('published_at', { withTimezone: true }),
    createdBy: uuid('created_by').notNull(),
    updatedBy: uuid('updated_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      'activity_libraries_slug_check',
      sql`${t.slug} ~ '^[a-z0-9]+([-_][a-z0-9]+)*$' and char_length(${t.slug}) between 2 and 60`,
    ),
    check('activity_libraries_title_check', sql`char_length(btrim(${t.title})) >= 3`),
    check('activity_libraries_state_check', sql`${t.state} in ('draft','published','archived')`),
    check('activity_libraries_version_check', sql`${t.version} >= 1`),
    check(
      'activity_libraries_published_check',
      sql`${t.state} <> 'published' or ${t.publishedAt} is not null`,
    ),
  ],
)

/** Ledger de idempotência de todos os comandos da autoria (replay só do mesmo comando). */
export const activityLibraryOperations = members.table(
  'activity_library_operations',
  {
    requestId: uuid('request_id').primaryKey(),
    kind: varchar('kind', { length: 40 }).notNull(),
    actorId: uuid('actor_id').notNull(),
    fingerprint: varchar('fingerprint', { length: 64 }).notNull(),
    result: jsonb('result').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      'activity_library_operations_fingerprint_check',
      sql`${t.fingerprint} ~ '^[a-f0-9]{64}$'`,
    ),
  ],
)

export const activities = members.table(
  'activities',
  {
    id: uuid('id').primaryKey(),
    libraryId: uuid('library_id')
      .notNull()
      .references(() => activityLibraries.id, { onDelete: 'restrict' }),
    currentRevisionId: uuid('current_revision_id').references(
      (): AnyPgColumn => activityRevisions.id,
      { onDelete: 'restrict' },
    ),
    createdBy: uuid('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('activities_library_idx').on(t.libraryId)],
)

export const activityDrafts = members.table(
  'activity_drafts',
  {
    id: uuid('id').primaryKey(),
    activityId: uuid('activity_id')
      .notNull()
      .unique()
      .references(() => activities.id, { onDelete: 'restrict' }),
    version: integer('version').notNull(),
    content: jsonb('content').notNull(),
    contentSha256: varchar('content_sha256', { length: 64 }).notNull(),
    state: text('state').notNull(),
    updatedBy: uuid('updated_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check('activity_drafts_version_check', sql`${t.version} >= 1`),
    check('activity_drafts_state_check', sql`${t.state} in ('active','archived')`),
    check('activity_drafts_sha_check', sql`${t.contentSha256} ~ '^[a-f0-9]{64}$'`),
  ],
)

/** Quem escreveu o rascunho (criou ou salvou): base da regra "revisor diferente do autor". */
export const activityDraftAuthors = members.table(
  'activity_draft_authors',
  {
    draftId: uuid('draft_id')
      .notNull()
      .references(() => activityDrafts.id, { onDelete: 'cascade' }),
    actorId: uuid('actor_id').notNull(),
    firstAt: timestamp('first_at', { withTimezone: true }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.draftId, t.actorId] })],
)

/** Identidade editorial de um manifesto dentro da biblioteca de destino; nunca concede acesso. */
export const activityManifestLibraries = members.table(
  'activity_manifest_libraries',
  {
    libraryId: uuid('library_id')
      .notNull()
      .references(() => activityLibraries.id, { onDelete: 'restrict' }),
    sourceNamespace: varchar('source_namespace', { length: 160 }).notNull(),
    sourceKey: varchar('source_key', { length: 160 }).notNull(),
    contentVersion: integer('content_version').notNull(),
    version: integer('version').notNull(),
    lastImportedSha256: varchar('last_imported_sha256', { length: 64 }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.libraryId, t.sourceNamespace, t.sourceKey] }),
    index('activity_manifest_libraries_origin_idx').on(t.sourceNamespace, t.sourceKey),
    check(
      'activity_manifest_libraries_version_ck',
      sql`${t.contentVersion} >= 1 and ${t.version} >= 1`,
    ),
    check(
      'activity_manifest_libraries_hash_ck',
      sql`${t.lastImportedSha256} is null or ${t.lastImportedSha256} ~ '^[a-f0-9]{64}$'`,
    ),
  ],
)

/** Mapa estável de chaves portáveis para IDs locais; segue a atividade, não uma prévia/revisão. */
export const activityManifestActivities = members.table(
  'activity_manifest_activities',
  {
    libraryId: uuid('library_id')
      .notNull()
      .references(() => activityLibraries.id, { onDelete: 'restrict' }),
    sourceNamespace: varchar('source_namespace', { length: 160 }).notNull(),
    sourceKey: varchar('source_key', { length: 160 }).notNull(),
    activityId: uuid('activity_id')
      .notNull()
      .unique()
      .references(() => activities.id, { onDelete: 'restrict' }),
    contentVersion: integer('content_version').notNull(),
    version: integer('version').notNull(),
    lastImportedSha256: varchar('last_imported_sha256', { length: 64 }),
    idMap: jsonb('id_map').$type<Record<string, string>>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.libraryId, t.sourceNamespace, t.sourceKey] }),
    check(
      'activity_manifest_activities_version_ck',
      sql`${t.contentVersion} >= 1 and ${t.version} >= 1`,
    ),
    check(
      'activity_manifest_activities_hash_ck',
      sql`${t.lastImportedSha256} is null or ${t.lastImportedSha256} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      'activity_manifest_activities_ids_ck',
      sql`jsonb_typeof(${t.idMap}) = 'object' and octet_length(${t.idMap}::text) <= 1048576`,
    ),
  ],
)

export const activityPreviews = members.table(
  'activity_previews',
  {
    id: uuid('id').primaryKey(),
    draftId: uuid('draft_id')
      .notNull()
      .references(() => activityDrafts.id, { onDelete: 'restrict' }),
    draftVersion: integer('draft_version').notNull(),
    libraryVersion: integer('library_version').notNull(),
    content: jsonb('content').notNull(),
    contentSha256: varchar('content_sha256', { length: 64 }).notNull(),
    ready: boolean('ready').notNull(),
    issues: jsonb('issues').notNull(),
    materials: jsonb('materials').notNull(),
    createdBy: uuid('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('activity_previews_draft_idx').on(t.draftId, t.createdAt),
    check('activity_previews_sha_check', sql`${t.contentSha256} ~ '^[a-f0-9]{64}$'`),
  ],
)

export const activityMaterials = members.table(
  'activity_materials',
  {
    id: uuid('id').primaryKey(),
    sha256: varchar('sha256', { length: 64 }).notNull().unique(),
    mime: varchar('mime', { length: 100 }).notNull(),
    bytes: integer('bytes').notNull(),
    audience: text('audience').notNull(),
    title: varchar('title', { length: 160 }).notNull(),
    licenseRef: varchar('license_ref', { length: 200 }).notNull(),
    licenseNote: varchar('license_note', { length: 2000 }).notNull(),
    state: text('state').notNull(),
    createdBy: uuid('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    reservedUntil: timestamp('reserved_until', { withTimezone: true }).notNull(),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
  },
  (t) => [
    check('activity_materials_sha_check', sql`${t.sha256} ~ '^[a-f0-9]{64}$'`),
    check('activity_materials_bytes_check', sql`${t.bytes} between 1 and 52428800`),
    check(
      'activity_materials_audience_check',
      sql`${t.audience} in ('learner','guardian','professional','reviewer')`,
    ),
    check(
      'activity_materials_license_check',
      sql`char_length(btrim(${t.licenseRef})) > 0 and char_length(btrim(${t.licenseNote})) > 0`,
    ),
    check(
      'activity_materials_state_check',
      sql`(${t.state} = 'reserved' and ${t.confirmedAt} is null) or (${t.state} = 'confirmed' and ${t.confirmedAt} is not null)`,
    ),
  ],
)

export const activityEditorialReviews = members.table(
  'activity_editorial_reviews',
  {
    id: uuid('id').primaryKey(),
    previewId: uuid('preview_id')
      .notNull()
      .references(() => activityPreviews.id, { onDelete: 'restrict' }),
    contentSha256: varchar('content_sha256', { length: 64 }).notNull(),
    reviewerId: uuid('reviewer_id').notNull(),
    decision: text('decision').notNull(),
    summary: varchar('summary', { length: 4000 }).notNull(),
    criteria: jsonb('criteria').notNull(),
    qualification: jsonb('qualification').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    unique('activity_editorial_reviews_reviewer_uq').on(t.previewId, t.reviewerId),
    check(
      'activity_editorial_reviews_decision_check',
      sql`${t.decision} in ('approved','changes_requested')`,
    ),
    check(
      'activity_editorial_reviews_approved_check',
      sql`${t.decision} <> 'approved' or ${t.qualification} = '[]'::jsonb`,
    ),
  ],
)

export const activityRevisions = members.table(
  'activity_revisions',
  {
    id: uuid('id').primaryKey(),
    activityId: uuid('activity_id')
      .notNull()
      .references((): AnyPgColumn => activities.id, { onDelete: 'restrict' }),
    libraryId: uuid('library_id')
      .notNull()
      .references(() => activityLibraries.id, { onDelete: 'restrict' }),
    number: integer('number').notNull(),
    title: varchar('title', { length: 160 }).notNull(),
    content: jsonb('content').notNull(),
    contentSha256: varchar('content_sha256', { length: 64 }).notNull(),
    materials: jsonb('materials').notNull(),
    previewId: uuid('preview_id')
      .notNull()
      .references(() => activityPreviews.id, { onDelete: 'restrict' }),
    reviewId: uuid('review_id')
      .notNull()
      .unique()
      .references(() => activityEditorialReviews.id, { onDelete: 'restrict' }),
    publishedBy: uuid('published_by').notNull(),
    approvedBy: uuid('approved_by').notNull(),
    publishedAt: timestamp('published_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    unique('activity_revisions_number_uq').on(t.activityId, t.number),
    check('activity_revisions_number_check', sql`${t.number} >= 1`),
    check('activity_revisions_sha_check', sql`${t.contentSha256} ~ '^[a-f0-9]{64}$'`),
  ],
)

export const activityRevisionWithdrawals = members.table(
  'activity_revision_withdrawals',
  {
    revisionId: uuid('revision_id').primaryKey(),
    reason: text('reason').notNull(),
    impact: varchar('impact', { length: 2000 }).notNull(),
    replacementRevisionId: uuid('replacement_revision_id'),
    blocksExecution: boolean('blocks_execution').notNull(),
    withdrawnBy: uuid('withdrawn_by').notNull(),
    withdrawnAt: timestamp('withdrawn_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    // Nomes explícitos: os gerados passariam dos 63 caracteres e o PostgreSQL os truncaria.
    foreignKey({
      name: 'activity_withdrawals_revision_fk',
      columns: [t.revisionId],
      foreignColumns: [activityRevisions.id],
    }).onDelete('restrict'),
    foreignKey({
      name: 'activity_withdrawals_replacement_fk',
      columns: [t.replacementRevisionId],
      foreignColumns: [activityRevisions.id],
    }).onDelete('restrict'),
    check(
      'activity_revision_withdrawals_reason_check',
      sql`${t.reason} in ('correction','pedagogical_error','safety','retired')`,
    ),
    check(
      'activity_revision_withdrawals_blocks_check',
      sql`${t.blocksExecution} = (${t.reason} = 'safety')`,
    ),
    check('activity_revision_withdrawals_impact_check', sql`char_length(btrim(${t.impact})) >= 20`),
    check(
      'activity_revision_withdrawals_replacement_check',
      sql`${t.replacementRevisionId} is null or ${t.replacementRevisionId} <> ${t.revisionId}`,
    ),
  ],
)

/**
 * P1-14: pedido de ajuda da criança. A rota é decidida no servidor; o texto fica aqui só enquanto
 * o pedido não foi entregue (pendente ou entregando) e depois vive no recado.
 */
export const helpRequests = members.table(
  'help_requests',
  {
    id: uuid('id').primaryKey(),
    operationId: uuid('operation_id').notNull(),
    requestHash: varchar('request_hash', { length: 64 }).notNull(),
    profileId: uuid('profile_id').notNull(),
    /** Conta responsável da sessão de estudo (snapshot do recado, como na ajuda da aula). */
    accountId: uuid('account_id').notNull(),
    purpose: text('purpose').notNull(),
    originKind: text('origin_kind').notNull(),
    origin: jsonb('origin').$type<HelpOrigin>().notNull(),
    /** Como o recado é gravado, montado no servidor a partir da origem conferida. */
    delivery: jsonb('delivery').$type<Record<string, unknown>>().notNull(),
    body: text('body'),
    spoken: boolean('spoken').notNull().default(false),
    state: text('state').notNull(),
    pendingReason: text('pending_reason'),
    /** Decisão de destino gravada ao entrar em entrega (o ciclo conclui com ela). */
    route: jsonb('route').$type<Record<string, unknown>>(),
    conversationId: uuid('conversation_id'),
    messageId: uuid('message_id').notNull(),
    version: integer('version').notNull().default(1),
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }),
    leaseUntil: timestamp('lease_until', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    unique('help_requests_operation_uq').on(t.profileId, t.operationId),
    unique('help_requests_message_uq').on(t.messageId),
    check('help_requests_hash_check', sql`${t.requestHash} ~ '^[0-9a-f]{64}$'`),
    check('help_requests_purpose_check', sql`${t.purpose} in ('activity_help', 'general_help')`),
    check(
      'help_requests_origin_check',
      sql`${t.originKind} in ('lesson_section', 'activity', 'workshop_occurrence', 'institution_assignment', 'general') and (${t.purpose} = 'general_help') = (${t.originKind} = 'general')`,
    ),
    check(
      'help_requests_state_check',
      sql`${t.state} in ('route_pending', 'delivering', 'delivered', 'canceled')`,
    ),
    check(
      'help_requests_pending_check',
      sql`(${t.state} = 'route_pending') = (${t.pendingReason} is not null) and (${t.pendingReason} is null or ${t.pendingReason} in ('principal_required', 'principal_not_active'))`,
    ),
    check(
      'help_requests_delivered_check',
      sql`(${t.state} = 'delivered') = (${t.conversationId} is not null) and (${t.state} in ('delivering', 'delivered')) = (${t.route} is not null)`,
    ),
    check(
      'help_requests_body_check',
      sql`(${t.state} in ('route_pending', 'delivering')) = (${t.body} is not null) and (${t.body} is null or char_length(${t.body}) between 1 and 8000)`,
    ),
    check(
      'help_requests_counters_check',
      sql`${t.version} >= 1 and ${t.attempts} >= 0 and (${t.state} = 'delivering' or ${t.leaseUntil} is null)`,
    ),
    index('help_requests_profile_idx').on(t.profileId, t.state, t.createdAt),
    index('help_requests_delivery_idx').on(t.state, t.nextAttemptAt),
  ],
)

/**
 * P1-14: rota de cada recado de ajuda (uma por conversa), ligada pelo id da conversa, que a
 * migração das conversas preserva. Sem FK para as tabelas de recados (núcleo da P1-02).
 */
export const helpRoutes = members.table(
  'help_routes',
  {
    conversationId: uuid('conversation_id').primaryKey(),
    subjectKind: text('subject_kind').notNull(),
    subjectId: uuid('subject_id').notNull(),
    purpose: text('purpose').notNull(),
    originKind: text('origin_kind').notNull(),
    origin: jsonb('origin').$type<HelpOrigin>().notNull(),
    ownerKind: text('owner_kind').notNull(),
    ownerInstitutionId: uuid('owner_institution_id'),
    responsibleAdultId: uuid('responsible_adult_id'),
    state: text('state').notNull(),
    reason: text('reason').notNull(),
    policyVersion: text('policy_version').notNull(),
    affiliationVersion: integer('affiliation_version'),
    version: integer('version').notNull().default(1),
    firstRequestId: uuid('first_request_id')
      .notNull()
      .references(() => helpRequests.id, { onDelete: 'restrict' }),
    decidedAt: timestamp('decided_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check('help_routes_subject_check', sql`${t.subjectKind} = 'profile'`),
    check(
      'help_routes_owner_check',
      sql`(${t.ownerKind} = 'platform' and ${t.ownerInstitutionId} is null) or (${t.ownerKind} = 'institution' and ${t.ownerInstitutionId} is not null)`,
    ),
    check(
      'help_routes_state_check',
      sql`${t.state} in ('assigned', 'institution_coordination_queue', 'escalated')`,
    ),
    check(
      'help_routes_reason_check',
      sql`${t.reason} in ('origin_owner', 'no_active_affiliation', 'principal_selected')`,
    ),
    check('help_routes_version_check', sql`${t.version} >= 1`),
    index('help_routes_subject_idx').on(t.subjectId),
  ],
)

/** P1-14: histórico do roteamento, só acréscimos e sem o texto do pedido. */
export const helpRouteEvents = members.table(
  'help_route_events',
  {
    id: uuid('id').primaryKey(),
    /** Ordem de gravação: eventos do mesmo instante continuam na ordem em que aconteceram. */
    sequence: bigint('sequence', { mode: 'number' }).generatedAlwaysAsIdentity().notNull(),
    requestId: uuid('request_id')
      .notNull()
      .references(() => helpRequests.id, { onDelete: 'restrict' }),
    conversationId: uuid('conversation_id'),
    kind: text('kind').notNull(),
    reason: text('reason'),
    actorKind: text('actor_kind').notNull(),
    actorId: uuid('actor_id'),
    occurredAt: timestamp('occurred_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      'help_route_events_kind_check',
      sql`${t.kind} in ('pending', 'routed', 'delivered', 'retried', 'canceled')`,
    ),
    check(
      'help_route_events_actor_check',
      sql`${t.actorKind} in ('learner', 'guardian', 'system')`,
    ),
    index('help_route_events_request_idx').on(t.requestId, t.sequence),
    index('help_route_events_conversation_idx').on(t.conversationId, t.sequence),
  ],
)

// ── P1-11: player de atividades e execução contextual da Jornada ─────────────────────────────

/**
 * P1-11: dupla da família (irmãos no mesmo aparelho). O responsável cria com a autorização
 * atual do Auth para os dois perfis; cada criança entra pela própria sessão de estudo e ganha a
 * própria tentativa. Revisão e variante ficam fixadas na criação.
 */
export const sharedLearningSessions = members.table(
  'shared_learning_sessions',
  {
    id: uuid('id').primaryKey(),
    /** Fixada quando a primeira criança entra; a segunda precisa ser da mesma família. */
    familyId: uuid('family_id'),
    createdByAccountId: uuid('created_by_account_id').notNull(),
    operationId: uuid('operation_id').notNull(),
    requestHash: varchar('request_hash', { length: 64 }).notNull(),
    libraryId: uuid('library_id').notNull(),
    activityId: uuid('activity_id').notNull(),
    revisionId: uuid('revision_id').notNull(),
    variantId: uuid('variant_id').notNull(),
    state: text('state').notNull(),
    operatorProfileId: uuid('operator_profile_id'),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    unique('shared_learning_sessions_operation_uq').on(t.createdByAccountId, t.operationId),
    check('shared_learning_sessions_state_check', sql`${t.state} in ('open', 'closed')`),
    check(
      'shared_learning_sessions_hash_check',
      sql`${t.requestHash} ~ '^[0-9a-f]{64}$' and ${t.version} >= 1`,
    ),
    index('shared_learning_sessions_family_idx').on(t.familyId, t.state, t.createdAt),
  ],
)

/**
 * P1-11: tentativa de atividade de biblioteca. Fixa revisão, variante, origem e a política de
 * conclusão derivada da variante; nunca muda de variante. Biblioteca não gera XP: nenhuma coluna
 * de prêmio existe aqui.
 */
export const activityAttempts = members.table(
  'activity_attempts',
  {
    id: uuid('id').primaryKey(),
    profileId: uuid('profile_id').notNull(),
    /**
     * Conta da sessão de estudo (snapshot do criador, como nos fatos de aula). E5 (Sistema Zero
     * Escola): o aluno da escola entra pelo crachá, sem conta nem família, então os dois ficam
     * nulos só na origem `institution_assignment`. A equipe estuda com conta, sem usar família.
     */
    creatorAccountId: uuid('creator_account_id'),
    institutionProfileId: uuid('institution_profile_id').generatedAlwaysAs(
      sql`case when creator_account_id is null and origin_kind <> 'institution_assignment' then profile_id else null end`,
    ),
    institutionOriginSha256: varchar('institution_origin_sha256', { length: 64 }),
    familyId: uuid('family_id'),
    libraryId: uuid('library_id').notNull(),
    activityId: uuid('activity_id').notNull(),
    revisionId: uuid('revision_id').notNull(),
    variantId: uuid('variant_id').notNull(),
    originKind: text('origin_kind').notNull(),
    origin: jsonb('origin').$type<Record<string, unknown>>().notNull(),
    libraryLicenseId: uuid('library_license_id').notNull(),
    policy: jsonb('policy').$type<Record<string, unknown>>().notNull(),
    state: text('state').notNull(),
    version: integer('version').notNull().default(1),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    completionMode: text('completion_mode'),
    closedReason: text('closed_reason'),
    predecessorAttemptId: uuid('predecessor_attempt_id').references(
      (): AnyPgColumn => activityAttempts.id,
      { onDelete: 'restrict' },
    ),
    sharedSessionId: uuid('shared_session_id').references(() => sharedLearningSessions.id, {
      onDelete: 'restrict',
    }),
    startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    foreignKey({
      name: 'activity_attempts_institution_origin_fk',
      columns: [t.institutionProfileId, t.institutionOriginSha256],
      foreignColumns: [
        canonicalLearnerProfiles.profileId,
        canonicalLearnerProfiles.institutionOriginSha256,
      ],
    }),
    check(
      'activity_attempts_institution_origin_ck',
      sql`(
      ((${t.originKind}='institution_assignment' or ${t.creatorAccountId} is not null) and ${t.institutionProfileId} is null and ${t.institutionOriginSha256} is null)
      or (${t.originKind}<>'institution_assignment' and ${t.creatorAccountId} is null and ${t.institutionProfileId}=${t.profileId} and ${t.institutionOriginSha256} is not null)
    ) is true`,
    ),
    check(
      'activity_attempts_state_check',
      sql`${t.state} in ('created', 'in_progress', 'paused', 'ready_for_review', 'completed', 'closed_pending_validation', 'abandoned', 'blocked_by_policy')`,
    ),
    check(
      'activity_attempts_completion_check',
      sql`(${t.state} = 'completed') = (${t.completedAt} is not null) and (${t.state} = 'completed') = (${t.completionMode} is not null) and (${t.completionMode} is null or ${t.completionMode} in ('independent', 'with_support'))`,
    ),
    check(
      'activity_attempts_origin_check',
      sql`${t.originKind} in ('family_library', 'workshop', 'institution_assignment', 'team_study') and ${t.origin} ->> 'kind' = ${t.originKind}`,
    ),
    check(
      'activity_attempts_owner_check',
      sql`(
        ${t.originKind} = 'institution_assignment'
        or (${t.originKind} = 'team_study' and ${t.creatorAccountId} is not null
          and ${t.familyId} is null and ${t.sharedSessionId} is null
          and ${t.origin}->>'profileId' = ${t.profileId}::text)
        or (${t.originKind} in ('family_library', 'workshop') and ${t.familyId} is not null and (${t.creatorAccountId} is not null or ${t.institutionOriginSha256} is not null))
      ) is true`,
    ),
    check(
      'activity_attempts_closed_check',
      sql`(${t.state} in ('abandoned', 'blocked_by_policy', 'closed_pending_validation')) = (${t.closedReason} is not null)`,
    ),
    check('activity_attempts_version_check', sql`${t.version} >= 1`),
    check(
      'activity_attempts_predecessor_check',
      sql`${t.predecessorAttemptId} is null or ${t.predecessorAttemptId} <> ${t.id}`,
    ),
    // Uma tentativa aberta por perfil e atividade fora da dupla; na dupla, uma por sessão.
    uniqueIndex('activity_attempts_open_solo_uq')
      .on(t.profileId, t.activityId)
      .where(
        sql`${t.sharedSessionId} is null and ${t.state} in ('created', 'in_progress', 'paused', 'ready_for_review')`,
      ),
    uniqueIndex('activity_attempts_shared_uq')
      .on(t.profileId, t.sharedSessionId)
      .where(sql`${t.sharedSessionId} is not null`),
    index('activity_attempts_profile_idx').on(t.profileId, t.state, t.updatedAt),
  ],
)

/** P1-11: participantes da dupla, com a tentativa própria de cada criança. */
export const sharedLearningParticipants = members.table(
  'shared_learning_participants',
  {
    sessionId: uuid('session_id')
      .notNull()
      .references(() => sharedLearningSessions.id, { onDelete: 'restrict' }),
    profileId: uuid('profile_id').notNull(),
    position: smallint('position').notNull(),
    attemptId: uuid('attempt_id').references(() => activityAttempts.id, { onDelete: 'restrict' }),
    status: text('status').notNull(),
    /** Versão da autorização do Auth usada pelo responsável ao criar a dupla. */
    authorizationVersion: integer('authorization_version').notNull(),
    joinedAt: timestamp('joined_at', { withTimezone: true }),
    withdrawnAt: timestamp('withdrawn_at', { withTimezone: true }),
  },
  (t) => [
    primaryKey({ name: 'shared_learning_participants_pk', columns: [t.sessionId, t.profileId] }),
    unique('shared_learning_participants_position_uq').on(t.sessionId, t.position),
    check('shared_learning_participants_position_check', sql`${t.position} in (0, 1)`),
    check(
      'shared_learning_participants_status_check',
      sql`${t.status} in ('invited', 'active', 'withdrawn') and (${t.status} = 'active') <= (${t.attemptId} is not null) and (${t.status} = 'withdrawn') = (${t.withdrawnAt} is not null)`,
    ),
    index('shared_learning_participants_profile_idx').on(t.profileId, t.status),
  ],
)

/**
 * P1-11: revisão salva de um projeto da tentativa (ou da dupla). Os bytes ficam no bucket
 * privado pela chave derivada do conteúdo; aqui ficam hash, tamanho e quem salvou.
 */
export const attemptProjectRevisions = members.table(
  'attempt_project_revisions',
  {
    id: uuid('id').primaryKey(),
    attemptId: uuid('attempt_id').references(() => activityAttempts.id, { onDelete: 'restrict' }),
    sharedSessionId: uuid('shared_session_id').references(() => sharedLearningSessions.id, {
      onDelete: 'restrict',
    }),
    stepId: uuid('step_id').notNull(),
    revision: integer('revision').notNull(),
    sha256: varchar('sha256', { length: 64 }).notNull(),
    bytes: integer('bytes').notNull(),
    storageKey: text('storage_key').notNull(),
    writerProfileId: uuid('writer_profile_id').notNull(),
    operationId: uuid('operation_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      'attempt_project_revisions_owner_check',
      sql`(${t.attemptId} is null) <> (${t.sharedSessionId} is null)`,
    ),
    check(
      'attempt_project_revisions_values_check',
      sql`${t.revision} >= 1 and ${t.sha256} ~ '^[0-9a-f]{64}$' and ${t.bytes} between 2 and 2097152`,
    ),
    uniqueIndex('attempt_project_revisions_attempt_uq')
      .on(t.attemptId, t.stepId, t.revision)
      .where(sql`${t.attemptId} is not null`),
    uniqueIndex('attempt_project_revisions_shared_uq')
      .on(t.sharedSessionId, t.stepId, t.revision)
      .where(sql`${t.sharedSessionId} is not null`),
  ],
)

/**
 * P1-11: evidências da tentativa, só acréscimos. Conferência (`project_check`) vem do avaliador
 * do servidor; declaração (`participation`) é da criança; confirmação, de quem tem o papel.
 * Declaração e conferência nunca se confundem.
 */
export const participationEvidence = members.table(
  'participation_evidence',
  {
    id: uuid('id').primaryKey(),
    sequence: bigint('sequence', { mode: 'number' }).generatedAlwaysAsIdentity().notNull(),
    attemptId: uuid('attempt_id')
      .notNull()
      .references(() => activityAttempts.id, { onDelete: 'restrict' }),
    kind: text('kind').notNull(),
    stepId: uuid('step_id').notNull(),
    criterionId: uuid('criterion_id'),
    projectRevision: integer('project_revision'),
    projectSha256: varchar('project_sha256', { length: 64 }),
    result: text('result').notNull(),
    source: text('source').notNull(),
    actorId: uuid('actor_id').notNull(),
    withSupport: boolean('with_support').notNull().default(false),
    statement: text('statement'),
    evaluatorRelease: text('evaluator_release'),
    interactionPayload: jsonb('interaction_payload').$type<ActivityInteractionPayload>(),
    operationId: uuid('operation_id').notNull(),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    unique('participation_evidence_operation_uq').on(t.attemptId, t.operationId, t.criterionId),
    check(
      'participation_evidence_kind_check',
      sql`${t.kind} in ('project_check', 'participation', 'confirmation', 'interactive_response')`,
    ),
    check(
      'participation_evidence_result_check',
      sql`(${t.kind} = 'project_check' and ${t.result} in ('passed', 'not_yet', 'technical_unavailable') and ${t.source} = 'system' and ${t.criterionId} is not null and ${t.projectSha256} is not null) or (${t.kind} = 'participation' and ${t.result} = 'declared' and ${t.source} = 'learner') or (${t.kind} = 'confirmation' and ${t.result} in ('confirmed', 'not_yet') and ${t.source} in ('guardian', 'teacher', 'professional') and ${t.criterionId} is not null) or (${t.kind} = 'interactive_response' and ${t.criterionId} is null and ${t.projectRevision} is null and ${t.projectSha256} is null and ${t.statement} is null and ((${t.result} = 'saved' and ${t.source} = 'learner' and ${t.evaluatorRelease} is null) or (${t.result} in ('passed', 'not_yet', 'recorded') and ${t.source} = 'system' and ${t.evaluatorRelease} is not null)))`,
    ),
    check(
      'participation_evidence_interaction_check',
      sql`(${t.kind} = 'interactive_response' and ${t.interactionPayload} is not null and jsonb_typeof(${t.interactionPayload}) = 'object' and ${t.interactionPayload} @> '{"version":1}'::jsonb and coalesce(jsonb_typeof(${t.interactionPayload}->'state') = 'object', false) and octet_length(${t.interactionPayload}::text) <= 131072) or (${t.kind} <> 'interactive_response' and ${t.interactionPayload} is null)`,
    ),
    check(
      'participation_evidence_statement_check',
      sql`${t.statement} is null or char_length(${t.statement}) <= 2000`,
    ),
    index('participation_evidence_attempt_idx').on(t.attemptId, t.sequence),
  ],
)

/**
 * P1-11: replay de cada comando da tentativa. Mesmo `operationId` com o mesmo pedido devolve a
 * mesma resposta; com outro pedido, conflito.
 */
export const activityAttemptOperations = members.table(
  'activity_attempt_operations',
  {
    actorId: uuid('actor_id').notNull(),
    operationId: uuid('operation_id').notNull(),
    kind: text('kind').notNull(),
    requestHash: varchar('request_hash', { length: 64 }).notNull(),
    response: jsonb('response').$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({
      name: 'activity_attempt_operations_pk',
      columns: [t.actorId, t.operationId],
    }),
    check('activity_attempt_operations_hash_check', sql`${t.requestHash} ~ '^[0-9a-f]{64}$'`),
  ],
)

/**
 * Bibliotecas no Família (proposta Família, Etapa 3): a atividade que um responsável SUGERE a um
 * filho. Não é licença, tentativa nem tarefa obrigatória: a criança vê em "Para fazer" e o
 * começo passa pela conferência do player. Uma sugestão aberta por criança e atividade (a
 * segunda, de qualquer responsável, devolve a que já existe). O andamento vem das tentativas,
 * nunca daqui. `authorizationVersion` é a versão da autorização `organize_activities` do Auth.
 */
export const activitySuggestions = members.table(
  'activity_suggestions',
  {
    id: uuid('id').primaryKey(),
    profileId: uuid('profile_id').notNull(),
    libraryId: uuid('library_id').notNull(),
    activityId: uuid('activity_id').notNull(),
    revisionId: uuid('revision_id').notNull(),
    variantId: uuid('variant_id'),
    suggestedByAccountId: uuid('suggested_by_account_id').notNull(),
    authorizationVersion: integer('authorization_version').notNull(),
    operationId: uuid('operation_id').notNull(),
    requestHash: varchar('request_hash', { length: 64 }).notNull(),
    state: text('state').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    withdrawnAt: timestamp('withdrawn_at', { withTimezone: true }),
    withdrawnByAccountId: uuid('withdrawn_by_account_id'),
  },
  (t) => [
    unique('activity_suggestions_operation_uq').on(t.suggestedByAccountId, t.operationId),
    check(
      'activity_suggestions_state_check',
      sql`${t.state} in ('open', 'withdrawn') and (${t.state} = 'withdrawn') = (${t.withdrawnAt} is not null) and (${t.withdrawnAt} is null) = (${t.withdrawnByAccountId} is null)`,
    ),
    check(
      'activity_suggestions_hash_check',
      sql`${t.requestHash} ~ '^[0-9a-f]{64}$' and ${t.authorizationVersion} >= 1`,
    ),
    uniqueIndex('activity_suggestions_open_uq')
      .on(t.profileId, t.activityId)
      .where(sql`${t.state} = 'open'`),
    index('activity_suggestions_profile_idx').on(t.profileId, t.state, t.createdAt),
  ],
)

/**
 * Medição agregada do Jogo de Treino (estudo de 04/12/2026): rodadas, acertos e tempo por etapa,
 * somados por revisão, variante, etapa, dia (São Paulo) e "depois de concluir". SEM perfil,
 * tentativa ou família: serve à equipe para decidir o desenho, nunca para dar nota à criança.
 */
export const activityMeasurements = members.table(
  'activity_measurements',
  {
    activityId: uuid('activity_id').notNull(),
    revisionId: uuid('revision_id').notNull(),
    variantId: uuid('variant_id').notNull(),
    stepId: uuid('step_id').notNull(),
    stage: text('stage').notNull(),
    day: date('day', { mode: 'string' }).notNull(),
    afterCompletion: boolean('after_completion').notNull(),
    rounds: integer('rounds').notNull(),
    correctRounds: integer('correct_rounds').notNull(),
    firstTryRounds: integer('first_try_rounds').notNull(),
    seconds: integer('seconds').notNull(),
    timeReports: integer('time_reports').notNull(),
  },
  (t) => [
    primaryKey({
      name: 'activity_measurements_pk',
      columns: [t.revisionId, t.variantId, t.stepId, t.day, t.afterCompletion],
    }),
    index('activity_measurements_activity_idx').on(t.activityId, t.day),
    check(
      'activity_measurements_counts_check',
      sql`${t.firstTryRounds} >= 0 and ${t.firstTryRounds} <= ${t.correctRounds} and ${t.correctRounds} <= ${t.rounds} and ${t.seconds} >= 0 and ${t.timeReports} >= 0`,
    ),
    check(
      'activity_measurements_stage_check',
      sql`${t.stage} in ('explore', 'create', 'test', 'play', 'close')`,
    ),
  ],
)

/**
 * Bibliotecas no Família (proposta Família, Etapa 3): "Experimentar como adulto". O responsável
 * abre a versão para casa de uma atividade e mexe no projeto, sem concluir nada pela criança: é
 * um agregado próprio, sem tentativa, evidência, conclusão ou XP. Uma por conta, revisão e
 * variante (id determinístico). Os bytes do projeto ficam no bucket privado pela chave derivada
 * do conteúdo (`activityDemoProjectKey`, Core).
 */
export const activityGuardianDemos = members.table(
  'activity_guardian_demos',
  {
    id: uuid('id').primaryKey(),
    accountId: uuid('account_id').notNull(),
    libraryId: uuid('library_id').notNull(),
    activityId: uuid('activity_id').notNull(),
    revisionId: uuid('revision_id').notNull(),
    variantId: uuid('variant_id').notNull(),
    operationId: uuid('operation_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [unique('activity_guardian_demos_target_uq').on(t.accountId, t.revisionId, t.variantId)],
)

/** Revisão salva do projeto de uma demonstração (mesma régua das revisões da tentativa). */
export const activityGuardianDemoRevisions = members.table(
  'activity_guardian_demo_revisions',
  {
    id: uuid('id').primaryKey(),
    demoId: uuid('demo_id')
      .notNull()
      .references(() => activityGuardianDemos.id, { onDelete: 'restrict' }),
    stepId: uuid('step_id').notNull(),
    revision: integer('revision').notNull(),
    sha256: varchar('sha256', { length: 64 }).notNull(),
    bytes: integer('bytes').notNull(),
    storageKey: text('storage_key').notNull(),
    operationId: uuid('operation_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    unique('activity_guardian_demo_revisions_step_uq').on(t.demoId, t.stepId, t.revision),
    check(
      'activity_guardian_demo_revisions_values_check',
      sql`${t.revision} >= 1 and ${t.sha256} ~ '^[0-9a-f]{64}$' and ${t.bytes} between 2 and 2097152`,
    ),
  ],
)

/**
 * P1-11: execução canônica de um curso por perfil e origem. Na F1 só há estudo próprio, que é o
 * adaptador do contexto antigo (o progresso segue nas tabelas atuais). O manifesto fixa a
 * revisão de estrutura de cada aula no início; o id de publicação é derivado dele, porque o
 * Members ainda não tem entidade de revisão de curso.
 */
export const journeyExecutions = members.table(
  'journey_executions',
  {
    id: uuid('id').primaryKey(),
    profileId: uuid('profile_id').notNull(),
    courseId: uuid('course_id').notNull(),
    originKind: text('origin_kind').notNull(),
    origin: jsonb('origin').$type<Record<string, unknown>>().notNull(),
    coursePublicationRevisionId: uuid('course_publication_revision_id').notNull(),
    manifest: jsonb('manifest').$type<Record<string, unknown>[]>().notNull(),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      'journey_executions_origin_check',
      sql`${t.originKind} in ('self_directed', 'course_assignment') and ${t.origin} ->> 'kind' = ${t.originKind} and ${t.version} >= 1`,
    ),
    uniqueIndex('journey_executions_self_uq')
      .on(t.profileId, t.courseId)
      .where(sql`${t.originKind} = 'self_directed'`),
  ],
)

export const creationIdeas = members.table('creation_ideas', {
  id: text('id').primaryKey(),
  version: integer('version').notNull().default(1),
  publication: jsonb('publication')
    .$type<Omit<import('@sistemazero/core/creation-ideas').IdeaWrite, 'id' | 'versao'>>()
    .notNull(),
  updatedBy: uuid('updated_by'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

export const schema = {
  creationIdeas,
  activityAttemptObjects,
  creationSubjectErasures,
  learnerProfileErasureFences,
  legacyCreationErasureIntents,
  learnerRemovalPeerProgress,
  learnerRemovalPeerReceipts,
  liveHomeCopyRetirements,
  activityDemoPrivateObjects,
  activityDemoPrivateOperations,
  activityGuardianDemos,
  activityGuardianDemoRevisions,
  creationSourceCuts,
  creationSourceCutItems,
  creationSourceCutOperations,
  creationSourceImportObjects,
  creationSourceCutSkips,
  creationHistoryPrecopies,
  creationHistoryImportRows,
  creationSourceUnfreezes,
  creationSourceDeactivations,
  subjectDomainOrigins,
  subjectDomainReviewReceipts,
  lessonCreationIntents,
  learningLessonCreationObjects,
  learningMoldaObjects,
  learningSonoraObjects,
  ...pensaSubjectTables,
  pensaBoards,
  pensaBoardVersions,
  learningPreferences,
  learningLessonSubjects,
  learnerMaterializationOperations,
  canonicalLearnerProfiles,
  profileReservationCancellations,
  accessGrantSources,
  accessGrants,
  profileAllocations,
  accessRightsOperations,
  accessDecisionAudit,
  accessSourceEndings,
  accessWorkStarts,
  accessWorkContinuity,
  accessManualSources,
  accessShadowObservations,
  scholarshipPrograms,
  scholarshipBudgets,
  scholarshipAwards,
  scholarshipAwardNotes,
  scholarshipAwardPeriods,
  scholarshipBudgetReservations,
  scholarshipOperations,
  scholarshipNotifications,
  helpRequests,
  helpRoutes,
  helpRouteEvents,
  sharedLearningSessions,
  activityAttempts,
  sharedLearningParticipants,
  attemptProjectRevisions,
  participationEvidence,
  activityAttemptOperations,
  journeyExecutions,
  cenarioPublicacoes,
  cenarioPublicacaoArquivos,
  cenarioPerfisPublicados,
  creatorJourneyCourseGrants,
  kidsJourneyPolicy,
  kidsJourneyPreparations,
  kidsJourneyPreparationOwners,
  kidsJourneyRevisions,
  kidsJourneyEarned,
  adultChallengeCustomThemes,
  adultChallengeMonthOverrides,
  adultProfiles,
  adultJourneyPolicy,
  adultJourneyGrants,
  adultJourneyReached,
  studioBuilderProjectDeletions,
  adultStudioBuilderProjectDeletions,
  studioBuilderJobs,
  studioAiRuns,
  studioAiAttempts,
  studioAiAccounts,
  studioAiOAuthStates,
  liveLearningProgress,
  liveLearningAttempts,
  livePrograms,
  liveCohorts,
  liveSessions,
  liveOccurrences,
  liveEnrollments,
  liveAccessGrants,
  liveAudit,
  liveMediaConnections,
  liveWorkspaces,
  liveWorkspaceRevisions,
  livePresence,
  liveProjectTemplates,
  liveRecordingJobs,
  liveReplayPositions,
  liveMaterials,
  teacherBroadcasts,
  teacherBroadcastRecipients,
  teacherThreadStaffReads,
  lessonEvidence,
  masterySubmissions,
  masteryReviews,
  masteryAwards,
  lessonCriteriaMigrationSnapshots,
  lessonDrafts,
  lessonDraftOperations,
  activeLessonBlocks,
  courses,
  coursePublicationJobs,
  coursePublicationTasks,
  modules,
  lessons,
  lessonBlocks,
  lessonAttachments,
  lessonStructures,
  lessonNavigation,
  lessonCurriculumRefs,
  lessonSets,
  lessonSetItems,
  lessonSectionProgress,
  lessonBlockProgress,
  learningAttempts,
  entitlements,
  lessonCompletions,
  lessonProgress,
  quizAttempts,
  studioSubmissions,
  studioLessonBaselines,
  studioLessonBindings,
  studioCourseChains,
  courseRatings,
  gamificationProfiles,
  xpEvents,
  userBadges,
  coinEvents,
  avatarConfigs,
  profilePreferences,
  avatarInventory,
  missionClaims,
  leagueMembership,
  roomState,
  moradaHouses,
  roomInventory,
  certificatesIssued,
  pensaProjects,
  pensaProjectRevisions,
  pensaPlanDrafts,
  pensaMissionProgress,
  pensaProjectMessages,
  pensaExecutionEvents,
  pensaOperations,
  pensaCheckpoints,
  privateNarrations,
  aiUsageReservations,
  teacherThreads,
  teacherMessages,
  learningConversations,
  pedagogicalObservations,
  pedagogicalCreationEvents,
  learningConversationMessages,
  learningConversationStaffReads,
  conversationHistoryPlans,
  conversationHistoryItems,
  conversationHistoryClassifications,
  conversationHistoryClassificationHeads,
  learningHistoryPlans,
  learningHistoryItems,
  learningHistoryDecisions,
  learningHistoryHeads,
  conversationSourceOperations,
  conversationSourceControls,
  conversationHistoryBackups,
  conversationHistoryImports,
  systemTeamBroadcasts,
  systemTeamBroadcastRecipients,
  zappyConversations,
  zappyMessages,
  zappyKnowledgeSources,
  zappyKnowledgeChunks,
  aiUsageDaily,
  renewalRemindersSent,
  entitlementLifecycleMessagesSent,
  challengeCustomThemes,
  challengeMonthOverrides,
  helpCollections,
  helpTutorials,
  adultHelpCollections,
  adultHelpTutorials,
  creations,
  creationSubjectBindings,
  creationSubjectBindingRenewals,
  creationHistoryPlans,
  creationHistoryItems,
  creationHistoryDecisions,
  creationHistoryHeads,
  creationSourceOperations,
  creationSourceControls,
  creationSubjectGenerations,
  learningCreations,
  learningCreationInventoryFloors,
  learningStudioSealedHeads,
  learningStudioSealedObjects,
  learningPintaCausalUnits,
  learningPintaCausalObjects,
  creationInventoryFloors,
  pintaCausalUnits,
  pintaCausalObjects,
  accountDeletionFences,
  creationCleanupJobs,
  galleryCopyAttempts,
  pensaDeletionJobs,
  pensaProviderUsage,
  processedWebhooks,
  cenarioEspacos,
  cenarioBlobs,
  cenarioBibliotecas,
  cenarioModelos,
  cenarioTexturas,
  cenarioConjuntos,
  cenarioConjuntoVersoes,
  cenarioConjuntoUsos,
  cenarioMundos,
  cenarioMundoBibliotecas,
  cenarioCenarios,
  cenarioLotes,
  cenarioRevisoes,
  cenarioRetratos,
  activityLibraries,
  activityLibraryOperations,
  activities,
  activityDrafts,
  activityDraftAuthors,
  activityManifestLibraries,
  activityManifestActivities,
  activityPreviews,
  activityMaterials,
  activityEditorialReviews,
  activityRevisions,
  activityRevisionWithdrawals,
}

// Linha-tipo (importado por testes/seed se útil).
export type EntitlementRow = typeof entitlements.$inferSelect
export type CourseRow = typeof courses.$inferSelect

/** A private, transaction-bound purpose; its persisted row never authorizes a later transaction. */
export const conversationAdultPurgeIntents = members.table(
  'conversation_adult_purge_intents',
  {
    operationId: uuid('operation_id').primaryKey(),
    targetAccountId: uuid('target_account_id').notNull(),
    purposeHash: varchar('purpose_hash', { length: 64 }).notNull(),
    requestHash: varchar('request_hash', { length: 64 }).notNull(),
    transactionId: text('transaction_id').notNull().default(sql`pg_current_xact_id()::text`),
    purposeCheckedAt: timestamp('purpose_checked_at', { withTimezone: true }).notNull(),
    purposeValidUntil: timestamp('purpose_valid_until', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    unique('conversation_adult_purge_intents_target_uq').on(t.operationId, t.targetAccountId),
    unique('conversation_adult_purge_intents_artifact_uq').on(
      t.operationId,
      t.targetAccountId,
      t.transactionId,
      t.purposeHash,
      t.requestHash,
    ),
    check(
      'conversation_adult_purge_intents_hash_check',
      sql`${t.purposeHash} ~ '^[a-f0-9]{64}$' and ${t.requestHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      'conversation_adult_purge_intents_window_check',
      sql`${t.createdAt}>=${t.purposeCheckedAt} and ${t.createdAt}<${t.purposeValidUntil} and ${t.purposeValidUntil}<=${t.purposeCheckedAt}+interval '2 seconds'`,
    ),
    index('conversation_adult_purge_intents_target_idx').on(t.targetAccountId),
  ],
)

/** Only IDs, hashes, enums, counts and dates. No message, free text, credential or session. */
export const conversationAdultPurgeRoots = members.table(
  'conversation_adult_purge_roots',
  {
    conversationId: uuid('conversation_id').primaryKey(),
    operationId: uuid('operation_id').notNull(),
    targetAccountId: uuid('target_account_id').notNull(),
    kind: text('kind').$type<'native' | 'imported'>().notNull(),
    importId: uuid('import_id'),
    record: jsonb('record')
      .$type<
        import('../../../domain/account-removal/conversation-erasure').ConversationAdultErasureRecord
      >()
      .notNull(),
    recordHash: varchar('record_hash', { length: 64 }).notNull(),
  },
  (t) => [
    foreignKey({
      name: 'conversation_adult_purge_roots_intent_fk',
      columns: [t.operationId, t.targetAccountId],
      foreignColumns: [
        conversationAdultPurgeIntents.operationId,
        conversationAdultPurgeIntents.targetAccountId,
      ],
    }).onDelete('restrict'),
    unique('conversation_adult_purge_roots_import_uq').on(t.importId),
    index('conversation_adult_purge_roots_target_idx').on(t.targetAccountId, t.conversationId),
    check(
      'conversation_adult_purge_roots_state_check',
      sql`${t.kind} in ('native','imported') and ((${t.kind}='imported')=(${t.importId} is not null))`,
    ),
    check('conversation_adult_purge_roots_hash_check', sql`${t.recordHash} ~ '^[a-f0-9]{64}$'`),
    check(
      'conversation_adult_purge_roots_record_check',
      sql`${t.record}->>'version'='members-conversation-erasure-v1' and ${t.record}->>'namespace'='adult_account' and ${t.record}->>'operationId'=${t.operationId}::text and ${t.record}->>'conversationId'=${t.conversationId}::text and ${t.record}->>'targetAccountId'=${t.targetAccountId}::text and ${t.record}->>'kind'=${t.kind}`,
    ),
  ],
)

/** Scope is the adult account's contact fields, never the recipient profile or child message. */
export const adultNamespacePurgeArtifacts = members.table(
  'adult_namespace_purge_artifacts',
  {
    operationId: uuid('operation_id').notNull(),
    targetAccountId: uuid('target_account_id').notNull(),
    transactionId: text('transaction_id').notNull().default(sql`pg_current_xact_id()::text`),
    purposeHash: varchar('purpose_hash', { length: 64 }).notNull(),
    requestHash: varchar('request_hash', { length: 64 }).notNull(),
    kind: text('kind').$type<'legacy_broadcast_account_contact'>().notNull(),
    artifactId: uuid('artifact_id').notNull(),
    recipientProfileId: uuid('recipient_profile_id').notNull(),
    originalHash: varchar('original_hash', { length: 64 }).notNull(),
    redactedHash: varchar('redacted_hash', { length: 64 }).notNull(),
    fieldCount: smallint('field_count').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.operationId, t.kind, t.artifactId, t.recipientProfileId] }),
    foreignKey({
      name: 'adult_namespace_purge_artifacts_intent_fk',
      columns: [t.operationId, t.targetAccountId, t.transactionId, t.purposeHash, t.requestHash],
      foreignColumns: [
        conversationAdultPurgeIntents.operationId,
        conversationAdultPurgeIntents.targetAccountId,
        conversationAdultPurgeIntents.transactionId,
        conversationAdultPurgeIntents.purposeHash,
        conversationAdultPurgeIntents.requestHash,
      ],
    }).onDelete('restrict'),
    check(
      'adult_namespace_purge_artifacts_kind_check',
      sql`${t.kind}='legacy_broadcast_account_contact' and ${t.fieldCount} between 1 and 2`,
    ),
    check(
      'adult_namespace_purge_artifacts_hash_check',
      sql`${t.originalHash} ~ '^[a-f0-9]{64}$' and ${t.redactedHash} ~ '^[a-f0-9]{64}$' and ${t.originalHash}<>${t.redactedHash}`,
    ),
    index('adult_namespace_purge_artifacts_target_idx').on(t.targetAccountId, t.kind),
  ],
)

export { canonicalCreationRetirementReceipts } from './canonical-creation-retirement.schema'
export { learningMoldaObjects } from './canonical-molda-objects.schema'
export { learningSonoraObjects } from './canonical-sonora-objects.schema'
export { contentRoles, editorialChecks, editorialItems } from './editorial.schema'
export { hubModerationDeliveryReceipts } from './hub-moderation-delivery.schema'
export { learnerBandSnapshots } from './learner-band.schema'
export {
  learningLessonCreationObjects,
  lessonCreationIntents,
} from './lesson-creation-intent.schema'
export { numberedCreationIntents } from './numbered-creation-intent.schema'
export { profileMergeRows, profileMergeRuns } from './profile-merge.schema'
export { subjectDomainOrigins, subjectDomainReviewReceipts } from './subject-domain-origin.schema'

/**
 * Trilhas editoriais (melhoria do admin, Lote 9): uma lista ordenada de cursos por referência.
 * O curso continua sendo um só; apagar o curso tira ele da trilha. Ficam aqui (e não em
 * `editorial.schema.ts`) por causa da chave para `courses`, sem ciclo de importação.
 */
export const editorialTracks = members.table(
  'editorial_tracks',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    name: text('name').notNull(),
    objective: text('objective').notNull(),
    audience: text('audience').$type<'kids' | 'adult'>().notNull(),
    featured: boolean('featured').notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
    archivedAt: timestamp('archived_at', { withTimezone: true }),
    version: integer('version').notNull().default(1),
    createdByUserId: uuid('created_by_user_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    // Trilhas por faixa (T6, migration 0293): a área e a faixa da trilha (faixa nula = livre, para
    // todas as idades), a trilha seguinte (de onde saem os desafios desta faixa), as metas ("nesta
    // trilha você vai") e o estado de publicação. Os itens moram em `editorial_track_items`.
    areaSlug: text('area_slug').references(() => learningAreas.slug, { onDelete: 'restrict' }),
    ageBand: text('age_band').$type<AgeBand>(),
    nextTrackId: uuid('next_track_id').references((): AnyPgColumn => editorialTracks.id, {
      onDelete: 'set null',
    }),
    goals: jsonb('goals').$type<string[]>().notNull().default([]),
    status: text('status').$type<BandTrackStatus>().notNull().default('published'),
  },
  (t) => [
    check('editorial_tracks_audience_check', sql`${t.audience} in ('kids','adult')`),
    check(
      'editorial_tracks_age_band_check',
      sql`${t.ageBand} is null or (${t.ageBand} in (${sqlList(AGE_BANDS)}) and (${t.audience} <> 'adult' or ${t.ageBand} = 'realizador'))`,
    ),
    check('editorial_tracks_status_check', sql`${t.status} in ('draft','published')`),
    check(
      'editorial_tracks_goals_check',
      sql`jsonb_typeof(${t.goals}) = 'array' and jsonb_array_length(${t.goals}) <= 8`,
    ),
    check('editorial_tracks_next_check', sql`${t.nextTrackId} is distinct from ${t.id}`),
    index('editorial_tracks_band_idx').on(t.audience, t.ageBand, t.status),
    check('editorial_tracks_name_check', sql`char_length(${t.name}) between 3 and 120`),
    check('editorial_tracks_objective_check', sql`char_length(${t.objective}) between 10 and 500`),
    check('editorial_tracks_order_check', sql`${t.sortOrder} >= 0 and ${t.version} >= 1`),
    index('editorial_tracks_audience_order_idx').on(t.audience, t.sortOrder),
  ],
)

/**
 * Histórico (lote FE, 07/12/2026): ninguém lê nem escreve; a 0293 copiou para
 * `editorial_track_items`. Fica até a promoção seguinte à produção (expandir e contrair), quando sai
 * numa migration própria com a trava antes do DROP.
 */
export const editorialTrackCourses = members.table(
  'editorial_track_courses',
  {
    trackId: uuid('track_id')
      .notNull()
      .references(() => editorialTracks.id, { onDelete: 'cascade' }),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    position: integer('position').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.trackId, t.courseId] }),
    uniqueIndex('editorial_track_courses_position_uq').on(t.trackId, t.position),
    index('editorial_track_courses_course_idx').on(t.courseId),
    check('editorial_track_courses_position_check', sql`${t.position} >= 0`),
  ],
)

/**
 * Trilhas por faixa (T6, migration 0293): os itens de cada trilha, em ordem: um curso ou uma
 * atividade da biblioteca, por referência (um curso, um progresso em todas as trilhas). `challenge`
 * = o item vale como desafio para a faixa anterior à da trilha. Substitui `editorial_track_courses`
 * (copiada aqui na 0293; a tabela antiga sai no lote final).
 */
/**
 * As unidades da trilha (Marco B, B5, 12/12/2026): como os módulos do curso, cada uma com título e
 * ordem, e o baú no fim. O item sem unidade (`editorial_track_items.unit_id` nulo) pertence à
 * primeira unidade; a trilha sem unidade tem uma "Unidade 1" implícita (sem backfill). O id é
 * estável (vem do editor): é a chave do baú aberto no ledger (`track_chest`, sourceId = unidade).
 * O prêmio próprio (`chest_xp`/`chest_coins`, os dois ou nenhum) troca o padrão da faixa.
 */
export const editorialTrackUnits = members.table(
  'editorial_track_units',
  {
    id: uuid('id').primaryKey(),
    trackId: uuid('track_id')
      .notNull()
      .references(() => editorialTracks.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    position: integer('position').notNull(),
    chestXp: integer('chest_xp'),
    chestCoins: integer('chest_coins'),
    // Marco B (B6): o resumo curto e a animação do ediSVG, como os do módulo do curso.
    summary: text('summary'),
    animation: jsonb('animation').$type<ModuleAnimation>(),
  },
  (t) => [
    index('editorial_track_units_track_idx').on(t.trackId, t.position),
    check(
      'editorial_track_units_summary_check',
      sql`${t.summary} is null or char_length(${t.summary}) <= 200`,
    ),
    check('editorial_track_units_title_check', sql`char_length(${t.title}) between 3 and 80`),
    check('editorial_track_units_position_check', sql`${t.position} >= 0`),
    check(
      'editorial_track_units_chest_check',
      sql`(${t.chestXp} is null and ${t.chestCoins} is null) or (${t.chestXp} between 0 and 500 and ${t.chestCoins} between 0 and 300)`,
    ),
  ],
)

export const editorialTrackItems = members.table(
  'editorial_track_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    trackId: uuid('track_id')
      .notNull()
      .references(() => editorialTracks.id, { onDelete: 'cascade' }),
    kind: text('kind').$type<BandTrackItemKind>().notNull(),
    courseId: uuid('course_id').references(() => courses.id, { onDelete: 'cascade' }),
    activityId: uuid('activity_id').references((): AnyPgColumn => activities.id, {
      onDelete: 'cascade',
    }),
    // A biblioteca inteira como uma etapa (Marco B, 12/12/2026): a criança vê as atividades dela em
    // ordem dentro da etapa.
    libraryId: uuid('library_id').references((): AnyPgColumn => activityLibraries.id, {
      onDelete: 'cascade',
    }),
    // A unidade do item (Marco B, B5); nulo = a primeira unidade da trilha.
    unitId: uuid('unit_id').references((): AnyPgColumn => editorialTrackUnits.id, {
      onDelete: 'set null',
    }),
    position: integer('position').notNull(),
    challenge: boolean('challenge').notNull().default(false),
  },
  (t) => [
    uniqueIndex('editorial_track_items_position_uq').on(t.trackId, t.position),
    uniqueIndex('editorial_track_items_course_uq')
      .on(t.trackId, t.courseId)
      .where(sql`${t.courseId} is not null`),
    uniqueIndex('editorial_track_items_activity_uq')
      .on(t.trackId, t.activityId)
      .where(sql`${t.activityId} is not null`),
    uniqueIndex('editorial_track_items_library_uq')
      .on(t.trackId, t.libraryId)
      .where(sql`${t.libraryId} is not null`),
    index('editorial_track_items_course_idx').on(t.courseId),
    index('editorial_track_items_activity_idx').on(t.activityId),
    index('editorial_track_items_library_idx').on(t.libraryId),
    index('editorial_track_items_unit_idx').on(t.unitId),
    check(
      'editorial_track_items_kind_check',
      sql`(${t.kind} = 'course' and ${t.courseId} is not null and ${t.activityId} is null and ${t.libraryId} is null) or (${t.kind} = 'activity' and ${t.activityId} is not null and ${t.courseId} is null and ${t.libraryId} is null) or (${t.kind} = 'library' and ${t.libraryId} is not null and ${t.courseId} is null and ${t.activityId} is null)`,
    ),
    check('editorial_track_items_position_check', sql`${t.position} >= 0`),
  ],
)

/**
 * Dúvidas das aulas (melhoria do admin, Lote 10): a equipe junta perguntas parecidas de uma aula
 * num grupo, com o assunto escrito por ela e a janela de minutos do vídeo, e decide o que fazer.
 * Explicação e correção viram item na Publicação (`editorial_item_id`).
 */
export const lessonQuestionGroups = members.table(
  'lesson_question_groups',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    courseId: uuid('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    subject: text('subject').notNull(),
    startSecond: integer('start_second'),
    endSecond: integer('end_second'),
    decision: text('decision').$type<'explicacao' | 'correcao' | 'sem_mudanca'>(),
    decidedByUserId: uuid('decided_by_user_id'),
    decidedByName: text('decided_by_name'),
    decidedAt: timestamp('decided_at', { withTimezone: true }),
    editorialItemId: uuid('editorial_item_id').references(() => editorialItems.id, {
      onDelete: 'set null',
    }),
    createdByUserId: uuid('created_by_user_id').notNull(),
    createdByName: text('created_by_name').notNull(),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check('lesson_question_groups_subject_check', sql`char_length(${t.subject}) between 3 and 200`),
    check(
      'lesson_question_groups_window_check',
      sql`(${t.startSecond} is null) = (${t.endSecond} is null) and (${t.startSecond} is null or (${t.startSecond} between 0 and 86400 and ${t.endSecond} between ${t.startSecond} and 86400))`,
    ),
    check(
      'lesson_question_groups_decision_check',
      sql`(${t.decision} is null and ${t.decidedAt} is null and ${t.decidedByUserId} is null and ${t.decidedByName} is null) or (${t.decision} in ('explicacao','correcao','sem_mudanca') and ${t.decidedAt} is not null and ${t.decidedByUserId} is not null and ${t.decidedByName} is not null)`,
    ),
    check('lesson_question_groups_version_check', sql`${t.version} >= 1`),
    index('lesson_question_groups_lesson_idx').on(t.lessonId, t.createdAt),
  ],
)

/**
 * Cada pergunta entra em um grupo só. A pergunta é a mensagem (não a conversa): a conversa de uma
 * parte guarda todas as perguntas que a pessoa fez nela, cada uma no seu minuto.
 */
export const lessonQuestionGroupMessages = members.table(
  'lesson_question_group_messages',
  {
    groupId: uuid('group_id')
      .notNull()
      .references(() => lessonQuestionGroups.id, { onDelete: 'cascade' }),
    messageId: uuid('message_id')
      .notNull()
      .references(() => learningConversationMessages.id, { onDelete: 'cascade' }),
  },
  (t) => [
    primaryKey({ columns: [t.groupId, t.messageId] }),
    uniqueIndex('lesson_question_group_messages_message_uq').on(t.messageId),
  ],
)

/**
 * Quem baixou cada material de uma aula (melhoria do admin, Lote 11, Saúde do curso). Uma linha
 * por pessoa e material, com o primeiro e o último download e quantas vezes. Gravada no mesmo
 * registro do download (que já existe para a conclusão da parte), sem bloquear o download.
 */
export const lessonMaterialDownloads = members.table(
  'lesson_material_downloads',
  {
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    courseId: uuid('course_id').notNull(),
    attachmentId: uuid('attachment_id').notNull(),
    userId: uuid('user_id').notNull(),
    // Jornada única (J2): dono do fato. Obrigatório desde o contrato (J2b-2); o gatilho da 0243 ainda dá o
    // tipo às gravações que chegam sem ele (versão anterior durante o deploy).
    subjectKind: text('subject_kind').$type<LearningSubject['kind']>().notNull(),
    firstAt: timestamp('first_at', { withTimezone: true }).notNull(),
    lastAt: timestamp('last_at', { withTimezone: true }).notNull(),
    downloads: integer('downloads').notNull().default(1),
  },
  (t) => [
    check(
      'lesson_material_downloads_subject_kind_check',
      sql`${t.subjectKind} in ('learner_profile', 'adult_account')`,
    ),
    // Jornada única (J2b-2): a chave tem o tipo do sujeito (adulto e perfil com o mesmo UUID
    // convivem na mesma aula); a aula continua na frente, para as contagens por aula.
    primaryKey({
      name: 'lesson_material_downloads_subject_pk',
      columns: [t.lessonId, t.attachmentId, t.userId, t.subjectKind],
    }),
    index('lesson_material_downloads_course_idx').on(t.courseId, t.lessonId),
    check('lesson_material_downloads_count_check', sql`${t.downloads} >= 1`),
  ],
)

/**
 * Jornada única (J1): cópia antiga `-adulto` → curso canônico, só com prova. A prova é o mapa
 * `metadata.contentMirror` que a cópia gravou (ver `domain/journey-unification/course-equivalence`).
 * Cópia sem mapa não entra aqui: fica pendente no inventário, sem inferência por título ou slug.
 * A linha é imutável; gravar a mesma prova de novo não muda nada, e prova diferente é recusada.
 */
export const courseEquivalences = members.table(
  'course_equivalences',
  {
    legacyCourseId: uuid('legacy_course_id')
      .primaryKey()
      .references(() => courses.id, { onDelete: 'restrict' }),
    canonicalCourseId: uuid('canonical_course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'restrict' }),
    source: text('source').$type<'content_mirror'>().notNull(),
    proof: jsonb('proof').$type<Record<string, unknown>>().notNull(),
    proofHash: text('proof_hash').notNull(),
    recordedBy: text('recorded_by').notNull(),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('course_equivalences_canonical_idx').on(t.canonicalCourseId),
    check('course_equivalences_source_check', sql`${t.source} = 'content_mirror'`),
    check('course_equivalences_distinct_check', sql`${t.legacyCourseId} <> ${t.canonicalCourseId}`),
    check('course_equivalences_hash_check', sql`${t.proofHash} ~ '^[0-9a-f]{64}$'`),
    check('course_equivalences_actor_check', sql`char_length(${t.recordedBy}) between 1 and 200`),
  ],
)

/**
 * Jornada única (J5): cada conversão do histórico dos adultos das cópias `-adulto` para os cursos
 * canônicos. Guarda as equivalências usadas (com o hash da prova), as contagens por tabela e os
 * fatos que ficaram pendentes (sem mapa, ambíguos ou já existentes no canônico). A reversão marca
 * `reverted` e guarda as próprias contagens; os fatos novos, gravados depois da conversão,
 * continuam onde estão.
 */
export const journeyHistoryConversionRuns = members.table(
  'journey_history_conversion_runs',
  {
    id: uuid('id').primaryKey(),
    state: text('state').$type<'applied' | 'reverted'>().notNull(),
    equivalences: jsonb('equivalences')
      .$type<{ legacyCourseId: string; canonicalCourseId: string; proofHash: string }[]>()
      .notNull(),
    counts: jsonb('counts').$type<Record<string, Record<string, number>>>().notNull(),
    pending: jsonb('pending')
      .$type<
        {
          table: string
          subjectId: string
          key: Record<string, string | null>
          reason: string
          column: string
        }[]
      >()
      .notNull(),
    actor: text('actor').notNull(),
    // Jornada única (J5c): a conversão troca o currículo da Jornada adulta para os ids canônicos
    // (deixa de ser traduzido pelas cópias); enquanto houver conversão aplicada, a publicação
    // também. O currículo adulto de antes fica guardado para a reversão.
    curriculumSwitched: boolean('curriculum_switched').notNull().default(false),
    adultCurriculumBefore: jsonb('adult_curriculum_before').$type<CreatorJourneyCurriculum>(),
    appliedAt: timestamp('applied_at', { withTimezone: true }).notNull(),
    revertedAt: timestamp('reverted_at', { withTimezone: true }),
    revertCounts: jsonb('revert_counts').$type<Record<string, Record<string, number>>>(),
  },
  (t) => [
    check(
      'journey_history_conversion_runs_state_check',
      sql`${t.state} in ('applied', 'reverted')`,
    ),
    check(
      'journey_history_conversion_runs_revert_check',
      sql`(${t.state} = 'reverted') = (${t.revertedAt} is not null)`,
    ),
  ],
)

/**
 * Jornada única (J5): cada fato convertido, com a chave de antes, a de depois e a linha original
 * (rastreabilidade e reversão). O fato continua com o mesmo autor, as mesmas datas e o mesmo id.
 */
export const journeyHistoryConversionRows = members.table(
  'journey_history_conversion_rows',
  {
    runId: uuid('run_id')
      .notNull()
      .references(() => journeyHistoryConversionRuns.id),
    seq: integer('seq').notNull(),
    tableName: text('table_name').notNull(),
    subjectId: uuid('subject_id').notNull(),
    keyBefore: jsonb('key_before').$type<Record<string, string | null>>().notNull(),
    keyAfter: jsonb('key_after').$type<Record<string, string | null>>().notNull(),
    original: jsonb('original').$type<Record<string, unknown>>().notNull(),
  },
  (t) => [
    primaryKey({ name: 'journey_history_conversion_rows_pk', columns: [t.runId, t.seq] }),
    index('journey_history_conversion_rows_subject_idx').on(t.subjectId),
  ],
)

/**
 * Jornada única (J2): recibo do preenchimento de `subject_kind` nos fatos de aula. Uma linha por
 * tabela, com quantas linhas foram classificadas pelo vínculo da aula (`learning_lesson_subjects`),
 * pelo público do curso em que o fato foi gravado e pelo padrão de fato órfão (aula apagada).
 */
export const subjectKindBackfillReceipts = members.table('subject_kind_backfill_receipts', {
  tableName: text('table_name').primaryKey(),
  byBinding: bigint('by_binding', { mode: 'number' }).notNull().default(0),
  byCourse: bigint('by_course', { mode: 'number' }).notNull().default(0),
  byOrphanDefault: bigint('by_orphan_default', { mode: 'number' }).notNull().default(0),
  recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull().defaultNow(),
})

/**
 * Jornada única (J3): a fonte única do currículo da Jornada do Criador, com os cursos canônicos.
 * Cada currículo novo publicado vira uma revisão; revisão publicada não muda. A publicação vem da
 * Jornada Kids (preparação e captura da coorte), e a política de cada público guarda só uma cópia
 * derivada, não editável, do currículo da revisão.
 */
export const creatorJourneyCurriculumRevisions = members.table(
  'creator_journey_curriculum_revisions',
  {
    version: integer('version').primaryKey(),
    previousVersion: integer('previous_version'),
    curriculum: jsonb('curriculum').$type<CreatorJourneyCurriculum>().notNull(),
    /** sha256 do `curriculum::text` normalizado pelo PostgreSQL (calculado sempre no banco). */
    curriculumHash: text('curriculum_hash').notNull(),
    /**
     * Versão da política Kids que publicou o currículo (a revisão Kids guarda autor e motivo). Sem
     * chave estrangeira: a revisão Kids tem o próprio ciclo (limpezas de teste, reprocessamento).
     */
    kidsPolicyVersion: integer('kids_policy_version').notNull(),
    source: text('source').$type<'backfill' | 'kids_publication'>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    check(
      'creator_journey_curriculum_revisions_version_check',
      sql`(${t.version} = 1 and ${t.previousVersion} is null) or (${t.version} > 1 and ${t.previousVersion} = ${t.version} - 1)`,
    ),
    check(
      'creator_journey_curriculum_revisions_hash_check',
      sql`${t.curriculumHash} ~ '^[0-9a-f]{64}$'`,
    ),
    check(
      'creator_journey_curriculum_revisions_source_check',
      sql`${t.source} in ('backfill', 'kids_publication')`,
    ),
  ],
)

/**
 * Jornada única (J3): recibo de cada tentativa de levar a revisão do currículo à Jornada adulta,
 * na mesma transação da publicação. Até a conversão do histórico (J5) o adulto estuda as cópias
 * `-adulto`: o currículo adulto é a revisão traduzida pelas equivalências provadas. Faltando prova
 * para algum curso, a Jornada adulta fica como está e o recibo lista o que falta. Sem política
 * adulta ainda, também fica pendente: as regras vêm do seed. Recibo gravado não muda (0247).
 */
export const creatorJourneyAdultSyncs = members.table(
  'creator_journey_adult_syncs',
  {
    id: uuid('id').primaryKey(),
    curriculumVersion: integer('curriculum_version')
      .notNull()
      .references(() => creatorJourneyCurriculumRevisions.version, { onDelete: 'restrict' }),
    outcome: text('outcome')
      .$type<'synced' | 'unchanged' | 'pending_equivalence' | 'pending_adult_policy'>()
      .notNull(),
    adultPolicyVersion: integer('adult_policy_version'),
    missingCourseIds: jsonb('missing_course_ids').$type<string[]>().notNull().default([]),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('creator_journey_adult_syncs_curriculum_idx').on(t.curriculumVersion, t.createdAt),
    check(
      'creator_journey_adult_syncs_outcome_check',
      sql`${t.outcome} in ('synced', 'unchanged', 'pending_equivalence', 'pending_adult_policy')`,
    ),
    check(
      'creator_journey_adult_syncs_version_check',
      sql`(${t.outcome} in ('synced', 'unchanged')) = (${t.adultPolicyVersion} is not null)`,
    ),
  ],
)

/**
 * O que a criança escreve ou fala na aula, guardado na conta (11/12/2026): a reflexão do fim da aula
 * do Explorador, a previsão de cada parte do Construtor e o "O que você aprendeu a fazer?" do fim da
 * aula do Construtor (e, do Inventor, o "Conte o que você aprendeu" em três partes: `aprendi_sei`,
 * `aprendi_suponho` e `aprendi_verificar`, members 0328). Um registro por perfil, aula, parte e tipo
 * (`nulls not distinct`: a reflexão e os "aprendi" são da aula toda, sem parte); gravar de novo troca o texto. O responsável lê os
 * recentes no acompanhamento do Família. É texto da criança: sai na exclusão do perfil e na purga
 * da conta e vai com a junção do perfil da escola (`learner-removal-coverage.ts`,
 * `members-merge-plan.ts`).
 */
export const lessonLearnerNotes = members.table(
  'lesson_learner_notes',
  {
    id: uuid('id').primaryKey(),
    profileId: uuid('profile_id').notNull(),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    sectionId: uuid('section_id'),
    kind: text('kind').$type<LessonLearnerNoteKind>().notNull(),
    text: text('text').notNull(),
    spoken: boolean('spoken').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    unique('lesson_learner_notes_key_uq')
      .on(t.profileId, t.lessonId, t.sectionId, t.kind)
      .nullsNotDistinct(),
    index('lesson_learner_notes_recent_idx').on(t.profileId, t.updatedAt),
    check(
      'lesson_learner_notes_kind_check',
      sql`${t.kind} in (${sqlList(LESSON_LEARNER_NOTE_KINDS)})`,
    ),
    check(
      'lesson_learner_notes_section_check',
      sql`(${t.kind} = 'previsao') = (${t.sectionId} is not null)`,
    ),
    check(
      'lesson_learner_notes_text_check',
      sql`char_length(${t.text}) between 1 and ${sql.raw(String(LESSON_LEARNER_NOTE_MAX))}`,
    ),
  ],
)

/**
 * O DESENHO como resposta na aula (11/12/2026, Explorador, prancha P7 "Conte o que você mudou"):
 * um por perfil, aula e tipo (só `reflexao` por enquanto); desenhar de novo troca a linha, e o BFF
 * apaga o arquivo anterior. O arquivo é um PNG pequeno refeito pelo BFF no bucket privado das
 * criações, na pasta do perfil (`creations/<perfil>/aula-desenhos/<aula>/<id>.png`): a exclusão do
 * perfil e a purga da conta varrem essa pasta com as criações. A linha sai na exclusão e na purga
 * e fica no perfil da escola na junção (o arquivo está na pasta dele) — `learner-removal-coverage.ts`
 * e `members-merge-plan.ts`. O responsável vê os recentes no acompanhamento do Família.
 */
export const lessonLearnerDrawings = members.table(
  'lesson_learner_drawings',
  {
    id: uuid('id').primaryKey(),
    profileId: uuid('profile_id').notNull(),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    kind: text('kind').$type<LessonLearnerDrawingKind>().notNull(),
    objectKey: text('object_key').notNull(),
    width: integer('width').notNull(),
    height: integer('height').notNull(),
    bytes: integer('bytes').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    unique('lesson_learner_drawings_key_uq').on(t.profileId, t.lessonId, t.kind),
    index('lesson_learner_drawings_recent_idx').on(t.profileId, t.updatedAt),
    check(
      'lesson_learner_drawings_kind_check',
      sql`${t.kind} in (${sqlList(LESSON_LEARNER_DRAWING_KINDS)})`,
    ),
    check(
      'lesson_learner_drawings_object_check',
      sql`${t.objectKey} like ('creations/' || ${t.profileId}::text || '/aula-desenhos/' || ${t.lessonId}::text || '/%.png') and char_length(${t.objectKey}) <= 300`,
    ),
    check(
      'lesson_learner_drawings_size_check',
      sql`${t.width} between 1 and ${sql.raw(String(LESSON_LEARNER_DRAWING_WIDTH))} and ${t.height} between 1 and ${sql.raw(String(LESSON_LEARNER_DRAWING_HEIGHT))} and ${t.bytes} between 1 and ${sql.raw(String(LESSON_LEARNER_DRAWING_MAX_BYTES))}`,
    ),
  ],
)

/**
 * O diário de testes do Inventor na conta (proposta visual de 11/12/2026, pranchas P5 a P7 e P13):
 * cada teste da investigação da aula (o caso que falha, o que esperava, a hipótese com Sei, Suponho
 * ou Vou verificar, a mudança e o resultado). O id vem da tela (gravar de novo o mesmo id troca o
 * registro, só no mesmo perfil e aula); a parte é opcional e fica nula quando saiu da aula. Até
 * `LESSON_INVESTIGATIONS_PER_PROFILE_MAX` por perfil: passou disso, os mais antigos saem. É texto da
 * criança: sai na exclusão do perfil e na purga da conta e vai com a junção do perfil da escola
 * (`learner-removal-coverage.ts`, `members-merge-plan.ts`).
 */
export const lessonLearnerInvestigations = members.table(
  'lesson_learner_investigations',
  {
    id: uuid('id').primaryKey(),
    profileId: uuid('profile_id').notNull(),
    lessonId: uuid('lesson_id')
      .notNull()
      .references(() => lessons.id, { onDelete: 'cascade' }),
    sectionId: uuid('section_id'),
    caso: text('caso').notNull(),
    esperava: text('esperava').notNull(),
    hipotese: text('hipotese').notNull(),
    rotulo: text('rotulo').$type<LessonInvestigationLabel>().notNull(),
    mudanca: text('mudanca').notNull(),
    resultado: text('resultado').notNull(),
    estado: text('estado').$type<LessonInvestigationState>().notNull(),
    spoken: boolean('spoken').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('lesson_learner_investigations_recent_idx').on(t.profileId, t.updatedAt),
    check(
      'lesson_learner_investigations_rotulo_check',
      sql`${t.rotulo} in (${sqlList(LESSON_INVESTIGATION_LABELS)})`,
    ),
    check(
      'lesson_learner_investigations_estado_check',
      sql`${t.estado} in (${sqlList(LESSON_INVESTIGATION_STATES)})`,
    ),
    check(
      'lesson_learner_investigations_text_check',
      sql`char_length(${t.hipotese}) between 1 and ${sql.raw(String(LESSON_INVESTIGATION_TEXT_MAX))} and char_length(${t.caso}) <= ${sql.raw(String(LESSON_INVESTIGATION_TEXT_MAX))} and char_length(${t.esperava}) <= ${sql.raw(String(LESSON_INVESTIGATION_TEXT_MAX))} and char_length(${t.mudanca}) <= ${sql.raw(String(LESSON_INVESTIGATION_TEXT_MAX))} and char_length(${t.resultado}) <= ${sql.raw(String(LESSON_INVESTIGATION_TEXT_MAX))}`,
    ),
  ],
)

/**
 * "Mostrar uma criação" no Mural do Explorador (proposta visual de 11/12/2026, pranchas P9 e P10): o
 * pedido da criança de 7 e 8 anos para um adulto liberar um jogo do Estúdio no Mural. Não publica
 * nada: o responsável aprova ou recusa no Família, e a publicação aprovada segue o caminho de sempre
 * do Estúdio, que confere o pedido `aprovado` do projeto e o marca `publicado`. Um pedido aberto
 * (`pendente` ou `aprovado`) por perfil e projeto. O nome e a miniatura são os da criação na conta,
 * lidos pelo BFF. É dado da criança: sai na exclusão do perfil e na purga da conta e fica no perfil
 * da escola na junção, como as criações (`learner-removal-coverage.ts`, `members-merge-plan.ts`).
 */
export const muralRequests = members.table(
  'mural_requests',
  {
    review: jsonb('review').$type<
      import('@sistemazero/core/mural/pedidos').RevisaoMural & { automatico?: boolean }
    >(),
    id: uuid('id').primaryKey(),
    profileId: uuid('profile_id').notNull(),
    projectId: varchar('project_id', { length: 128 }).notNull(),
    title: text('title').notNull(),
    description: text('description'),
    cover: text('cover'),
    status: text('status').$type<PedidoMuralEstado>().notNull(),
    refusalNote: text('refusal_note'),
    playId: uuid('play_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    decidedAt: timestamp('decided_at', { withTimezone: true }),
    publishedAt: timestamp('published_at', { withTimezone: true }),
  },
  (t) => [
    index('mural_requests_profile_idx').on(t.profileId, t.createdAt),
    uniqueIndex('mural_requests_open_uq')
      .on(t.profileId, t.projectId)
      .where(sql`${t.status} in (${sqlList(PEDIDO_MURAL_ABERTOS)})`),
    check('mural_requests_status_check', sql`${t.status} in (${sqlList(PEDIDO_MURAL_ESTADOS)})`),
    check(
      'mural_requests_title_check',
      sql`char_length(${t.title}) between 1 and ${sql.raw(String(PEDIDO_MURAL_TITULO_MAX))}`,
    ),
    check(
      'mural_requests_description_check',
      sql`${t.description} is null or char_length(${t.description}) between 1 and ${sql.raw(String(PEDIDO_MURAL_DESCRICAO_MAX))}`,
    ),
    check(
      'mural_requests_cover_check',
      sql`${t.cover} is null or (${t.cover} like 'data:image/%' and char_length(${t.cover}) <= ${sql.raw(String(PEDIDO_MURAL_CAPA_MAX))})`,
    ),
    // O recado do adulto (nome de antes: `refusal_note`) vale na recusa e, desde a 0334 (16/12/2026),
    // também na aprovação; continua quando o pedido aprovado vira `publicado`. Nunca no pendente.
    check(
      'mural_requests_refusal_check',
      sql`(${t.refusalNote} is null or (${t.status} in ('aprovado', 'recusado', 'publicado') and char_length(${t.refusalNote}) between 1 and ${sql.raw(String(PEDIDO_MURAL_RECADO_MAX))}))`,
    ),
    check(
      'mural_requests_decision_check',
      sql`(${t.status} = 'pendente') = (${t.decidedAt} is null)`,
    ),
    check(
      'mural_requests_published_check',
      sql`(${t.status} = 'publicado') = (${t.publishedAt} is not null and ${t.playId} is not null)`,
    ),
  ],
)

/**
 * A imagem exportada de uma criação (o Meu acervo do Construtor, proposta visual de 11/12/2026,
 * prancha P8): a criança baixou a imagem de um desenho do Pinta (PNG, GIF, folha de sprites ou SVG)
 * e a conta guarda QUE baixou, o formato e quando; o arquivo fica no aparelho. Um registro por
 * perfil, ferramenta e criação (baixar de novo troca o formato e a data). É dado da criança: sai na
 * exclusão do perfil e na purga da conta e fica no perfil da escola na junção, como as criações
 * (`learner-removal-coverage.ts`, `members-merge-plan.ts`).
 */
export const creationExports = members.table(
  'creation_exports',
  {
    profileId: uuid('profile_id').notNull(),
    tool: text('tool').$type<ExportacaoFerramenta>().notNull(),
    itemId: varchar('item_id', { length: 128 }).notNull(),
    format: text('format').$type<ExportacaoFormato>().notNull(),
    exportedAt: timestamp('exported_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.profileId, t.tool, t.itemId] }),
    index('creation_exports_recent_idx').on(t.profileId, t.tool, t.exportedAt),
    check('creation_exports_tool_check', sql`${t.tool} in (${sqlList(EXPORTACAO_FERRAMENTAS)})`),
    check('creation_exports_format_check', sql`${t.format} in (${sqlList(EXPORTACAO_FORMATOS)})`),
  ],
)

/**
 * "Trazer arquivo para a criança" (Criações na área do responsável, 16/12/2026): o responsável manda
 * um arquivo do Pinta ou do Molda para a criança sem gravar nas criações dela. O BFF do Família
 * guarda o arquivo no bucket privado, na pasta do perfil
 * (`creations/<perfil>/envios-do-responsavel/<ferramenta>/<id>`), e esta linha registra o envio
 * (`pending`). A criança, ao abrir a ferramenta, recebe os pendentes; o host importa pelo importador
 * da própria ferramenta (gravando como dona) e confirma (`imported`). O responsável pode cancelar
 * (`canceled`). O BFF apaga o arquivo ao confirmar ou cancelar. Até
 * `GUARDIAN_CREATION_DROPS_PENDING_MAX` pendentes por perfil. É dado da criança: sai na exclusão do
 * perfil (o arquivo com a pasta `creations/<perfil>/`) e na purga da conta, e fica no perfil da
 * escola na junção (o arquivo está na pasta dele) — `learner-removal-coverage.ts` e
 * `members-merge-plan.ts`.
 */
export const guardianCreationDrops = members.table(
  'guardian_creation_drops',
  {
    id: uuid('id').primaryKey(),
    profileId: uuid('profile_id').notNull(),
    tool: text('tool').$type<GuardianCreationTool>().notNull(),
    objectKey: text('object_key').notNull(),
    fileName: text('file_name').notNull(),
    sizeBytes: integer('size_bytes').notNull(),
    status: text('status').$type<'pending' | 'imported' | 'canceled'>().notNull(),
    /** O responsável que enviou (a conta da sessão parental). */
    createdBy: uuid('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    importedAt: timestamp('imported_at', { withTimezone: true }),
    canceledAt: timestamp('canceled_at', { withTimezone: true }),
  },
  (t) => [
    index('guardian_creation_drops_pending_idx').on(t.profileId, t.status, t.createdAt),
    check(
      'guardian_creation_drops_tool_check',
      sql`${t.tool} in (${sqlList(GUARDIAN_CREATION_TOOLS)})`,
    ),
    check(
      'guardian_creation_drops_status_check',
      sql`${t.status} in ('pending', 'imported', 'canceled')`,
    ),
    check(
      'guardian_creation_drops_object_check',
      sql`${t.objectKey} = ('creations/' || ${t.profileId}::text || '/envios-do-responsavel/' || ${t.tool} || '/' || ${t.id}::text)`,
    ),
    check(
      'guardian_creation_drops_file_name_check',
      sql`char_length(${t.fileName}) between 1 and ${sql.raw(String(GUARDIAN_CREATION_DROP_FILE_NAME_MAX))}`,
    ),
    check(
      'guardian_creation_drops_size_check',
      sql`${t.sizeBytes} >= 1 and ((${t.tool} = 'pinta' and ${t.sizeBytes} <= ${sql.raw(String(GUARDIAN_CREATION_DROP_MAX_BYTES.pinta))}) or (${t.tool} = 'molda' and ${t.sizeBytes} <= ${sql.raw(String(GUARDIAN_CREATION_DROP_MAX_BYTES.molda))}))`,
    ),
    check(
      'guardian_creation_drops_closed_check',
      sql`(${t.status} = 'imported') = (${t.importedAt} is not null) and (${t.status} = 'canceled') = (${t.canceledAt} is not null)`,
    ),
  ],
)

/**
 * As marcas dos jogos do Estúdio (galeria do Estúdio da Faísca, 18/12/2026). Decisões dela: o
 * "Tirar daqui" da criança ESCONDE o jogo (`removed`, gravada pela criança na própria sessão); o
 * responsável pode "Trazer de volta" por 30 dias (resolve com `restored`) e, depois, o aparelho da
 * criança apaga de vez (`deleted`). O nome novo que o responsável escolhe (`rename`) espera a
 * criança abrir o Estúdio, e o aparelho dela renomeia como dona (`applied`); um nome novo troca o
 * que esperava (`replaced`) e o adulto pode desistir (`canceled`). Uma marca aberta por perfil,
 * jogo e tipo. Só ids e o nome: nunca o projeto. É dado da criança: sai na exclusão do perfil e na
 * purga, e fica no perfil da escola na junção (o jogo continua lá) — `learner-removal-coverage.ts`
 * e `members-merge-plan.ts`.
 */
export const studioGameMarks = members.table(
  'studio_game_marks',
  {
    id: uuid('id').primaryKey(),
    profileId: uuid('profile_id').notNull(),
    /**
     * A ferramenta (19/12/2026): os jogos do Estúdio, os desenhos do Pinta, os modelos do Molda, as
     * ideias do Pensa ou as músicas do Sonora (29/12/2026).
     */
    tool: text('tool').$type<StudioGameMarkTool>().notNull().default('studio'),
    itemId: text('item_id').notNull(),
    kind: text('kind').$type<StudioGameMarkKind>().notNull(),
    /** No `removed`, o nome do jogo quando saiu; no `rename`, o nome novo. */
    name: text('name').notNull(),
    /** Quem marcou: o perfil da criança (`removed`) ou a conta do responsável (`rename`). */
    createdBy: uuid('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    renameClaimedUntil: timestamp('rename_claimed_until', { withTimezone: true }),
    resolution: text('resolution').$type<StudioGameMarkResolution>(),
  },
  (t) => [
    uniqueIndex('studio_game_marks_open_tool_uq')
      .on(t.profileId, t.tool, t.itemId, t.kind)
      .where(sql`${t.resolvedAt} is null`),
    index('studio_game_marks_profile_idx').on(t.profileId, t.kind, t.resolvedAt),
    check('studio_game_marks_kind_check', sql`${t.kind} in (${sqlList(STUDIO_GAME_MARK_KINDS)})`),
    check('studio_game_marks_tool_check', sql`${t.tool} in (${sqlList(STUDIO_GAME_MARK_TOOLS)})`),
    check('studio_game_marks_item_check', sql`${t.itemId} ~ '^[A-Za-z0-9_-]{1,64}$'`),
    check(
      'studio_game_marks_name_check',
      sql`char_length(${t.name}) between 1 and 200 and (${t.kind} <> 'rename' or char_length(${t.name}) <= ${sql.raw(String(STUDIO_GAME_MARK_NAME_MAX))})`,
    ),
    check(
      'studio_game_marks_resolution_check',
      sql`(${t.resolvedAt} is null) = (${t.resolution} is null) and (${t.resolution} is null or (${t.resolution} in (${sqlList(STUDIO_GAME_MARK_RESOLUTIONS)}) and (${t.kind} = 'removed') = (${t.resolution} in ('restored', 'deleted'))))`,
    ),
  ],
)

/**
 * A nota do responsável no item c da 2ª fase da OBMEP do Inventor (18/12/2026): o item explicado
 * (escrevendo, desenhando ou falando) não se corrige sozinho; o responsável lê a resposta no
 * relatório do Família e marca 10, 6, 2 ou 0. Uma nota por passo da tentativa, que dá para trocar
 * (vale a última; `graded_by` é a conta do responsável que marcou, guardada só como autoria). A
 * linha anda com a tentativa: sai na exclusão do perfil e na purga da conta, e vai com a tentativa
 * na junção de perfis — `learner-removal-coverage.ts` e `members-merge-plan.ts`. O relatório do
 * responsável lê a nota (`DrizzleActivityLearningRepository.assessmentReports`).
 */
export const activityAssessmentGrades = members.table(
  'activity_assessment_grades',
  {
    attemptId: uuid('attempt_id')
      .notNull()
      .references(() => activityAttempts.id, { onDelete: 'cascade' }),
    stepId: uuid('step_id').notNull(),
    /** A criança (dona da tentativa). */
    profileId: uuid('profile_id').notNull(),
    points: smallint('points').notNull(),
    /** O responsável que marcou (a conta da sessão parental). */
    gradedBy: uuid('graded_by').notNull(),
    gradedAt: timestamp('graded_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({
      name: 'activity_assessment_grades_pk',
      columns: [t.attemptId, t.stepId],
    }),
    index('activity_assessment_grades_profile_idx').on(t.profileId),
    check('activity_assessment_grades_points_check', sql`${t.points} in (0, 2, 6, 10)`),
  ],
)

/**
 * O plano da prova do Arquiteto (Simulado do Arquiteto, 18/12/2026): a estratégia (na ordem ou em
 * duas voltas), a meta por trecho e se a criança escolheu mostrar o processo da prova (como
 * conferiu, o que riscou, o que deixou para verificar) ao responsável. Um por tentativa; a criança
 * muda a estratégia e a meta com a prova aberta, e o "mostrar" também depois de entregar. Sem a
 * linha, o processo fica guardado (privado por padrão).
 */
export const activityAssessmentPlans = members.table(
  'activity_assessment_plans',
  {
    attemptId: uuid('attempt_id')
      .primaryKey()
      .references(() => activityAttempts.id, { onDelete: 'cascade' }),
    /** A criança (dona da tentativa). */
    profileId: uuid('profile_id').notNull(),
    strategy: text('strategy').notNull(),
    goalMinutes: smallint('goal_minutes').notNull(),
    shareProcess: boolean('share_process').notNull().default(false),
    /** Visionário (0341): o que o adulto vê (`done`, `scores`, `process`); null = não escolheu. */
    shareLevel: text('share_level'),
    /** Visionário (0341): o plano do dia, 1 ou 2 trechos; null = a prova toda. */
    todaySections: smallint('today_sections'),
    /** Realizador (0344), prova olímpica: a calculadora (`on`, `off`); null = ligada. */
    calculator: text('calculator'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('activity_assessment_plans_profile_idx').on(t.profileId),
    check(
      'activity_assessment_plans_calculator_check',
      sql`${t.calculator} is null or ${t.calculator} in ('on', 'off')`,
    ),
    check(
      'activity_assessment_plans_share_level_check',
      sql`${t.shareLevel} is null or ${t.shareLevel} in ('done', 'scores', 'process')`,
    ),
    check(
      'activity_assessment_plans_today_check',
      sql`${t.todaySections} is null or ${t.todaySections} in (1, 2)`,
    ),
    check(
      'activity_assessment_plans_strategy_check',
      sql`${t.strategy} in ('order', 'two_passes')`,
    ),
    // 0 = sem meta (Realizador, 0344): o serviço só aceita nas provas do Realizador. 20 e 25 são da
    // prova de Educação financeira (0351).
    check(
      'activity_assessment_plans_goal_check',
      sql`${t.goalMinutes} in (0, 20, 25, 30, 33, 38, 40, 45, 60, 75)`,
    ),
  ],
)

/**
 * O link do resumo do Realizador (Simulado do Realizador, 19/12/2026, migration 0344): a pessoa
 * gera para quem acompanha (a escola, a turma da EJA, um mentor) com o nível (`scores`: os acertos
 * e o que treinar; `process`: também como conferiu, a calculadora e a consulta). Vale 30 dias e
 * pode ser desfeito antes. Guarda só o SHA-256 do token (o token aparece uma vez, ao criar).
 */
export const activityAssessmentShareLinks = members.table(
  'activity_assessment_share_links',
  {
    id: uuid('id').primaryKey(),
    attemptId: uuid('attempt_id')
      .notNull()
      .references(() => activityAttempts.id, { onDelete: 'cascade' }),
    /** A pessoa (dona da tentativa). */
    profileId: uuid('profile_id').notNull(),
    tokenHash: varchar('token_hash', { length: 64 }).notNull(),
    level: text('level').notNull(),
    /** O primeiro nome que a pessoa usa no app, guardado ao gerar o link (o members não guarda
     * nomes): o que quem acompanha lê. Null sem o nome. */
    firstName: varchar('first_name', { length: 40 }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
  },
  (t) => [
    uniqueIndex('activity_assessment_share_links_token_key').on(t.tokenHash),
    index('activity_assessment_share_links_attempt_idx').on(t.attemptId),
    index('activity_assessment_share_links_profile_idx').on(t.profileId),
    check('activity_assessment_share_links_level_check', sql`${t.level} in ('scores', 'process')`),
    check('activity_assessment_share_links_hash_check', sql`${t.tokenHash} ~ '^[0-9a-f]{64}$'`),
    check('activity_assessment_share_links_expiry_check', sql`${t.expiresAt} > ${t.createdAt}`),
  ],
)

/**
 * A sondagem do Realizador (0344): o objetivo, o percurso sugerido e o escolhido. Nunca as
 * respostas (a sondagem não é nota e não vai para ninguém). Um por perfil.
 */
export const realizadorPlacements = members.table(
  'realizador_placements',
  {
    profileId: uuid('profile_id').primaryKey(),
    objective: text('objective'),
    suggested: text('suggested'),
    chosen: text('chosen').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check(
      'realizador_placements_objective_check',
      sql`${t.objective} is null or ${t.objective} in ('base', 'dia', 'prova', 'interesse')`,
    ),
    check(
      'realizador_placements_suggested_check',
      sql`${t.suggested} is null or ${t.suggested} in ('base', 'intermediaria', 'olimpica')`,
    ),
    check(
      'realizador_placements_chosen_check',
      sql`${t.chosen} in ('base', 'intermediaria', 'olimpica')`,
    ),
  ],
)

export { creationProfileOrigins } from './creation-profile-origin.schema'
export { showcasePublicationReceipts } from './showcase-publication-delivery.schema'

/** Um convite por família. A licença efetiva e suas alocações vivem no ledger de acesso. */
export const familyTrials = members.table('family_trials', {
  familyId: uuid('family_id').primaryKey(),
  shownAt: timestamp('shown_at', { withTimezone: true }).notNull(),
  startedAt: timestamp('started_at', { withTimezone: true }),
  endsAt: timestamp('ends_at', { withTimezone: true }),
})

// Limites por conta e por família. Não armazenar a aula, o tema ou dados dos alunos.
export const familyTrialContacts = members.table('family_trial_contacts', {
  subject: text('subject').primaryKey(),
  invitedAt: timestamp('invited_at', { withTimezone: true }),
  remindedAt: timestamp('reminded_at', { withTimezone: true }),
  silenceUntil: timestamp('silence_until', { withTimezone: true }),
  muted: boolean('muted').notNull().default(false),
  activatedAt: timestamp('activated_at', { withTimezone: true }),
})
