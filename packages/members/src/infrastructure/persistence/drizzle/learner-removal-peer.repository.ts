import {
  type LearnerRemovalPeerReceipt,
  type LearnerRemovalPeerRequest,
  LearnerRemovalPeerRequestSchema,
  learnerRemovalPeerReceiptHash,
} from '@sistemazero/core/account-removal/learner'
import * as Pensa from '@sistemazero/core/pensa'
import { sha256Hex } from '@sistemazero/core/security'
import { and, asc, eq, inArray, type SQL, sql } from 'drizzle-orm'
import type { AnyPgColumn, PgTable } from 'drizzle-orm/pg-core'
import {
  LearnerRemovalCreationsPendingError,
  LearnerRemovalPeerConflictError,
  LearnerRemovalPurposeUnavailableError,
} from '../../../domain/account-removal/learner-removal-errors'
import { DrizzleActivityAttemptObjectsRepository } from './activity-attempt-objects.repository'
import { canonicalLearnerProfiles } from './canonical-learner-profile.schema'
import { eraseCanonicalSubjectCreationsOn } from './creation-subject-erasure'
import { learnerProfileErasureFences } from './creation-subject-erasure.schema'
import type { Database } from './db'
import { MEMBERS_LEARNER_COVERAGE } from './learner-removal-coverage'
import {
  learnerRemovalPeerProgress,
  learnerRemovalPeerReceipts,
} from './learner-removal-peer.schema'
import { purgeLiveLearner } from './live-purge'
import { DrizzlePensaProjectRepository } from './pensa-project.repository'
import { lockPensaAccount, releasePensaReservation } from './pensa-reservations'
import { withPrivateLearningStorage } from './private-learning-storage'
import {
  activityAssessmentGrades,
  activityAssessmentPlans,
  activityAttemptOperations,
  activityAttempts,
  activitySuggestions,
  attemptProjectRevisions,
  avatarConfigs,
  avatarInventory,
  certificatesIssued,
  coinEvents,
  creatorJourneyCourseGrants,
  gamificationProfiles,
  journeyExecutions,
  leagueMembership,
  learningAttempts,
  learningCourseRatings,
  learningPreferences,
  learningSavedCourses,
  lessonBlockProgress,
  lessonCompletions,
  lessonEvidence,
  lessonNavigation,
  lessonProgress,
  lessonSectionProgress,
  masteryAwards,
  masterySubmissions,
  missionClaims,
  moradaHouses,
  participationEvidence,
  pensaBoards,
  pensaProjectMembers,
  pensaProjects,
  quizAttempts,
  roomInventory,
  roomState,
  sharedLearningParticipants,
  sharedLearningSessions,
  studioBlockGrants,
  studioSubmissions,
  userBadges,
  xpEvents,
} from './schema'

type Tx = Parameters<Parameters<Database['transaction']>[0]>[0]
type Budget = () => Promise<void>
/** A versão da regra do que este par apaga. Mudou a lista, muda a versão. */
export const MEMBERS_LEARNER_POLICY = 'members-learner-v17'

type Step = { key: string; table: PgTable; where: (profileId: string) => SQL | undefined }
const kids = (user: AnyPgColumn, audience: AnyPgColumn) => (p: string) =>
  and(eq(user, p), eq(audience, 'kids'))
const lessonFact = (kind: AnyPgColumn, user: AnyPgColumn) => (p: string) =>
  and(eq(kind, 'learner_profile'), eq(user, p))
const subject = (kind: AnyPgColumn, id: AnyPgColumn) => (p: string) =>
  and(eq(kind, 'learner_profile'), eq(id, p))

