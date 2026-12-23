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
  SCHOOL_ACTIVITY_AUDIENCES,
  SCHOOL_ACTIVITY_CONTENT_KINDS,
  SCHOOL_ACTIVITY_INSTRUCTION_MAX,
  SCHOOL_ACTIVITY_MAX_PICKED,
  SCHOOL_ACTIVITY_TITLE_MAX,
  SCHOOL_CHARGE_KINDS,
  SCHOOL_CHARGE_STATUSES,
  SCHOOL_CLASS_AGE_BANDS,
  SCHOOL_CLASS_MAX_STUDENTS,
  SCHOOL_CLASS_SHIFTS,
  SCHOOL_CLASS_STATUSES,
  SCHOOL_CONTRACT_IN_FORCE_STATUSES,
  SCHOOL_CONTRACT_STATUSES,
  SCHOOL_EDUCATOR_LABELS,
  SCHOOL_ENROLLMENT_END_REASONS,
  SCHOOL_ENROLLMENT_OPEN_STATUSES,
  SCHOOL_ENROLLMENT_STATUSES,
  SCHOOL_IMPLANTATION_STEP_KINDS,
  SCHOOL_IMPORT_BATCH_STATUSES,
  SCHOOL_IMPORT_FILE_NAME_MAX,
  SCHOOL_IMPORT_MAX_ROWS,
  SCHOOL_INVOICE_KEY_MAX,
  SCHOOL_LEARNER_NAME_MAX,
  SCHOOL_LEARNER_NAME_MIN,
  SCHOOL_MESSAGE_AUTHOR_KINDS,
  SCHOOL_MESSAGE_KINDS,
  SCHOOL_MESSAGE_MAX,
  SCHOOL_MODULES,
  SCHOOL_PIX_TEXT_MAX,
  SCHOOL_REGISTRATION_STATUSES,
  SCHOOL_SESSION_MAX_MINUTES,
  SCHOOL_STEP_DETAIL_MAX,
  SCHOOL_WORKSHOP_ACTIONS,
  SCHOOL_WORKSHOP_FORMATS,
  SCHOOL_WORKSHOP_MAX_LESSONS,
  SCHOOL_WORKSHOP_OFFERING_LOGISTICS_MAX,
  SCHOOL_WORKSHOP_OFFERING_STATUSES,
  SCHOOL_WORKSHOP_OFFERING_TITLE_MAX,
  SCHOOL_WORKSHOP_SCHEDULE_STATUSES,
  SCHOOL_YEAR_STATUSES,
  SCHOOL_ZAPPY_CHOSEN_BAND,
  SCHOOL_ZAPPY_RULES,
  type SchoolActivityAudience,
  type SchoolActivityContentKind,
  type SchoolChargeKind,
  type SchoolChargeStatus,
  type SchoolClassAgeBand,
  type SchoolClassShift,
  type SchoolClassStatus,
  type SchoolContractStatus,
  type SchoolEducatorLabel,
  type SchoolEnrollmentEndReason,
  type SchoolEnrollmentStatus,
  type SchoolImplantationStepKind,
  type SchoolImportBatchStatus,
  type SchoolMessageAuthorKind,
  type SchoolMessageKind,
  type SchoolModule,
  type SchoolRegistrationStatus,
  type SchoolWorkshopAction,
  type SchoolWorkshopEncounter,
  type SchoolWorkshopFormat,
  type SchoolWorkshopLimits,
  type SchoolWorkshopMaterialization,
  type SchoolWorkshopOfferingStatus,
  type SchoolWorkshopScheduleStatus,
  type SchoolYearStatus,
  type SchoolZappyRule,
} from '@sistemazero/core/institutions'
import { LESSON_SET_MAX_LESSONS } from '@sistemazero/core/lesson-sets'
import {
  SCHOOL_MAX_SEATS,
  SCHOOL_MAX_TEACHERS,
  SCHOOL_MIN_SEATS,
  type SchoolPriceBand,
} from '@sistemazero/core/school-pricing'
import { SKILL_IDS, type SkillId } from '@sistemazero/core/skills'
import { sql } from 'drizzle-orm'
import {
  boolean,
  char,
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
import type { StoredImportRow } from '../../../domain/school-students'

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
    /** E2 (Sistema Zero Escola): o nome da unidade que as pessoas veem ("Unidade Centro"). */
    unitName: varchar({ length: 120 }),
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
    check(
      'institutions_unit_name_check',
      sql`${t.unitName} is null or (char_length(${t.unitName}) between 2 and 120 and ${t.unitName} = btrim(${t.unitName}))`,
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
    /**
     * O conjunto mora no members (sem FK). E4: as seis colunas do retrato do conjunto aceitam nulo
     * só na atividade da turma (`class_id`); a tarefa antiga sempre as tem
     * (`assignments_legacy_check`).
     */
    lessonSetId: uuid(),
    lessonSetTitle: varchar({ length: 120 }),
    courseId: uuid(),
    courseTitle: varchar({ length: 160 }),
    lessonIds: uuid().array(),
    /** O retrato das aulas `[{id, number, title}]`, na ordem do conjunto. */
    lessons: jsonb().$type<AssignmentLessonRef[]>(),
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
    // ── A atividade da escola (E4, Sistema Zero Escola) ───────────────────────────────────────
    /**
     * A turma da atividade (FK composta: a turma DA MESMA escola). Com ela, a linha é uma atividade
     * da escola: o conteúdo é uma aula da Jornada ou uma atividade da Biblioteca Escolar, e quem
     * recebe são as matrículas da turma (`assignment_students`). Sem ela, é a tarefa antiga (lote 18).
     */
    classId: uuid(),
    contentKind: text().$type<SchoolActivityContentKind>(),
    /** A aula (Jornada) ou a atividade (biblioteca), no Members (sem FK). */
    contentRefId: uuid(),
    /**
     * A revisão presa: a revisão publicada do curso (Jornada) ou a revisão da atividade
     * (biblioteca). Lida de novo ao abrir; quem recebe guarda a sua (`assignment_students`).
     */
    contentRevisionId: uuid(),
    contentTitle: varchar({ length: SCHOOL_ACTIVITY_TITLE_MAX }),
    /** O curso (Jornada) ou a biblioteca. */
    contentParentId: uuid(),
    contentParentTitle: varchar({ length: SCHOOL_ACTIVITY_TITLE_MAX }),
    /** O número da aula no curso (só na Jornada). */
    contentNumber: smallint(),
    /** Para quem: a turma toda ou alguns alunos. */
    audience: text().$type<SchoolActivityAudience>(),
    /** No rascunho com alguns alunos: as matrículas escolhidas. */
    draftEnrollmentIds: uuid().array().notNull().default(sql`'{}'::uuid[]`),
    /** A versão de agora da instrução (0 = sem instrução); as versões em `assignment_instructions`. */
    instructionVersion: integer().notNull().default(0),
    /** "Pode continuar em casa, no mesmo perfil." */
    mayContinueAtHome: boolean().notNull().default(false),
  },
  (t) => [
    // O alvo das FKs compostas dos destinatários e dos resultados (a linha de A nunca aponta para a
    // tarefa de B, nem pelo papel da equipe: a FK ignora as políticas de linha).
    unique('assignments_id_institution_uq').on(t.id, t.institutionId),
    // E4: a turma da atividade DA MESMA escola (MATCH SIMPLE: a tarefa antiga, sem turma, passa).
    foreignKey({
      name: 'assignments_class_fk',
      columns: [t.classId, t.institutionId],
      foreignColumns: [classes.id, classes.institutionId],
    }).onDelete('cascade'),
    index('assignments_class_idx').on(t.institutionId, t.classId, t.createdAt),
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
    // E4: a tarefa antiga sempre tem o retrato do conjunto; a atividade da turma nunca tem.
    check(
      'assignments_legacy_check',
      sql`${t.classId} is not null or (${t.lessonSetId} is not null and ${t.lessonSetTitle} is not null and ${t.courseId} is not null and ${t.courseTitle} is not null and ${t.lessonIds} is not null and ${t.lessons} is not null)`,
    ),
    // E4: a atividade da turma é uma tarefa, com o conteúdo inteiro e para quem; sem conjunto, sem
    // crianças da inscrição antiga.
    check(
      'assignments_class_check',
      sql`${t.classId} is null or (${t.kind} = 'tarefa' and ${t.contentKind} is not null and ${t.contentKind} in (${sqlList(SCHOOL_ACTIVITY_CONTENT_KINDS)}) and ${t.contentRefId} is not null and ${t.contentRevisionId} is not null and ${t.contentTitle} is not null and ${t.contentParentId} is not null and ${t.contentParentTitle} is not null and ${t.audience} is not null and ${t.audience} in (${sqlList(SCHOOL_ACTIVITY_AUDIENCES)}) and ${t.lessonSetId} is null and ${t.lessonIds} is null and ${t.lessons} is null and cardinality(${t.draftProfileIds}) = 0)`,
    ),
    // E4: a tarefa antiga não tem nada da atividade da turma.
    check(
      'assignments_class_fields_check',
      sql`${t.classId} is not null or (${t.contentKind} is null and ${t.contentRefId} is null and ${t.contentRevisionId} is null and ${t.contentTitle} is null and ${t.contentParentId} is null and ${t.contentParentTitle} is null and ${t.contentNumber} is null and ${t.audience} is null and ${t.instructionVersion} = 0 and cardinality(${t.draftEnrollmentIds}) = 0 and ${t.mayContinueAtHome} = false)`,
    ),
    check(
      'assignments_content_title_check',
      sql`(${t.contentTitle} is null or char_length(${t.contentTitle}) between 1 and ${sql.raw(String(SCHOOL_ACTIVITY_TITLE_MAX))}) and (${t.contentParentTitle} is null or char_length(${t.contentParentTitle}) between 1 and ${sql.raw(String(SCHOOL_ACTIVITY_TITLE_MAX))})`,
    ),
    check(
      'assignments_content_number_check',
      sql`${t.contentNumber} is null or ${t.contentNumber} between 1 and 999`,
    ),
    // Os escolhidos só no rascunho, no máximo uma turma cheia.
    check(
      'assignments_draft_enrollments_check',
      sql`(cardinality(${t.draftEnrollmentIds}) = 0 or ${t.status} = 'rascunho') and cardinality(${t.draftEnrollmentIds}) <= ${sql.raw(String(SCHOOL_ACTIVITY_MAX_PICKED))}`,
    ),
    check('assignments_instruction_version_check', sql`${t.instructionVersion} >= 0`),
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

// ── A escola: unidade, ano letivo, turmas, contrato, cobranças e implantação (E2) ──────────────
// Sistema Zero Escola, lote E2 (04/12/2026). O vocabulário mora em `@sistemazero/core/institutions`
// (`school.ts`) e o preço em `@sistemazero/core/school-pricing`. Tabelas na `0017` (gerada) e as
// políticas de linha e as permissões do espaço na `0018_e2_escola_rls` (escrita à mão): a escola lê
// tudo o que é dela e grava só o ano letivo, as turmas e quem dá aula nelas; contrato, bibliotecas,
// cobranças e implantação são gravados só pela equipe do Sistema Zero (Admin).

/** O ano letivo da escola ("2027"). No máximo um em andamento por escola (único parcial). */
export const schoolYears = institutionsSchema.table(
  'school_years',
  {
    id: uuid().primaryKey().defaultRandom(),
    institutionId: uuid()
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    label: varchar({ length: 40 }).notNull(),
    startsOn: date({ mode: 'string' }).notNull(),
    endsOn: date({ mode: 'string' }).notNull(),
    status: text().$type<SchoolYearStatus>().notNull().default('planejado'),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // O alvo da FK composta das turmas (a turma de A nunca aponta para o ano de B).
    unique('school_years_id_institution_uq').on(t.id, t.institutionId),
    uniqueIndex('school_years_label_uq').on(t.institutionId, t.label),
    uniqueIndex('school_years_active_uq').on(t.institutionId).where(sql`${t.status} = 'ativo'`),
    check('school_years_status_check', sql`${t.status} in (${sqlList(SCHOOL_YEAR_STATUSES)})`),
    check(
      'school_years_label_check',
      sql`char_length(${t.label}) between 1 and 40 and ${t.label} = btrim(${t.label})`,
    ),
    check('school_years_dates_check', sql`${t.endsOn} > ${t.startsOn}`),
  ],
)

/**
 * A turma ("6º A"), sempre num ano letivo DA MESMA escola (FK composta). Até 40 alunos. A regra do
 * Zappy só é escolhida no ensino médio; até o 9º ano, o ano escolar decide (E6).
 */
export const classes = institutionsSchema.table(
  'classes',
  {
    id: uuid().primaryKey().defaultRandom(),
    institutionId: uuid()
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    schoolYearId: uuid().notNull(),
    name: varchar({ length: 40 }).notNull(),
    grade: text().$type<InstitutionGrade>().notNull(),
    shift: text().$type<SchoolClassShift>().notNull(),
    capacity: smallint().notNull().default(SCHOOL_CLASS_MAX_STUDENTS),
    zappyRule: text().$type<SchoolZappyRule>(),
    /** Trilhas por faixa (T3): a faixa etária escolhida por quem criou a turma. */
    ageBand: text().$type<SchoolClassAgeBand>().notNull(),
    /** Trilhas por faixa (G1): o ranking da turma aparece nos tablets da escola. */
    rankingEnabled: boolean().notNull().default(false),
    /**
     * Multiplayer na escola (23/12/2026): o combinado "Os alunos jogam juntos online". Desligado quando
     * a turma nasce; só com ele ligado os alunos da turma abrem e entram em salas de jogo.
     */
    multiplayerEnabled: boolean().notNull().default(false),
    status: text().$type<SchoolClassStatus>().notNull().default('ativa'),
    endedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // O alvo da FK composta de quem dá aula (e, no E3, da matrícula na turma).
    unique('classes_id_institution_uq').on(t.id, t.institutionId),
    foreignKey({
      name: 'classes_school_year_fk',
      columns: [t.schoolYearId, t.institutionId],
      foreignColumns: [schoolYears.id, schoolYears.institutionId],
    }).onDelete('cascade'),
    uniqueIndex('classes_name_uq').on(t.schoolYearId, t.name),
    index('classes_institution_idx').on(t.institutionId, t.schoolYearId),
    check(
      'classes_name_check',
      sql`char_length(${t.name}) between 1 and 40 and ${t.name} = btrim(${t.name})`,
    ),
    check('classes_grade_check', sql`${t.grade} in (${sqlList(INSTITUTION_GRADES)})`),
    check('classes_shift_check', sql`${t.shift} in (${sqlList(SCHOOL_CLASS_SHIFTS)})`),
    check(
      'classes_capacity_check',
      sql`${t.capacity} between 1 and ${sql.raw(String(SCHOOL_CLASS_MAX_STUDENTS))}`,
    ),
    // A regra do Zappy escolhida só na faixa Visionário (nas outras, a faixa decide; decisão de
    // 07/12/2026, pelo Guia de Perfis Pedagógicos).
    check(
      'classes_zappy_rule_check',
      sql`${t.zappyRule} is null or (${t.zappyRule} in (${sqlList(SCHOOL_ZAPPY_RULES)}) and ${t.ageBand} in (${sqlList([SCHOOL_ZAPPY_CHOSEN_BAND])}))`,
    ),
    check('classes_status_check', sql`${t.status} in (${sqlList(SCHOOL_CLASS_STATUSES)})`),
    check('classes_age_band_check', sql`${t.ageBand} in (${sqlList(SCHOOL_CLASS_AGE_BANDS)})`),
    check('classes_ended_check', sql`(${t.status} = 'encerrada') = (${t.endedAt} is not null)`),
  ],
)

/**
 * Quem dá aula na turma: uma pessoa da equipe da escola (convite aceito de professor ou coordenação;
 * o serviço confere). A FK composta garante que a linha de A nunca aponta para a turma de B. Quem
 * sai da equipe continua aqui como histórico; só conta e aparece como ativo quem tem o convite
 * aceito.
 */
export const classTeachers = institutionsSchema.table(
  'class_teachers',
  {
    classId: uuid().notNull(),
    institutionId: uuid().notNull(),
    userId: uuid().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ name: 'class_teachers_pk', columns: [t.classId, t.userId] }),
    foreignKey({
      name: 'class_teachers_class_fk',
      columns: [t.classId, t.institutionId],
      foreignColumns: [classes.id, classes.institutionId],
    }).onDelete('cascade'),
    index('class_teachers_user_idx').on(t.institutionId, t.userId),
  ],
)

