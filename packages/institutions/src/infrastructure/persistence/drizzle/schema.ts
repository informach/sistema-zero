import {
  ASSIGNMENT_END_REASONS,
  ASSIGNMENT_FOCUS_SKILLS_MAX,
  ASSIGNMENT_KINDS,
  ASSIGNMENT_MAX_RECIPIENTS,
  ASSIGNMENT_OBJECTIVE_MAX,
  ASSIGNMENT_OBJECTIVE_MIN,
  ASSIGNMENT_OPEN_STATUSES,
  ASSIGNMENT_STATUSES,
  ASSIGNMENT_WEEKLY_LESSONS_MAX,
  type AssignmentEndReason,
  type AssignmentKind,
  type AssignmentLessonRef,
  type AssignmentStatus,
  INSTITUTION_ENROLLMENT_ENDED_BY,
  INSTITUTION_ENROLLMENT_OPEN_STATUSES,
  INSTITUTION_ENROLLMENT_STATUSES,
  INSTITUTION_GRADES,
  INSTITUTION_STAFF_ROLES,
  type InstitutionContractMode,
  type InstitutionEnrollmentEndedBy,
  type InstitutionEnrollmentStatus,
  type InstitutionGrade,
  type InstitutionKind,
  type InstitutionStaffRole,
  type InstitutionStatus,
} from '@sistemazero/core/institutions'
import { LESSON_SET_MAX_LESSONS } from '@sistemazero/core/lesson-sets'
import { SKILL_IDS, type SkillId } from '@sistemazero/core/skills'
import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  numeric,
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
import type { IdentityIntentPayload } from '../../../domain/identity-sync'

/** Lista do core como literais do SQL (os valores são ids fixos do core, sem aspas). */
function sqlList(values: readonly string[]) {
  return sql.raw(values.map((value) => `'${value}'`).join(','))
}

/**
 * Schema `institutions` (Postgres compartilhado, um schema por serviço).
 *
 * ⚠️⚠️ ISOLAMENTO: toda tabela daqui tem `institution_id` (na `institutions`, o próprio `id`) e
 * política de linha com `FORCE ROW LEVEL SECURITY`, escrita à mão numa migration `--custom`
 * (o drizzle-kit não escreve FORCE). Tabela nova SEM a migration das políticas é recusada pelo
 * teste `tests/db/isolation.test.ts` (confere `pg_class` e `pg_policies` de todas as tabelas do
 * schema). Toda leitura e escrita passa por `withInstitution` ou `withStaff` (`tenant.ts`).
 */
export const institutionsSchema = pgSchema('institutions')

export const institutions = institutionsSchema.table(
  'institutions',
  {
    id: uuid().primaryKey().defaultRandom(),
    kind: text().$type<InstitutionKind>().notNull(),
    name: varchar({ length: 160 }).notNull(),
    slug: varchar({ length: 64 }).notNull(),
    contractModes: text().array().$type<InstitutionContractMode[]>().notNull(),
    status: text().$type<InstitutionStatus>().notNull().default('preparando'),
    /** CNPJ sem pontuação, pode ser alfanumérico (opcional: projeto parceiro pode não ter). */
    document: varchar({ length: 14 }),
    createdBy: uuid().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    // ── O mural da instituição (lote 17) ──────────────────────────────────────────────────
    /**
     * O interruptor do mural. Escola e parceira nascem ligadas; a clínica, desligada (regra 10):
     * `institutionMuralDefaultOn` do core, gravado na criação. Só a clínica liga e desliga.
     */
    muralOn: boolean().notNull().default(false),
    /**
     * O último pedido de sincronização com o hub: toda mudança do que o mural projeta (nome,
     * situação, interruptor, autorizações) grava aqui, na mesma transação. Sobe pelo menos 1 ms a
     * cada pedido (a `version` mandada ao hub é este instante em ms e só pode subir).
     */
    muralSyncRequestedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    /** O pedido mais novo que o hub já recebeu (`greatest`: nunca volta para trás). */
    muralSyncedAt: timestamp({ withTimezone: true }),
  },
  (t) => [
    uniqueIndex('institutions_slug_uq').on(t.slug),
    check('institutions_kind_check', sql`${t.kind} in ('escola','clinica','parceira')`),
    check(
      'institutions_status_check',
      sql`${t.status} in ('preparando','em_uso','pausada','encerrada')`,
    ),
    check(
      'institutions_contract_modes_check',
      sql`cardinality(${t.contractModes}) between 1 and 4 and ${t.contractModes} <@ array['grade','codigo','vagas','programa']::text[]`,
    ),
    check(
      'institutions_grade_only_school_check',
      sql`${t.kind} = 'escola' or not ('grade' = any(${t.contractModes}))`,
    ),
    check('institutions_slug_check', sql`${t.slug} ~ '^[a-z0-9](?:[a-z0-9-]{1,62})[a-z0-9]$'`),
    check(
      'institutions_document_check',
      sql`${t.document} is null or ${t.document} ~ '^[0-9A-Z]{12}[0-9]{2}$'`,
    ),
  ],
)