/** Os fatos da criança, na ordem das FKs (submissões de maestria levam revisões em cascata). */
const DELETE_STEPS: Step[] = [
  ...(
    [
      ['lesson_navigation', lessonNavigation],
      ['lesson_section_progress', lessonSectionProgress],
      ['lesson_block_progress', lessonBlockProgress],
      ['learning_attempts', learningAttempts],
      ['lesson_evidence', lessonEvidence],
      ['lesson_completions', lessonCompletions],
      ['lesson_progress', lessonProgress],
      ['quiz_attempts', quizAttempts],
      ['studio_submissions', studioSubmissions],
    ] as const
  ).map(([key, table]) => ({
    key,
    table: table as PgTable,
    where: lessonFact(table.subjectKind, table.userId),
  })),
  {
    key: 'pensa_boards',
    table: pensaBoards,
    where: subject(pensaBoards.subjectKind, pensaBoards.subjectId),
  },
  {
    key: 'learning_preferences',
    table: learningPreferences,
    where: subject(learningPreferences.subjectKind, learningPreferences.subjectId),
  },
  {
    key: 'learning_course_ratings',
    table: learningCourseRatings,
    where: subject(learningCourseRatings.subjectKind, learningCourseRatings.subjectId),
  },
  {
    key: 'learning_saved_courses',
    table: learningSavedCourses,
    where: subject(learningSavedCourses.subjectKind, learningSavedCourses.subjectId),
  },
  {
    key: 'certificates_issued',
    table: certificatesIssued,
    where: (p) =>
      and(eq(certificatesIssued.userId, p), eq(certificatesIssued.subjectKind, 'learner_profile')),
  },
  ...(
    [
      ['mastery_awards', masteryAwards],
      ['mastery_submissions', masterySubmissions],
      ['creator_journey_course_grants', creatorJourneyCourseGrants],
      ['xp_events', xpEvents],
      ['coin_events', coinEvents],
      ['user_badges', userBadges],
      ['mission_claims', missionClaims],
      ['league_membership', leagueMembership],
      ['studio_block_grants', studioBlockGrants],
      ['avatar_inventory', avatarInventory],
      ['avatar_configs', avatarConfigs],
      ['room_inventory', roomInventory],
      ['room_state', roomState],
      ['morada_houses', moradaHouses],
      ['gamification_profiles', gamificationProfiles],
    ] as const
  ).map(([key, table]) => ({
    key,
    table: table as PgTable,
    where: kids(table.userId, table.audience),
  })),
  {
    key: 'journey_executions',
    table: journeyExecutions,
    where: (p) => eq(journeyExecutions.profileId, p),
  },
  {
    key: 'activity_suggestions',
    table: activitySuggestions,
    where: (p) => eq(activitySuggestions.profileId, p),
  },
]

const T = (table: string) => sql`${sql.identifier('members')}.${sql.identifier(table)}`
const byUser = (p: string) => sql`user_id=${p}::uuid`
const byProfile = (p: string) => sql`profile_id=${p}::uuid`
const bySubject = (p: string) => sql`subject_kind='learner_profile' and subject_id=${p}::uuid`
const byLessonFact = (p: string) => sql`subject_kind='learner_profile' and user_id=${p}::uuid`

/**
 * O resto do que é da criança (revisão do lote 3): perfil, controles, tempo de uso, recados,
 * conversas, ajuda, jornada kids e IA. Em SQL direto, na ordem das FKs (os eventos e as rotas da
 * ajuda apontam para o pedido com RESTRICT). As mensagens dos recados e das conversas caem em
 * cascata. A lista completa por tabela está em `learner-removal-coverage.ts`.
 */
const MORE_DELETE_STEPS: { key: string; where: (p: string) => SQL }[] = [
  { key: 'course_ratings', where: byLessonFact },
  { key: 'studio_lesson_bindings', where: byLessonFact },
  { key: 'lesson_material_downloads', where: byLessonFact },
  { key: 'learning_lesson_subjects', where: bySubject },
  { key: 'profile_preferences', where: byUser },
  { key: 'parent_controls', where: byUser },
  { key: 'usage_time_days', where: byUser },
  { key: 'usage_time_clocks', where: byUser },
  { key: 'entitlements', where: byUser },
  { key: 'teacher_broadcast_recipients', where: byProfile },
  { key: 'system_team_broadcast_recipients', where: byProfile },
  { key: 'pedagogical_creation_events', where: bySubject },
  { key: 'learning_conversations', where: bySubject },
  { key: 'zappy_conversations', where: byUser },
  { key: 'kids_journey_earned', where: byUser },
  { key: 'kids_journey_preparation_owners', where: byUser },
  { key: 'learner_band_snapshots', where: byProfile },
  { key: 'learner_retained_capabilities', where: byProfile },
  { key: 'learner_legacy_journey_capabilities', where: byProfile },
  { key: 'studio_ai_runs', where: byUser },
  {
    key: 'help_route_events',
    where: (p) =>
      sql`request_id in (select id from ${T('help_requests')} where profile_id=${p}::uuid) or conversation_id in (select conversation_id from ${T('help_routes')} where subject_kind='profile' and subject_id=${p}::uuid)`,
  },
  { key: 'help_routes', where: (p) => sql`subject_kind='profile' and subject_id=${p}::uuid` },
  { key: 'help_requests', where: byProfile },
  // O que a criança escreveu ou falou na aula (11/12/2026; a regra passou a `members-learner-v6`).
  { key: 'lesson_learner_notes', where: byProfile },
  // Os pedidos do Mural do Explorador para um adulto (11/12/2026; a regra passou a `members-learner-v7`).
  { key: 'mural_requests', where: byProfile },
  // As imagens que a criança baixou das criações (11/12/2026; a regra passou a `members-learner-v8`).
  { key: 'creation_exports', where: byProfile },
  // O desenho como resposta na aula (11/12/2026; a regra passou a `members-learner-v9`). O arquivo
  // fica em `creations/<perfil>/aula-desenhos/`, retirado com a pasta como o áudio abaixo.
  { key: 'lesson_learner_drawings', where: byProfile },
  // O último resultado dos casos de teste de cada projeto (11/12/2026; a regra passou a `members-learner-v11`).
  { key: 'studio_student_test_runs', where: bySubject },
  // O diário de testes do Inventor (11/12/2026; a regra passou a `members-learner-v12`).
  { key: 'lesson_learner_investigations', where: byProfile },
  // Os arquivos que o responsável mandou para a criança (16/12/2026; a regra passou a
  // `members-learner-v13`). O arquivo fica em `creations/<perfil>/envios-do-responsavel/`,
  // retirado com a pasta como o áudio abaixo.
  { key: 'guardian_creation_drops', where: byProfile },
  // O áudio fica em `creations/<perfil>/voice/`, que o apagamento das criações agenda (pasta
  // inteira); na pasta estreita, a operação vai à revisão (`shared_creation_folder`).
  { key: 'private_narrations', where: byProfile },
]