/**
 * O contrato da escola: um plano só, com os alunos incluídos; muda a quantidade de vagas (mínimo 20)
 * e de professores (até 4). As faixas de preço são CONGELADAS no contrato (cópia das do dia). O aviso
 * para sair dá 90 dias (`ends_on = notice_on + 90`). No máximo um contrato em vigor (ativo ou em
 * aviso) por escola (único parcial).
 */
export const contracts = institutionsSchema.table(
  'contracts',
  {
    id: uuid().primaryKey().defaultRandom(),
    institutionId: uuid()
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    status: text().$type<SchoolContractStatus>().notNull().default('rascunho'),
    seats: integer().notNull(),
    maxTeachers: smallint().notNull().default(SCHOOL_MAX_TEACHERS),
    priceBands: jsonb().$type<SchoolPriceBand[]>().notNull(),
    implantationCents: integer().notNull(),
    startsOn: date({ mode: 'string' }).notNull(),
    endsOn: date({ mode: 'string' }),
    noticeOn: date({ mode: 'string' }),
    createdBy: uuid().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // O alvo das FKs compostas das bibliotecas, das cobranças e da implantação.
    unique('contracts_id_institution_uq').on(t.id, t.institutionId),
    uniqueIndex('contracts_in_force_uq')
      .on(t.institutionId)
      .where(sql`${t.status} in (${sqlList(SCHOOL_CONTRACT_IN_FORCE_STATUSES)})`),
    index('contracts_institution_idx').on(t.institutionId, t.createdAt),
    check('contracts_status_check', sql`${t.status} in (${sqlList(SCHOOL_CONTRACT_STATUSES)})`),
    check(
      'contracts_seats_check',
      sql`${t.seats} between ${sql.raw(String(SCHOOL_MIN_SEATS))} and ${sql.raw(String(SCHOOL_MAX_SEATS))}`,
    ),
    check(
      'contracts_max_teachers_check',
      sql`${t.maxTeachers} between 1 and ${sql.raw(String(SCHOOL_MAX_TEACHERS))}`,
    ),
    check(
      'contracts_price_bands_check',
      sql`jsonb_typeof(${t.priceBands}) = 'array' and jsonb_array_length(${t.priceBands}) between 1 and 20`,
    ),
    check('contracts_implantation_check', sql`${t.implantationCents} >= 0`),
    check('contracts_dates_check', sql`${t.endsOn} is null or ${t.endsOn} >= ${t.startsOn}`),
    // O aviso só existe no contrato em aviso ou encerrado; em aviso, sempre com o aviso e o fim.
    check(
      'contracts_notice_check',
      sql`(${t.noticeOn} is null or ${t.status} in ('em_aviso','encerrado')) and (${t.status} <> 'em_aviso' or (${t.noticeOn} is not null and ${t.endsOn} is not null))`,
    ),
  ],
)