/**
 * Convite para trabalhar na instituição. O token só existe no e-mail: aqui fica o hash (SHA-256,
 * hex). Estados: `pending` (enviado; vencido é `pending` com o prazo no passado), `accepted` (a
 * pessoa aceitou e o vínculo existe no auth), `revoked` (cancelado antes do aceite) e `ended`
 * (aceito e depois retirado; o vínculo no auth foi encerrado antes). Lote 11: no máximo um convite
 * ABERTO (pendente ou aceito) por e-mail em cada instituição; o aceito guarda a conta, o nome do
 * aceite e o id do vínculo no auth (para encerrar ao retirar).
 */
export const invitations = institutionsSchema.table(
  'invitations',
  {
    id: uuid().primaryKey().defaultRandom(),
    institutionId: uuid()
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    email: varchar({ length: 254 }).notNull(),
    role: text().$type<InstitutionStaffRole>().notNull(),
    tokenHash: varchar({ length: 64 }).notNull(),
    status: text()
      .$type<'pending' | 'accepted' | 'revoked' | 'ended'>()
      .notNull()
      .default('pending'),
    invitedBy: uuid().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    acceptedAt: timestamp({ withTimezone: true }),
    acceptedUserId: uuid(),
    /** O nome da conta no aceite (retrato daquele momento; a conta pode mudar de nome depois). */
    acceptedName: varchar({ length: 160 }),
    /** O vínculo gravado no auth no aceite (`auth.institution_links.id`). */
    authLinkId: uuid(),
    /** Quando a pessoa foi retirada da instituição. */
    endedAt: timestamp({ withTimezone: true }),
  },
  (t) => [
    uniqueIndex('invitations_token_hash_uq').on(t.tokenHash),
    uniqueIndex('invitations_open_email_uq')
      .on(t.institutionId, t.email)
      .where(sql`${t.status} in ('pending','accepted')`),
    index('invitations_institution_idx').on(t.institutionId, t.createdAt),
    check(
      'invitations_role_check',
      sql`${t.role} in ('gestao','coordenacao','professor','profissional')`,
    ),
    check('invitations_status_check', sql`${t.status} in ('pending','accepted','revoked','ended')`),
    check(
      'invitations_email_check',
      sql`${t.email} = lower(${t.email}) and position('@' in ${t.email}) > 1`,
    ),
    check('invitations_token_hash_check', sql`${t.tokenHash} ~ '^[0-9a-f]{64}$'`),
    // Aceito ou retirado sempre diz quem aceitou, quando e qual vínculo encerrar.
    check(
      'invitations_accepted_check',
      sql`${t.status} not in ('accepted','ended') or (${t.acceptedAt} is not null and ${t.acceptedUserId} is not null and ${t.authLinkId} is not null)`,
    ),
    // A data da retirada existe só no retirado.
    check('invitations_ended_check', sql`(${t.status} = 'ended') = (${t.endedAt} is not null)`),
  ],
)

/** Entrada de alguém da equipe do Sistema Zero no espaço da instituição, sempre com o motivo. */
export const staffEntries = institutionsSchema.table(
  'staff_entries',
  {
    id: uuid().primaryKey().defaultRandom(),
    institutionId: uuid()
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    actorId: uuid().notNull(),
    actorName: varchar({ length: 160 }),
    reason: varchar({ length: 500 }).notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('staff_entries_institution_idx').on(t.institutionId, t.createdAt),
    check('staff_entries_reason_check', sql`char_length(btrim(${t.reason})) >= 10`),
  ],
)