/**
 * Lote M: o livro da junção do perfil da escola guarda as linhas inteiras dos dois perfis
 * (`to_jsonb`). Sai com qualquer um deles: primeiro `profile_merge_rows`, depois `profile_merge_runs`
 * (FK restrita). Sem o livro, a volta daquela junção não desfaz mais nada; segurar a exclusão com uma
 * junção ainda viva é do Auth, antes de chamar este par. ⚠️ Uma chave só no recibo, e só quando
 * houve junção: o `deleted` do contrato aceita no máximo 100 chaves, e o par já usa quase todas.
 */
async function eraseProfileMergeLedgerOn(tx: Tx, profileId: string, budget: Budget) {
  const merged = sql`source_profile_id=${profileId}::uuid or target_profile_id=${profileId}::uuid`
  await budget()
  const lines = await count(
    tx,
    sql`delete from ${T('profile_merge_rows')} where run_id in (select run_id from ${T('profile_merge_runs')} where ${merged}) returning 1`,
  )
  await budget()
  const runs = await count(
    tx,
    sql`delete from ${T('profile_merge_runs')} where ${merged} returning 1`,
  )
  return lines + runs
}

const ACTIVE_PENSA = sql`('queued','running','waiting','failed')`

/**
 * As contas do Pensa da criança, travadas (`ai-usage`) antes do perfil: as que pagam operações
 * abertas, as donas dos projetos dela e as responsáveis por ela nos projetos em que entrou. A cópia
 * e a restauração (`pensa-checkpoints` `protect`) travam `ai-usage` da conta do ator, depois a linha
 * do projeto e por fim `creation-quota` da criança; a etapa do Pensa daqui toma `creation-quota` e
 * depois as linhas dos projetos. Sem a conta do ator travada antes, as duas esperariam uma pela
 * outra (40P01) mesmo sem nenhuma operação aberta.
 */
async function pensaAccounts(tx: Tx, profileId: string) {
  const rows = await tx.execute<{ account_id: string }>(
    sql`select account_id from ${T('pensa_operations')} where status in ${ACTIVE_PENSA} and (profile_id=${profileId}::uuid or project_id in (select id from ${T('pensa_projects')} where user_id=${profileId}::uuid))
      union select account_id from ${T('pensa_projects')} where user_id=${profileId}::uuid
      union select account_id from ${T('pensa_project_members')} where profile_id=${profileId}::uuid`,
  )
  return rows.map((row) => row.account_id).sort()
}

/**
 * O Pensa antigo da criança, pelo caminho da limpeza da conta (`user-data-purge`): os projetos
 * dela saem com `deleteData` (devolve o uso, agenda a retirada dos arquivos, esvazia os eventos);
 * nos projetos de outros, ela sai da equipe e das missões e as mensagens e os pontos salvos dela
 * somem; as operações abertas dela são canceladas com a reserva devolvida. As contas pagadoras já
 * estão travadas (`members-account` e `ai-usage`).
 */