/** As bibliotecas contratadas à parte (Biblioteca Escolar), com as turmas cobertas. */
export const contractModules = institutionsSchema.table(
  'contract_modules',
  {
    id: uuid().primaryKey().defaultRandom(),
    contractId: uuid().notNull(),
    institutionId: uuid().notNull(),
    module: text().$type<SchoolModule>().notNull(),
    allClasses: boolean().notNull().default(false),
    /** Os ids das turmas cobertas, quando não são todas (o serviço confere que são da escola). */
    classIds: jsonb().$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    /** Só no módulo Oficinas: os limites contratados (`SchoolWorkshopLimits`, régua no Core). */
    workshopLimits: jsonb().$type<SchoolWorkshopLimits>(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('contract_modules_module_uq').on(t.contractId, t.module),
    foreignKey({
      name: 'contract_modules_contract_fk',
      columns: [t.contractId, t.institutionId],
      foreignColumns: [contracts.id, contracts.institutionId],
    }).onDelete('cascade'),
    check('contract_modules_module_check', sql`${t.module} in (${sqlList(SCHOOL_MODULES)})`),
    check(
      'contract_modules_class_ids_check',
      sql`jsonb_typeof(${t.classIds}) = 'array' and (${t.allClasses} = false or jsonb_array_length(${t.classIds}) = 0)`,
    ),
    // Os limites existem só no módulo Oficinas, e ele sempre os tem.
    check(
      'contract_modules_workshop_limits_check',
      sql`(${t.module} = 'oficinas') = (${t.workshopLimits} is not null and jsonb_typeof(${t.workshopLimits}) = 'object')`,
    ),
  ],
)

/**
 * A delegação de educador das oficinas da escola (oficinas da escola E-2, régua no Core,
 * `school-workshop-delegations.ts`). A gestão ou a coordenação concede a uma pessoa da equipe
 * (convite aceito; o serviço confere) as AÇÕES, as turmas, os formatos e a vigência. Mudar é revogar
 * e conceder outra: a linha revogada fica como histórico e nunca é apagada. Uma delegação em aberto
 * por pessoa na escola.
 */
export const educatorDelegations = institutionsSchema.table(
  'educator_delegations',
  {
    id: uuid().primaryKey().defaultRandom(),
    institutionId: uuid()
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    userId: uuid().notNull(),
    label: text().$type<SchoolEducatorLabel>().notNull(),
    actions: jsonb().$type<SchoolWorkshopAction[]>().notNull(),
    allClasses: boolean().notNull().default(false),
    /** As turmas permitidas, quando não são todas (o serviço confere que são da escola). */
    classIds: jsonb().$type<string[]>().notNull().default(sql`'[]'::jsonb`),
    formats: jsonb().$type<SchoolWorkshopFormat[]>().notNull(),
    startsOn: date({ mode: 'string' }).notNull(),
    endsOn: date({ mode: 'string' }),
    createdBy: uuid().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    revokedAt: timestamp({ withTimezone: true }),
    revokedBy: uuid(),
  },
  (t) => [
    uniqueIndex('educator_delegations_open_uq')
      .on(t.institutionId, t.userId)
      .where(sql`${t.revokedAt} is null`),
    index('educator_delegations_user_idx').on(t.userId),
    check(
      'educator_delegations_label_check',
      sql`${t.label} in (${sqlList(SCHOOL_EDUCATOR_LABELS)})`,
    ),
    // Listas não vazias de valores conhecidos (a régua do Core repete e dá a frase).
    check(
      'educator_delegations_actions_check',
      sql`jsonb_typeof(${t.actions}) = 'array' and jsonb_array_length(${t.actions}) > 0 and ${t.actions} <@ ${sql.raw(`'${JSON.stringify(SCHOOL_WORKSHOP_ACTIONS)}'::jsonb`)}`,
    ),
    check(
      'educator_delegations_formats_check',
      sql`jsonb_typeof(${t.formats}) = 'array' and jsonb_array_length(${t.formats}) > 0 and ${t.formats} <@ ${sql.raw(`'${JSON.stringify(SCHOOL_WORKSHOP_FORMATS)}'::jsonb`)}`,
    ),
    check(
      'educator_delegations_class_ids_check',
      sql`jsonb_typeof(${t.classIds}) = 'array' and (${t.allClasses} = (jsonb_array_length(${t.classIds}) = 0))`,
    ),
    check(
      'educator_delegations_dates_check',
      sql`${t.endsOn} is null or ${t.endsOn} >= ${t.startsOn}`,
    ),
    check(
      'educator_delegations_revoked_check',
      sql`(${t.revokedAt} is null) = (${t.revokedBy} is null)`,
    ),
  ],
)

/**
 * A oferta das oficinas da escola (oficinas da escola E-3, régua no Core,
 * `school-workshop-offerings.ts`): o curso ao vivo publicado pelo Sistema Zero que a escola escolheu,
 * o formato, o título, as orientações de logística e o recorte das aulas na ordem do curso (com os
 * títulos do momento). Nenhum bloco nem parte: o conteúdo é o publicado. O curso não muda (trocar de
 * curso é outra oferta); cada mudança sobe a versão. Nunca é apagada: arquiva.
 */
export const workshopOfferings = institutionsSchema.table(
  'workshop_offerings',
  {
    id: uuid().primaryKey().defaultRandom(),
    institutionId: uuid()
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    courseId: uuid().notNull(),
    courseTitle: varchar({ length: 200 }).notNull(),
    format: text().$type<SchoolWorkshopFormat>().notNull(),
    title: varchar({ length: SCHOOL_WORKSHOP_OFFERING_TITLE_MAX }).notNull(),
    logistics: varchar({ length: SCHOOL_WORKSHOP_OFFERING_LOGISTICS_MAX }).notNull().default(''),
    /** O recorte: `{id, title}` das aulas, na ordem do curso. */
    lessons: jsonb().$type<{ id: string; title: string }[]>().notNull(),
    version: integer().notNull().default(1),
    status: text().$type<SchoolWorkshopOfferingStatus>().notNull().default('ativa'),
    createdBy: uuid().notNull(),
    updatedBy: uuid().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('workshop_offerings_institution_idx').on(t.institutionId, t.status),
    // A agenda (E-4) aponta a oferta DA MESMA escola.
    uniqueIndex('workshop_offerings_institution_uq').on(t.id, t.institutionId),
    check(
      'workshop_offerings_format_check',
      sql`${t.format} in (${sqlList(SCHOOL_WORKSHOP_FORMATS)})`,
    ),
    check(
      'workshop_offerings_status_check',
      sql`${t.status} in (${sqlList(SCHOOL_WORKSHOP_OFFERING_STATUSES)})`,
    ),
    check(
      'workshop_offerings_lessons_check',
      sql`jsonb_typeof(${t.lessons}) = 'array' and jsonb_array_length(${t.lessons}) between 1 and ${sql.raw(String(SCHOOL_WORKSHOP_MAX_LESSONS))}`,
    ),
    check('workshop_offerings_version_check', sql`${t.version} >= 1`),
    check('workshop_offerings_title_check', sql`length(btrim(${t.title})) >= 3`),
  ],
)

/**
 * A agenda das oficinas da escola (oficinas da escola E-4, régua no Core,
 * `school-workshop-schedules.ts`): a oferta na versão agendada, a turma, quem conduz e um encontro
 * por aula. A reserva (teto de salas, turma e pessoas) é conferida pelo serviço sob a trava da
 * escola. Reagendar cria uma linha nova (`previous_id`) e marca a anterior `reagendada`
 * (`replaced_by_id`); cancelar marca `cancelada`. Nunca é apagada. `starts_at`/`ends_at` são o
 * primeiro começo e o último fim, para a busca do choque.
 */
export const workshopSchedules = institutionsSchema.table(
  'workshop_schedules',
  {
    id: uuid().primaryKey().defaultRandom(),
    institutionId: uuid().notNull(),
    offeringId: uuid().notNull(),
    offeringVersion: integer().notNull(),
    offeringTitle: varchar({ length: SCHOOL_WORKSHOP_OFFERING_TITLE_MAX }).notNull(),
    format: text().$type<SchoolWorkshopFormat>().notNull(),
    classId: uuid().notNull(),
    conductorUserIds: jsonb().$type<string[]>().notNull(),
    encounters: jsonb().$type<SchoolWorkshopEncounter[]>().notNull(),
    startsAt: timestamp({ withTimezone: true }).notNull(),
    endsAt: timestamp({ withTimezone: true }).notNull(),
    status: text().$type<SchoolWorkshopScheduleStatus>().notNull().default('agendada'),
    version: integer().notNull().default(1),
    previousId: uuid(),
    replacedById: uuid(),
    createdBy: uuid().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    cancelledAt: timestamp({ withTimezone: true }),
    cancelledBy: uuid(),
    /** E-5: a turma do live desta agenda (o resultado do Members, gravado depois da chamada). */
    materialization: jsonb().$type<SchoolWorkshopMaterialization>(),
    /**
     * E-8: dias de gravação dos encontros online pedidos pela escola (cada família autoriza no
     * Família); `null` = não grava. Fixo na agenda: mudar é reagendar.
     */
    recordingRetentionDays: integer(),
  },
  (t) => [
    foreignKey({
      name: 'workshop_schedules_offering_fk',
      columns: [t.offeringId, t.institutionId],
      foreignColumns: [workshopOfferings.id, workshopOfferings.institutionId],
    }),
    foreignKey({
      name: 'workshop_schedules_class_fk',
      columns: [t.classId, t.institutionId],
      foreignColumns: [classes.id, classes.institutionId],
    }),
    index('workshop_schedules_period_idx').on(t.institutionId, t.status, t.startsAt, t.endsAt),
    check(
      'workshop_schedules_status_check',
      sql`${t.status} in (${sqlList(SCHOOL_WORKSHOP_SCHEDULE_STATUSES)})`,
    ),
    check(
      'workshop_schedules_format_check',
      sql`${t.format} in (${sqlList(SCHOOL_WORKSHOP_FORMATS)})`,
    ),
    // E-8: gravação só no online e de 1 a 90 dias (a régua das oficinas).
    check(
      'workshop_schedules_recording_check',
      sql`${t.recordingRetentionDays} is null or (${t.recordingRetentionDays} between 1 and 90 and ${t.format} <> 'onsite')`,
    ),
    check(
      'workshop_schedules_lists_check',
      sql`jsonb_typeof(${t.conductorUserIds}) = 'array' and jsonb_array_length(${t.conductorUserIds}) between 1 and 4 and jsonb_typeof(${t.encounters}) = 'array' and jsonb_array_length(${t.encounters}) between 1 and ${sql.raw(String(SCHOOL_WORKSHOP_MAX_LESSONS))}`,
    ),
    check('workshop_schedules_period_check', sql`${t.endsAt} > ${t.startsAt}`),
    check('workshop_schedules_version_check', sql`${t.version} >= 1`),
    // Reagendada aponta a nova; cancelada tem quando e quem.
    check(
      'workshop_schedules_replaced_check',
      sql`(${t.status} = 'reagendada') = (${t.replacedById} is not null)`,
    ),
    check(
      'workshop_schedules_cancelled_check',
      sql`(${t.status} = 'cancelada') = (${t.cancelledAt} is not null and ${t.cancelledBy} is not null)`,
    ),
  ],
)

/**
 * As cobranças: a mensalidade de cada mês (o valor sai das faixas congeladas e das vagas do contrato
 * na hora de cobrar) e a implantação, cobrada uma vez. Pix com nota fiscal: o texto do Pix e a chave
 * do arquivo da nota são gravados à mão pela equipe. Uma cobrança não cancelada por tipo e mês; uma
 * implantação não cancelada por contrato.
 */
export const charges = institutionsSchema.table(
  'charges',
  {
    id: uuid().primaryKey().defaultRandom(),
    institutionId: uuid().notNull(),
    contractId: uuid().notNull(),
    kind: text().$type<SchoolChargeKind>().notNull(),
    month: char({ length: 7 }).notNull(),
    seats: integer(),
    amountCents: integer().notNull(),
    dueOn: date({ mode: 'string' }).notNull(),
    status: text().$type<SchoolChargeStatus>().notNull().default('aberta'),
    pixText: text(),
    invoiceStorageKey: varchar({ length: SCHOOL_INVOICE_KEY_MAX }),
    paidAt: timestamp({ withTimezone: true }),
    createdBy: uuid().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      name: 'charges_contract_fk',
      columns: [t.contractId, t.institutionId],
      foreignColumns: [contracts.id, contracts.institutionId],
    }).onDelete('cascade'),
    uniqueIndex('charges_month_uq')
      .on(t.contractId, t.kind, t.month)
      .where(sql`${t.status} <> 'cancelada'`),
    uniqueIndex('charges_implantation_uq')
      .on(t.contractId)
      .where(sql`${t.kind} = 'implantacao' and ${t.status} <> 'cancelada'`),
    index('charges_institution_idx').on(t.institutionId, t.month),
    check('charges_kind_check', sql`${t.kind} in (${sqlList(SCHOOL_CHARGE_KINDS)})`),
    check('charges_status_check', sql`${t.status} in (${sqlList(SCHOOL_CHARGE_STATUSES)})`),
    check('charges_month_check', sql`${t.month} ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'`),
    // A mensalidade sempre diz as vagas cobradas; a implantação não tem vagas.
    check(
      'charges_seats_check',
      sql`(${t.kind} = 'mensal') = (${t.seats} is not null) and (${t.seats} is null or ${t.seats} > 0)`,
    ),
    check('charges_amount_check', sql`${t.amountCents} > 0`),
    check('charges_paid_check', sql`(${t.status} = 'paga') = (${t.paidAt} is not null)`),
    check(
      'charges_pix_text_check',
      sql`${t.pixText} is null or char_length(${t.pixText}) between 1 and ${sql.raw(String(SCHOOL_PIX_TEXT_MAX))}`,
    ),
    check(
      'charges_invoice_key_check',
      sql`${t.invoiceStorageKey} is null or char_length(${t.invoiceStorageKey}) >= 1`,
    ),
  ],
)