/**
 * A inscrição da família (lote 14). A instituição lê esta tabela (o espaço dela tem
 * `SELECT, INSERT, UPDATE`), mas as rotas do espaço só mostram `confirmada` e `encerrada` (lotes 16
 * e 19): a pendente e a cancelada contariam quem ainda não pagou.
 * - `child_ref`: `profile:<uuid>` (criança da conta) ou `novo:<sha256 hex de lower(NFC(nome))|nasc>`
 *   (criança nova, ainda sem perfil); vira `profile:<uuid>` na confirmação. Uma inscrição ABERTA
 *   por criança em cada instituição (o único parcial).
 * - `child_birth_date`: só da criança nova ainda sem perfil; apagado na confirmação (e ao cancelar).
 * - `authorization_text`: o texto que a pessoa leu, montado no servidor (`enrollmentAuthorization`).
 * - `code_id`: E1 (04/12/2026) tirou o código da instituição e a tabela `institution_codes`. A coluna
 *   fica como histórico (o código que a família usou), opcional e sem chave estrangeira.
 */
export const enrollments = institutionsSchema.table(
  'enrollments',
  {
    id: uuid().primaryKey().defaultRandom(),
    institutionId: uuid()
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    codeId: uuid(),
    accountId: uuid().notNull(),
    profileId: uuid(),
    childName: varchar({ length: 80 }).notNull(),
    childBirthDate: date({ mode: 'string' }),
    childRef: varchar({ length: 80 }).notNull(),
    grade: text().$type<InstitutionGrade>(),
    professionalUserId: uuid(),
    professionalName: varchar({ length: 80 }),
    status: text().$type<InstitutionEnrollmentStatus>().notNull().default('aguardando_pagamento'),
    authorizationVersion: varchar({ length: 64 }).notNull(),
    authorizationText: text().notNull(),
    authorizedAt: timestamp({ withTimezone: true }).notNull(),
    authLinkId: uuid(),
    confirmedAt: timestamp({ withTimezone: true }),
    endedAt: timestamp({ withTimezone: true }),
    endedBy: text().$type<InstitutionEnrollmentEndedBy>(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    /**
     * Lote 17: a família autorizou a criança a participar do mural da clínica (regra 10). Só na
     * inscrição confirmada (o CHECK); todo caminho que a tira de `confirmada` zera no mesmo UPDATE.
     */
    muralConsentAt: timestamp({ withTimezone: true }),
  },
  (t) => [
    index('enrollments_institution_idx').on(t.institutionId, t.createdAt),
    index('enrollments_account_idx').on(t.accountId, t.createdAt),
    // O alvo das FKs compostas dos destinatários da tarefa e das decisões da família (a linha de A
    // nunca aponta para a inscrição de B, nem pelo papel da equipe: a FK ignora as políticas).
    unique('enrollments_id_institution_uq').on(t.id, t.institutionId),
    uniqueIndex('enrollments_open_child_uq')
      .on(t.institutionId, t.accountId, t.childRef)
      .where(sql`${t.status} in (${sqlList(INSTITUTION_ENROLLMENT_OPEN_STATUSES)})`),
    check(
      'enrollments_status_check',
      sql`${t.status} in (${sqlList(INSTITUTION_ENROLLMENT_STATUSES)})`,
    ),
    check(
      'enrollments_grade_check',
      sql`${t.grade} is null or ${t.grade} in (${sqlList(INSTITUTION_GRADES)})`,
    ),
    check(
      'enrollments_ended_by_check',
      sql`${t.endedBy} is null or ${t.endedBy} in (${sqlList(INSTITUTION_ENROLLMENT_ENDED_BY)})`,
    ),
    check(
      'enrollments_child_ref_check',
      sql`${t.childRef} ~ '^(profile:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|novo:[0-9a-f]{64})$'`,
    ),
    check('enrollments_authorization_text_check', sql`char_length(${t.authorizationText}) <= 2000`),
    // Confirmada sempre com o perfil, o vínculo do auth e a data.
    check(
      'enrollments_confirmed_check',
      sql`${t.status} <> 'confirmada' or (${t.profileId} is not null and ${t.authLinkId} is not null and ${t.confirmedAt} is not null)`,
    ),
    // Esperando a criança: o plano já foi confirmado.
    check(
      'enrollments_waiting_child_check',
      sql`${t.status} <> 'aguardando_crianca' or ${t.confirmedAt} is not null`,
    ),
    // A data de fim existe só nas finais.
    check(
      'enrollments_ended_check',
      sql`(${t.status} in ('cancelada','encerrada')) = (${t.endedAt} is not null)`,
    ),
    // O nascimento só fica guardado na pendente da criança nova.
    check(
      'enrollments_birth_check',
      sql`${t.childBirthDate} is null or (${t.status} = 'aguardando_pagamento' and ${t.profileId} is null)`,
    ),
    // Lote 17: a autorização do mural só existe na inscrição confirmada (com o perfil).
    check(
      'enrollments_mural_consent_check',
      sql`${t.muralConsentAt} is null or (${t.status} = 'confirmada' and ${t.profileId} is not null)`,
    ),
  ],
)

// ── A tarefa e o plano combinado (lote 18) ──────────────────────────────────────────────────
// Contrato em `docs/familias-e-escolas/contratos/lote-18-tarefas.md` (seção 7.2). Políticas de
// linha e permissões do espaço na migration `0010_assignments_rls` (escrita à mão). O vocabulário
// vai em texto com CHECK (nenhum `ALTER TYPE`). E1 (04/12/2026): o serviço só grava tarefa; o
// plano combinado (`kind = 'plano'`), as colunas dele e os CHECKs ficam no banco como histórico.

/**
 * A tarefa (escola) ou o plano combinado (clínica e parceira), um motor só. O espaço da instituição
 * lê, cria, passa, muda e encerra (`SELECT, INSERT, UPDATE`; nunca apaga). Guarda o RETRATO do
 * conjunto do momento em que foi passado (o id e o nome do conjunto e do curso e as aulas
 * `{id, number, title}`): mudar o conjunto depois não muda o que já foi passado. No rascunho, as
 * crianças ficam em `draft_profile_ids`, sem linha em `assignment_recipients`.
 */
export const assignments = institutionsSchema.table(
  'assignments',
  {
    id: uuid().primaryKey().defaultRandom(),
    institutionId: uuid()
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    kind: text().$type<AssignmentKind>().notNull(),
    status: text().$type<AssignmentStatus>().notNull().default('rascunho'),
    endedReason: text().$type<AssignmentEndReason>(),
    /** A idempotência de criar (o mesmo pedido repetido devolve a mesma tarefa). */
    requestId: uuid(),
    createdBy: uuid().notNull(),
    createdByName: varchar({ length: 160 }),
    createdByRole: text().$type<InstitutionStaffRole>().notNull(),
    /** O conjunto mora no members (sem FK). */
    lessonSetId: uuid().notNull(),
    lessonSetTitle: varchar({ length: 120 }).notNull(),
    courseId: uuid().notNull(),
    courseTitle: varchar({ length: 160 }).notNull(),
    lessonIds: uuid().array().notNull(),
    /** O retrato das aulas `[{id, number, title}]`, na ordem do conjunto. */
    lessons: jsonb().$type<AssignmentLessonRef[]>().notNull(),
    draftProfileIds: uuid().array().notNull().default(sql`'{}'::uuid[]`),
    /** A criança do plano combinado (desde o rascunho): o único do plano aberto usa a coluna. */
    planProfileId: uuid(),
    startsAt: timestamp({ withTimezone: true }),
    /** O prazo, exclusivo: a 00:00 de São Paulo do dia SEGUINTE ao da entrega. */
    dueAt: timestamp({ withTimezone: true }),
    passedAt: timestamp({ withTimezone: true }),
    acceptLate: boolean().notNull().default(true),
    grading: boolean().notNull().default(false),
    objective: varchar({ length: 120 }),
    weeklyLessons: smallint(),
    reviewOn: date({ mode: 'string' }),
    focusSkills: text().array().$type<SkillId[]>().notNull().default(sql`'{}'::text[]`),
    endedAt: timestamp({ withTimezone: true }),
    endedBy: uuid(),
    /** Quando o resultado foi gravado (o prazo, o encerrar ou o "sem prazo"). */
    resultsRecordedAt: timestamp({ withTimezone: true }),
    /** Quando o resultado parou de mudar (fim da janela do atraso, ou na gravação). */
    closedAt: timestamp({ withTimezone: true }),
    /** As tentativas de gravar o resultado que falharam (o members fora). */
    resultAttempts: integer().notNull().default(0),
    /**
     * Revisão do lote 18: a próxima tentativa de gravar o resultado depois de uma falha (a espera
     * cresce a cada tentativa). Nulo = pode tentar já. A tarefa que falha sempre sai da frente.
     */
    resultNextAttemptAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // O alvo das FKs compostas dos destinatários e dos resultados (a linha de A nunca aponta para a
    // tarefa de B, nem pelo papel da equipe: a FK ignora as políticas de linha).
    unique('assignments_id_institution_uq').on(t.id, t.institutionId),
    uniqueIndex('assignments_request_uq')
      .on(t.institutionId, t.requestId)
      .where(sql`${t.requestId} is not null`),
    uniqueIndex('assignments_open_plan_uq')
      .on(t.institutionId, t.planProfileId)
      .where(sql`${t.kind} = 'plano' and ${t.status} in (${sqlList(ASSIGNMENT_OPEN_STATUSES)})`),
    index('assignments_institution_idx').on(t.institutionId, t.createdAt),
    index('assignments_cycle_idx').on(t.status, t.dueAt).where(sql`${t.resultsRecordedAt} is null`),
    check('assignments_kind_check', sql`${t.kind} in (${sqlList(ASSIGNMENT_KINDS)})`),
    check('assignments_status_check', sql`${t.status} in (${sqlList(ASSIGNMENT_STATUSES)})`),
    check(
      'assignments_ended_reason_check',
      sql`${t.endedReason} is null or ${t.endedReason} in (${sqlList(ASSIGNMENT_END_REASONS)})`,
    ),
    check(
      'assignments_created_by_role_check',
      sql`${t.createdByRole} in (${sqlList(INSTITUTION_STAFF_ROLES)})`,
    ),
    check(
      'assignments_lesson_ids_check',
      sql`cardinality(${t.lessonIds}) between 1 and ${sql.raw(String(LESSON_SET_MAX_LESSONS))}`,
    ),
    // O plano é sempre de uma criança (guardada desde o rascunho); a tarefa nunca tem a coluna.
    check(
      'assignments_plan_profile_check',
      sql`(${t.kind} = 'plano') = (${t.planProfileId} is not null)`,
    ),
    // O plano não tem prazo, nota nem atraso.
    check(
      'assignments_plan_check',
      sql`${t.kind} <> 'plano' or (${t.dueAt} is null and ${t.grading} = false and ${t.acceptLate} = false)`,
    ),
    // A tarefa não tem objetivo, ritmo, "rever em" nem habilidades em foco.
    check(
      'assignments_task_check',
      sql`${t.kind} <> 'tarefa' or (${t.objective} is null and ${t.weeklyLessons} is null and ${t.reviewOn} is null and cardinality(${t.focusSkills}) = 0)`,
    ),
    check(
      'assignments_objective_check',
      sql`${t.objective} is null or (char_length(${t.objective}) between ${sql.raw(String(ASSIGNMENT_OBJECTIVE_MIN))} and ${sql.raw(String(ASSIGNMENT_OBJECTIVE_MAX))} and ${t.objective} = btrim(${t.objective}))`,
    ),
    check(
      'assignments_weekly_lessons_check',
      sql`${t.weeklyLessons} is null or ${t.weeklyLessons} between 1 and ${sql.raw(String(ASSIGNMENT_WEEKLY_LESSONS_MAX))}`,
    ),
    check(
      'assignments_focus_skills_check',
      sql`cardinality(${t.focusSkills}) <= ${sql.raw(String(ASSIGNMENT_FOCUS_SKILLS_MAX))} and ${t.focusSkills} <@ array[${sqlList(SKILL_IDS)}]::text[]`,
    ),
    check(
      'assignments_due_check',
      sql`${t.dueAt} is null or ${t.startsAt} is null or ${t.dueAt} > ${t.startsAt}`,
    ),
    // O rascunho nunca foi passado; a ativa sempre foi, com o começo. (A descartada é encerrada sem
    // ter sido passada.)
    check('assignments_draft_check', sql`${t.status} <> 'rascunho' or ${t.passedAt} is null`),
    check(
      'assignments_active_check',
      sql`${t.status} <> 'ativa' or (${t.passedAt} is not null and ${t.startsAt} is not null)`,
    ),
    check(
      'assignments_draft_profiles_check',
      sql`(cardinality(${t.draftProfileIds}) = 0 or ${t.status} = 'rascunho') and cardinality(${t.draftProfileIds}) <= ${sql.raw(String(ASSIGNMENT_MAX_RECIPIENTS))}`,
    ),
    // A data e o motivo do fim, cada um conferido sozinho contra a situação (a lição do
    // `courtesies_ended_check`: com o par junto, uma aberta aceitaria só um dos dois).
    check(
      'assignments_ended_at_check',
      sql`(${t.status} = 'encerrada') = (${t.endedAt} is not null)`,
    ),
    check(
      'assignments_ended_reason_presence_check',
      sql`(${t.status} = 'encerrada') = (${t.endedReason} is not null)`,
    ),
    check(
      'assignments_closed_check',
      sql`${t.closedAt} is null or ${t.resultsRecordedAt} is not null`,
    ),
    check('assignments_result_attempts_check', sql`${t.resultAttempts} >= 0`),
  ],
)

/**
 * As crianças da tarefa ou do plano, gravadas ao PASSAR (nunca mudam: o espaço tem `SELECT,
 * INSERT`). A FK composta da inscrição garante que nenhuma linha de A aponta para a inscrição de B
 * (também pelo papel da equipe). "Ativo" é lido na hora, pela inscrição: nada é escrito na saída.
 */
export const assignmentRecipients = institutionsSchema.table(
  'assignment_recipients',
  {
    assignmentId: uuid().notNull(),
    institutionId: uuid().notNull(),
    profileId: uuid().notNull(),
    enrollmentId: uuid().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ name: 'assignment_recipients_pk', columns: [t.assignmentId, t.profileId] }),
    foreignKey({
      name: 'assignment_recipients_assignment_fk',
      columns: [t.assignmentId, t.institutionId],
      foreignColumns: [assignments.id, assignments.institutionId],
    }).onDelete('cascade'),
    foreignKey({
      name: 'assignment_recipients_enrollment_fk',
      columns: [t.enrollmentId, t.institutionId],
      foreignColumns: [enrollments.id, enrollments.institutionId],
    }).onDelete('cascade'),
    index('assignment_recipients_profile_idx').on(t.institutionId, t.profileId),
  ],
)