async function erasePensaOn(tx: Tx, db: Database, profileId: string, now: Date, beforeSql: Budget) {
  const deleted: Record<string, number> = {}
  const store = new DrizzlePensaProjectRepository(db, () => now)
  await beforeSql()
  const owned = await tx
    .select()
    .from(pensaProjects)
    .where(and(eq(pensaProjects.userId, profileId), eq(pensaProjects.audience, 'kids')))
    .orderBy(asc(pensaProjects.id))
    .for('update')
  for (const project of owned) {
    const actor = { profileId: project.userId, accountId: project.accountId, privileged: false }
    await beforeSql()
    const state = await store.load(tx, actor, project.id)
    await beforeSql()
    await store.deleteData(tx, actor, state, now)
    deleted.pensa_projects = (deleted.pensa_projects ?? 0) + 1
  }
  await beforeSql()
  const joined = await tx
    .selectDistinct({ projectId: pensaProjectMembers.projectId })
    .from(pensaProjectMembers)
    .where(eq(pensaProjectMembers.profileId, profileId))
  for (const { projectId } of joined.sort((a, b) => a.projectId.localeCompare(b.projectId))) {
    await beforeSql()
    const [project] = await tx
      .select()
      .from(pensaProjects)
      .where(eq(pensaProjects.id, projectId))
      .for('update')
    if (!project) continue
    await beforeSql()
    const state = await store.load(
      tx,
      { profileId: project.userId, accountId: project.accountId, privileged: false },
      projectId,
    )
    const affected = Pensa.pensaAssetDependentsForProfiles(state.revision, state.progress, [
      profileId,
    ])
    for (const progress of Pensa.invalidatePensaProgress(state.progress, [...affected]))
      if (affected.has(progress.missionId) || progress.assigneeProfileId === profileId) {
        await beforeSql()
        await store.saveProgress(
          tx,
          projectId,
          {
            ...progress,
            assigneeProfileId:
              progress.assigneeProfileId === profileId ? null : progress.assigneeProfileId,
            progressRevision: affected.has(progress.missionId)
              ? progress.progressRevision
              : progress.progressRevision + 1,
          },
          now,
        )
        deleted.pensa_mission_progress = (deleted.pensa_mission_progress ?? 0) + 1
      }
    for (const table of [
      'pensa_project_messages',
      'pensa_checkpoints',
      'pensa_project_roles',
      'pensa_project_members',
    ]) {
      await beforeSql()
      deleted[table] =
        (deleted[table] ?? 0) +
        (await count(
          tx,
          sql`delete from ${T(table)} where project_id=${projectId}::uuid and profile_id=${profileId}::uuid returning 1`,
        ))
    }
    await beforeSql()
    await tx
      .update(pensaProjects)
      .set({
        teamRevision: project.teamRevision + 1,
        executionRevision: project.executionRevision + 1,
        updatedAt: now,
      })
      .where(eq(pensaProjects.id, projectId))
  }
  await beforeSql()
  const open = await tx.execute<{ id: string }>(
    sql`select id from ${T('pensa_operations')} where profile_id=${profileId}::uuid and status in ${ACTIVE_PENSA} order by id`,
  )
  for (const operation of open) {
    await beforeSql()
    await releasePensaReservation(tx, operation.id, now)
    await tx.execute(
      sql`update ${T('pensa_operations')} set status='cancelled', lease_id=null, lease_until=null, updated_at=${now.toISOString()}::timestamptz where id=${operation.id}::uuid`,
    )
    deleted.pensa_operations_cancelled = (deleted.pensa_operations_cancelled ?? 0) + 1
  }
  await beforeSql()
  await tx.execute(
    sql`update ${T('pensa_execution_events')} set data='{}'::jsonb where profile_id=${profileId}::uuid`,
  )
  return deleted
}

/** O que fica e vai à revisão, contado pela coluna da classificação. */
async function countRetained(tx: Tx, profileId: string, beforeSql: Budget) {
  const retained: Record<string, number> = {}
  for (const [table, rule] of Object.entries(MEMBERS_LEARNER_COVERAGE)) {
    if (rule.action !== 'retained') continue
    const where =
      rule.by !== 'subject'
        ? sql`${sql.identifier(rule.by)}=${profileId}::uuid`
        : table === 'learning_creations'
          ? sql`${bySubject(profileId)} and deleted_at is null`
          : bySubject(profileId)
    await beforeSql()
    const [row] = await tx.execute<{ count: number }>(
      sql`select count(*)::int as count from ${T(table)} where ${where}`,
    )
    if (row?.count) retained[table] = row.count
  }
  return retained
}

async function count(tx: Tx, query: SQL) {
  const [row] = await tx.execute<{ count: number }>(
    sql`with changed as(${query}) select count(*)::int as count from changed`,
  )
  return row?.count ?? 0
}

/**
 * As tentativas do player (P1-11) da criança: as próprias e a participação nas duplas. Os arquivos
 * vão para a fila de retirada (`retireOwner`, F2a); a sessão da dupla só sai quando ninguém mais
 * participa (o colega continua com o projeto da dupla).
 */