/** Os passos e os encontros da implantação da unidade (G2), em ordem. */
export const implantationSteps = institutionsSchema.table(
  'implantation_steps',
  {
    id: uuid().primaryKey().defaultRandom(),
    institutionId: uuid().notNull(),
    contractId: uuid().notNull(),
    kind: text().$type<SchoolImplantationStepKind>().notNull(),
    title: varchar({ length: 120 }).notNull(),
    detail: varchar({ length: SCHOOL_STEP_DETAIL_MAX }),
    scheduledAt: timestamp({ withTimezone: true }),
    doneAt: timestamp({ withTimezone: true }),
    sort: smallint().notNull().default(0),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      name: 'implantation_steps_contract_fk',
      columns: [t.contractId, t.institutionId],
      foreignColumns: [contracts.id, contracts.institutionId],
    }).onDelete('cascade'),
    index('implantation_steps_institution_idx').on(t.institutionId, t.sort),
    check(
      'implantation_steps_kind_check',
      sql`${t.kind} in (${sqlList(SCHOOL_IMPLANTATION_STEP_KINDS)})`,
    ),
    check(
      'implantation_steps_title_check',
      sql`char_length(${t.title}) between 2 and 120 and ${t.title} = btrim(${t.title})`,
    ),
    check('implantation_steps_sort_check', sql`${t.sort} between 0 and 999`),
  ],
)

