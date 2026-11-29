import { FAMILY_PLAN_PRODUCT_SKUS, type FamilyPlanProductSku } from '@sistemazero/core/family-tier'
import {
  ENROLLMENT_PLAN_SOURCES,
  type EnrollmentPlanSource,
  INSTITUTION_ENROLLMENT_ENDED_BY,
  INSTITUTION_ENROLLMENT_OPEN_STATUSES,
  INSTITUTION_ENROLLMENT_STATUSES,
  INSTITUTION_GRADES,
  type InstitutionContractMode,
  type InstitutionEnrollmentEndedBy,
  type InstitutionEnrollmentStatus,
  type InstitutionGrade,
  type InstitutionKind,
  type InstitutionStaffRole,
  type InstitutionStatus,
} from '@sistemazero/core/institutions'
import { sql } from 'drizzle-orm'
import {
  check,
  date,
  index,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'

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
  },
  (t) => [
    index('enrollments_institution_idx').on(t.institutionId, t.createdAt),
    index('enrollments_account_idx').on(t.accountId, t.createdAt),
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
  ],
)

/**
 * De onde veio o plano da inscrição confirmada (lote 14). ⚠️ A instituição NÃO lê esta tabela: o
 * espaço dela não tem permissão (o banco recusa), e a contagem das famílias pagantes (lote 16) roda
 * no papel da equipe e sai só como número. Um pagamento conta para uma instituição só (o único
 * parcial por `lead_id`): as outras inscrições do mesmo checkout ficam com `plano-existente`.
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

export const schema = {
  institutions,
  institutionCodes,
  invitations,
  staffEntries,
  enrollments,
  enrollmentPlans,
}