async function eraseLearnerAttemptsOn(
  tx: Tx,
  profileId: string,
  beforeSql: Budget,
  objects: DrizzleActivityAttemptObjectsRepository,
) {
  const deleted: Record<string, number> = {},
    queued: Record<string, number> = {}
  await beforeSql()
  const participations = await tx
    .select({ sessionId: sharedLearningParticipants.sessionId })
    .from(sharedLearningParticipants)
    .where(eq(sharedLearningParticipants.profileId, profileId))
  const sessionIds = [...new Set(participations.map((row) => row.sessionId))].sort()
  if (sessionIds.length) {
    await beforeSql()
    await tx
      .select({ id: sharedLearningSessions.id })
      .from(sharedLearningSessions)
      .where(inArray(sharedLearningSessions.id, sessionIds))
      .orderBy(asc(sharedLearningSessions.id))
      .for('update')
  }
  await beforeSql()
  const attempts = await tx
    .select({ id: activityAttempts.id })
    .from(activityAttempts)
    .where(eq(activityAttempts.profileId, profileId))
    .orderBy(asc(activityAttempts.id))
    .for('update')
  // A autorização do link e a sondagem pertencem ao perfil de origem, mesmo após junção.
  // Limpar antes das tentativas para contar os links que a cascata também removeria.
  for (const table of ['activity_assessment_share_links', 'realizador_placements'] as const) {
    await beforeSql()
    const removed = await count(
      tx,
      sql`delete from ${T(table)} where ${byProfile(profileId)} returning 1`,
    )
    if (removed) deleted[table] = removed
  }
  const attemptIds = attempts.map((row) => row.id)
  let objectsQueued = 0,
    legacyQueued = 0
  for (const id of attemptIds) {
    objectsQueued += await objects.retireOwner(tx, { kind: 'attempt', id }, beforeSql)
    // F2c: os arquivos de antes da licença (endereço v1), antes de as revisões saírem.
    legacyQueued += await objects.retireLegacyRevisions(tx, { kind: 'attempt', id }, beforeSql)
  }
  if (attemptIds.length) {
    // A nota do responsável no item c (18/12/2026; a regra passou a `members-learner-v14`). A FK
    // em cascata também a levaria com a tentativa; aqui ela sai contada.
    await beforeSql()
    deleted.activity_assessment_grades = await count(
      tx,
      sql`delete from ${activityAssessmentGrades} where ${inArray(activityAssessmentGrades.attemptId, attemptIds)} returning 1`,
    )
    // O plano da prova do Arquiteto (18/12/2026, regra `members-learner-v15`): a estratégia, a meta
    // e a escolha de mostrar o processo. ⚠️ Chave no recibo só quando havia plano: o `deleted` do
    // contrato aceita no máximo 100 chaves e o par já chega perto (ver o livro da junção).
    await beforeSql()
    const plans = await count(
      tx,
      sql`delete from ${activityAssessmentPlans} where ${inArray(activityAssessmentPlans.attemptId, attemptIds)} returning 1`,
    )
    if (plans) deleted.activity_assessment_plans = plans
    await beforeSql()
    deleted.participation_evidence = await count(
      tx,
      sql`delete from ${participationEvidence} where ${inArray(participationEvidence.attemptId, attemptIds)} returning 1`,
    )
    await beforeSql()
    deleted.attempt_project_revisions = await count(
      tx,
      sql`delete from ${attemptProjectRevisions} where ${inArray(attemptProjectRevisions.attemptId, attemptIds)} returning 1`,
    )
  }
  await beforeSql()
  deleted.shared_learning_participants = await count(
    tx,
    sql`delete from ${sharedLearningParticipants} where ${eq(sharedLearningParticipants.profileId, profileId)} returning 1`,
  )
  // A dupla sem mais ninguém: o projeto dela sai, e os arquivos vão para a fila.
  const orphans: string[] = []
  for (const sessionId of sessionIds) {
    await beforeSql()
    const [other] = await tx
      .select({ id: sharedLearningParticipants.sessionId })
      .from(sharedLearningParticipants)
      .where(eq(sharedLearningParticipants.sessionId, sessionId))
      .limit(1)
    if (!other) orphans.push(sessionId)
  }
  for (const sessionId of orphans) {
    objectsQueued += await objects.retireOwner(tx, { kind: 'shared', id: sessionId }, beforeSql)
    legacyQueued += await objects.retireLegacyRevisions(
      tx,
      { kind: 'shared', id: sessionId },
      beforeSql,
    )
  }
  if (orphans.length) {
    await beforeSql()
    deleted.shared_project_revisions = await count(
      tx,
      sql`delete from ${attemptProjectRevisions} where ${inArray(attemptProjectRevisions.sharedSessionId, orphans)} returning 1`,
    )
  }
  if (attemptIds.length) {
    // Sucessoras antes das antecessoras (a FK para a tentativa anterior é restrict).
    await beforeSql()
    await tx
      .update(activityAttempts)
      .set({ predecessorAttemptId: null })
      .where(inArray(activityAttempts.id, attemptIds))
    await beforeSql()
    deleted.activity_attempts = await count(
      tx,
      sql`delete from ${activityAttempts} where ${inArray(activityAttempts.id, attemptIds)} returning 1`,
    )
  }
  if (orphans.length) {
    await beforeSql()
    deleted.shared_learning_sessions = await count(
      tx,
      sql`delete from ${sharedLearningSessions} where ${inArray(sharedLearningSessions.id, orphans)} returning 1`,
    )
  }
  // O colega fica; quem estava na vez deixa de ser esta criança.
  if (sessionIds.length) {
    await beforeSql()
    await tx
      .update(sharedLearningSessions)
      .set({ operatorProfileId: null })
      .where(
        and(
          inArray(sharedLearningSessions.id, sessionIds),
          eq(sharedLearningSessions.operatorProfileId, profileId),
        ),
      )
  }
  await beforeSql()
  deleted.activity_attempt_operations = await count(
    tx,
    sql`delete from ${activityAttemptOperations} where ${eq(activityAttemptOperations.actorId, profileId)} returning 1`,
  )
  queued.activity_attempt_objects = objectsQueued
  queued.activity_attempt_legacy_objects = legacyQueued
  return { deleted, queued }
}