// ── A matrícula na turma e a importação da planilha (E3) ──────────────────────────────────────
// Sistema Zero Escola, lote E3 (04/12/2026). O vocabulário mora em `@sistemazero/core/institutions`
// (`school-students.ts` e `school-import.ts`). Tabelas na `0019` (gerada) e as políticas de linha e
// as permissões do espaço na `0020_e3_matricula_rls` (escrita à mão): a escola lê e grava as três
// (`SELECT, INSERT, UPDATE`; nunca apaga). ⚠️ A `enrollments` antiga é a inscrição da família pelo
// código (colunas da conta, da criança e da autorização obrigatórias) e não serve para a matrícula
// na turma: a matrícula mora em `class_enrollments`.

/**
 * A planilha enviada pela escola (G8): a prévia guarda as linhas lidas e o resultado de cada uma em
 * `rows` (jsonb, até 500). Salvar refaz a conta com o banco de agora e grava o resultado final; salvar
 * e descartar tiram das linhas o nome, a turma, o nascimento e o e-mail (só ficam a linha e o
 * resultado: os dados ficam no cadastro de quem entrou).
 */
export const importBatches = institutionsSchema.table(
  'import_batches',
  {
    id: uuid().primaryKey().defaultRandom(),
    institutionId: uuid()
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    schoolYearId: uuid().notNull(),
    status: text().$type<SchoolImportBatchStatus>().notNull().default('previa'),
    fileName: varchar({ length: SCHOOL_IMPORT_FILE_NAME_MAX }).notNull(),
    rowCount: integer().notNull(),
    rows: jsonb().$type<StoredImportRow[]>().notNull().default(sql`'[]'::jsonb`),
    createdBy: uuid().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    appliedAt: timestamp({ withTimezone: true }),
  },
  (t) => [
    // O alvo da FK composta do cadastro (o cadastro de A nunca aponta para a planilha de B).
    unique('import_batches_id_institution_uq').on(t.id, t.institutionId),
    foreignKey({
      name: 'import_batches_school_year_fk',
      columns: [t.schoolYearId, t.institutionId],
      foreignColumns: [schoolYears.id, schoolYears.institutionId],
    }).onDelete('cascade'),
    index('import_batches_institution_idx').on(t.institutionId, t.createdAt),
    check(
      'import_batches_status_check',
      sql`${t.status} in (${sqlList(SCHOOL_IMPORT_BATCH_STATUSES)})`,
    ),
    check(
      'import_batches_file_name_check',
      sql`char_length(${t.fileName}) between 1 and ${sql.raw(String(SCHOOL_IMPORT_FILE_NAME_MAX))}`,
    ),
    check(
      'import_batches_row_count_check',
      sql`${t.rowCount} between 0 and ${sql.raw(String(SCHOOL_IMPORT_MAX_ROWS))}`,
    ),
    check(
      'import_batches_rows_check',
      sql`jsonb_typeof(${t.rows}) = 'array' and jsonb_array_length(${t.rows}) <= ${sql.raw(String(SCHOOL_IMPORT_MAX_ROWS))}`,
    ),
    // A data de salvar existe só na salva.
    check(
      'import_batches_applied_check',
      sql`(${t.status} = 'aplicada') = (${t.appliedAt} is not null)`,
    ),
  ],
)

