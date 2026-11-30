import { FAMILY_PLAN_PRODUCT_SKUS, type FamilyPlanProductSku } from '@sistemazero/core/family-tier'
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
  COURTESY_END_REASONS,
  COURTESY_GRANT_STATUSES,
  COURTESY_INDICATED_VIA,
  COURTESY_MAX_SLOTS,
  COURTESY_OPEN_STATUSES,
  COURTESY_STATUSES,
  type CourtesyEndReason,
  type CourtesyGrantStatus,
  type CourtesyIndicatedVia,
  type CourtesyStatus,
  ENROLLMENT_PLAN_SOURCES,
  type EnrollmentPlanSource,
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

/** O código que a família digita na página pública (lote 14). Único em toda a plataforma. */
export const institutionCodes = institutionsSchema.table(
  'institution_codes',
  {
    id: uuid().primaryKey().defaultRandom(),
    institutionId: uuid()
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    code: varchar({ length: 32 }).notNull(),
    status: text().$type<'active' | 'disabled'>().notNull().default('active'),
    createdBy: uuid().notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    disabledAt: timestamp({ withTimezone: true }),
  },
  (t) => [
    uniqueIndex('institution_codes_code_uq').on(t.code),
    index('institution_codes_institution_idx').on(t.institutionId),
    check(
      'institution_codes_code_check',
      sql`${t.code} ~ '^[A-Z0-9][A-Z0-9-]{2,30}[A-Z0-9]$' and position('--' in ${t.code}) = 0`,
    ),
    check('institution_codes_status_check', sql`${t.status} in ('active','disabled')`),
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
 * A inscrição da família pelo código (lote 14). A instituição lê esta tabela (o espaço dela tem
 * `SELECT, INSERT, UPDATE`), mas as rotas do espaço só mostram `confirmada` e `encerrada` (lotes 16
 * e 19): a pendente e a cancelada contariam quem ainda não pagou.
 * - `child_ref`: `profile:<uuid>` (criança da conta) ou `novo:<sha256 hex de lower(NFC(nome))|nasc>`
 *   (criança nova, ainda sem perfil); vira `profile:<uuid>` na confirmação. Uma inscrição ABERTA
 *   por criança em cada instituição (o único parcial).
 * - `child_birth_date`: só da criança nova ainda sem perfil; apagado na confirmação (e ao cancelar).
 * - `authorization_text`: o texto que a pessoa leu, montado no servidor (`enrollmentAuthorization`).
 */
export const enrollments = institutionsSchema.table(
  'enrollments',
  {
    id: uuid().primaryKey().defaultRandom(),
    institutionId: uuid()
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    codeId: uuid()
      .notNull()
      .references(() => institutionCodes.id, { onDelete: 'cascade' }),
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
    // Lote 16: o alvo da FK composta da cortesia (a cortesia de A nunca aponta para a inscrição de
    // B, nem pelo papel da equipe: a FK ignora as políticas de linha, por isso é composta).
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

/**
 * De onde veio o plano da inscrição confirmada (lote 14). ⚠️ A instituição NÃO lê esta tabela: o
 * espaço dela não tem permissão (o banco recusa), e a contagem das famílias pagantes (lote 16) roda
 * no papel da equipe e sai só como número. Um pagamento conta para uma instituição só (o único
 * parcial por `lead_id`): as outras inscrições do mesmo checkout ficam com `plano-existente`.
 * Lote 16: `cortesia` (o aceite do plano de cortesia, gravado pelo próprio serviço; o funil nunca
 * a manda). O `pagamento` vence a `plano-existente` e a `cortesia` na mesma inscrição.
 */
export const enrollmentPlans = institutionsSchema.table(
  'enrollment_plans',
  {
    enrollmentId: uuid()
      .primaryKey()
      .references(() => enrollments.id, { onDelete: 'cascade' }),
    institutionId: uuid()
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    accountId: uuid().notNull(),
    planSource: text().$type<EnrollmentPlanSource>().notNull(),
    planSku: text().$type<FamilyPlanProductSku>().notNull(),
    offerSlug: varchar({ length: 140 }),
    /** A compra no funil (o `lead` do checkout da conta). */
    leadId: uuid(),
    confirmedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('enrollment_plans_institution_idx').on(t.institutionId, t.planSource),
    uniqueIndex('enrollment_plans_lead_payment_uq')
      .on(t.leadId)
      .where(sql`${t.planSource} = 'pagamento'`),
    check(
      'enrollment_plans_source_check',
      sql`${t.planSource} in (${sqlList(ENROLLMENT_PLAN_SOURCES)})`,
    ),
    check(
      'enrollment_plans_sku_check',
      sql`${t.planSku} in (${sqlList(FAMILY_PLAN_PRODUCT_SKUS)})`,
    ),
    check(
      'enrollment_plans_lead_check',
      sql`${t.planSource} <> 'pagamento' or ${t.leadId} is not null`,
    ),
  ],
)

// ── O plano de cortesia (lote 16) ───────────────────────────────────────────────────────────
// Contrato em `docs/familias-e-escolas/contratos/lote-16-cortesia.md` (seção 5). Políticas de
// linha e permissões do espaço na migration `0006_courtesies_rls` (escrita à mão).

/** O formato `AAAA-MM` do mês liberado (o mês de São Paulo). */
const MONTH_PATTERN = "'^[0-9]{4}-(0[1-9]|1[0-2])$'"

/**
 * A contagem do dia das famílias pagantes pelo código (um número por instituição, sem histórico).
 * Quem grava é a equipe (o ciclo diário); o espaço da instituição só LÊ.
 */
export const courtesyCounts = institutionsSchema.table(
  'courtesy_counts',
  {
    institutionId: uuid()
      .primaryKey()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    payingFamilies: integer().notNull().default(0),
    /** O dia de São Paulo da contagem. */
    countedOn: date({ mode: 'string' }).notNull(),
    countedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check('courtesy_counts_paying_families_check', sql`${t.payingFamilies} >= 0`)],
)

/**
 * Cada plano de cortesia (a indicação e o que vem depois). O espaço da instituição lê, indica,
 * cancela e para a renovação (`SELECT, INSERT, UPDATE`). A FK composta da inscrição garante que a
 * cortesia de A nunca aponta para a inscrição de B. Os únicos parciais das ABERTAS (`indicada` e
 * `ativa`) seguram a vaga, o e-mail, a conta e a inscrição: nenhuma cortesia é dada duas vezes.
 */
export const courtesies = institutionsSchema.table(
  'courtesies',
  {
    id: uuid().primaryKey().defaultRandom(),
    institutionId: uuid()
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    slot: smallint().notNull(),
    status: text().$type<CourtesyStatus>().notNull().default('indicada'),
    /** O e-mail do responsável (normalizado: aparado e minúsculo). */
    email: varchar({ length: 254 }).notNull(),
    /** O nome da criança que a instituição escreveu na indicação. */
    childName: varchar({ length: 80 }).notNull(),
    indicatedVia: text().$type<CourtesyIndicatedVia>().notNull(),
    /** A conta de quem indicou (da instituição ou da equipe). */
    indicatedBy: uuid().notNull(),
    indicatedByName: varchar({ length: 160 }),
    indicatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    inviteExpiresAt: timestamp({ withTimezone: true }).notNull(),
    /** A conta da família, presa no aceite. */
    accountId: uuid(),
    /** A inscrição da criança, presa no aceite (FK composta com a instituição). */
    enrollmentId: uuid(),
    acceptedAt: timestamp({ withTimezone: true }),
    /** O último mês liberado (`AAAA-MM`). */
    grantedMonth: varchar({ length: 7 }),
    /** A validade do último mês liberado (`courtesyAccessUntil`). */
    accessUntil: timestamp({ withTimezone: true }),
    renewalStoppedAt: timestamp({ withTimezone: true }),
    renewalStoppedBy: uuid(),
    endingNotifiedAt: timestamp({ withTimezone: true }),
    endedAt: timestamp({ withTimezone: true }),
    endedReason: text().$type<CourtesyEndReason>(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    foreignKey({
      name: 'courtesies_enrollment_fk',
      columns: [t.enrollmentId, t.institutionId],
      foreignColumns: [enrollments.id, enrollments.institutionId],
    }).onDelete('cascade'),
    uniqueIndex('courtesies_open_slot_uq')
      .on(t.institutionId, t.slot)
      .where(sql`${t.status} in (${sqlList(COURTESY_OPEN_STATUSES)})`),
    uniqueIndex('courtesies_open_email_uq')
      .on(t.institutionId, t.email)
      .where(sql`${t.status} in (${sqlList(COURTESY_OPEN_STATUSES)})`),
    uniqueIndex('courtesies_open_account_uq')
      .on(t.institutionId, t.accountId)
      .where(
        sql`${t.status} in (${sqlList(COURTESY_OPEN_STATUSES)}) and ${t.accountId} is not null`,
      ),
    uniqueIndex('courtesies_open_enrollment_uq')
      .on(t.enrollmentId)
      .where(
        sql`${t.status} in (${sqlList(COURTESY_OPEN_STATUSES)}) and ${t.enrollmentId} is not null`,
      ),
    index('courtesies_institution_idx').on(t.institutionId, t.indicatedAt),
    index('courtesies_cycle_idx').on(t.status, t.accessUntil),
    check(
      'courtesies_slot_check',
      sql`${t.slot} between 1 and ${sql.raw(String(COURTESY_MAX_SLOTS))}`,
    ),
    check('courtesies_status_check', sql`${t.status} in (${sqlList(COURTESY_STATUSES)})`),
    check(
      'courtesies_email_check',
      sql`${t.email} = lower(${t.email}) and position('@' in ${t.email}) > 1`,
    ),
    check('courtesies_child_name_check', sql`char_length(btrim(${t.childName})) >= 3`),
    check(
      'courtesies_indicated_via_check',
      sql`${t.indicatedVia} in (${sqlList(COURTESY_INDICATED_VIA)})`,
    ),
    check(
      'courtesies_granted_month_check',
      sql`${t.grantedMonth} is null or ${t.grantedMonth} ~ ${sql.raw(MONTH_PATTERN)}`,
    ),
    check(
      'courtesies_ended_reason_check',
      sql`${t.endedReason} is null or ${t.endedReason} in (${sqlList(COURTESY_END_REASONS)})`,
    ),
    // A `ativa` sempre com a conta, a inscrição, a data do aceite e o mês liberado.
    check(
      'courtesies_active_check',
      sql`${t.status} <> 'ativa' or (${t.accountId} is not null and ${t.enrollmentId} is not null and ${t.acceptedAt} is not null and ${t.grantedMonth} is not null and ${t.accessUntil} is not null)`,
    ),
    // A data e o motivo do fim existem só nas finais (e a final sempre com os dois). Cada coluna é
    // conferida sozinha: com o par junto, uma aberta aceitaria só a data ou só o motivo.
    check(
      'courtesies_ended_check',
      sql`(${t.status} in ('encerrada','cancelada')) = (${t.endedAt} is not null) and (${t.status} in ('encerrada','cancelada')) = (${t.endedReason} is not null)`,
    ),
    // O mês liberado e a validade andam juntos.
    check(
      'courtesies_granted_check',
      sql`(${t.grantedMonth} is null) = (${t.accessUntil} is null)`,
    ),
  ],
)

/**
 * Cada mês liberado no members (`grant-manual`). ⚠️ Só a equipe: o espaço da instituição não tem
 * permissão nenhuma (como `enrollment_plans`). A PK `(courtesy_id, month)` faz cada mês ser
 * liberado uma vez só, também entre réplicas.
 */
export const courtesyGrants = institutionsSchema.table(
  'courtesy_grants',
  {
    courtesyId: uuid()
      .notNull()
      .references(() => courtesies.id, { onDelete: 'cascade' }),
    institutionId: uuid()
      .notNull()
      .references(() => institutions.id, { onDelete: 'cascade' }),
    month: varchar({ length: 7 }).notNull(),
    /** O `sourceId` mandado ao members (`institution:<inst>:cortesia:<cortesia>:<AAAA-MM>`). */
    sourceId: varchar({ length: 120 }).notNull(),
    deliveryId: varchar({ length: 120 }).notNull(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    status: text().$type<CourtesyGrantStatus>().notNull().default('pendente'),
    attempts: integer().notNull().default(0),
    /** O último status HTTP da borda. */
    lastStatus: integer(),
    grantedAt: timestamp({ withTimezone: true }),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    primaryKey({ name: 'courtesy_grants_pk', columns: [t.courtesyId, t.month] }),
    check('courtesy_grants_month_check', sql`${t.month} ~ ${sql.raw(MONTH_PATTERN)}`),
    check(
      'courtesy_grants_status_check',
      sql`${t.status} in (${sqlList(COURTESY_GRANT_STATUSES)})`,
    ),
    check(
      'courtesy_grants_granted_check',
      sql`(${t.status} = 'liberada') = (${t.grantedAt} is not null)`,
    ),
  ],
)

// ── A tarefa e o plano combinado (lote 18) ──────────────────────────────────────────────────
// Contrato em `docs/familias-e-escolas/contratos/lote-18-tarefas.md` (seção 7.2). Políticas de
// linha e permissões do espaço na migration `0010_assignments_rls` (escrita à mão). O vocabulário
// vai em texto com CHECK (nenhum `ALTER TYPE`).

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
  institutionCodes,
  invitations,
  staffEntries,
  enrollments,
  enrollmentPlans,
  courtesyCounts,
  courtesies,
  courtesyGrants,
  assignments,
  assignmentRecipients,
  assignmentResults,
  identityIntents,
  enrollmentAuthorizationDecisions,
}