/**
 * O resultado de cada criança, gravado pelo SISTEMA (o ciclo, pelo papel da equipe) no fim do prazo,
 * ao encerrar ou no "sem prazo". ⚠️ O espaço só LÊ (`SELECT`): a instituição não forja resultado.
 * Só fatos, nenhum campo livre ("a plataforma não guarda anotação clínica").
 */
export const assignmentResults = institutionsSchema.table(
  'assignment_results',
  {
    assignmentId: uuid().notNull(),
    institutionId: uuid().notNull(),
    profileId: uuid().notNull(),
    /** O corte da leitura das evidências (o prazo, ou o instante de encerrar). */
    cutoffAt: timestamp({ withTimezone: true }).notNull(),
    recordedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    lessonsTotal: smallint().notNull(),
    lessonsDone: smallint().notNull(),
    objectivesTotal: smallint().notNull(),
    objectivesPassed: smallint().notNull(),
    quizzesTotal: smallint().notNull(),
    quizzesPassed: smallint().notNull(),
    quizBestScore: smallint(),
    verifications: integer().notNull(),
    lessonsDoneAt: timestamp({ withTimezone: true }),
    objectivesMetAt: timestamp({ withTimezone: true }),
    didLessons: boolean().notNull(),
    metObjectives: boolean(),
    onTime: boolean(),
    doneBeforeStart: boolean().notNull(),
    grade: numeric({ precision: 3, scale: 1 }),
  },
  (t) => [
    primaryKey({ name: 'assignment_results_pk', columns: [t.assignmentId, t.profileId] }),
    foreignKey({
      name: 'assignment_results_assignment_fk',
      columns: [t.assignmentId, t.institutionId],
      foreignColumns: [assignments.id, assignments.institutionId],
    }).onDelete('cascade'),
    foreignKey({
      name: 'assignment_results_recipient_fk',
      columns: [t.assignmentId, t.profileId],
      foreignColumns: [assignmentRecipients.assignmentId, assignmentRecipients.profileId],
    }).onDelete('cascade'),
    check(
      'assignment_results_counts_check',
      sql`${t.lessonsDone} between 0 and ${t.lessonsTotal} and ${t.objectivesPassed} between 0 and ${t.objectivesTotal} and ${t.quizzesPassed} between 0 and ${t.quizzesTotal} and ${t.verifications} >= 0`,
    ),
    check(
      'assignment_results_quiz_score_check',
      sql`(${t.quizBestScore} is null) = (${t.quizzesTotal} = 0) and (${t.quizBestScore} is null or ${t.quizBestScore} between 0 and 100)`,
    ),
    check('assignment_results_grade_check', sql`${t.grade} is null or ${t.grade} between 0 and 10`),
    check(
      'assignment_results_did_lessons_check',
      sql`${t.didLessons} = (${t.lessonsTotal} > 0 and ${t.lessonsDone} = ${t.lessonsTotal})`,
    ),
    check(
      'assignment_results_met_objectives_check',
      sql`(${t.metObjectives} is null) = (${t.objectivesTotal} = 0)`,
    ),
    check(
      'assignment_results_dates_check',
      sql`(${t.lessonsDoneAt} is null or ${t.didLessons}) and (${t.objectivesMetAt} is null or ${t.metObjectives} = true)`,
    ),
  ],
)