/**
 * O cadastro do aluno na escola, com o mínimo: nome, nascimento, a turma como veio na planilha (e a
 * achada), o e-mail do responsável e a planilha de onde veio. `stable_key` é a chave estável
 * (`ra:<número da secretaria>` ou `nome:<nome sem acento>|<nascimento>`, `schoolLearnerStableKey` do
 * core): um cadastro por chave em cada escola. `name_key` é sempre a do nome e nascimento (a
 * planilha com o número acha o aluno cadastrado antes sem ele).
 */
export const learnerRegistrations = institutionsSchema.table(
  'learner_registrations',
  {
    id: uuid().primaryKey().defaultRandom(),
    institutionId: uuid()
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    stableKey: varchar({ length: 200 }).notNull(),
    nameKey: varchar({ length: 200 }).notNull(),
    fullName: varchar({ length: SCHOOL_LEARNER_NAME_MAX }).notNull(),
    birthDate: date({ mode: 'string' }).notNull(),
    /**
     * A turma como veio na planilha; mudar de turma grava o nome da turma nova (a matrícula aberta
     * continua sendo quem diz a turma de agora).
     */
    className: varchar({ length: 40 }).notNull(),
    /** A turma achada pelo nome na planilha; mudar de turma grava a nova. */
    classId: uuid(),
    guardianEmail: varchar({ length: 254 }),
    sourceBatchId: uuid(),
    status: text().$type<SchoolRegistrationStatus>().notNull().default('nova'),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // O alvo da FK composta da matrícula.
    unique('learner_registrations_id_institution_uq').on(t.id, t.institutionId),
    uniqueIndex('learner_registrations_stable_key_uq').on(t.institutionId, t.stableKey),
    index('learner_registrations_name_key_idx').on(t.institutionId, t.nameKey),
    index('learner_registrations_name_idx').on(t.institutionId, t.fullName),
    // A turma e a planilha da MESMA escola (MATCH SIMPLE: nulo não confere).
    foreignKey({
      name: 'learner_registrations_class_fk',
      columns: [t.classId, t.institutionId],
      foreignColumns: [classes.id, classes.institutionId],
    }),
    foreignKey({
      name: 'learner_registrations_batch_fk',
      columns: [t.sourceBatchId, t.institutionId],
      foreignColumns: [importBatches.id, importBatches.institutionId],
    }),
    check(
      'learner_registrations_status_check',
      sql`${t.status} in (${sqlList(SCHOOL_REGISTRATION_STATUSES)})`,
    ),
    check(
      'learner_registrations_stable_key_check',
      sql`${t.stableKey} ~ '^(ra|nome):' and char_length(${t.stableKey}) between 4 and 200`,
    ),
    check(
      'learner_registrations_name_key_check',
      sql`${t.nameKey} ~ '^nome:' and char_length(${t.nameKey}) between 6 and 200`,
    ),
    check(
      'learner_registrations_full_name_check',
      sql`char_length(${t.fullName}) between ${sql.raw(String(SCHOOL_LEARNER_NAME_MIN))} and ${sql.raw(String(SCHOOL_LEARNER_NAME_MAX))} and ${t.fullName} = btrim(${t.fullName})`,
    ),
    check(
      'learner_registrations_class_name_check',
      sql`char_length(${t.className}) between 1 and 40`,
    ),
    check(
      'learner_registrations_guardian_email_check',
      sql`${t.guardianEmail} is null or (${t.guardianEmail} = lower(${t.guardianEmail}) and position('@' in ${t.guardianEmail}) > 1)`,
    ),
  ],
)

/**
 * A matrícula do aluno numa turma: solicitada (a escola pôs o aluno na turma), ativa (ocupa uma vaga
 * do contrato) e encerrada (com o motivo; os registros saem depois de `delete_after`, 90 dias depois
 * do fim). No máximo uma matrícula aberta por aluno (único parcial). A turma nunca passa de quantos
 * cabem e as ativas nunca passam das vagas do contrato: o serviço confere com a trava das vagas da
 * escola, na mesma transação. FKs compostas: a turma e o cadastro DA MESMA escola.
 */