/** As contagens que ficam no andamento entre uma etapa e outra. */
type Tally = {
  deleted: Record<string, number>
  queued: Record<string, number>
  retained: Record<string, number>
}
type StageContext = Readonly<{
  tx: Tx
  db: Database
  profileId: string
  operationId: string
  canonical: typeof canonicalLearnerProfiles.$inferSelect | undefined
  requestedBy: string
  now: Date
  budget: Budget
  objects: DrizzleActivityAttemptObjectsRepository
}>

/**
 * As etapas do par, na ordem das FKs. Cada uma roda na sua transação, com as travas tomadas de
 * novo, e devolve só o que apagou: o andamento soma. A primeira fecha a cerca junto com as
 * criações (a pendência das criações desfaz as duas, como antes); as seguintes já encontram a
 * cerca confirmada. A última conta o que fica retido.
 */
const STAGES: readonly ((context: StageContext) => Promise<Partial<Tally>>)[] = [
  async ({ tx, profileId, operationId, canonical, requestedBy, now, budget }) => {
    // A cerca: nenhum escritor grava mais para esta criança. Com linha canônica, `deleted_at`; sem
    // ela (só legado: a 0273 não aceita a linha sem criador nem origem da escola), a cerca própria
    // do apagamento, sob as travas do perfil e da quota já tomadas.
    if (canonical) {
      if (!canonical.deletedAt) {
        await budget()
        await tx
          .update(canonicalLearnerProfiles)
          .set({ deletedAt: now })
          .where(eq(canonicalLearnerProfiles.profileId, profileId))
      }
    } else {
      await budget()
      await tx
        .insert(learnerProfileErasureFences)
        .values({ profileId, operationId, fencedAt: now })
        .onConflictDoNothing()
    }
    // As criações (Estúdio, Pinta, Molda, entregas da aula, cópias da galeria), nos dois
    // armazenamentos, com a retirada das pastas no R2 agendada. O V1 sai em qualquer modo da fonte
    // (lote V2 da virada); só a cópia da galeria sem pasta conhecida fica pendente e desfaz a etapa
    // (sem cerca): o Auth tenta de novo, sem recibo.
    const creations = await eraseCanonicalSubjectCreationsOn(
      tx,
      {
        kind: 'learner_profile',
        profileId,
        creatorAccountSnapshotId: canonical?.creatorAccountSnapshotId ?? null,
      },
      budget,
      { now, accountIds: [requestedBy] },
    )
    if (creations.pending.length) throw new LearnerRemovalCreationsPendingError()
    const deleted: Record<string, number> = {}
    for (const [table, value] of Object.entries(creations.deleted)) deleted[table] = value ?? 0
    return {
      deleted,
      queued: { creation_prefixes: creations.scheduled.prefixes.length },
      // A pasta `creations/<perfil>/` também é de um adulto: só as pastas das ferramentas Kids
      // saem, e a voz e o resto da pasta ficam para a equipe conferir.
      retained:
        creations.scheduled.legacySweep === 'kids_tools_only' ? { shared_creation_folder: 1 } : {},
    }
  },
  ({ tx, profileId, budget, objects }) => eraseLearnerAttemptsOn(tx, profileId, budget, objects),
  async ({ tx, profileId, budget }) => {
    const deleted: Record<string, number> = {}
    for (const step of DELETE_STEPS) {
      await budget()
      deleted[step.key] = await count(
        tx,
        sql`delete from ${step.table} where ${step.where(profileId)} returning 1`,
      )
    }
    return { deleted }
  },
  async ({ tx, profileId, budget }) => {
    // As oficinas ao vivo: vaga, projetos da sala, presença, progresso e falas dela no encontro.
    await budget()
    const { live_home_copies_queued: homeCopies = 0, ...live } = await purgeLiveLearner(
      tx,
      profileId,
    )
    return { deleted: live, queued: { live_home_copies: homeCopies } }
  },
  async ({ tx, db, profileId, now, budget }) => ({
    deleted: await erasePensaOn(tx, db, profileId, now, budget),
  }),
  async ({ tx, profileId, budget }) => {
    const deleted: Record<string, number> = {}
    for (const step of MORE_DELETE_STEPS) {
      await budget()
      deleted[step.key] = await count(
        tx,
        sql`delete from ${T(step.key)} where ${step.where(profileId)} returning 1`,
      )
    }
    const ledger = await eraseProfileMergeLedgerOn(tx, profileId, budget)
    if (ledger) deleted.profile_merge_ledger = ledger
    // As marcas dos jogos do Estúdio (tirado e nome novo, 18/12/2026; a regra passou a
    // `members-learner-v16`). ⚠️ A chave só entra no recibo quando havia marca: o `deleted` aceita
    // 100 chaves.
    await budget()
    const marks = await count(
      tx,
      sql`delete from ${T('studio_game_marks')} where ${byProfile(profileId)} returning 1`,
    )
    if (marks) deleted.studio_game_marks = marks
    return { deleted }
  },
  async ({ tx, profileId, budget }) => {
    const retained = await countRetained(tx, profileId, budget)
    const deleted: Record<string, number> = {}
    // Os recados antigos (`teacher_threads`, mensagens em cascata) têm gatilho: fora do modo
    // `legacy` da fonte de conversas, só o caminho qualificado da exclusão adulta apaga. Aqui eles
    // ficam retidos e a operação vai à revisão, em vez de falhar para sempre.
    await budget()
    await tx.execute(
      sql`select pg_advisory_xact_lock_shared(hashtextextended('conversation-source:teacher-conversations-v1',0))`,
    )
    await budget()
    const [source] = await tx.execute<{ mode: string }>(
      sql`select mode from ${T('conversation_source_controls')} where source='teacher-conversations-v1' for share`,
    )
    if (source?.mode === 'legacy') {
      await budget()
      deleted.teacher_threads = await count(
        tx,
        sql`delete from ${T('teacher_threads')} where ${byUser(profileId)} returning 1`,
      )
    } else {
      await budget()
      const [frozen] = await tx.execute<{ count: number }>(
        sql`select count(*)::int as count from ${T('teacher_threads')} where ${byUser(profileId)}`,
      )
      if (frozen?.count) retained.teacher_threads = frozen.count
    }
    return { deleted, retained }
  },
]