/** A intenção existe ANTES da RPC; ack nunca substitui uma geração mais nova. */
export const identityIntents = institutionsSchema.table(
  'identity_intents',
  {
    sourceRef: varchar({ length: 160 }).primaryKey(),
    institutionId: uuid()
      .notNull()
      .references(() => institutions.id),
    entityKind: text({ enum: ['invitation', 'enrollment'] }).notNull(),
    entityId: uuid().notNull(),
    subjectId: uuid().notNull(),
    subjectKind: text({ enum: ['account', 'profile'] }).notNull(),
    institutionKind: text().$type<InstitutionKind>().notNull(),
    role: text().$type<InstitutionStaffRole | 'aluno'>().notNull(),
    grade: text().$type<InstitutionGrade>(),
    version: integer().notNull(),
    state: text({ enum: ['prepared', 'active', 'ended'] }).notNull(),
    payload: jsonb().$type<IdentityIntentPayload>().notNull(),
    acknowledgedVersion: integer().notNull().default(0),
    linkId: uuid(),
    attempts: integer().notNull().default(0),
    lastStatus: integer(),
    nextAttemptAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('identity_intents_pending_idx')
      .on(t.nextAttemptAt)
      .where(sql`${t.acknowledgedVersion} < ${t.version}`),
    index('identity_intents_entity_idx').on(t.institutionId, t.entityKind, t.entityId),
    uniqueIndex('identity_intents_open_entity_idx')
      .on(t.entityKind, t.entityId)
      .where(sql`${t.state} <> 'ended'`),
    check(
      'identity_intents_versions_ck',
      sql`${t.version} > 0 and ${t.acknowledgedVersion} between 0 and ${t.version}`,
    ),
    check('identity_intents_state_ck', sql`${t.state} in ('prepared','active','ended')`),
  ],
)

/** Decisões familiares: cada confirmação é nominal e append-only. */
export const enrollmentAuthorizationDecisions = institutionsSchema.table(
  'enrollment_authorization_decisions',
  {
    id: uuid().primaryKey().defaultRandom(),
    institutionId: uuid().notNull(),
    enrollmentId: uuid().notNull(),
    profileId: uuid(),
    actorId: uuid().notNull(),
    version: varchar({ length: 64 }).notNull(),
    text: text().notNull(),
    decidedAt: timestamp({ withTimezone: true }).notNull(),
  },
  (t) => [
    foreignKey({
      columns: [t.enrollmentId, t.institutionId],
      foreignColumns: [enrollments.id, enrollments.institutionId],
    }),
    index('enrollment_authorization_decisions_enrollment_idx').on(
      t.institutionId,
      t.enrollmentId,
      t.decidedAt,
    ),
  ],
)

export const schema = {
  institutions,
  invitations,
  staffEntries,
  enrollments,
  assignments,
  assignmentRecipients,
  assignmentResults,
  identityIntents,
  enrollmentAuthorizationDecisions,
}