export const classEnrollments = institutionsSchema.table(
  'class_enrollments',
  {
    id: uuid().primaryKey().defaultRandom(),
    institutionId: uuid()
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    classId: uuid().notNull(),
    registrationId: uuid().notNull(),
    /** O perfil do aluno no Auth (o perfil provisório da escola chega no E5). */
    profileId: uuid(),
    status: text().$type<SchoolEnrollmentStatus>().notNull().default('solicitada'),
    startedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    activatedAt: timestamp({ withTimezone: true }),
    endedAt: timestamp({ withTimezone: true }),
    endedReason: text().$type<SchoolEnrollmentEndReason>(),
    deleteAfter: date({ mode: 'string' }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // E4: o alvo das FKs compostas de quem recebe a atividade (a linha de A nunca aponta para a
    // matrícula de B, nem pelo papel da equipe).
    unique('class_enrollments_id_institution_uq').on(t.id, t.institutionId),
    foreignKey({
      name: 'class_enrollments_class_fk',
      columns: [t.classId, t.institutionId],
      foreignColumns: [classes.id, classes.institutionId],
    }).onDelete('cascade'),
    foreignKey({
      name: 'class_enrollments_registration_fk',
      columns: [t.registrationId, t.institutionId],
      foreignColumns: [learnerRegistrations.id, learnerRegistrations.institutionId],
    }).onDelete('cascade'),
    uniqueIndex('class_enrollments_open_uq')
      .on(t.institutionId, t.registrationId)
      .where(sql`${t.status} in (${sqlList(SCHOOL_ENROLLMENT_OPEN_STATUSES)})`),
    index('class_enrollments_class_idx').on(t.institutionId, t.classId, t.status),
    index('class_enrollments_registration_idx').on(t.institutionId, t.registrationId, t.createdAt),
    // Trilhas por faixa (T3): a turma vigente e o piso de cada perfil, em todas as escolas.
    index('class_enrollments_profile_idx').on(t.profileId).where(sql`${t.profileId} is not null`),
    check(
      'class_enrollments_status_check',
      sql`${t.status} in (${sqlList(SCHOOL_ENROLLMENT_STATUSES)})`,
    ),
    check(
      'class_enrollments_ended_reason_check',
      sql`${t.endedReason} is null or ${t.endedReason} in (${sqlList(SCHOOL_ENROLLMENT_END_REASONS)})`,
    ),
    // A data e o motivo do fim, cada um conferido sozinho contra a situação.
    check(
      'class_enrollments_ended_at_check',
      sql`(${t.status} = 'encerrada') = (${t.endedAt} is not null)`,
    ),
    check(
      'class_enrollments_ended_reason_presence_check',
      sql`(${t.status} = 'encerrada') = (${t.endedReason} is not null)`,
    ),
    // O apagar em 90 dias só existe na encerrada; a ativa sempre diz desde quando.
    check(
      'class_enrollments_delete_after_check',
      sql`${t.deleteAfter} is null or ${t.status} = 'encerrada'`,
    ),
    check(
      'class_enrollments_activated_check',
      sql`${t.status} <> 'ativa' or ${t.activatedAt} is not null`,
    ),
  ],
)

// ── A atividade da escola, os recados e a aula em sala (E4) ───────────────────────────────────
// Sistema Zero Escola, lote E4 (04/12/2026). O vocabulário mora em `@sistemazero/core/institutions`
// (`school-activities.ts`). A atividade é a linha de `assignments` com `class_id` (a `0021`); as
// tabelas novas estão na `0022` (gerada) e as políticas de linha e as permissões do espaço na
// `0023_e4_atividades_rls` (escrita à mão). FKs compostas: tudo aponta para a atividade, a matrícula,
// a conversa e a turma DA MESMA escola (também pelo papel da equipe: a FK ignora as políticas).

/**
 * Quem recebeu a atividade da turma: a matrícula, a revisão do conteúdo e a versão da instrução que
 * valiam quando recebeu (a versão POR ALUNO), a última versão que abriu e se entrou depois (a
 * professora confirmou). O espaço lê, grava ao atribuir e muda só o que o aluno abriu; nunca apaga.
 * `id` é o `recipientId` da origem `institution_assignment` da tentativa no Members.
 */
export const assignmentStudents = institutionsSchema.table(
  'assignment_students',
  {
    id: uuid().notNull().defaultRandom(),
    assignmentId: uuid().notNull(),
    institutionId: uuid().notNull(),
    classEnrollmentId: uuid().notNull(),
    contentRevisionId: uuid().notNull(),
    instructionVersion: integer().notNull(),
    seenInstructionVersion: integer(),
    firstOpenedAt: timestamp({ withTimezone: true }),
    /** Entrou na turma depois de a atividade abrir e recebeu pela confirmação da professora. */
    lateJoin: boolean().notNull().default(false),
    addedBy: uuid().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ name: 'assignment_students_pk', columns: [t.assignmentId, t.classEnrollmentId] }),
    unique('assignment_students_id_uq').on(t.id),
    // O alvo da FK composta da conversa (a conversa só existe com quem recebeu, na mesma escola).
    unique('assignment_students_target_uq').on(
      t.assignmentId,
      t.classEnrollmentId,
      t.institutionId,
    ),
    foreignKey({
      name: 'assignment_students_assignment_fk',
      columns: [t.assignmentId, t.institutionId],
      foreignColumns: [assignments.id, assignments.institutionId],
    }).onDelete('cascade'),
    foreignKey({
      name: 'assignment_students_enrollment_fk',
      columns: [t.classEnrollmentId, t.institutionId],
      foreignColumns: [classEnrollments.id, classEnrollments.institutionId],
    }).onDelete('cascade'),
    index('assignment_students_enrollment_idx').on(t.institutionId, t.classEnrollmentId),
    check(
      'assignment_students_versions_check',
      sql`${t.instructionVersion} >= 0 and (${t.seenInstructionVersion} is null or ${t.seenInstructionVersion} >= 0)`,
    ),
    check(
      'assignment_students_opened_check',
      sql`(${t.seenInstructionVersion} is null) = (${t.firstOpenedAt} is null)`,
    ),
  ],
)

/**
 * As versões da instrução da atividade: cada mudança grava uma versão nova (só se acrescenta; o
 * espaço lê e grava, nunca muda nem apaga). A versão de agora fica em
 * `assignments.instruction_version`.
 */
export const assignmentPedagogicalObservations = institutionsSchema.table(
  'assignment_pedagogical_observations',
  {
    id: uuid().notNull(),
    revision: integer().notNull(),
    institutionId: uuid().notNull(),
    assignmentId: uuid().notNull(),
    classEnrollmentId: uuid().notNull(),
    record: jsonb()
      .$type<import('@sistemazero/core/pedagogical-observations').PedagogicalObservationRevision>()
      .notNull(),
  },
  (t) => [
    primaryKey({ name: 'assignment_pedagogical_observations_pk', columns: [t.id, t.revision] }),
    foreignKey({
      name: 'assignment_pedagogical_observations_recipient_fk',
      columns: [t.assignmentId, t.classEnrollmentId, t.institutionId],
      foreignColumns: [
        assignmentStudents.assignmentId,
        assignmentStudents.classEnrollmentId,
        assignmentStudents.institutionId,
      ],
    }).onDelete('cascade'),
    index('assignment_pedagogical_observations_recipient_idx').on(
      t.institutionId,
      t.assignmentId,
      t.classEnrollmentId,
    ),
    check('assignment_pedagogical_observations_revision_check', sql`${t.revision} >= 1`),
  ],
)

export const assignmentPedagogicalPlans = institutionsSchema.table(
  'assignment_pedagogical_plans',
  {
    assignmentId: uuid().notNull(),
    institutionId: uuid().notNull(),
    revision: integer().notNull(),
    plan: jsonb().$type<import('@sistemazero/core/pedagogical-planning').GuidePlanning>().notNull(),
    instructionVersion: integer().notNull(),
    createdBy: uuid().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ name: 'assignment_pedagogical_plans_pk', columns: [t.assignmentId, t.revision] }),
    foreignKey({
      name: 'assignment_pedagogical_plans_assignment_fk',
      columns: [t.assignmentId, t.institutionId],
      foreignColumns: [assignments.id, assignments.institutionId],
    }).onDelete('cascade'),
    check(
      'assignment_pedagogical_plans_revision_check',
      sql`${t.revision} >= 1 and ${t.instructionVersion} >= 0`,
    ),
  ],
)

export const assignmentInstructions = institutionsSchema.table(
  'assignment_instructions',
  {
    assignmentId: uuid().notNull(),
    institutionId: uuid().notNull(),
    version: integer().notNull(),
    body: text().notNull(),
    createdBy: uuid().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ name: 'assignment_instructions_pk', columns: [t.assignmentId, t.version] }),
    foreignKey({
      name: 'assignment_instructions_assignment_fk',
      columns: [t.assignmentId, t.institutionId],
      foreignColumns: [assignments.id, assignments.institutionId],
    }).onDelete('cascade'),
    check('assignment_instructions_version_check', sql`${t.version} >= 1`),
    check(
      'assignment_instructions_body_check',
      sql`char_length(${t.body}) between 1 and ${sql.raw(String(SCHOOL_ACTIVITY_INSTRUCTION_MAX))}`,
    ),
  ],
)

/**
 * A conversa de uma atividade com um aluno (uma por atividade e matrícula). Só existe com quem
 * recebeu (FK composta para `assignment_students`). O espaço lê e cria; nunca muda nem apaga.
 */
export const assignmentThreads = institutionsSchema.table(
  'assignment_threads',
  {
    id: uuid().primaryKey().defaultRandom(),
    institutionId: uuid().notNull(),
    assignmentId: uuid().notNull(),
    classEnrollmentId: uuid().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // O alvo da FK composta dos recados.
    unique('assignment_threads_id_institution_uq').on(t.id, t.institutionId),
    unique('assignment_threads_target_uq').on(t.assignmentId, t.classEnrollmentId),
    foreignKey({
      name: 'assignment_threads_student_fk',
      columns: [t.assignmentId, t.classEnrollmentId, t.institutionId],
      foreignColumns: [
        assignmentStudents.assignmentId,
        assignmentStudents.classEnrollmentId,
        assignmentStudents.institutionId,
      ],
    }).onDelete('cascade'),
  ],
)