const add = (into: Record<string, number>, from: Record<string, number> = {}) => {
  const out = { ...into }
  for (const [key, value] of Object.entries(from)) out[key] = (out[key] ?? 0) + value
  return out
}
const positive = (counts: Record<string, number>) =>
  Object.fromEntries(Object.entries(counts).filter(([, value]) => value > 0))

/**
 * Par Members da exclusão definitiva do perfil da criança (lote 3). Dentro da janela do propósito
 * (2 s, relido no Auth pelo serviço): cerca do perfil, criações, tentativas e arquivos, fatos de
 * lição, preferências, certificados, gamificação do público Kids, oficinas e Pensa. Idempotente
 * pela operação.
 *
 * Em etapas retomáveis (07/12/2026): cada etapa confirma na sua transação junto com o andamento
 * (`learner_removal_peer_progress`). A criança com muitos dados que não cabe numa janela não volta
 * ao começo: a chamada seguinte do Auth continua da etapa onde parou, com as contagens somadas, e
 * o recibo sai na última.
 */
export class DrizzleLearnerRemovalPeerRepository {
  constructor(
    private readonly db: Database,
    private readonly clock: () => Date = () => new Date(),
  ) {}

  async purge(
    input: LearnerRemovalPeerRequest,
    window: { validUntil: number; assertCurrent: () => number; requestedBy: string },
  ): Promise<LearnerRemovalPeerReceipt> {
    const command = LearnerRemovalPeerRequestSchema.parse(input)
    if (command.namespace !== 'members') throw new LearnerRemovalPeerConflictError()
    const requestHash = sha256Hex(
      JSON.stringify({ purpose: 'learner_removal_peer_request_v1', command }),
    )
    // Uma etapa por transação, enquanto a janela durar. Acabou a janela: o que já foi confirmado
    // fica no andamento, e o erro leva o Auth a chamar de novo.
    for (;;) {
      const receipt = await this.step(command, requestHash, window)
      if (receipt) return receipt
    }
  }