/**
 * Os recados da conversa: a professora e o aluno escrevem (a família só lê). Até 2.000 caracteres.
 * `read_by_student_at` só no recado da professora; `read_by_teacher_at`, só no do aluno. O espaço
 * lê, grava e muda SÓ as duas colunas de leitura (permissão por coluna na `0023`).
 */
export const assignmentMessages = institutionsSchema.table(
  'assignment_messages',
  {
    id: uuid().primaryKey().defaultRandom(),
    institutionId: uuid().notNull(),
    threadId: uuid().notNull(),
    authorKind: text().$type<SchoolMessageAuthorKind>().notNull(),
    /**
     * Lote K: `ajuda` é o "Chamar a professora" do tablet (K3), só do aluno; `recado`, o de sempre.
     * Nunca muda (a `0023` só deixa o espaço mudar as duas colunas de leitura).
     */
    kind: text().$type<SchoolMessageKind>().notNull().default('recado'),
    /** A conta da professora, ou o perfil do aluno (o perfil provisório da escola chega no E5). */
    authorUserId: uuid().notNull(),
    body: text().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    readByStudentAt: timestamp({ withTimezone: true }),
    readByTeacherAt: timestamp({ withTimezone: true }),
  },
  (t) => [
    foreignKey({
      name: 'assignment_messages_thread_fk',
      columns: [t.threadId, t.institutionId],
      foreignColumns: [assignmentThreads.id, assignmentThreads.institutionId],
    }).onDelete('cascade'),
    index('assignment_messages_thread_idx').on(t.threadId, t.createdAt),
    check(
      'assignment_messages_author_kind_check',
      sql`${t.authorKind} in (${sqlList(SCHOOL_MESSAGE_AUTHOR_KINDS)})`,
    ),
    check(
      'assignment_messages_body_check',
      sql`char_length(${t.body}) between 1 and ${sql.raw(String(SCHOOL_MESSAGE_MAX))}`,
    ),
    check(
      'assignment_messages_read_check',
      sql`(${t.readByStudentAt} is null or ${t.authorKind} = 'professor') and (${t.readByTeacherAt} is null or ${t.authorKind} = 'aluno')`,
    ),
    // Lote K: um chamado aberto (sem a professora ler) por conversa. Dois toques ao mesmo tempo no
    // tablet caem aqui, e o segundo devolve o mesmo chamado.
    uniqueIndex('assignment_messages_open_help_uq')
      .on(t.threadId)
      .where(sql`${t.kind} = 'ajuda' and ${t.readByTeacherAt} is null`),
    // Lote K: o chamado é só do aluno (à prova de NULL: o `kind` é NOT NULL).
    check(
      'assignment_messages_kind_check',
      sql`${t.kind} in (${sqlList(SCHOOL_MESSAGE_KINDS)}) and (${t.kind} = 'recado' or ${t.authorKind} = 'aluno')`,
    ),
  ],
)

/**
 * A aula em sala (P6): aberta pela professora da turma (ou pela gestão e coordenação), com o fim
 * marcado (`closes_at`, até 4 horas no banco; o serviço usa o teto do env) e o fim de verdade
 * (`closed_at`). A janela do Zappy (`zappy_window`) só vale onde a regra da turma é "quando o
 * professor liga" (do 6º ao 9º): liga durante a aula e desliga no fim (encerrar ou chegar o fim
 * marcado). No máximo uma aula aberta por turma (único parcial). O espaço lê, abre e muda.
 */
export const classSessions = institutionsSchema.table(
  'class_sessions',
  {
    id: uuid().primaryKey().defaultRandom(),
    institutionId: uuid().notNull(),
    classId: uuid().notNull(),
    /** A atividade da turma que a aula usa (opcional). */
    assignmentId: uuid(),
    openedBy: uuid().notNull(),
    openedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    closesAt: timestamp({ withTimezone: true }).notNull(),
    closedAt: timestamp({ withTimezone: true }),
    /** Quem encerrou (nulo quando o fim marcado chegou sozinho). */
    closedBy: uuid(),
    zappyWindow: boolean().notNull().default(false),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      name: 'class_sessions_class_fk',
      columns: [t.classId, t.institutionId],
      foreignColumns: [classes.id, classes.institutionId],
    }).onDelete('cascade'),
    // A atividade DA MESMA escola (MATCH SIMPLE: a aula sem atividade passa).
    foreignKey({
      name: 'class_sessions_assignment_fk',
      columns: [t.assignmentId, t.institutionId],
      foreignColumns: [assignments.id, assignments.institutionId],
    }).onDelete('cascade'),
    uniqueIndex('class_sessions_open_uq').on(t.classId).where(sql`${t.closedAt} is null`),
    index('class_sessions_class_idx').on(t.institutionId, t.classId, t.openedAt),
    check(
      'class_sessions_closes_check',
      sql`${t.closesAt} > ${t.openedAt} and ${t.closesAt} <= ${t.openedAt} + interval '${sql.raw(String(SCHOOL_SESSION_MAX_MINUTES))} minutes'`,
    ),
    check(
      'class_sessions_closed_check',
      sql`${t.closedAt} is null or ${t.closedAt} >= ${t.openedAt}`,
    ),
    // A janela do Zappy desliga no fim da aula.
    check('class_sessions_zappy_check', sql`${t.closedAt} is null or ${t.zappyWindow} = false`),
  ],
)

/**
 * Lote M do Sistema Zero Escola: a junção do perfil da escola (S) no perfil da família (F), lado do
 * serviço das escolas. Uma linha por junção do Auth (só da equipe: o espaço da escola não lê), com o
 * consentimento, o inventário conferido, o livro de cada linha movida (a de antes e a de depois) e os
 * recibos. `institution_id` é a escola da matrícula (nula quando S não tem matrícula aqui).
 */
export const profileMergeReceipts = institutionsSchema.table(
  'profile_merge_receipts',
  {
    runId: uuid().primaryKey(),
    institutionId: uuid(),
    sourceProfileId: uuid().notNull(),
    targetProfileId: uuid().notNull(),
    state: text().$type<'applied' | 'reverted'>().notNull(),
    consentHash: text().notNull(),
    inventoryHash: text(),
    rows: jsonb().$type<unknown[]>().notNull(),
    applyReceipt: jsonb().$type<Record<string, unknown>>(),
    revertReceipt: jsonb().$type<Record<string, unknown>>(),
    appliedAt: timestamp({ withTimezone: true, precision: 6 }),
    revertedAt: timestamp({ withTimezone: true, precision: 6 }),
  },
  (t) => [
    index('profile_merge_receipts_source_idx').on(t.sourceProfileId),
    check(
      'profile_merge_receipts_state_check',
      sql`${t.state} in ('applied','reverted') and (${t.state} = 'reverted') = (${t.revertedAt} is not null) and ${t.consentHash} ~ '^[0-9a-f]{64}$' and ${t.sourceProfileId} <> ${t.targetProfileId}`,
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
  schoolYears,
  classes,
  classTeachers,
  contracts,
  contractModules,
  educatorDelegations,
  workshopOfferings,
  workshopSchedules,
  charges,
  implantationSteps,
  importBatches,
  learnerRegistrations,
  classEnrollments,
  assignmentStudents,
  assignmentInstructions,
  assignmentPedagogicalPlans,
  assignmentPedagogicalObservations,
  assignmentThreads,
  assignmentMessages,
  classSessions,
  profileMergeReceipts,
}