  /** Uma etapa: o recibo quando a exclusão termina; `null` quando ainda falta etapa. */
  private step(
    command: LearnerRemovalPeerRequest,
    requestHash: string,
    window: { validUntil: number; assertCurrent: () => number; requestedBy: string },
  ): Promise<LearnerRemovalPeerReceipt | null> {
    const profileId = command.target.profileId
    const objects = new DrizzleActivityAttemptObjectsRepository(this.db, this.clock)
    return withPrivateLearningStorage(() =>
      this.db.transaction(async (tx) => {
        const budget = async () => {
          const remaining = window.validUntil - window.assertCurrent()
          if (remaining <= 0) throw new LearnerRemovalPurposeUnavailableError()
          await tx.execute(
            sql`select set_config('statement_timeout',${`${remaining}ms`},true),set_config('lock_timeout',${`${remaining}ms`},true)`,
          )
        }
        await budget()
        await tx.execute(
          sql`select pg_advisory_xact_lock(hashtextextended(${`learner-removal-peer:${command.operationId}`},0))`,
        )
        await budget()
        const [replay] = await tx
          .select()
          .from(learnerRemovalPeerReceipts)
          .where(eq(learnerRemovalPeerReceipts.operationId, command.operationId))
        if (replay) {
          if (replay.requestHash !== requestHash || replay.profileId !== profileId)
            throw new LearnerRemovalPeerConflictError()
          return replay.receipt
        }
        await budget()
        const [progress] = await tx
          .select()
          .from(learnerRemovalPeerProgress)
          .where(eq(learnerRemovalPeerProgress.operationId, command.operationId))
        if (progress && (progress.requestHash !== requestHash || progress.profileId !== profileId))
          throw new LearnerRemovalPeerConflictError()
        await budget()
        const [canonical] = await tx
          .select()
          .from(canonicalLearnerProfiles)
          .where(eq(canonicalLearnerProfiles.profileId, profileId))
        // A ordem única dos escritores: conta do criador → perfil → quota (`lockCanonicalSubject`).
        // As contas (a criadora e as do Pensa dela, `pensaAccounts`) antes do perfil, cada uma com a
        // trava de uso da IA, como na limpeza da conta.
        await budget()
        const accounts = [
          ...new Set([
            ...(canonical?.creatorAccountSnapshotId ? [canonical.creatorAccountSnapshotId] : []),
            ...(await pensaAccounts(tx, profileId)),
          ]),
        ].sort()
        for (const account of accounts) {
          await budget()
          await tx.execute(
            sql`select pg_advisory_xact_lock(hashtextextended(${`members-account:${account}`},0))`,
          )
          await lockPensaAccount(tx, account)
        }
        for (const key of [`learner-profile:${profileId}`, `creation-quota:${profileId}`]) {
          await budget()
          await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${key},0))`)
        }
        await budget()
        if ((await pensaAccounts(tx, profileId)).some((payer) => !accounts.includes(payer)))
          throw new LearnerRemovalPurposeUnavailableError()
        const now = this.clock()
        const finish = async (tally: Tally) => {
          const receipt = await this.finish(tx, command, requestHash, now, budget, tally)
          window.assertCurrent()
          return receipt
        }
        if (!progress) {
          // Perfil-padrão legado com o UUID de uma conta adulta (quem pediu, a criadora ou qualquer
          // conta com perfil adulto): o que é do adulto tem a mesma chave em várias tabelas,
          // inclusive `creations/<id>/` no R2, e não se distingue. Nada sai; a equipe confere.
          await budget()
          const [adult] = await tx.execute<{ count: number }>(
            sql`select count(*)::int as count from ${T('adult_profiles')} where user_id=${profileId}::uuid`,
          )
          const legacy =
            profileId === window.requestedBy ||
            profileId === canonical?.creatorAccountSnapshotId ||
            (adult?.count ?? 0) > 0
          if (legacy)
            return finish({
              deleted: {},
              queued: {},
              retained: { ambiguous_legacy_profile: 1 },
            })
        }
        const stage = progress?.stage ?? 0
        const run = STAGES[stage]
        if (!run) throw new LearnerRemovalPeerConflictError()
        const done = await run({
          tx,
          db: this.db,
          profileId,
          operationId: command.operationId,
          canonical,
          requestedBy: window.requestedBy,
          now,
          budget,
          objects,
        })
        const tally: Tally = {
          deleted: add(progress?.deleted ?? {}, done.deleted),
          queued: add(progress?.queued ?? {}, done.queued),
          retained: add(progress?.retained ?? {}, done.retained),
        }
        if (stage === STAGES.length - 1) return finish(tally)
        await budget()
        await tx
          .insert(learnerRemovalPeerProgress)
          .values({
            operationId: command.operationId,
            profileId,
            requestHash,
            stage: stage + 1,
            ...tally,
            updatedAt: now,
          })
          .onConflictDoUpdate({
            target: learnerRemovalPeerProgress.operationId,
            set: { stage: stage + 1, ...tally, updatedAt: now },
          })
        window.assertCurrent()
        return null
      }),
    )
  }

  /** O recibo, com as contagens de todas as etapas; o andamento sai junto. */
  private async finish(
    tx: Tx,
    command: LearnerRemovalPeerRequest,
    requestHash: string,
    now: Date,
    budget: Budget,
    tally: Tally,
  ): Promise<LearnerRemovalPeerReceipt> {
    const base = {
      namespace: 'members' as const,
      operationId: command.operationId,
      target: command.target,
      state: 'peer_purged' as const,
      purposeHash: command.expectedPurposeHash,
      policy: MEMBERS_LEARNER_POLICY,
      completedAt: now.toISOString(),
      deleted: positive(tally.deleted),
      queued: positive(tally.queued),
      retained: tally.retained,
    }
    const receipt: LearnerRemovalPeerReceipt = {
      ...base,
      receiptHash: learnerRemovalPeerReceiptHash(base),
    }
    await budget()
    await tx
      .delete(learnerRemovalPeerProgress)
      .where(eq(learnerRemovalPeerProgress.operationId, command.operationId))
    await budget()
    await tx.insert(learnerRemovalPeerReceipts).values({
      operationId: command.operationId,
      profileId: command.target.profileId,
      requestHash,
      receipt,
      completedAt: now,
    })
    return receipt
  }
}
