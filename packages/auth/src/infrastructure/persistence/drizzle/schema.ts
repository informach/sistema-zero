import type { GrantSource } from '@sistemazero/core/access-rights'
import {
  ASSURANCE_METHODS,
  ASSURANCE_OUTCOMES,
  ASSURANCE_PURPOSES,
  ASSURANCE_WITHDRAW_REASONS,
  type AssuranceRules,
} from '@sistemazero/core/assurance'
import {
  CONSENT_POLICY_WITHDRAW_REASONS,
  CONSENT_PURPOSES,
  type ConsentAuthorKind,
  type ConsentPurpose,
} from '@sistemazero/core/consents'
import type { AdultLearnerDelegablePermission } from '@sistemazero/core/family-continuity'
import {
  FAMILY_MEMBER_PERMISSIONS,
  type FamilyMemberPermission,
  PROFILE_GUARDIAN_PERMISSIONS,
  type ProfileGuardianPermission,
} from '@sistemazero/core/family-identity'
import type {
  GuardianReviewEffect,
  GuardianReviewOperation,
} from '@sistemazero/core/family-identity/guardian-review'
import {
  ADULT_NICKNAME_MAX,
  ADULT_NICKNAME_MIN,
  FAMILY_EXIT_KINDS,
  FAMILY_EXIT_REVIEW_REASONS,
  FAMILY_WELCOME_AUDIENCES,
} from '@sistemazero/core/family-membership'
import { GUARDIANSHIP_POLICY_WITHDRAW_REASONS } from '@sistemazero/core/guardianship'
import {
  INSTITUTION_GRADES,
  INSTITUTION_KINDS,
  INSTITUTION_LINK_ROLES,
  INSTITUTION_LINK_STATUSES,
  SCHOOL_BADGE_NICKNAME_MAX,
  SCHOOL_DEVICE_CODE_TTL_MINUTES,
  SCHOOL_DEVICE_LABEL_MAX,
  SCHOOL_DEVICE_LABEL_MIN,
  SCHOOL_DEVICE_LOCATION_MAX,
  SCHOOL_SESSION_MAX_HOURS,
  SCHOOL_TICKET_MAX_BIRTH_DATE_FAILURES,
  SCHOOL_TICKET_REDEMPTION_MODES,
  SCHOOL_TICKET_VALID_DAYS,
} from '@sistemazero/core/institutions'
import {
  PROFILE_MERGE_ORIGINS,
  PROFILE_MERGE_REASONS,
  PROFILE_MERGE_STAFF_CASE_POLICY,
  PROFILE_MERGE_STATES,
} from '@sistemazero/core/profile-merge'
import type {
  DesktopSessionClaim,
  KidsSessionClaim,
  RegularSessionApp,
} from '@sistemazero/core/security'
import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  jsonb,
  type PgTableExtraConfigValue,
  pgSchema,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import {
  FAMILY_IDENTITY_BACKFILL_ITEM_STATES,
  FAMILY_IDENTITY_BACKFILL_REASONS,
} from '../../../domain/family/family-identity-backfill'
import { INSTITUTION_LINK_SUBJECT_KINDS } from '../../../domain/institution-links/institution-link'

// Este package compartilha o MESMO Postgres do payments/funnel, mas é dono do
// schema `auth` (isolamento por `pgSchema`). Todo o DDL gerado fica em `auth.*`.
export const auth = pgSchema('auth')

// O valor `professor` entrou na melhoria do admin (Lote 16); a lista segue a de `USER_ROLES`.
export const userRoleEnum = auth.enum('user_role', [
  'superadmin',
  'admin',
  'staff',
  'professor',
  'customer',
])
export const userStatusEnum = auth.enum('user_status', [
  'active',
  'pending',
  'suspended',
  'blocked',
])
export const otpPurposeEnum = auth.enum('otp_purpose', ['sign_in', 'password_reset', 'step_up'])
export const profileStatusEnum = auth.enum('profile_status', ['active', 'archived'])

/** Usuários (identidade). A senha é guardada apenas como hash argon2id. */
export const users = auth.table(
  'users',
  {
    id: uuid('id').primaryKey(),
    // Versão p/ concorrência otimista (forward-compat com updates de perfil).
    version: integer('version').notNull().default(0),
    // Normalizado lowercase/trim na aplicação; índice único garante unicidade.
    email: text('email').notNull(),
    passwordHash: text('password_hash').notNull(),
    firstName: text('first_name').notNull(),
    lastName: text('last_name').notNull(),
    role: userRoleEnum('role').notNull().default('customer'),
    status: userStatusEnum('status').notNull().default('active'),
    // Opcionais.
    phone: text('phone'),
    // Origem do cadastro (app/canal: funnel/web/mobile/admin).
    signupSource: text('signup_source'),
    // URL pública da foto de perfil (upload feito pelo app cliente; ex.: R2).
    avatarUrl: text('avatar_url'),
    // Quando o dono DEFINIU a própria senha (cadastro/reset/troca). `null` nas contas
    // de CONVITE (admin) e COMPRA (funil), cuja senha é aleatória/dummy. Desde 15/11/2026
    // a senha é opcional para o cliente: o login por código vale com ou sem ela.
    passwordSetAt: timestamp('password_set_at', { withTimezone: true }),
    // A PRIMEIRA vez que o dono entrou (senha ou código do e-mail; nunca suporte nem a
    // criança). Com a senha opcional, "ativou a conta" = criou senha OU já entrou.
    firstSignInAt: timestamp('first_sign_in_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('users_email_uq').on(t.email),
    // Busca unificada do painel por responsável (nome completo ou e-mail).
    index('users_admin_search_trgm_idx').using(
      'gin',
      sql`(${t.firstName} || ' ' || ${t.lastName} || ' ' || ${t.email}) gin_trgm_ops`,
    ),
  ],
)

/**
 * Recibo da exclusão física. Não tem FK de propósito: sobrevive ao usuário e
 * torna retries distinguíveis de IDs que nunca existiram.
 */
export const accountDeletionPreparations = auth.table('account_deletion_preparations', {
  // Sem FK: a intenção sobrevive à remoção e impede reutilização do mesmo sujeito.
  userId: uuid('user_id').primaryKey(),
  profileIds: uuid('profile_ids').array().notNull(),
  preparedAt: timestamp('prepared_at', { withTimezone: true }).notNull().defaultNow(),
})

export const userDeletionReceipts = auth.table('user_deletion_receipts', {
  userId: uuid('user_id').primaryKey(),
  profileIds: uuid('profile_ids').array().notNull(),
  completedAt: timestamp('completed_at', { withTimezone: true }).notNull().defaultNow(),
})

/** Diagnostic cases only. No FK to identities that a separately confirmed V2 operation may remove. */
export const adultRemovalCases = auth.table(
  'adult_removal_cases',
  {
    id: uuid('id').primaryKey(),
    targetAccountId: uuid('target_account_id').notNull(),
    actorId: uuid('actor_id').notNull(),
    state: text('state').$type<'draft' | 'cancelled' | 'confirmed'>().notNull(),
    requestHash: text('request_hash').notNull(),
    scopeHash: text('scope_hash').notNull(),
    captureHash: text('capture_hash').notNull(),
    captureRecord: jsonb('capture_record')
      .$type<import('@sistemazero/core/account-removal/case').AdultRemovalCaseCaptureRecord>()
      .notNull(),
    scopeSnapshot:
      jsonb('scope_snapshot').$type<
        import('@sistemazero/core/account-removal/case').AdultRemovalScope
      >(),
    capturedAt: timestamp('captured_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    cancellationRecord:
      jsonb('cancellation_record').$type<
        import('@sistemazero/core/account-removal/case').AdultRemovalCaseCancellationRecord
      >(),
    cancellationHash: text('cancellation_hash'),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    payloadPurgedAt: timestamp('payload_purged_at', { withTimezone: true }),
    payloadPurgeOperationId: uuid('payload_purge_operation_id'),
    payloadPurgeReason: text('payload_purge_reason').$type<'retention'>(),
  },
  (t) => [
    index('adult_removal_cases_target_state_idx').on(t.targetAccountId, t.state),
    index('adult_removal_cases_actor_capture_idx').on(t.actorId, t.capturedAt, t.id),
    index('adult_removal_cases_retention_idx')
      .on(t.expiresAt, t.id)
      .where(sql`${t.scopeSnapshot} is not null`),
    check(
      'adult_removal_cases_state_ck',
      sql`(${t.state} in ('draft','confirmed') and ${t.cancellationRecord} is null and ${t.cancellationHash} is null and ${t.cancelledAt} is null) or (${t.state}='cancelled' and ${t.cancellationRecord} is not null and ${t.cancellationHash} is not null and ${t.cancelledAt} is not null)`,
    ),
    check(
      'adult_removal_cases_hash_ck',
      sql`${t.requestHash} ~ '^[a-f0-9]{64}$' and ${t.scopeHash} ~ '^[a-f0-9]{64}$' and ${t.captureHash} ~ '^[a-f0-9]{64}$' and (${t.cancellationHash} is null or ${t.cancellationHash} ~ '^[a-f0-9]{64}$')`,
    ),
    check(
      'adult_removal_cases_dates_ck',
      sql`isfinite(${t.capturedAt}) and isfinite(${t.expiresAt}) and ${t.expiresAt}=${t.capturedAt}+interval '720 hours' and (${t.cancelledAt} is null or (isfinite(${t.cancelledAt}) and ${t.cancelledAt}>=${t.capturedAt}))`,
    ),
    check(
      'adult_removal_cases_json_ck',
      sql`jsonb_typeof(${t.captureRecord})='object' and (${t.scopeSnapshot} is null or jsonb_typeof(${t.scopeSnapshot})='object') and (${t.cancellationRecord} is null or jsonb_typeof(${t.cancellationRecord})='object')`,
    ),
    check(
      'adult_removal_cases_payload_ck',
      sql`(${t.scopeSnapshot} is not null and ${t.payloadPurgedAt} is null and ${t.payloadPurgeOperationId} is null and ${t.payloadPurgeReason} is null) or (${t.scopeSnapshot} is null and ${t.payloadPurgedAt} is not null and isfinite(${t.payloadPurgedAt}) and ${t.payloadPurgedAt}>=${t.expiresAt} and ${t.payloadPurgeOperationId} is not null and ${t.payloadPurgeReason} is not null and ${t.payloadPurgeReason}='retention')`,
    ),
  ],
)

/** Immutable adult-only purpose/fence. No user FK; survives physical identity removal. */
export const adultRemovalOperations = auth.table(
  'adult_removal_operations',
  {
    id: uuid('id').primaryKey(),
    caseId: uuid('case_id').notNull(),
    targetAccountId: uuid('target_account_id').notNull(),
    actorId: uuid('actor_id').notNull(),
    captureHash: text('capture_hash').notNull(),
    scopeHash: text('scope_hash').notNull(),
    requestHash: text('request_hash').notNull(),
    purposeHash: text('purpose_hash').notNull(),
    confirmationRecord: jsonb('confirmation_record')
      .$type<
        import('@sistemazero/core/account-removal/confirmation').AdultRemovalConfirmationRecord
      >()
      .notNull(),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    foreignKey({
      name: 'adult_removal_operations_case_fk',
      columns: [t.caseId],
      foreignColumns: [adultRemovalCases.id],
    }).onDelete('restrict'),
    uniqueIndex('adult_removal_operations_case_uq').on(t.caseId),
    uniqueIndex('adult_removal_operations_target_uq').on(t.targetAccountId),
    check('adult_removal_operations_target_ck', sql`${t.targetAccountId} <> ${t.actorId}`),
    check(
      'adult_removal_operations_hash_ck',
      sql`${t.captureHash} ~ '^[a-f0-9]{64}$' and ${t.scopeHash} ~ '^[a-f0-9]{64}$' and ${t.requestHash} ~ '^[a-f0-9]{64}$' and ${t.purposeHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      'adult_removal_operations_record_ck',
      sql`jsonb_typeof(${t.confirmationRecord})='object' and isfinite(${t.confirmedAt})`,
    ),
  ],
)

/**
 * Exclusão definitiva do perfil da criança (proposta Família, 06/12/2026). Sem FK para o perfil: a
 * linha é o registro mínimo que sobra depois da exclusão (ids, datas, recibos, sem conteúdo).
 * Uma operação viva por criança (`awaiting_consents`/`scheduled`/`erasing`/`review`);
 * `cancelled` e `finalized` ficam no histórico.
 */
export const learnerRemovalOperations = auth.table(
  'learner_removal_operations',
  {
    id: uuid('id').primaryKey(),
    profileId: uuid('profile_id').notNull(),
    requestedBy: uuid('requested_by').notNull(),
    state: text('state')
      .$type<import('@sistemazero/core/account-removal/learner').LearnerRemovalState>()
      .notNull(),
    requestedAt: timestamp('requested_at', { withTimezone: true }).notNull(),
    eraseAfter: timestamp('erase_after', { withTimezone: true }).notNull(),
    purposeHash: text('purpose_hash').notNull(),
    confirmationRecord: jsonb('confirmation_record')
      .$type<import('@sistemazero/core/account-removal/learner').LearnerRemovalConfirmationRecord>()
      .notNull(),
    /** Recibos privados do Auth; não viajam no propósito enviado aos serviços pares. */
    parentalConsent:
      jsonb('parental_consent').$type<
        import('@sistemazero/core/family-identity/guardian-action-consent').GuardianActionConsent
      >(),
    cancelledAt: timestamp('cancelled_at', { withTimezone: true }),
    cancelledBy: uuid('cancelled_by'),
    /** Recibos dos pares por namespace (o trabalhador do lote 4 preenche). */
    receipts: jsonb('receipts')
      .$type<Record<string, unknown>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }),
    leaseUntil: timestamp('lease_until', { withTimezone: true }),
    lastError: text('last_error'),
    finalizedAt: timestamp('finalized_at', { withTimezone: true }),
  },
  (t) => [
    // Live uniqueness, including awaiting_consents, is installed CONCURRENTLY by
    // the Auth deployment migrator before replacing the legacy transactional index.
    index('learner_removal_operations_due_idx')
      .on(t.eraseAfter, t.id)
      .where(sql`${t.state} in ('scheduled','erasing')`),
    check(
      'learner_removal_operations_state_ck',
      sql`${t.state} in ('awaiting_consents','scheduled','cancelled','erasing','review','finalized')`,
    ),
    check(
      'learner_removal_operations_dates_ck',
      sql`${t.eraseAfter} = ${t.requestedAt} + interval '7 days' and (${t.state}='cancelled') = (${t.cancelledAt} is not null) and (${t.state}='finalized') = (${t.finalizedAt} is not null) and ${t.purposeHash} ~ '^[a-f0-9]{64}$' and ${t.attempts} >= 0`,
    ),
    check(
      'learner_removal_operations_parental_consent_ck',
      sql`(${t.state}<>'awaiting_consents' or ${t.parentalConsent} is not null) and (${t.parentalConsent} is null or (${t.confirmationRecord}->'author' is null and jsonb_typeof(${t.parentalConsent})='array' and jsonb_array_length(${t.parentalConsent}) between 1 and 100))`,
    ),
  ],
)

/** Auth-only detachment receipt, retained independently of adult identity or child custody. */
/**
 * Finalização da remoção adulta V2 (P1-02/A6): recibos dos pares conferidos e login apagado na
 * mesma transação. Sem FK para `users` (o alvo some aqui); a operação confirmada é a âncora.
 */
export const adultRemovalFinalizations = auth.table(
  'adult_removal_finalizations',
  {
    operationId: uuid('operation_id').primaryKey(),
    targetAccountId: uuid('target_account_id').notNull(),
    purposeHash: text('purpose_hash').notNull(),
    requestHash: text('request_hash').notNull(),
    record: jsonb('record')
      .$type<import('@sistemazero/core/account-removal/peer').AdultRemovalFinalizationRecord>()
      .notNull(),
    recordHash: text('record_hash').notNull(),
    finalizedAt: timestamp('finalized_at', { withTimezone: true, precision: 6 }).notNull(),
  },
  (t) => [
    foreignKey({
      name: 'adult_removal_finalizations_operation_fk',
      columns: [t.operationId],
      foreignColumns: [adultRemovalOperations.id],
    }).onDelete('restrict'),
  ],
)

/** Mutable scheduling metadata; never changes the immutable confirmed purpose or grants execution. */
export const adultRemovalExecution = auth.table(
  'adult_removal_execution',
  {
    operationId: uuid('operation_id')
      .primaryKey()
      .references(() => adultRemovalOperations.id, { onDelete: 'restrict' }),
    state: text('state').$type<'pending' | 'review'>().notNull(),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }).notNull(),
    attemptCount: integer('attempt_count').notNull(),
    lastAttemptAt: timestamp('last_attempt_at', { withTimezone: true }).notNull(),
    lastFailureCode: text('last_failure_code'),
    leaseToken: uuid('lease_token'),
    leaseUntil: timestamp('lease_until', { withTimezone: true }),
  },
  (t) => [
    index('adult_removal_execution_due_idx').on(t.state, t.nextAttemptAt),
    check(
      'adult_removal_execution_state_ck',
      sql`${t.state} in ('pending','review') and ${t.attemptCount} between 1 and 2147483647`,
    ),
    check(
      'adult_removal_execution_lease_ck',
      sql`(${t.leaseToken} is null) = (${t.leaseUntil} is null) and (${t.leaseUntil} is null or (isfinite(${t.leaseUntil}) and ${t.leaseUntil} > ${t.lastAttemptAt}))`,
    ),
    check(
      'adult_removal_execution_time_ck',
      sql`isfinite(${t.nextAttemptAt}) and isfinite(${t.lastAttemptAt}) and ${t.nextAttemptAt} >= ${t.lastAttemptAt}`,
    ),
    check(
      'adult_removal_execution_code_ck',
      sql`${t.lastFailureCode} is null or ${t.lastFailureCode} ~ '^[A-Z][A-Z0-9_]{0,95}$'`,
    ),
  ],
)

export const adultAuthDetachments = auth.table(
  'adult_auth_detachments',
  {
    operationId: uuid('operation_id').primaryKey(),
    targetAccountId: uuid('target_account_id').notNull(),
    purposeHash: text('purpose_hash').notNull(),
    requestHash: text('request_hash').notNull(),
    receiptHash: text('receipt_hash').notNull(),
    record: jsonb('record')
      .$type<
        import('@sistemazero/core/account-removal/auth-detachment').AdultAuthDetachmentRecord
      >()
      .notNull(),
    detachedAt: timestamp('detached_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    foreignKey({
      name: 'adult_auth_detachments_operation_fk',
      columns: [t.operationId],
      foreignColumns: [adultRemovalOperations.id],
    }).onDelete('restrict'),
    check(
      'adult_auth_detachments_hash_ck',
      sql`${t.purposeHash} ~ '^[a-f0-9]{64}$' and ${t.requestHash} ~ '^[a-f0-9]{64}$' and ${t.receiptHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      'adult_auth_detachments_record_ck',
      sql`jsonb_typeof(${t.record})='object' and isfinite(${t.detachedAt})`,
    ),
  ],
)

/**
 * Estado CANÔNICO da família de refresh. As linhas de `refresh_tokens` são
 * consumíveis/rotativas; revogação e modo de suporte precisam sobreviver à
 * criação concorrente de sucessores, por isso vivem nesta linha estável.
 */
export const refreshTokenFamilies = auth.table(
  'refresh_token_families',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    kidsContext: jsonb('kids_context').$type<KidsSessionClaim>(),
    desktopContext: jsonb('desktop_context').$type<DesktopSessionClaim>(),
    impersonatorUserId: uuid('impersonator_user_id'),
    impersonationWritable: boolean('impersonation_writable').notNull().default(false),
    // Última autenticação REAL do dono NESTA sessão regular (senha, código, cadastro ou
    // `POST /auth/session/step-up`). NULL = desconhecida: nunca vale como login recente.
    // Sessões Kids/suporte/desktop/perfil não a usam (o Kids guarda a hora na própria claim).
    authenticatedAt: timestamp('authenticated_at', { withTimezone: true }),
    // Jornada única (J4b): o app em que a sessão REGULAR foi aberta (Família ou Escola), gravado
    // só quando a família nasce. NULL = sessão Kids, de suporte ou de perfil, ou família aberta
    // antes da J4b (vale como Família). O Escola só abre com vínculo de equipe ativo.
    app: text('app').$type<RegularSessionApp>(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('refresh_token_families_user_idx').on(t.userId),
    index('refresh_token_families_expires_idx').on(t.expiresAt),
    check(
      'refresh_token_families_app_check',
      sql`${t.app} is null or ${t.app} in ('familia', 'escola')`,
    ),
  ],
)

/**
 * Refresh tokens (rotação + reuse-detection). Guarda só o `tokenHash` (sha256) —
 * nunca o valor opaco. `familyId` agrupa uma cadeia de rotações: apresentar um
 * token já revogado revoga a FAMÍLIA inteira (mitiga roubo de refresh token).
 */
export const refreshTokens = auth.table(
  'refresh_tokens',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    familyId: uuid('family_id').notNull(),
    tokenHash: text('token_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    rotatedAt: timestamp('rotated_at', { withTimezone: true }),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    userAgent: text('user_agent'),
    ip: text('ip'),
    // Espelho legado por linha, mantido para compatibilidade/backfill. A fonte
    // canônica do ator é `refresh_token_families.impersonator_user_id`.
    impersonatorUserId: uuid('impersonator_user_id'),
    // Espelho legado por linha. O modo efetivo vem sempre da família canônica.
    impersonationWritable: boolean('impersonation_writable').notNull().default(false),
    // Sessão de PERFIL (estilo Netflix): id do perfil de criança ativo. O `userId`
    // da linha é a CONTA do responsável; `active_profile_id` é a sobreposição que
    // vira o `sub`/`pfl` do access token. Vive na FAMÍLIA: a rotação re-deriva a
    // claim `pfl` daqui (perfil arquivado/sumido → cai p/ sessão da conta).
    activeProfileId: uuid('active_profile_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('refresh_tokens_hash_uq').on(t.tokenHash),
    index('refresh_tokens_user_idx').on(t.userId),
    index('refresh_tokens_family_idx').on(t.familyId),
    // Purga periódica (deleteExpired): sem este índice cada ciclo varre a tabela
    // inteira — e é a tabela que mais cresce (1 linha por login/rotação).
    index('refresh_tokens_expires_idx').on(t.expiresAt),
  ],
)

/**
 * Tokens de redefinição/definição de senha (forgot-password + 1º acesso pós-compra).
 * Guarda só o `tokenHash` (sha256) — nunca o valor cru. Single-use (`consumedAt`)
 * com expiração curta; gerar um token novo consome os pendentes do usuário.
 */
export const passwordResetTokens = auth.table(
  'password_reset_tokens',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    tokenHash: text('token_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    consumedAt: timestamp('consumed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('password_reset_tokens_hash_uq').on(t.tokenHash),
    index('password_reset_tokens_user_idx').on(t.userId),
    // Purga periódica (deleteExpired).
    index('password_reset_tokens_expires_idx').on(t.expiresAt),
  ],
)

/**
 * Códigos OTP de uso único (login passwordless + recuperação de senha por código).
 * Guarda só o `codeHash` (sha256) — nunca os 6 dígitos. Single-use (`consumedAt`)
 * com expiração curta; `attempts` trava a adivinhação online. Um código ativo por
 * (usuário, finalidade): emitir um novo consome os pendentes daquela finalidade.
 */
export const otpCodes = auth.table(
  'otp_codes',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    purpose: otpPurposeEnum('purpose').notNull(),
    codeHash: text('code_hash').notNull(),
    attempts: integer('attempts').notNull().default(0),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    consumedAt: timestamp('consumed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('otp_codes_user_purpose_idx').on(t.userId, t.purpose),
    // Purga periódica (deleteExpired).
    index('otp_codes_expires_idx').on(t.expiresAt),
  ],
)

/**
 * Tokens de HANDOFF de impersonação (admin "entra como" um usuário na community).
 * Tabela DEDICADA (não reaproveita `password_reset_tokens`): o blast radius fica
 * isolado — um token de reset jamais vira sessão de impersonação e vice-versa —
 * e ela carrega o PAR ator→alvo. Guarda só o `tokenHash` (sha256); single-use
 * (`consumedAt`, consumo ATÔMICO) com TTL curtíssimo (~60s — só atravessa a URL).
 */
export const impersonationTokens = auth.table(
  'impersonation_tokens',
  {
    id: uuid('id').primaryKey(),
    tokenHash: text('token_hash').notNull(),
    /** Admin/superadmin que pediu a impersonação (vira a claim `act.sub`). */
    actorId: uuid('actor_id').notNull(),
    /** Usuário cuja sessão será emitida no exchange. */
    targetUserId: uuid('target_user_id').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    consumedAt: timestamp('consumed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('impersonation_tokens_hash_uq').on(t.tokenHash),
    // Purga periódica (deleteExpired).
    index('impersonation_tokens_expires_idx').on(t.expiresAt),
  ],
)

/**
 * Perfis (estilo Netflix) de uma CONTA do responsável. Uma conta (`auth.users`) tem
 * N perfis de crianças; o `id` do perfil vira a identidade EFETIVA (`x-auth-user-id`)
 * quando a sessão de perfil está ativa — por isso progresso/gamificação/comunidade
 * ficam atrelados a ele (sem mudar o data model de members/hub). A quantidade é
 * limitada pelo que a conta comprou (teto resolvido S2S no members, ver
 * `GetProfileAllowanceService`). NUNCA DELETE físico: arquivar (`status='archived'`)
 * tira o perfil da grade mas preserva o histórico keyado no `id`.
 */
export const profiles = auth.table(
  'profiles',
  {
    id: uuid('id').primaryKey(),
    /**
     * Responsável dono do perfil (`auth.users.id`). E5 (Sistema Zero Escola): NULL só no perfil
     * provisório da escola (`custody_kind = 'institutional_provisional'`, CHECK
     * `profiles_owner_custody_ck`), que nasce sem conta. Os leitores de perfil por conta não o
     * enxergam; quem o lê é o acesso da escola (`school-access.repository.ts`).
     */
    accountUserId: uuid('account_user_id'),
    /** Expansão P1: somente o backfill e a nova criação preenchem a custódia explícita. */
    familyId: uuid('family_id').references(() => familyAccounts.id, { onDelete: 'restrict' }),
    custodyKind: text('custody_kind', {
      enum: ['family_account', 'institutional_provisional', 'recovery_pending'],
    }),
    custodyInstitutionId: uuid('custody_institution_id'),
    custodyRegistrationId: uuid('custody_registration_id'),
    recoveryCaseId: uuid('recovery_case_id'),
    name: text('name').notNull(),
    publicNickname: text('public_nickname'),
    identityConfirmedAt: timestamp('identity_confirmed_at', { withTimezone: true }),
    // CAS do cadastro privado, separado da versão de autoridade dos guardiões.
    detailsVersion: integer('details_version').notNull().default(1),
    /** Muda somente quando o nascimento muda; apelido não invalida aferição. */
    ageVersion: integer('age_version').notNull().default(1),
    // URL pública da foto (só http(s); upload é do app cliente → R2; fora das claims).
    avatarUrl: text('avatar_url'),
    // WhatsApp de contato do perfil (opcional; sem envio automático na v1).
    whatsapp: text('whatsapp'),
    // Data de nascimento da criança (controle de idade). SÓ os pais editam (a
    // criança em sessão de perfil é barrada na rota). `mode: 'string'` (YYYY-MM-DD)
    // evita o deslocamento de dia do round-trip Date↔UTC.
    birthDate: date('birth_date', { mode: 'string' }),
    // Perfil PÚBLICO entre crianças da comunidade (nome+avatar+ranking+conquistas
    // clicável no Mural). OPT-IN dos pais (default false, segurança infantil); SÓ os
    // pais editam (a sessão de perfil da criança é barrada na rota, como o birthDate).
    publicProfileEnabled: boolean('public_profile_enabled').notNull().default(false),
    // FALA da criança (voz → texto nas mensagens para a equipe). Consentimento dos pais
    // POR CRIANÇA: nasce DESLIGADA (default false, a opção mais protetiva que a Política
    // promete); SÓ os pais ligam, com login recente. `_at` = quando o consentimento EM VIGOR
    // foi dado (`null` desligada). O HISTÓRICO (prova do consentimento) mora na trilha
    // `profile_voice_input_events`; as duas colunas só mudam junto com uma linha de lá.
    // A voz nunca é guardada; só o texto conferido vira mensagem.
    voiceInputEnabled: boolean('voice_input_enabled').notNull().default(false),
    voiceInputEnabledAt: timestamp('voice_input_enabled_at', { withTimezone: true }),
    status: profileStatusEnum('status').notNull().default('active'),
    // Expand migration preserves existing ready profiles; all future inserts default to pending.
    admissionState: text('admission_state', { enum: ['pending', 'ready'] })
      .notNull()
      .default('pending'),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  // Lista da grade (perfis ativos da conta, em ordem) + contagem do limite.
  (t) => [
    check('profiles_admission_state_ck', sql`${t.admissionState} in ('pending','ready')`),
    check('profiles_details_version_ck', sql`${t.detailsVersion} >= 1`),
    check('profiles_age_version_ck', sql`${t.ageVersion} >= 1`),
    check(
      'profiles_custody_expand_ck',
      sql`
      (${t.custodyKind} is null and ${t.familyId} is null and ${t.custodyInstitutionId} is null and ${t.custodyRegistrationId} is null and ${t.recoveryCaseId} is null)
      or (${t.custodyKind} is not null and (
      (${t.custodyKind} = 'family_account' and ${t.familyId} is not null and ${t.custodyInstitutionId} is null and ${t.custodyRegistrationId} is null and ${t.recoveryCaseId} is null)
      or (${t.custodyKind} = 'institutional_provisional' and ${t.familyId} is null and ${t.custodyInstitutionId} is not null and ${t.custodyRegistrationId} is not null and ${t.recoveryCaseId} is null)
      or (${t.custodyKind} = 'recovery_pending' and ${t.familyId} is null and ${t.custodyInstitutionId} is null and ${t.custodyRegistrationId} is null and ${t.recoveryCaseId} is not null)
      ))
    `,
    ),
    check(
      'profiles_owner_custody_ck',
      sql`${t.accountUserId} is not null or (${t.custodyKind} is not null and ${t.custodyKind} = 'institutional_provisional')`,
    ),
    index('profiles_account_idx').on(t.accountUserId, t.sortOrder),
    index('profiles_name_trgm_idx').using('gin', t.name.op('gin_trgm_ops')),
  ],
)

/** Durable creation idempotency and leased admission work; removed only with the profile. */
export const profileAdmissions = auth.table(
  'profile_admissions',
  {
    profileId: uuid('profile_id')
      .primaryKey()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    accountUserId: uuid('account_user_id').notNull(),
    requestId: uuid('request_id').notNull(),
    requestHash: text('request_hash').notNull(),
    status: text('status', { enum: ['pending', 'completed', 'cancelled'] })
      .notNull()
      .default('pending'),
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }).notNull(),
    leaseId: uuid('lease_id'),
    leaseUntil: timestamp('lease_until', { withTimezone: true }),
    currentAttemptId: uuid('current_attempt_id'),
    lastErrorCode: text('last_error_code'),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t): PgTableExtraConfigValue[] => [
    foreignKey({
      name: 'profile_admissions_current_attempt_fk',
      columns: [t.currentAttemptId, t.profileId],
      foreignColumns: [profileAdmissionAttempts.id, profileAdmissionAttempts.profileId],
    }).onDelete('restrict'),
    uniqueIndex('profile_admissions_account_request_uq').on(t.accountUserId, t.requestId),
    index('profile_admissions_pending_idx')
      .on(t.nextAttemptAt, t.profileId)
      .where(sql`${t.status} = 'pending'`),
    check('profile_admissions_status_ck', sql`${t.status} in ('pending','completed','cancelled')`),
    check('profile_admissions_attempts_ck', sql`${t.attempts} >= 0`),
    check('profile_admissions_request_hash_ck', sql`${t.requestHash} ~ '^[0-9a-f]{64}$'`),
    check('profile_admissions_lease_ck', sql`(${t.leaseId} is null) = (${t.leaseUntil} is null)`),
    check(
      'profile_admissions_completed_ck',
      sql`(${t.status} = 'pending' and ${t.completedAt} is null) or (${t.status} <> 'pending' and ${t.completedAt} is not null)`,
    ),
  ],
)

/**
 * Trilha APPEND-ONLY do consentimento da FALA da criança (LGPD art. 8º §2º: cabe ao
 * controlador provar o consentimento). Uma linha a cada MUDANÇA efetiva de
 * `profiles.voice_input_enabled` (inclusive o perfil criado já com a fala ligada), gravada
 * na MESMA transação que salva o perfil; reenviar o mesmo valor não grava nada. A app só
 * INSERE: sem update, sem rota de leitura (consulta por SQL, para auditoria/jurídico) e
 * fora da purga periódica. Sai junto com o perfil na exclusão física da conta (FK em
 * cascata), porque é dado pessoal da criança. `account_user_id` é snapshot da conta dona;
 * `impersonator_id` = o ator REAL numa sessão de suporte (`act.sub`). O CHECK prende a
 * regra do domínio no banco: a equipe de suporte só DESLIGA.
 */
export const profileVoiceInputEvents = auth.table(
  'profile_voice_input_events',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    accountUserId: uuid('account_user_id').notNull(),
    enabled: boolean('enabled').notNull(),
    /** `parent` (sessão dos responsáveis) | `support` (equipe "entrando como" eles). */
    actor: text('actor', { enum: ['parent', 'support'] }).notNull(),
    impersonatorId: uuid('impersonator_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // Histórico de um perfil em ordem + a busca da cascada quando o perfil sai.
    index('profile_voice_input_events_profile_created_idx').on(t.profileId, t.createdAt),
    check(
      'profile_voice_input_events_actor_ck',
      sql`(${t.actor} = 'parent' and ${t.impersonatorId} is null) or (${t.actor} = 'support' and ${t.impersonatorId} is not null and ${t.enabled} = false)`,
    ),
  ],
)

/**
 * Dedupe do aviso "o perfil completou 18 anos" (e-mail `profile-turned-18` ao responsável):
 * uma linha por perfil, PARA SEMPRE — o PK garante no máximo um aviso. Gravada pelo job
 * DEPOIS do envio. Só registro: o perfil continua funcionando igual (nunca é cortado).
 * `account_user_id` é snapshot da conta que recebeu; sai com o perfil (FK em cascata).
 */
export const profileAdultNotices = auth.table('profile_adult_notices', {
  profileId: uuid('profile_id')
    .primaryKey()
    .references(() => profiles.id, { onDelete: 'cascade' }),
  accountUserId: uuid('account_user_id').notNull(),
  /** 18º aniversário (dia civil). */
  turnedAdultOn: date('turned_adult_on', { mode: 'string' }).notNull(),
  notifiedAt: timestamp('notified_at', { withTimezone: true }).notNull(),
})

/**
 * Trilha de auditoria de AÇÕES ADMINISTRATIVAS (quem fez o quê, quando, de onde).
 * Alimentada pelo GATEWAY (único ponto que autentica o ator e vê toda mutação admin):
 * após uma rota admin MUTANTE responder com sucesso, o gateway emite um registro S2S
 * (`POST /auth/internal/audit`). Append-only (sem update/delete na app); a purga
 * periódica apaga registros antigos. `actor_id` é snapshot (sem FK — o ator pode ser
 * desativado depois). `action` = id da rota do gateway (ex.: `members-admin-grant`);
 * `method`+`path` dão o detalhe; `target_id` = o recurso afetado (path param).
 */
export const auditLogs = auth.table(
  'audit_logs',
  {
    id: uuid('id').primaryKey(),
    actorId: uuid('actor_id').notNull(),
    actorEmail: text('actor_email'),
    actorRole: text('actor_role'),
    impersonatorId: uuid('impersonator_id'),
    action: text('action').notNull(),
    method: text('method').notNull(),
    path: text('path').notNull(),
    targetId: text('target_id'),
    status: integer('status').notNull(),
    ip: text('ip'),
    userAgent: text('user_agent'),
    requestId: text('request_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    // Filtro "ações de um admin" + ordenação temporal.
    index('audit_logs_actor_created_idx').on(t.actorId, t.createdAt),
    // Filtro "o que aconteceu com este recurso/aluno".
    index('audit_logs_target_idx').on(t.targetId),
    // Filtro por tipo de ação + listagem geral por data (purga usa created_at).
    index('audit_logs_action_created_idx').on(t.action, t.createdAt),
    index('audit_logs_created_idx').on(t.createdAt),
  ],
)

/** A credencial do navegador reconhece a família; cada perfil exige uma autorização própria. */
export const studyDevices = auth.table(
  'study_devices',
  {
    id: uuid('id').primaryKey(),
    /** Historical registering adult, without FK; current authority is the grant's guardian. */
    accountUserId: uuid('account_user_id'),
    familyId: uuid('family_id').references(() => familyAccounts.id, { onDelete: 'restrict' }),
    tokenHash: text('token_hash'),
    retiredAt: timestamp('retired_at', { withTimezone: true }),
    activeSessionId: uuid('active_session_id'),
    /** A ativação existe antes da persistência do refresh; não depender dessa linha para retirar acesso. */
    activeGrantId: uuid('active_grant_id'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('study_devices_token_uq').on(t.tokenHash),
    check(
      'study_devices_scope_ck',
      sql`
      ${t.familyId} is not null or ${t.accountUserId} is not null or ${t.retiredAt} is not null
    `,
    ),
    check(
      'study_devices_credential_ck',
      sql`(${t.tokenHash} is not null and ${t.retiredAt} is null) or (${t.tokenHash} is null and ${t.retiredAt} is not null and ${t.activeSessionId} is null and ${t.activeGrantId} is null)`,
    ),
    index('study_devices_account_idx').on(t.accountUserId),
    index('study_devices_expires_idx').on(t.expiresAt),
  ],
)

function studyGrantColumns() {
  return {
    id: uuid('id').primaryKey(),
    accountUserId: uuid('account_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    deviceId: uuid('device_id')
      .notNull()
      .references(() => studyDevices.id, { onDelete: 'cascade' }),
    label: text('label').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  }
}

export const studyGrants = auth.table('study_grants', studyGrantColumns(), (t) => [
  uniqueIndex('study_grants_device_profile_uq').on(t.deviceId, t.profileId),
  index('study_grants_account_idx').on(t.accountUserId, t.profileId),
])

/** Terminal snapshots, excluded from every credential/session decision. */
export const studyGrantHistory = auth.table(
  'study_grant_history',
  {
    ...studyGrantColumns(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }).notNull(),
    endedAt: timestamp('ended_at', { withTimezone: true }).notNull(),
    archivedAt: timestamp('archived_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('study_grant_history_profile_created_idx').on(t.profileId, t.createdAt),
    index('study_grant_history_device_idx').on(t.deviceId),
    index('study_grant_history_ended_idx').on(t.endedAt),
    check(
      'study_grant_history_terminal_ck',
      sql`${t.endedAt} <= ${t.archivedAt} and ${t.endedAt} <= ${t.expiresAt} and ${t.endedAt} <= ${t.revokedAt}`,
    ),
  ],
)

export const studyCodes = auth.table(
  'study_codes',
  {
    id: uuid('id').primaryKey(),
    codeHash: text('code_hash').notNull(),
    accountUserId: uuid('account_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    label: text('label').notNull(),
    durationDays: integer('duration_days').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    consumedAt: timestamp('consumed_at', { withTimezone: true }),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    consumedDeviceId: uuid('consumed_device_id'),
    grantId: uuid('grant_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('study_codes_hash_uq').on(t.codeHash),
    index('study_codes_expires_idx').on(t.expiresAt),
  ],
)

export const studyAttempts = auth.table(
  'study_attempts',
  {
    keyHash: text('key_hash').primaryKey(),
    count: integer('count').notNull(),
    resetsAt: timestamp('resets_at', { withTimezone: true }).notNull(),
  },
  (t) => [index('study_attempts_resets_idx').on(t.resetsAt)],
)

export const desktopPairings = auth.table(
  'desktop_pairings',
  {
    id: uuid('id').primaryKey(),
    deviceCodeHash: text('device_code_hash').notNull(),
    userCodeHash: text('user_code_hash').notNull(),
    challenge: text('challenge').notNull(),
    label: text('label').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    approvedBy: uuid('approved_by').references(() => users.id, { onDelete: 'cascade' }),
    consumedAt: timestamp('consumed_at', { withTimezone: true }),
  },
  (t) => [
    uniqueIndex('desktop_pairings_device_code_idx').on(t.deviceCodeHash),
    uniqueIndex('desktop_pairings_user_code_idx').on(t.userCodeHash),
    index('desktop_pairings_expiry_idx').on(t.expiresAt),
  ],
)
export const desktopDevices = auth.table(
  'desktop_devices',
  {
    id: uuid('id').primaryKey(),
    credentialHash: text('credential_hash'),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    sessionId: uuid('session_id').notNull(),
    label: text('label').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
  },
  (t) => [
    index('desktop_devices_user_idx').on(t.userId),
    uniqueIndex('desktop_devices_session_idx').on(t.sessionId),
    uniqueIndex('desktop_devices_credential_idx').on(t.credentialHash),
  ],
)

// Stable browser credentials keep only their hash. Canonical family revocation
// covers logout-all/password reset; family expiry purge also removes the binding.
export const browserSessions = auth.table(
  'browser_sessions',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    familyId: uuid('family_id')
      .notNull()
      .references(() => refreshTokenFamilies.id, { onDelete: 'cascade' }),
    credentialHash: text('credential_hash').notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('browser_sessions_credential_uq').on(t.credentialHash),
    uniqueIndex('browser_sessions_family_uq').on(t.familyId),
    index('browser_sessions_user_idx').on(t.userId),
  ],
)

/** `'a','b'` para o CHECK, a partir da lista do core (uma fonte só do vocabulário). */
function sqlList(values: readonly string[]) {
  return sql.raw(values.map((value) => `'${value}'`).join(','))
}

/**
 * VÍNCULO com uma instituição (Famílias e Escolas, lote 10): quem trabalha nela (a CONTA do
 * adulto) ou o aluno (o PERFIL da criança). O serviço `institutions` grava e encerra pelas rotas
 * internas; os ativos e no prazo entram no token (claim `inst`). Sem FK no sujeito (pode ser conta
 * ou perfil): a exclusão da conta apaga os vínculos dela e dos perfis (`deleteById`). O
 * vocabulário vem do `@sistemazero/core/institutions` e mora em texto com CHECK (nunca enum).
 * Encerrado fica de histórico; só pode haver um não encerrado por sujeito, instituição e papel.
 */
export const institutionLinks = auth.table(
  'institution_links',
  {
    id: uuid('id').primaryKey(),
    /** A conta do adulto (`subject_kind = 'account'`) ou o perfil do aluno (`'profile'`). */
    subjectId: uuid('subject_id').notNull(),
    subjectKind: text('subject_kind', { enum: INSTITUTION_LINK_SUBJECT_KINDS }).notNull(),
    institutionId: uuid('institution_id').notNull(),
    institutionKind: text('institution_kind', { enum: INSTITUTION_KINDS }).notNull(),
    role: text('role', { enum: INSTITUTION_LINK_ROLES }).notNull(),
    /** Ano escolar, só no aluno (opcional). */
    grade: text('grade', { enum: INSTITUTION_GRADES }),
    status: text('status', { enum: INSTITUTION_LINK_STATUSES }).notNull(),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    // A leitura de cada emissão de token (login, renovação a cada 15 min).
    index('institution_links_subject_idx').on(t.subjectId),
    uniqueIndex('institution_links_open_uq')
      .on(t.subjectId, t.institutionId, t.role)
      .where(sql`status <> 'ended'`),
    check(
      'institution_links_subject_kind_ck',
      sql`${t.subjectKind} in (${sqlList(INSTITUTION_LINK_SUBJECT_KINDS)})`,
    ),
    check(
      'institution_links_institution_kind_ck',
      sql`${t.institutionKind} in (${sqlList(INSTITUTION_KINDS)})`,
    ),
    check('institution_links_role_ck', sql`${t.role} in (${sqlList(INSTITUTION_LINK_ROLES)})`),
    check(
      'institution_links_status_ck',
      sql`${t.status} in (${sqlList(INSTITUTION_LINK_STATUSES)})`,
    ),
    // O aluno é sempre um perfil; a equipe, sempre uma conta.
    check(
      'institution_links_subject_role_ck',
      sql`(${t.role} = 'aluno') = (${t.subjectKind} = 'profile')`,
    ),
    // Ano escolar só no aluno, e só do vocabulário.
    check(
      'institution_links_grade_ck',
      sql`${t.grade} is null or (${t.role} = 'aluno' and ${t.grade} in (${sqlList(INSTITUTION_GRADES)}))`,
    ),
    // Encerrado sempre tem a data do fim.
    check('institution_links_ended_ck', sql`${t.status} <> 'ended' or ${t.endsAt} is not null`),
    // O vínculo aberto termina depois de começar (o encerrado antes do início fica de fora).
    check(
      'institution_links_period_ck',
      sql`${t.status} = 'ended' or ${t.endsAt} is null or ${t.endsAt} > ${t.startsAt}`,
    ),
  ],
)

/** Recibos e tombstones por origem. Não são apagados quando termina o vínculo agregado. */
export const institutionLinkSources = auth.table(
  'institution_link_sources',
  {
    sourceRef: text('source_ref').primaryKey(),
    version: integer('version').notNull(),
    state: text('state', { enum: ['prepared', 'active', 'ended'] }).notNull(),
    subjectId: uuid('subject_id').notNull(),
    subjectKind: text('subject_kind', { enum: INSTITUTION_LINK_SUBJECT_KINDS }).notNull(),
    institutionId: uuid('institution_id').notNull(),
    institutionKind: text('institution_kind', { enum: INSTITUTION_KINDS }).notNull(),
    role: text('role', { enum: INSTITUTION_LINK_ROLES }).notNull(),
    grade: text('grade', { enum: INSTITUTION_GRADES }),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    index('institution_link_sources_scope_idx').on(
      t.subjectId,
      t.subjectKind,
      t.institutionId,
      t.role,
    ),
    check('institution_link_sources_version_ck', sql`${t.version} > 0`),
    check('institution_link_sources_state_ck', sql`${t.state} in ('prepared','active','ended')`),
    check(
      'institution_link_sources_subject_ck',
      sql`(${t.role} = 'aluno') = (${t.subjectKind} = 'profile')`,
    ),
  ],
)

/** Família comercial durável. Não é a família de rotação de refresh tokens. */
export const familyAccounts = auth.table(
  'family_accounts',
  {
    id: uuid('id').primaryKey(),
    version: integer('version').notNull().default(1),
    state: text('state', { enum: ['active', 'recovery_pending', 'closed'] }).notNull(),
    principalUserId: uuid('principal_user_id').references(() => users.id, { onDelete: 'restrict' }),
    /** Mapeamento legado persistido, sem FK destrutiva nem uso como autorização. */
    legacyOwnerUserId: uuid('legacy_owner_user_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    uniqueIndex('family_accounts_legacy_owner_uq').on(t.legacyOwnerUserId),
    index('family_accounts_principal_idx').on(t.principalUserId),
    check('family_accounts_version_ck', sql`${t.version} > 0`),
    check('family_accounts_state_ck', sql`${t.state} in ('active','recovery_pending','closed')`),
    check(
      'family_accounts_principal_ck',
      sql`${t.state} <> 'active' or ${t.principalUserId} is not null`,
    ),
    check('family_accounts_dates_ck', sql`${t.updatedAt} >= ${t.createdAt}`),
  ],
)

export const familyMembers = auth.table(
  'family_members',
  {
    familyId: uuid('family_id')
      .notNull()
      .references(() => familyAccounts.id, { onDelete: 'restrict' }),
    /** Referência histórica. A consulta de autoridade exige usuário ativo atualmente. */
    userId: uuid('user_id').notNull(),
    permissions: text('permissions').array().$type<FamilyMemberPermission[]>().notNull(),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true }),
    version: integer('version').notNull().default(1),
  },
  (t) => [
    primaryKey({ columns: [t.familyId, t.userId] }),
    index('family_members_user_idx').on(t.userId, t.familyId),
    check('family_members_version_ck', sql`${t.version} > 0`),
    check('family_members_dates_ck', sql`${t.endsAt} is null or ${t.endsAt} >= ${t.startsAt}`),
    check(
      'family_members_permissions_ck',
      sql`cardinality(${t.permissions}) between 1 and 2 and ${t.permissions} <@ ARRAY[${sqlList(FAMILY_MEMBER_PERMISSIONS)}]::text[]`,
    ),
  ],
)

/** Evidência da relação de responsabilidade; não equivale à aferição etária. */
export const guardianAuthorities = auth.table(
  'guardian_authorities',
  {
    id: uuid('id').primaryKey(),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'restrict' }),
    userId: uuid('user_id').notNull(),
    method: text('method', {
      enum: ['legacy_owner_record', 'manual_review', 'invitation_chain', 'parental_declaration'],
    }).notNull(),
    purpose: text('purpose').notNull(),
    state: text('state', { enum: ['confirmed', 'inconclusive', 'revoked'] }).notNull(),
    policyVersion: text('policy_version').notNull(),
    evidenceRef: uuid('evidence_ref').notNull(),
    creationDeclarationRef: uuid('creation_declaration_ref'),
    parentAuthorityId: uuid('parent_authority_id'),
    verifiedBy: uuid('verified_by'),
    assessedAt: timestamp('assessed_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    version: integer('version').notNull().default(1),
  },
  (t): PgTableExtraConfigValue[] => [
    unique('guardian_authorities_identity_uq').on(t.id, t.profileId, t.userId),
    unique('guardian_authorities_profile_uq').on(t.id, t.profileId),
    foreignKey({
      name: 'guardian_authorities_parent_fk',
      columns: [t.parentAuthorityId, t.profileId],
      foreignColumns: [t.id, t.profileId],
    }).onDelete('restrict'),
    foreignKey({
      name: 'guardian_authorities_declaration_fk',
      columns: [t.creationDeclarationRef, t.profileId, t.userId],
      foreignColumns: [
        guardianCreationDeclarations.id,
        guardianCreationDeclarations.profileId,
        guardianCreationDeclarations.userId,
      ],
    }).onDelete('restrict'),
    check(
      'guardian_authorities_declaration_ck',
      sql`
      (${t.method} = 'parental_declaration' and ${t.creationDeclarationRef} is not null
        and ${t.evidenceRef} = ${t.creationDeclarationRef}
        and ${t.purpose} = 'initial_profile_guardianship'
        and ${t.parentAuthorityId} is null and ${t.verifiedBy} is null)
      or (${t.method} <> 'parental_declaration' and ${t.creationDeclarationRef} is null)
    `,
    ),
    check(
      'guardian_authorities_not_self_ck',
      sql`${t.parentAuthorityId} is null or ${t.parentAuthorityId} <> ${t.id}`,
    ),
    index('guardian_authorities_subject_idx').on(t.profileId, t.userId),
    check(
      'guardian_authorities_method_ck',
      sql`${t.method} in ('legacy_owner_record','manual_review','invitation_chain','parental_declaration')`,
    ),
    check(
      'guardian_authorities_state_ck',
      sql`${t.state} in ('confirmed','inconclusive','revoked')`,
    ),
    check('guardian_authorities_version_ck', sql`${t.version} > 0`),
    check(
      'guardian_authorities_manual_actor_ck',
      sql`${t.method} <> 'manual_review' or ${t.verifiedBy} is not null`,
    ),
    check(
      'guardian_authorities_chain_ck',
      sql`${t.method} <> 'invitation_chain' or ${t.parentAuthorityId} is not null`,
    ),
    check(
      'guardian_authorities_dates_ck',
      sql`${t.expiresAt} is null or ${t.expiresAt} > ${t.assessedAt}`,
    ),
  ],
)

export const profileGuardians = auth.table(
  'profile_guardians',
  {
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'restrict' }),
    userId: uuid('user_id').notNull(),
    role: text('role', { enum: ['principal', 'companion'] }).notNull(),
    state: text('state', { enum: ['pending', 'active', 'revoked'] }).notNull(),
    permissions: text('permissions').array().$type<ProfileGuardianPermission[]>().notNull(),
    authorityDecisionRef: uuid('authority_decision_ref').notNull(),
    activationBasis: text('activation_basis', {
      enum: [
        'preserved_legacy_owner',
        'accepted_invitation',
        'verified_transfer',
        'accepted_creation_declaration',
      ],
    }).notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }),
    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),
    endsAt: timestamp('ends_at', { withTimezone: true }),
    authorizationVersion: integer('authorization_version').notNull().default(1),
  },
  (t) => [
    primaryKey({ columns: [t.profileId, t.userId] }),
    foreignKey({
      name: 'profile_guardians_authority_fk',
      columns: [t.authorityDecisionRef, t.profileId, t.userId],
      foreignColumns: [
        guardianAuthorities.id,
        guardianAuthorities.profileId,
        guardianAuthorities.userId,
      ],
    }).onDelete('restrict'),
    index('profile_guardians_user_idx').on(t.userId, t.profileId),
    uniqueIndex('profile_guardians_principal_uq')
      .on(t.profileId)
      .where(sql`${t.role} = 'principal' and ${t.state} = 'active'`),
    check('profile_guardians_role_ck', sql`${t.role} in ('principal','companion')`),
    check('profile_guardians_state_ck', sql`${t.state} in ('pending','active','revoked')`),
    check('profile_guardians_version_ck', sql`${t.authorizationVersion} > 0`),
    check(
      'profile_guardians_accepted_ck',
      sql`${t.state} <> 'active' or ${t.activationBasis} not in ('accepted_invitation','accepted_creation_declaration') or ${t.acceptedAt} is not null`,
    ),
    check(
      'profile_guardians_basis_ck',
      sql`${t.activationBasis} in ('preserved_legacy_owner','accepted_invitation','verified_transfer','accepted_creation_declaration')`,
    ),
    check('profile_guardians_revoked_ck', sql`${t.state} <> 'revoked' or ${t.endsAt} is not null`),
    check(
      'profile_guardians_dates_ck',
      sql`${t.state} = 'revoked' or ${t.endsAt} is null or ${t.endsAt} >= ${t.startsAt}`,
    ),
    check(
      'profile_guardians_permissions_ck',
      sql`cardinality(${t.permissions}) between 1 and 4 and ${t.permissions} <@ ARRAY[${sqlList(PROFILE_GUARDIAN_PERMISSIONS)}]::text[]`,
    ),
  ],
)

export const guardianInvitations = auth.table(
  'guardian_invitations',
  {
    id: uuid('id').primaryKey(),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'restrict' }),
    issuedBy: uuid('issued_by').notNull(),
    recipientEmail: text('recipient_email').notNull(),
    /** Snapshot de identidade/versão: retirada posterior invalida convites já emitidos. */
    recipientUserId: uuid('recipient_user_id'),
    recipientGuardianVersion: integer('recipient_guardian_version').notNull().default(0),
    permissions: text('permissions').array().$type<ProfileGuardianPermission[]>().notNull(),
    issuerAuthorityRef: uuid('issuer_authority_ref').notNull(),
    tokenHash: text('token_hash').notNull(),
    generation: integer('generation').notNull().default(1),
    state: text('state', { enum: ['pending', 'accepted', 'withdrawn', 'expired'] }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    acceptedBy: uuid('accepted_by'),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }),
    requestId: uuid('request_id').notNull(),
    requestHash: text('request_hash').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    version: integer('version').notNull().default(1),
  },
  (t) => [
    foreignKey({
      name: 'guardian_invitations_authority_fk',
      columns: [t.issuerAuthorityRef, t.profileId, t.issuedBy],
      foreignColumns: [
        guardianAuthorities.id,
        guardianAuthorities.profileId,
        guardianAuthorities.userId,
      ],
    }).onDelete('restrict'),
    uniqueIndex('guardian_invitations_request_uq').on(t.issuedBy, t.requestId),
    uniqueIndex('guardian_invitations_token_uq').on(t.tokenHash),
    index('guardian_invitations_recipient_idx').on(t.recipientEmail, t.state),
    index('guardian_invitations_profile_idx').on(t.profileId, t.state),
    check(
      'guardian_invitations_hash_ck',
      sql`${t.tokenHash} ~ '^[0-9a-f]{64}$' and ${t.requestHash} ~ '^[0-9a-f]{64}$'`,
    ),
    check('guardian_invitations_version_ck', sql`${t.version} > 0 and ${t.generation} > 0`),
    check(
      'guardian_invitations_recipient_version_ck',
      sql`${t.recipientGuardianVersion} >= 0 and (${t.recipientGuardianVersion} = 0 or ${t.recipientUserId} is not null)`,
    ),
    check(
      'guardian_invitations_state_ck',
      sql`${t.state} in ('pending','accepted','withdrawn','expired')`,
    ),
    check(
      'guardian_invitations_recipient_ck',
      sql`${t.recipientEmail} = lower(btrim(${t.recipientEmail})) and char_length(${t.recipientEmail}) between 3 and 254`,
    ),
    check(
      'guardian_invitations_accepted_ck',
      sql`(${t.state} = 'accepted' and ${t.acceptedBy} is not null and ${t.acceptedAt} is not null) or (${t.state} <> 'accepted' and ${t.acceptedBy} is null and ${t.acceptedAt} is null)`,
    ),
    check('guardian_invitations_dates_ck', sql`${t.expiresAt} > ${t.createdAt}`),
    check(
      'guardian_invitations_permissions_ck',
      sql`cardinality(${t.permissions}) between 1 and 4 and ${t.permissions} <@ ARRAY[${sqlList(PROFILE_GUARDIAN_PERMISSIONS)}]::text[]`,
    ),
  ],
)

/** Concordâncias nominais; não contém cadastro civil, contato ou prova fornecida pelo navegador. */
export const guardianChanges = auth.table(
  'guardian_changes',
  {
    id: uuid('id').primaryKey(),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'restrict' }),
    kind: text('kind', { enum: ['removal', 'self_leave', 'permissions'] }).notNull(),
    proposedPermissions: jsonb('proposed_permissions').$type<ProfileGuardianPermission[]>(),
    requestedByUserId: uuid('requested_by_user_id').notNull(),
    targetUserId: uuid('target_user_id').notNull(),
    requesterAuthorityRef: uuid('requester_authority_ref').notNull(),
    targetAuthorityRef: uuid('target_authority_ref').notNull(),
    requesterGuardianVersion: integer('requester_guardian_version').notNull(),
    targetGuardianVersion: integer('target_guardian_version').notNull(),
    requestedBySessionId: uuid('requested_by_session_id').notNull(),
    requestHash: text('request_hash').notNull(),
    state: text('state', { enum: ['pending', 'approved', 'declined', 'withdrawn'] }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    respondedByUserId: uuid('responded_by_user_id'),
    respondedBySessionId: uuid('responded_by_session_id'),
    responseRequestId: uuid('response_request_id'),
    responseHash: text('response_hash'),
    resultGuardianVersion: integer('result_guardian_version'),
    version: integer('version').notNull().default(1),
  },
  (t): PgTableExtraConfigValue[] => [
    foreignKey({
      name: 'guardian_changes_requester_proof_fk',
      columns: [t.requesterAuthorityRef, t.profileId, t.requestedByUserId],
      foreignColumns: [
        guardianAuthorities.id,
        guardianAuthorities.profileId,
        guardianAuthorities.userId,
      ],
    }).onDelete('restrict'),
    foreignKey({
      name: 'guardian_changes_target_proof_fk',
      columns: [t.targetAuthorityRef, t.profileId, t.targetUserId],
      foreignColumns: [
        guardianAuthorities.id,
        guardianAuthorities.profileId,
        guardianAuthorities.userId,
      ],
    }).onDelete('restrict'),
    index('guardian_changes_profile_idx').on(t.profileId, t.id),
    index('guardian_changes_pending_idx')
      .on(t.profileId, t.targetUserId, t.expiresAt)
      .where(sql`${t.state}='pending'`),
    uniqueIndex('guardian_changes_response_uq')
      .on(t.respondedByUserId, t.responseRequestId)
      .where(sql`${t.responseRequestId} is not null`),
    check('guardian_changes_kind_ck', sql`${t.kind} in ('removal','self_leave','permissions')`),
    check(
      'guardian_changes_permissions_ck',
      sql`(${t.kind}='permissions' and ${t.proposedPermissions} is not null and jsonb_typeof(${t.proposedPermissions})='array' and jsonb_array_length(${t.proposedPermissions}) between 1 and 4 and ${t.proposedPermissions} <@ '["read_progress","communicate","organize_activities","manage_consents"]'::jsonb) or (${t.kind}<>'permissions' and ${t.proposedPermissions} is null)`,
    ),
    check(
      'guardian_changes_state_ck',
      sql`${t.state} in ('pending','approved','declined','withdrawn')`,
    ),
    check(
      'guardian_changes_versions_ck',
      sql`${t.version}>0 and ${t.requesterGuardianVersion}>0 and ${t.targetGuardianVersion}>0 and (${t.resultGuardianVersion} is null or ${t.resultGuardianVersion}=${t.targetGuardianVersion}+1)`,
    ),
    check(
      'guardian_changes_hashes_ck',
      sql`${t.requestHash} ~ '^[0-9a-f]{64}$' and (${t.responseHash} is null or ${t.responseHash} ~ '^[0-9a-f]{64}$')`,
    ),
    check(
      'guardian_changes_kind_parties_ck',
      sql`(
      (${t.kind} in ('removal','permissions') and ${t.requestedByUserId}<>${t.targetUserId} and ${t.expiresAt} is not null and ${t.expiresAt}>${t.createdAt})
      or (${t.kind}='self_leave' and ${t.requestedByUserId}=${t.targetUserId} and ${t.state}='approved' and ${t.expiresAt} is null
        and ${t.requesterAuthorityRef}=${t.targetAuthorityRef} and ${t.requesterGuardianVersion}=${t.targetGuardianVersion})
    )`,
    ),
    check(
      'guardian_changes_response_ck',
      sql`(
      (${t.state}='pending' and ${t.completedAt} is null and ${t.respondedByUserId} is null and ${t.respondedBySessionId} is null and ${t.responseRequestId} is null and ${t.responseHash} is null and ${t.resultGuardianVersion} is null)
      or (${t.state}<>'pending' and ${t.completedAt} is not null and ${t.completedAt}>=${t.createdAt}
        and ${t.respondedByUserId} is not null and ${t.respondedBySessionId} is not null and ${t.responseRequestId} is not null and ${t.responseHash} is not null
        and ((${t.state}='approved' and ${t.resultGuardianVersion} is not null and ${t.respondedByUserId}=${t.targetUserId})
          or (${t.state}='declined' and ${t.resultGuardianVersion} is null and ${t.respondedByUserId}=${t.targetUserId})
          or (${t.state}='withdrawn' and ${t.resultGuardianVersion} is null and ${t.respondedByUserId}=${t.requestedByUserId})))
    )`,
    ),
  ],
)

/** Caso próprio de disputa/recuperação. Revisão da equipe e aceite nunca são concordâncias parentais. */
export const guardianReviewCases = auth.table(
  'guardian_review_cases',
  {
    id: uuid('id').primaryKey(),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'restrict' }),
    profileLabel: text('profile_label').notNull(),
    targetUserId: uuid('target_user_id').notNull(),
    reason: text('reason', { enum: ['dispute', 'recovery'] }).notNull(),
    operation: text('operation').$type<GuardianReviewOperation>().notNull(),
    origin: text('origin', { enum: ['guardian_dispute', 'self_recovery', 'staff'] }).notNull(),
    openedByUserId: uuid('opened_by_user_id').notNull(),
    openedBySessionId: uuid('opened_by_session_id').notNull(),
    requesterAuthorityRef: uuid('requester_authority_ref'),
    requesterGuardianVersion: integer('requester_guardian_version'),
    requestHash: text('request_hash').notNull(),
    subjectHash: text('subject_hash').notNull(),
    targetGuardianVersion: integer('target_guardian_version'),
    targetAuthorityRef: uuid('target_authority_ref'),
    proposedPermissions: text('proposed_permissions')
      .array()
      .$type<ProfileGuardianPermission[]>()
      .notNull(),
    state: text('state', {
      enum: ['pending_review', 'awaiting_acceptance', 'approved', 'declined'],
    }).notNull(),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    reviewedByUserId: uuid('reviewed_by_user_id'),
    reviewedBySessionId: uuid('reviewed_by_session_id'),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    inspectionHash: text('inspection_hash'),
    reviewDecision: text('review_decision', { enum: ['approve', 'decline'] }),
    reviewRequestId: uuid('review_request_id'),
    reviewHash: text('review_hash'),
    acceptedByUserId: uuid('accepted_by_user_id'),
    acceptedBySessionId: uuid('accepted_by_session_id'),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }),
    acceptanceRequestId: uuid('acceptance_request_id'),
    acceptanceHash: text('acceptance_hash'),
    resultAuthorityRef: uuid('result_authority_ref'),
    resultGuardianVersion: integer('result_guardian_version'),
    effects: jsonb('effects').$type<readonly GuardianReviewEffect[]>().notNull().default([]),
  },
  (t): PgTableExtraConfigValue[] => [
    foreignKey({
      name: 'guardian_review_cases_requester_proof_fk',
      columns: [t.requesterAuthorityRef, t.profileId, t.openedByUserId],
      foreignColumns: [
        guardianAuthorities.id,
        guardianAuthorities.profileId,
        guardianAuthorities.userId,
      ],
    }).onDelete('restrict'),
    foreignKey({
      name: 'guardian_review_cases_target_proof_fk',
      columns: [t.targetAuthorityRef, t.profileId, t.targetUserId],
      foreignColumns: [
        guardianAuthorities.id,
        guardianAuthorities.profileId,
        guardianAuthorities.userId,
      ],
    }).onDelete('restrict'),
    foreignKey({
      name: 'guardian_review_cases_result_proof_fk',
      columns: [t.resultAuthorityRef, t.profileId, t.targetUserId],
      foreignColumns: [
        guardianAuthorities.id,
        guardianAuthorities.profileId,
        guardianAuthorities.userId,
      ],
    }).onDelete('restrict'),
    index('guardian_review_cases_queue_idx').on(t.state, t.id),
    index('guardian_review_cases_profile_idx').on(t.profileId, t.id),
    index('guardian_review_cases_target_idx').on(t.targetUserId, t.profileId, t.id),
    index('guardian_review_cases_requester_idx').on(t.openedByUserId, t.profileId, t.id),
    uniqueIndex('guardian_review_cases_review_nonce_uq')
      .on(t.reviewedByUserId, t.reviewRequestId)
      .where(sql`${t.reviewRequestId} is not null`),
    uniqueIndex('guardian_review_cases_accept_nonce_uq')
      .on(t.acceptedByUserId, t.acceptanceRequestId)
      .where(sql`${t.acceptanceRequestId} is not null`),
    check(
      'guardian_review_cases_operation_ck',
      sql`${t.operation} in ('end_guardianship','invalidate_authority','recognize_guardianship')`,
    ),
    check('guardian_review_cases_reason_ck', sql`${t.reason} in ('dispute','recovery')`),
    check(
      'guardian_review_cases_origin_ck',
      sql`
      (${t.origin}='staff' and ${t.openedByUserId}<>${t.targetUserId})
      or (${t.origin}='guardian_dispute' and ${t.reason}='dispute' and ${t.operation}<>'recognize_guardianship' and ${t.openedByUserId}<>${t.targetUserId})
      or (${t.origin}='self_recovery' and ${t.reason}='recovery' and ${t.operation}='recognize_guardianship' and ${t.openedByUserId}=${t.targetUserId} and ${t.targetGuardianVersion} is not null)
    `,
    ),
    check(
      'guardian_review_cases_state_ck',
      sql`${t.state} in ('pending_review','awaiting_acceptance','approved','declined')`,
    ),
    check(
      'guardian_review_cases_label_ck',
      sql`char_length(btrim(${t.profileLabel})) between 1 and 240`,
    ),
    check(
      'guardian_review_cases_requester_ck',
      sql`
      (${t.origin}='staff' and ${t.requesterAuthorityRef} is null and ${t.requesterGuardianVersion} is null)
      or (${t.origin}<>'staff' and ${t.requesterAuthorityRef} is not null and ${t.requesterGuardianVersion} is not null and ${t.requesterGuardianVersion}>0)`,
    ),
    check(
      'guardian_review_cases_versions_ck',
      sql`${t.version}>0 and
      (${t.targetGuardianVersion} is null or ${t.targetGuardianVersion}>0) and
      (${t.targetGuardianVersion} is null) = (${t.targetAuthorityRef} is null) and
      (${t.operation}='recognize_guardianship' or ${t.targetGuardianVersion} is not null) and
      (${t.resultGuardianVersion} is null or ${t.resultGuardianVersion}::bigint=coalesce(${t.targetGuardianVersion}::bigint,0)+1)`,
    ),
    check(
      'guardian_review_cases_permissions_ck',
      sql`
      cardinality(${t.proposedPermissions}) between 0 and 4 and ${t.proposedPermissions}<@ ARRAY[${sqlList(PROFILE_GUARDIAN_PERMISSIONS)}]::text[] and
      ((${t.operation}='recognize_guardianship' and cardinality(${t.proposedPermissions})>0)
        or (${t.operation}<>'recognize_guardianship' and cardinality(${t.proposedPermissions})=0))`,
    ),
    check(
      'guardian_review_cases_hashes_ck',
      sql`
      ${t.requestHash} ~ '^[0-9a-f]{64}$' and ${t.subjectHash} ~ '^[0-9a-f]{64}$' and
      (${t.inspectionHash} is null or ${t.inspectionHash} ~ '^[0-9a-f]{64}$') and
      (${t.reviewHash} is null or ${t.reviewHash} ~ '^[0-9a-f]{64}$') and
      (${t.acceptanceHash} is null or ${t.acceptanceHash} ~ '^[0-9a-f]{64}$')`,
    ),
    check(
      'guardian_review_cases_dates_ck',
      sql`${t.expiresAt}>${t.createdAt} and ${t.expiresAt}<=${t.createdAt}+interval '7 days' and
      (${t.reviewedAt} is null or (${t.reviewedAt}>=${t.createdAt} and ${t.reviewedAt}<${t.expiresAt})) and
      (${t.completedAt} is null or (${t.completedAt}>=${t.reviewedAt} and ${t.completedAt}<${t.expiresAt}))`,
    ),
    check(
      'guardian_review_cases_review_ck',
      sql`
      (${t.state}='pending_review' and ${t.reviewedByUserId} is null and ${t.reviewedBySessionId} is null and ${t.reviewedAt} is null and ${t.inspectionHash} is null and ${t.reviewDecision} is null and ${t.reviewRequestId} is null and ${t.reviewHash} is null)
      or (${t.state}<>'pending_review' and ${t.reviewedByUserId} is not null and ${t.reviewedByUserId}<>${t.targetUserId} and ${t.reviewedBySessionId} is not null and ${t.reviewedAt} is not null and ${t.inspectionHash} is not null and ${t.reviewDecision} is not null and ${t.reviewRequestId} is not null and ${t.reviewHash} is not null and
        ((${t.state}='declined' and ${t.reviewDecision}='decline') or (${t.state}<>'declined' and ${t.reviewDecision}='approve')))`,
    ),
    check(
      'guardian_review_cases_acceptance_ck',
      sql`
      (${t.operation}='recognize_guardianship' and ${t.state}='approved' and ${t.acceptedByUserId}=${t.targetUserId} and ${t.acceptedByUserId} is not null and ${t.acceptedBySessionId} is not null and ${t.acceptedAt} is not null and ${t.acceptedAt}>=${t.reviewedAt} and ${t.acceptedAt}=${t.completedAt} and ${t.acceptanceRequestId} is not null and ${t.acceptanceHash} is not null)
      or ((${t.operation}<>'recognize_guardianship' or ${t.state}<>'approved') and ${t.acceptedByUserId} is null and ${t.acceptedBySessionId} is null and ${t.acceptedAt} is null and ${t.acceptanceRequestId} is null and ${t.acceptanceHash} is null)`,
    ),
    check(
      'guardian_review_cases_result_ck',
      sql`
      (${t.state}='approved' and ${t.completedAt} is not null and ${t.resultGuardianVersion} is not null and ${t.resultAuthorityRef} is not null and
        ((${t.operation}='recognize_guardianship' and ${t.resultAuthorityRef} is distinct from ${t.targetAuthorityRef})
          or (${t.operation}<>'recognize_guardianship' and ${t.resultAuthorityRef}=${t.targetAuthorityRef} and ${t.completedAt}=${t.reviewedAt})))
      or (${t.state}='declined' and ${t.completedAt}=${t.reviewedAt} and ${t.completedAt} is not null and ${t.resultGuardianVersion} is null and ${t.resultAuthorityRef} is null)
      or (${t.state} in ('pending_review','awaiting_acceptance') and ${t.completedAt} is null and ${t.resultGuardianVersion} is null and ${t.resultAuthorityRef} is null and (${t.state}<>'awaiting_acceptance' or ${t.operation}='recognize_guardianship'))`,
    ),
    check(
      'guardian_review_cases_effects_ck',
      sql`jsonb_typeof(${t.effects})='array' and jsonb_array_length(${t.effects})<=100 and (${t.state}='approved' or ${t.effects}='[]'::jsonb)`,
    ),
  ],
)

/**
 * Identidade PÚBLICA do adulto (proposta Família): o apelido que a comunidade vê e a resposta das
 * boas-vindas. Fonte única: o Hub lê daqui; nome, sobrenome e e-mail nunca viram apelido.
 * `nickname = null` = sem participação pública até escolher (inclusive depois da moderação).
 */
export const adultPublicIdentities = auth.table(
  'adult_public_identities',
  {
    userId: uuid('user_id')
      .primaryKey()
      .references(() => users.id, { onDelete: 'cascade' }),
    nickname: text('nickname'),
    welcomeAudience: text('welcome_audience', { enum: FAMILY_WELCOME_AUDIENCES }),
    nicknameModeratedAt: timestamp('nickname_moderated_at', { withTimezone: true }),
    nicknameModeratedBy: uuid('nickname_moderated_by'),
    lastRequestId: uuid('last_request_id').notNull(),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    check('adult_public_identities_version_ck', sql`${t.version} > 0`),
    check(
      'adult_public_identities_nickname_ck',
      sql`${t.nickname} is null or char_length(${t.nickname}) between ${sql.raw(String(ADULT_NICKNAME_MIN))} and ${sql.raw(String(ADULT_NICKNAME_MAX))}`,
    ),
    check(
      'adult_public_identities_audience_ck',
      sql`${t.welcomeAudience} is null or ${t.welcomeAudience} in (${sqlList(FAMILY_WELCOME_AUDIENCES)})`,
    ),
    check(
      'adult_public_identities_moderation_ck',
      sql`(${t.nicknameModeratedAt} is null) = (${t.nicknameModeratedBy} is null)`,
    ),
    check('adult_public_identities_dates_ck', sql`${t.updatedAt} >= ${t.createdAt}`),
  ],
)

/**
 * Convite NOMINAL do segundo adulto para a família (não para uma criança). Aceitar vincula a
 * conta existente do e-mail convidado à família, sem criar guarda: a guarda é confirmada por
 * criança, depois, por `guardian_invitations`. No máximo um pendente por família (capacidade 2).
 */
export const familyAdultInvitations = auth.table(
  'family_adult_invitations',
  {
    id: uuid('id').primaryKey(),
    familyId: uuid('family_id')
      .notNull()
      .references(() => familyAccounts.id, { onDelete: 'restrict' }),
    issuedBy: uuid('issued_by').notNull(),
    recipientEmail: text('recipient_email').notNull(),
    tokenHash: text('token_hash').notNull(),
    state: text('state', { enum: ['pending', 'accepted', 'withdrawn', 'expired'] }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    acceptedBy: uuid('accepted_by'),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }),
    termsVersion: text('terms_version'),
    requestId: uuid('request_id').notNull(),
    requestHash: text('request_hash').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    version: integer('version').notNull().default(1),
  },
  (t) => [
    uniqueIndex('family_adult_invitations_request_uq').on(t.issuedBy, t.requestId),
    uniqueIndex('family_adult_invitations_token_uq').on(t.tokenHash),
    uniqueIndex('family_adult_invitations_pending_uq')
      .on(t.familyId)
      .where(sql`${t.state} = 'pending'`),
    index('family_adult_invitations_recipient_idx').on(t.recipientEmail, t.state),
    check(
      'family_adult_invitations_hash_ck',
      sql`${t.tokenHash} ~ '^[0-9a-f]{64}$' and ${t.requestHash} ~ '^[0-9a-f]{64}$'`,
    ),
    check('family_adult_invitations_version_ck', sql`${t.version} > 0`),
    check(
      'family_adult_invitations_state_ck',
      sql`${t.state} in ('pending','accepted','withdrawn','expired')`,
    ),
    check(
      'family_adult_invitations_recipient_ck',
      sql`${t.recipientEmail} = lower(btrim(${t.recipientEmail})) and char_length(${t.recipientEmail}) between 3 and 254`,
    ),
    check(
      'family_adult_invitations_accepted_ck',
      sql`(${t.state} = 'accepted' and ${t.acceptedBy} is not null and ${t.acceptedAt} is not null and ${t.termsVersion} is not null) or (${t.state} <> 'accepted' and ${t.acceptedBy} is null and ${t.acceptedAt} is null and ${t.termsVersion} is null)`,
    ),
    check('family_adult_invitations_dates_ck', sql`${t.expiresAt} > ${t.createdAt}`),
  ],
)

/**
 * Quem saiu da família, quando e quais guardas de acompanhante terminaram junto. A saída comum
 * segura o próximo convite por 30 dias; o caso analisado pela equipe (`review_reason`) não.
 * Quem sai conserva a conta e a autoria: nada aqui apaga usuário ou criação.
 */
export const familyMemberExits = auth.table(
  'family_member_exits',
  {
    id: uuid('id').primaryKey(),
    familyId: uuid('family_id')
      .notNull()
      .references(() => familyAccounts.id, { onDelete: 'restrict' }),
    userId: uuid('user_id').notNull(),
    kind: text('kind', { enum: FAMILY_EXIT_KINDS }).notNull(),
    recordedBy: uuid('recorded_by').notNull(),
    endedGuardianships: uuid('ended_guardianships').array().notNull(),
    exitedAt: timestamp('exited_at', { withTimezone: true }).notNull(),
    requestId: uuid('request_id').notNull(),
    reviewReason: text('review_reason', { enum: FAMILY_EXIT_REVIEW_REASONS }),
    reviewNote: text('review_note'),
    reviewedBy: uuid('reviewed_by'),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
    version: integer('version').notNull().default(1),
  },
  (t) => [
    uniqueIndex('family_member_exits_request_uq').on(t.recordedBy, t.requestId),
    index('family_member_exits_family_idx').on(t.familyId, t.exitedAt),
    check('family_member_exits_version_ck', sql`${t.version} > 0`),
    check('family_member_exits_kind_ck', sql`${t.kind} in (${sqlList(FAMILY_EXIT_KINDS)})`),
    check(
      'family_member_exits_review_ck',
      sql`(${t.reviewReason} is null and ${t.reviewNote} is null and ${t.reviewedBy} is null and ${t.reviewedAt} is null) or (${t.reviewReason} in (${sqlList(FAMILY_EXIT_REVIEW_REASONS)}) and char_length(${t.reviewNote}) between 10 and 1000 and ${t.reviewedBy} is not null and ${t.reviewedAt} is not null)`,
    ),
    check('family_member_exits_guardianships_ck', sql`cardinality(${t.endedGuardianships}) <= 100`),
  ],
)

/** Texto imutável por versão. Rascunho ou referência de aprovação isolada não autoriza aceite. */
export const consentPolicies = auth.table(
  'consent_policies',
  {
    id: uuid('id').primaryKey(),
    purpose: text('purpose', { enum: CONSENT_PURPOSES }).notNull(),
    authorKind: text('author_kind').$type<ConsentAuthorKind>().notNull().default('guardian'),
    contextKind: text('context_kind', {
      enum: ['platform', 'workshop_session', 'institution'],
    }).notNull(),
    policyVersion: text('policy_version').notNull(),
    textVersion: text('text_version').notNull(),
    textSha256: text('text_sha256').notNull(),
    textBody: text('text_body').notNull(),
    /** "O que mudou nesta versão" (Realizador, 12/12/2026): ajuda de leitura, fora do hash. */
    changeSummary: text('change_summary'),
    state: text('state', { enum: ['draft', 'published', 'withdrawn'] })
      .notNull()
      .default('draft'),
    /** NULL nas versões inativas: a unicidade só restringe a publicação corrente de cada público. */
    publicationSlot: text('publication_slot').generatedAlwaysAs(
      sql`case when state = 'published' then 'current' else null end`,
    ),
    createdBy: uuid('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    publicationRef: uuid('publication_ref'),
    publishedBy: uuid('published_by'),
    publishedAt: timestamp('published_at', { withTimezone: true }),
  },
  (t): PgTableExtraConfigValue[] => [
    foreignKey({
      name: 'consent_policies_review_receipt_fk',
      columns: [t.publicationRef, t.id, t.textSha256, t.publishedBy, t.publishedAt],
      foreignColumns: [
        consentPolicyReviews.id,
        consentPolicyReviews.policyId,
        consentPolicyReviews.textSha256,
        consentPolicyReviews.reviewedBy,
        consentPolicyReviews.reviewedAt,
      ],
    }).onDelete('restrict'),
    unique('consent_policies_revision_uq').on(
      t.purpose,
      t.contextKind,
      t.authorKind,
      t.policyVersion,
    ),
    unique('consent_policies_snapshot_uq').on(
      t.id,
      t.purpose,
      t.policyVersion,
      t.textVersion,
      t.textSha256,
    ),
    unique('consent_policies_author_snapshot_uq').on(
      t.id,
      t.purpose,
      t.policyVersion,
      t.textVersion,
      t.textSha256,
      t.authorKind,
    ),
    unique('consent_policies_current_author_uq').on(
      t.purpose,
      t.contextKind,
      t.authorKind,
      t.publicationSlot,
    ),
    check('consent_policies_purpose_ck', sql`${t.purpose} in (${sqlList(CONSENT_PURPOSES)})`),
    check('consent_policies_author_ck', sql`${t.authorKind} in ('guardian','adult_learner')`),
    check(
      'consent_policies_context_ck',
      sql`${t.contextKind} in ('platform','workshop_session','institution')`,
    ),
    check('consent_policies_state_ck', sql`${t.state} in ('draft','published','withdrawn')`),
    check(
      'consent_policies_text_ck',
      sql`char_length(${t.textBody}) between 1 and 20000 and ${t.textSha256} ~ '^[0-9a-f]{64}$' and char_length(${t.policyVersion}) between 1 and 100 and char_length(${t.textVersion}) between 1 and 100`,
    ),
    check(
      'consent_policies_publication_ck',
      sql`(${t.state} = 'draft' and ${t.publicationRef} is null and ${t.publishedBy} is null and ${t.publishedAt} is null) or (${t.state} in ('published','withdrawn') and ${t.publicationRef} is not null and ${t.publishedBy} is not null and ${t.publishedAt} is not null and ${t.publishedAt} >= ${t.createdAt})`,
    ),
  ],
)

/** Recibo de revisão explícita por admin autenticado. Sem referência arbitrária declarada pelo cliente. */
export const consentPolicyReviews = auth.table(
  'consent_policy_reviews',
  {
    id: uuid('id').primaryKey(),
    policyId: uuid('policy_id').notNull(),
    textSha256: text('text_sha256').notNull(),
    requestId: uuid('request_id').notNull(),
    requestHash: text('request_hash').notNull(),
    reviewedBy: uuid('reviewed_by').notNull(),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }).notNull(),
    acknowledged: boolean('acknowledged').notNull(),
    previousPolicyId: uuid('previous_policy_id'),
  },
  (t): PgTableExtraConfigValue[] => [
    unique('consent_policy_reviews_policy_uq').on(t.policyId),
    unique('consent_policy_reviews_request_uq').on(t.reviewedBy, t.requestId),
    unique('consent_policy_review_receipt_uq').on(
      t.id,
      t.policyId,
      t.textSha256,
      t.reviewedBy,
      t.reviewedAt,
    ),
    foreignKey({
      name: 'consent_policy_reviews_policy_fk',
      columns: [t.policyId],
      foreignColumns: [consentPolicies.id],
    }).onDelete('restrict'),
    foreignKey({
      name: 'consent_policy_reviews_previous_fk',
      columns: [t.previousPolicyId],
      foreignColumns: [consentPolicies.id],
    }).onDelete('restrict'),
    check('consent_policy_reviews_ack_ck', sql`${t.acknowledged} = true`),
    check(
      'consent_policy_reviews_hash_ck',
      sql`${t.textSha256} ~ '^[0-9a-f]{64}$' and ${t.requestHash} ~ '^[0-9a-f]{64}$'`,
    ),
    check(
      'consent_policy_reviews_previous_ck',
      sql`${t.previousPolicyId} is null or ${t.previousPolicyId} <> ${t.policyId}`,
    ),
  ],
)

/** Retirada administrativa explícita, terminal por versão e independente da revisão que a publicou. */
export const consentPolicyWithdrawals = auth.table(
  'consent_policy_withdrawals',
  {
    id: uuid('id').primaryKey(),
    requestId: uuid('request_id').notNull(),
    requestHash: text('request_hash').notNull(),
    policyId: uuid('policy_id')
      .notNull()
      .references(() => consentPolicies.id, { onDelete: 'restrict' }),
    textSha256: text('text_sha256').notNull(),
    withdrawnBy: uuid('withdrawn_by').notNull(),
    withdrawnAt: timestamp('withdrawn_at', { withTimezone: true }).notNull(),
    reason: text('reason', { enum: CONSENT_POLICY_WITHDRAW_REASONS }).notNull(),
  },
  (t) => [
    unique('consent_policy_withdrawals_policy_uq').on(t.policyId),
    unique('consent_policy_withdrawals_request_uq').on(t.withdrawnBy, t.requestId),
    check(
      'consent_policy_withdrawals_hash_ck',
      sql`${t.requestHash} ~ '^[0-9a-f]{64}$' and ${t.textSha256} ~ '^[0-9a-f]{64}$'`,
    ),
    check(
      'consent_policy_withdrawals_reason_ck',
      sql`${t.reason} in (${sqlList(CONSENT_POLICY_WITHDRAW_REASONS)})`,
    ),
  ],
)

/** Append-only: uma negativa não desaparece porque seu autor deixou de ser guardião. */
export const profileConsentDecisions = auth.table(
  'profile_consent_decisions',
  {
    id: uuid('id').primaryKey(),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'restrict' }),
    policyId: uuid('policy_id').notNull(),
    purpose: text('purpose').$type<ConsentPurpose>().notNull(),
    contextKey: text('context_key').notNull(),
    userId: uuid('user_id').notNull(),
    authorKind: text('author_kind').$type<ConsentAuthorKind>().notNull().default('guardian'),
    decision: text('decision', { enum: ['allow', 'deny', 'withdraw'] }).notNull(),
    sequence: integer('sequence').notNull(),
    guardianAuthorizationVersion: integer('guardian_authorization_version'),
    authorityDecisionRef: uuid('authority_decision_ref'),
    ownerAuthorizationVersion: integer('owner_authorization_version'),
    policyVersion: text('policy_version').notNull(),
    textVersion: text('text_version').notNull(),
    textSha256: text('text_sha256').notNull(),
    requestId: uuid('request_id').notNull(),
    requestHash: text('request_hash').notNull(),
    replacesDecisionId: uuid('replaces_decision_id'),
    /** Ator real da equipe quando a decisão veio de uma sessão de suporte (só nega/retira). */
    supportActorUserId: uuid('support_actor_user_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }),
  },
  (t) => [
    check(
      'profile_consent_decisions_support_never_allows_ck',
      sql`${t.supportActorUserId} is null or ${t.decision} in ('deny', 'withdraw')`,
    ),
    foreignKey({
      name: 'profile_consent_decisions_policy_snapshot_fk',
      columns: [t.policyId, t.purpose, t.policyVersion, t.textVersion, t.textSha256, t.authorKind],
      foreignColumns: [
        consentPolicies.id,
        consentPolicies.purpose,
        consentPolicies.policyVersion,
        consentPolicies.textVersion,
        consentPolicies.textSha256,
        consentPolicies.authorKind,
      ],
    }).onDelete('restrict'),
    check(
      'profile_consent_decisions_no_negative_expiry_ck',
      sql`${t.decision} = 'allow' or ${t.expiresAt} is null`,
    ),
    foreignKey({
      name: 'profile_consent_decisions_authority_fk',
      columns: [t.authorityDecisionRef, t.profileId, t.userId],
      foreignColumns: [
        guardianAuthorities.id,
        guardianAuthorities.profileId,
        guardianAuthorities.userId,
      ],
    }).onDelete('restrict'),
    uniqueIndex('profile_consent_decisions_sequence_uq').on(
      t.profileId,
      t.purpose,
      t.contextKey,
      t.userId,
      t.sequence,
    ),
    uniqueIndex('profile_consent_decisions_request_uq').on(t.userId, t.requestId),
    unique('profile_consent_decisions_origin_uq').on(
      t.id,
      t.profileId,
      t.userId,
      t.purpose,
      t.contextKey,
    ),
    foreignKey({
      name: 'profile_consent_decisions_replaces_fk',
      columns: [t.replacesDecisionId, t.profileId, t.userId, t.purpose, t.contextKey],
      foreignColumns: [t.id, t.profileId, t.userId, t.purpose, t.contextKey],
    }).onDelete('restrict'),
    check(
      'profile_consent_decisions_withdraw_ck',
      sql`${t.decision} <> 'withdraw' or (${t.replacesDecisionId} is not null and ${t.replacesDecisionId} <> ${t.id})`,
    ),
    index('profile_consent_decisions_scope_idx').on(t.profileId, t.purpose, t.contextKey),
    check('profile_consent_decisions_kind_ck', sql`${t.decision} in ('allow','deny','withdraw')`),
    check(
      'profile_consent_decisions_version_ck',
      sql`${t.sequence} > 0 and ((${t.authorKind} = 'guardian' and ${t.guardianAuthorizationVersion} is not null and ${t.guardianAuthorizationVersion} > 0 and ${t.authorityDecisionRef} is not null and ${t.ownerAuthorizationVersion} is null) or (${t.authorKind} = 'adult_learner' and ${t.ownerAuthorizationVersion} is not null and ${t.ownerAuthorizationVersion} > 0 and ${t.guardianAuthorizationVersion} is null and ${t.authorityDecisionRef} is null and ${t.supportActorUserId} is null))`,
    ),
    check(
      'profile_consent_decisions_hash_ck',
      sql`${t.textSha256} ~ '^[0-9a-f]{64}$' and ${t.requestHash} ~ '^[0-9a-f]{64}$'`,
    ),
    check(
      'profile_consent_decisions_scope_ck',
      sql`char_length(${t.purpose}) between 1 and 100 and char_length(${t.contextKey}) between 1 and 200`,
    ),
    check(
      'profile_consent_decisions_dates_ck',
      sql`${t.expiresAt} is null or ${t.expiresAt} > ${t.createdAt}`,
    ),
  ],
)

/** Coorte congelada e checkpoint da migração. Sem FK destrutiva para os sujeitos históricos. */
export const familyIdentityBackfillRuns = auth.table(
  'family_identity_backfill_runs',
  {
    id: uuid('id').primaryKey(),
    requestHash: text('request_hash').notNull(),
    policyVersion: text('policy_version').notNull(),
    state: text('state', { enum: ['running', 'completed', 'needs_review'] }).notNull(),
    cohortSha256: text('cohort_sha256').notNull(),
    cohortCount: integer('cohort_count').notNull(),
    capturedAt: timestamp('captured_at', { withTimezone: true }).notNull(),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
  },
  (t) => [
    check('family_identity_backfill_runs_count_ck', sql`${t.cohortCount} >= 0`),
    check(
      'family_identity_backfill_runs_state_ck',
      sql`${t.state} in ('running','completed','needs_review')`,
    ),
    check(
      'family_identity_backfill_runs_hash_ck',
      sql`${t.requestHash} ~ '^[0-9a-f]{64}$' and ${t.cohortSha256} ~ '^[0-9a-f]{64}$'`,
    ),
    check(
      'family_identity_backfill_runs_finish_ck',
      sql`(${t.state} = 'running' and ${t.finishedAt} is null) or (${t.state} <> 'running' and ${t.finishedAt} is not null and ${t.finishedAt} >= ${t.capturedAt})`,
    ),
  ],
)

export const familyIdentityBackfillItems = auth.table(
  'family_identity_backfill_items',
  {
    runId: uuid('run_id').notNull(),
    profileId: uuid('profile_id').notNull(),
    expectedAccountUserId: uuid('expected_account_user_id').notNull(),
    state: text('state', { enum: FAMILY_IDENTITY_BACKFILL_ITEM_STATES }).notNull(),
    reason: text('reason', { enum: FAMILY_IDENTITY_BACKFILL_REASONS }),
    familyId: uuid('family_id'),
    processedAt: timestamp('processed_at', { withTimezone: true }),
  },
  (t) => [
    foreignKey({
      name: 'family_identity_backfill_run_fk',
      columns: [t.runId],
      foreignColumns: [familyIdentityBackfillRuns.id],
    }).onDelete('restrict'),
    primaryKey({ columns: [t.runId, t.profileId] }),
    index('family_identity_backfill_items_pending_idx').on(t.runId, t.state, t.profileId),
    check(
      'family_identity_backfill_items_state_ck',
      sql`${t.state} in (${sqlList(FAMILY_IDENTITY_BACKFILL_ITEM_STATES)})`,
    ),
    check(
      'family_identity_backfill_items_reason_ck',
      sql`${t.reason} is null or ${t.reason} in (${sqlList(FAMILY_IDENTITY_BACKFILL_REASONS)})`,
    ),
    check(
      'family_identity_backfill_items_result_ck',
      sql`(${t.state} = 'pending' and ${t.processedAt} is null and ${t.reason} is null and ${t.familyId} is null) or (${t.state} = 'needs_review' and ${t.processedAt} is not null and ${t.reason} is not null and ${t.familyId} is null) or (${t.state} = 'preserved' and ${t.processedAt} is not null and ${t.reason} is null and ${t.familyId} is not null) or (${t.state} = 'already_canonical' and ${t.processedAt} is not null and ${t.reason} is null)`,
    ),
  ],
)

/** Recibos sem cópia de nome/nascimento. O autor histórico não impede remover seu login. */
export const profileDetailsOperations = auth.table(
  'profile_details_operations',
  {
    actorUserId: uuid('actor_user_id').notNull(),
    requestId: uuid('request_id').notNull(),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    requestHash: text('request_hash').notNull(),
    detailsVersion: integer('details_version').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.actorUserId, t.requestId] }),
    index('profile_details_operations_profile_idx').on(t.profileId),
    check('profile_details_operations_hash_ck', sql`${t.requestHash} ~ '^[0-9a-f]{64}$'`),
    check('profile_details_operations_version_ck', sql`${t.detailsVersion} >= 1`),
  ],
)

/** Políticas etárias versionadas. Idade, autoridade parental e licença são fatos separados. */
export const assurancePolicies = auth.table(
  'assurance_policies',
  {
    id: uuid('id').primaryKey(),
    purpose: text('purpose', { enum: ASSURANCE_PURPOSES }).notNull(),
    subjectKind: text('subject_kind', { enum: ['account', 'profile'] }).notNull(),
    policyVersion: text('policy_version').notNull(),
    rules: jsonb('rules').$type<AssuranceRules>().notNull(),
    bodySha256: text('body_sha256').notNull(),
    state: text('state', { enum: ['draft', 'published', 'withdrawn'] })
      .notNull()
      .default('draft'),
    createdBy: uuid('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    publicationRef: uuid('publication_ref'),
    publishedBy: uuid('published_by'),
    publishedAt: timestamp('published_at', { withTimezone: true }),
  },
  (t): PgTableExtraConfigValue[] => [
    foreignKey({
      name: 'assurance_policies_review_fk',
      columns: [t.publicationRef, t.id, t.bodySha256, t.publishedBy, t.publishedAt],
      foreignColumns: [
        assurancePolicyReviews.id,
        assurancePolicyReviews.policyId,
        assurancePolicyReviews.bodySha256,
        assurancePolicyReviews.reviewedBy,
        assurancePolicyReviews.reviewedAt,
      ],
    }).onDelete('restrict'),
    unique('assurance_policies_revision_uq').on(t.purpose, t.subjectKind, t.policyVersion),
    uniqueIndex('assurance_policies_current_uq')
      .on(t.purpose, t.subjectKind)
      .where(sql`${t.state} = 'published'`),
    check('assurance_policies_purpose_ck', sql`${t.purpose} in (${sqlList(ASSURANCE_PURPOSES)})`),
    check('assurance_policies_subject_ck', sql`${t.subjectKind} in ('account','profile')`),
    check('assurance_policies_state_ck', sql`${t.state} in ('draft','published','withdrawn')`),
    check(
      'assurance_policies_rules_ck',
      sql`jsonb_typeof(${t.rules}) = 'object' and ${t.bodySha256} ~ '^[0-9a-f]{64}$' and char_length(${t.policyVersion}) between 1 and 100`,
    ),
    check(
      'assurance_policies_publication_ck',
      sql`(${t.state} = 'draft' and ${t.publicationRef} is null and ${t.publishedBy} is null and ${t.publishedAt} is null) or (${t.state} in ('published','withdrawn') and ${t.publicationRef} is not null and ${t.publishedBy} is not null and ${t.publishedAt} is not null and ${t.publishedAt} >= ${t.createdAt})`,
    ),
  ],
)

/** Recibo real de revisão; não aceita identificador isolado como aprovação. */
export const assurancePolicyReviews = auth.table(
  'assurance_policy_reviews',
  {
    id: uuid('id').primaryKey(),
    policyId: uuid('policy_id').notNull(),
    bodySha256: text('body_sha256').notNull(),
    requestId: uuid('request_id').notNull(),
    requestHash: text('request_hash').notNull(),
    reviewedBy: uuid('reviewed_by').notNull(),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }).notNull(),
    previousPolicyId: uuid('previous_policy_id'),
  },
  (t): PgTableExtraConfigValue[] => [
    unique('assurance_policy_reviews_policy_uq').on(t.policyId),
    unique('assurance_policy_reviews_request_uq').on(t.reviewedBy, t.requestId),
    unique('assurance_policy_reviews_receipt_uq').on(
      t.id,
      t.policyId,
      t.bodySha256,
      t.reviewedBy,
      t.reviewedAt,
    ),
    foreignKey({
      name: 'assurance_policy_reviews_policy_fk',
      columns: [t.policyId],
      foreignColumns: [assurancePolicies.id],
    }).onDelete('restrict'),
    foreignKey({
      name: 'assurance_policy_reviews_previous_fk',
      columns: [t.previousPolicyId],
      foreignColumns: [assurancePolicies.id],
    }).onDelete('restrict'),
    check(
      'assurance_policy_reviews_hash_ck',
      sql`${t.bodySha256} ~ '^[0-9a-f]{64}$' and ${t.requestHash} ~ '^[0-9a-f]{64}$'`,
    ),
    check(
      'assurance_policy_reviews_previous_ck',
      sql`${t.previousPolicyId} is null or ${t.previousPolicyId} <> ${t.policyId}`,
    ),
  ],
)

export const assurancePolicyWithdrawals = auth.table(
  'assurance_policy_withdrawals',
  {
    id: uuid('id').primaryKey(),
    policyId: uuid('policy_id')
      .notNull()
      .references(() => assurancePolicies.id, { onDelete: 'restrict' }),
    requestId: uuid('request_id').notNull(),
    requestHash: text('request_hash').notNull(),
    withdrawnBy: uuid('withdrawn_by').notNull(),
    withdrawnAt: timestamp('withdrawn_at', { withTimezone: true }).notNull(),
    reason: text('reason', { enum: ASSURANCE_WITHDRAW_REASONS }).notNull(),
  },
  (t) => [
    unique('assurance_policy_withdrawals_policy_uq').on(t.policyId),
    unique('assurance_policy_withdrawals_request_uq').on(t.withdrawnBy, t.requestId),
    check('assurance_policy_withdrawals_hash_ck', sql`${t.requestHash} ~ '^[0-9a-f]{64}$'`),
    check(
      'assurance_policy_withdrawals_reason_ck',
      sql`${t.reason} in (${sqlList(ASSURANCE_WITHDRAW_REASONS)})`,
    ),
  ],
)

export const assurancePolicyMethods = auth.table(
  'assurance_policy_methods',
  {
    id: uuid('id').primaryKey(),
    policyId: uuid('policy_id')
      .notNull()
      .references(() => assurancePolicies.id, { onDelete: 'restrict' }),
    kind: text('kind', { enum: ASSURANCE_METHODS }).notNull(),
  },
  (t) => [
    unique('assurance_policy_methods_kind_uq').on(t.policyId, t.kind),
    unique('assurance_policy_methods_identity_uq').on(t.id, t.policyId, t.kind),
    check('assurance_policy_methods_kind_ck', sql`${t.kind} in (${sqlList(ASSURANCE_METHODS)})`),
  ],
)

/** Evidência mínima privada; autores históricos não são FK para o login removível. */
export const assuranceEvidence = auth.table(
  'assurance_evidence',
  {
    id: uuid('id').primaryKey(),
    profileId: uuid('profile_id').references(() => profiles.id, { onDelete: 'cascade' }),
    accountId: uuid('account_id').references(() => users.id, { onDelete: 'cascade' }),
    profileAgeVersion: integer('profile_age_version'),
    policyId: uuid('policy_id').notNull(),
    methodRef: uuid('method_ref').notNull(),
    methodKind: text('method_kind', { enum: ASSURANCE_METHODS }).notNull(),
    outcome: text('outcome', { enum: ASSURANCE_OUTCOMES }).notNull(),
    ageBand: text('age_band', { enum: ['under_13', '13_to_15', '16_to_17', 'adult'] }),
    recordedBy: uuid('recorded_by').notNull(),
    recordedAt: timestamp('recorded_at', { withTimezone: true }).notNull(),
    reviewNote: text('review_note').notNull(),
    requestId: uuid('request_id').notNull(),
    requestHash: text('request_hash').notNull(),
  },
  (t) => [
    foreignKey({
      name: 'assurance_evidence_method_fk',
      columns: [t.methodRef, t.policyId, t.methodKind],
      foreignColumns: [
        assurancePolicyMethods.id,
        assurancePolicyMethods.policyId,
        assurancePolicyMethods.kind,
      ],
    }).onDelete('restrict'),
    index('assurance_evidence_profile_idx').on(t.profileId, t.recordedAt),
    index('assurance_evidence_account_idx').on(t.accountId, t.recordedAt),
    unique('assurance_evidence_request_uq').on(t.recordedBy, t.requestId),
    check(
      'assurance_evidence_subject_ck',
      sql`(${t.profileId} is not null and ${t.accountId} is null and ${t.profileAgeVersion} is not null and ${t.profileAgeVersion} >= 1) or (${t.accountId} is not null and ${t.profileId} is null and ${t.profileAgeVersion} is null)`,
    ),
    check(
      'assurance_evidence_outcome_ck',
      sql`(${t.methodKind} = 'declared_age' and ${t.outcome} = 'declared') or (${t.methodKind} = 'manual_age_review' and ${t.outcome} in ('verified','inconclusive'))`,
    ),
    check(
      'assurance_evidence_band_ck',
      sql`(${t.ageBand} is null or ${t.ageBand} in ('under_13','13_to_15','16_to_17','adult')) and (${t.outcome} <> 'verified' or ${t.ageBand} is not null)`,
    ),
    check(
      'assurance_evidence_note_ck',
      sql`char_length(btrim(${t.reviewNote})) between 20 and 2000 and ${t.requestHash} ~ '^[0-9a-f]{64}$'`,
    ),
  ],
)

/** Estado/confiança derivam da evidência imutável; não duplicar campos autorizadores editáveis. */
export const assuranceDecisions = auth.table(
  'assurance_decisions',
  {
    id: uuid('id').primaryKey(),
    evidenceId: uuid('evidence_id')
      .notNull()
      .references(() => assuranceEvidence.id, { onDelete: 'cascade' }),
    assessedAt: timestamp('assessed_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    unique('assurance_decisions_evidence_uq').on(t.evidenceId),
    check('assurance_decisions_period_ck', sql`${t.expiresAt} > ${t.assessedAt}`),
  ],
)

export const assuranceDecisionRevocations = auth.table(
  'assurance_decision_revocations',
  {
    id: uuid('id').primaryKey(),
    decisionId: uuid('decision_id')
      .notNull()
      .references(() => assuranceDecisions.id, { onDelete: 'cascade' }),
    requestId: uuid('request_id').notNull(),
    requestHash: text('request_hash').notNull(),
    revokedBy: uuid('revoked_by').notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }).notNull(),
    reason: text('reason', {
      enum: ['incorrect_evidence', 'subject_request', 'policy_review'],
    }).notNull(),
  },
  (t) => [
    unique('assurance_decision_revocations_decision_uq').on(t.decisionId),
    unique('assurance_decision_revocations_request_uq').on(t.revokedBy, t.requestId),
    check('assurance_decision_revocations_hash_ck', sql`${t.requestHash} ~ '^[0-9a-f]{64}$'`),
    check(
      'assurance_decision_revocations_reason_ck',
      sql`${t.reason} in ('incorrect_evidence','subject_request','policy_review')`,
    ),
  ],
)

/** Initial responsibility policy, separate from age evidence and optional consent. */
export const guardianshipPolicies = auth.table(
  'guardianship_policies',
  {
    id: uuid('id').primaryKey(),
    policyVersion: text('policy_version').notNull(),
    canonicalBody: text('canonical_body').notNull(),
    bodySha256: text('body_sha256').notNull(),
    state: text('state', { enum: ['draft', 'published', 'superseded', 'withdrawn'] })
      .notNull()
      .default('draft'),
    createdBy: uuid('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    publicationRef: uuid('publication_ref'),
    withdrawalRef: uuid('withdrawal_ref'),
  },
  (t): PgTableExtraConfigValue[] => [
    unique('guardianship_policies_version_uq').on(t.policyVersion),
    unique('guardianship_policies_hash_uq').on(t.id, t.bodySha256),
    uniqueIndex('guardianship_policies_published_uq')
      .on(sql`(true)`)
      .where(sql`${t.state} = 'published'`),
    foreignKey({
      name: 'guardianship_policies_review_fk',
      columns: [t.publicationRef, t.id, t.bodySha256],
      foreignColumns: [
        guardianshipPolicyReviews.id,
        guardianshipPolicyReviews.policyId,
        guardianshipPolicyReviews.bodySha256,
      ],
    }).onDelete('restrict'),
    foreignKey({
      name: 'guardianship_policies_withdrawal_fk',
      columns: [t.withdrawalRef, t.id, t.bodySha256],
      foreignColumns: [
        guardianshipPolicyWithdrawals.id,
        guardianshipPolicyWithdrawals.policyId,
        guardianshipPolicyWithdrawals.bodySha256,
      ],
    }).onDelete('restrict'),
    check(
      'guardianship_policies_state_ck',
      sql`${t.state} in ('draft','published','superseded','withdrawn')`,
    ),
    check(
      'guardianship_policies_publication_ck',
      sql`(${t.state} = 'draft') = (${t.publicationRef} is null)`,
    ),
    check(
      'guardianship_policies_withdrawal_ck',
      sql`(${t.state} = 'withdrawn') = (${t.withdrawalRef} is not null)`,
    ),
    check(
      'guardianship_policies_hash_ck',
      sql`${t.bodySha256} = encode(sha256(convert_to(${t.canonicalBody}, 'UTF8')), 'hex')`,
    ),
    check(
      'guardianship_policies_body_ck',
      sql`octet_length(${t.canonicalBody}) <= 32768 and (${t.canonicalBody}::jsonb->>'policyVersion') is not null and ${t.canonicalBody}::jsonb->>'policyVersion' = ${t.policyVersion}`,
    ),
  ],
)
export const guardianshipPolicyReviews = auth.table(
  'guardianship_policy_reviews',
  {
    id: uuid('id').primaryKey(),
    requestId: uuid('request_id').notNull(),
    policyId: uuid('policy_id')
      .notNull()
      .references(() => guardianshipPolicies.id, { onDelete: 'restrict' }),
    bodySha256: text('body_sha256').notNull(),
    reviewedBy: uuid('reviewed_by').notNull(),
    reviewedAt: timestamp('reviewed_at', { withTimezone: true }).notNull(),
    previousPolicyId: uuid('previous_policy_id').references(() => guardianshipPolicies.id, {
      onDelete: 'restrict',
    }),
  },
  (t): PgTableExtraConfigValue[] => [
    unique('guardianship_policy_reviews_request_uq').on(t.requestId),
    unique('guardianship_policy_reviews_policy_uq').on(t.policyId),
    unique('guardianship_policy_reviews_identity_uq').on(t.id, t.policyId, t.bodySha256),
    unique('guardianship_policy_reviews_body_uq').on(t.policyId, t.bodySha256),
    foreignKey({
      name: 'guardianship_policy_reviews_body_fk',
      columns: [t.policyId, t.bodySha256],
      foreignColumns: [guardianshipPolicies.id, guardianshipPolicies.bodySha256],
    }).onDelete('restrict'),
    check(
      'guardianship_policy_reviews_previous_ck',
      sql`${t.previousPolicyId} is null or ${t.previousPolicyId} <> ${t.policyId}`,
    ),
  ],
)
export const guardianshipPolicyWithdrawals = auth.table(
  'guardianship_policy_withdrawals',
  {
    id: uuid('id').primaryKey(),
    requestId: uuid('request_id').notNull(),
    policyId: uuid('policy_id')
      .notNull()
      .references(() => guardianshipPolicies.id, { onDelete: 'restrict' }),
    bodySha256: text('body_sha256').notNull(),
    withdrawnBy: uuid('withdrawn_by').notNull(),
    withdrawnAt: timestamp('withdrawn_at', { withTimezone: true }).notNull(),
    reason: text('reason', { enum: GUARDIANSHIP_POLICY_WITHDRAW_REASONS }).notNull(),
  },
  (t): PgTableExtraConfigValue[] => [
    unique('guardianship_policy_withdrawals_request_uq').on(t.requestId),
    unique('guardianship_policy_withdrawals_policy_uq').on(t.policyId),
    unique('guardianship_policy_withdrawals_identity_uq').on(t.id, t.policyId, t.bodySha256),
    foreignKey({
      name: 'guardianship_policy_withdrawals_body_fk',
      columns: [t.policyId, t.bodySha256],
      foreignColumns: [guardianshipPolicyReviews.policyId, guardianshipPolicyReviews.bodySha256],
    }).onDelete('restrict'),
    check(
      'guardianship_policy_withdrawals_reason_ck',
      sql`${t.reason} in (${sqlList(GUARDIANSHIP_POLICY_WITHDRAW_REASONS)})`,
    ),
  ],
)

/** Literal acceptance references an immutable, actually reviewed document; no raw identity document. */
export const guardianCreationDeclarations = auth.table(
  'guardian_creation_declarations',
  {
    id: uuid('id').primaryKey(),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'restrict' }),
    familyId: uuid('family_id')
      .notNull()
      .references(() => familyAccounts.id, { onDelete: 'restrict' }),
    userId: uuid('user_id').notNull(),
    sessionId: uuid('session_id').notNull(),
    requestId: uuid('request_id').notNull(),
    policyId: uuid('policy_id').notNull(),
    policyReviewRef: uuid('policy_review_ref').notNull(),
    bodySha256: text('body_sha256').notNull(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }).notNull(),
  },
  (t): PgTableExtraConfigValue[] => [
    unique('guardian_creation_declarations_identity_uq').on(t.id, t.profileId, t.userId),
    unique('guardian_creation_declarations_profile_uq').on(t.profileId),
    unique('guardian_creation_declarations_request_uq').on(t.userId, t.requestId),
    foreignKey({
      name: 'guardian_creation_declarations_review_fk',
      columns: [t.policyReviewRef, t.policyId, t.bodySha256],
      foreignColumns: [
        guardianshipPolicyReviews.id,
        guardianshipPolicyReviews.policyId,
        guardianshipPolicyReviews.bodySha256,
      ],
    }).onDelete('restrict'),
  ],
)

/** One stable intent reuses the existing admission job; source reservation is a later remote effect. */
export const profileCreationIntents = auth.table(
  'profile_creation_intents',
  {
    profileId: uuid('profile_id')
      .primaryKey()
      .references(() => profiles.id, { onDelete: 'restrict' }),
    userId: uuid('user_id').notNull(),
    requestId: uuid('request_id').notNull(),
    requestHash: text('request_hash').notNull(),
    familyId: uuid('family_id')
      .notNull()
      .references(() => familyAccounts.id, { onDelete: 'restrict' }),
    familyVersion: integer('family_version').notNull(),
    authorityRef: uuid('authority_ref').notNull(),
    sourceKind: text('source_kind').$type<GrantSource['kind']>().notNull(),
    sourceId: uuid('source_id').notNull(),
    sourceVersion: integer('source_version').notNull(),
    allocationId: uuid('allocation_id').notNull(),
    reservationOperationId: uuid('reservation_operation_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    acknowledgedAt: timestamp('acknowledged_at', { withTimezone: true }),
  },
  (t): PgTableExtraConfigValue[] => [
    unique('profile_creation_intents_request_uq').on(t.userId, t.requestId),
    unique('profile_creation_intents_allocation_uq').on(t.allocationId),
    unique('profile_creation_intents_reservation_uq').on(t.reservationOperationId),
    foreignKey({
      name: 'profile_creation_intents_authority_fk',
      columns: [t.authorityRef, t.profileId, t.userId],
      foreignColumns: [
        guardianAuthorities.id,
        guardianAuthorities.profileId,
        guardianAuthorities.userId,
      ],
    }).onDelete('restrict'),
    check('profile_creation_intents_hash_ck', sql`${t.requestHash} ~ '^[0-9a-f]{64}$'`),
    check(
      'profile_creation_intents_versions_ck',
      sql`${t.familyVersion} > 0 and ${t.sourceVersion} > 0`,
    ),
    check(
      'profile_creation_intents_kind_ck',
      sql`${t.sourceKind} in ('purchase','institution_contract','institution_link','scholarship','manual','legacy','work_continuity')`,
    ),
  ],
)

/** Attempts append new identities; source/operation snapshots never change during their lifecycle. */
export const profileAdmissionAttempts = auth.table(
  'profile_admission_attempts',
  {
    id: uuid('id').primaryKey(),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profileCreationIntents.profileId, { onDelete: 'restrict' }),
    userId: uuid('user_id').notNull(),
    authorityRef: uuid('authority_ref').notNull(),
    sourceKind: text('source_kind').$type<GrantSource['kind']>().notNull(),
    sourceId: uuid('source_id').notNull(),
    sourceVersion: integer('source_version').notNull(),
    allocationId: uuid('allocation_id').notNull(),
    reservationOperationId: uuid('reservation_operation_id').notNull(),
    cancellationOperationId: uuid('cancellation_operation_id').notNull(),
    materializationOperationId: uuid('materialization_operation_id').notNull(),
    predecessorId: uuid('predecessor_id'),
    state: text('state')
      .$type<
        'pending' | 'waiting_predecessor' | 'cancelling' | 'needs_action' | 'cancelled' | 'admitted'
      >()
      .notNull(),
    cancelAction: text('cancel_action').$type<'cancel' | 'replace' | 'regularize'>(),
    failureCode: text('failure_code'),
    version: integer('version').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t): PgTableExtraConfigValue[] => [
    unique('profile_admission_attempts_identity_uq').on(t.id, t.profileId),
    unique('profile_admission_attempts_allocation_uq').on(t.allocationId),
    unique('profile_admission_attempts_reservation_uq').on(t.reservationOperationId),
    unique('profile_admission_attempts_cancellation_uq').on(t.cancellationOperationId),
    unique('profile_admission_attempts_materialization_uq').on(t.materializationOperationId),
    unique('profile_admission_attempts_successor_uq').on(t.predecessorId),
    foreignKey({
      name: 'profile_admission_attempts_predecessor_fk',
      columns: [t.predecessorId, t.profileId],
      foreignColumns: [t.id, t.profileId],
    }).onDelete('restrict'),
    foreignKey({
      name: 'profile_admission_attempts_authority_fk',
      columns: [t.authorityRef, t.profileId, t.userId],
      foreignColumns: [
        guardianAuthorities.id,
        guardianAuthorities.profileId,
        guardianAuthorities.userId,
      ],
    }).onDelete('restrict'),
    check(
      'profile_admission_attempts_state_ck',
      sql`${t.state} in ('pending','waiting_predecessor','cancelling','needs_action','cancelled','admitted')`,
    ),
    check(
      'profile_admission_attempts_versions_ck',
      sql`${t.version} > 0 and ${t.sourceVersion} > 0`,
    ),
    check(
      'profile_admission_attempts_kind_ck',
      sql`${t.sourceKind} in ('purchase','institution_contract','institution_link','scholarship','manual','legacy','work_continuity')`,
    ),
    check(
      'profile_admission_attempts_cancel_ck',
      sql`(${t.state} = 'cancelling' and ${t.cancelAction} is not null and ${t.cancelAction} in ('cancel','replace','regularize')) or (${t.state} <> 'cancelling' and ${t.cancelAction} is null)`,
    ),
    check(
      'profile_admission_attempts_operations_ck',
      sql`${t.reservationOperationId} <> ${t.cancellationOperationId} and ${t.reservationOperationId} <> ${t.materializationOperationId} and ${t.cancellationOperationId} <> ${t.materializationOperationId}`,
    ),
    check(
      'profile_admission_attempts_predecessor_ck',
      sql`${t.predecessorId} is null or ${t.predecessorId} <> ${t.id}`,
    ),
  ],
)

/** Durable idempotency of parent changes, separate from the original creation acceptance. */
export const profileAdmissionChanges = auth.table(
  'profile_admission_changes',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id').notNull(),
    requestId: uuid('request_id').notNull(),
    requestHash: text('request_hash').notNull(),
    profileId: uuid('profile_id').notNull(),
    attemptId: uuid('attempt_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    acknowledgedAt: timestamp('acknowledged_at', { withTimezone: true }),
  },
  (t): PgTableExtraConfigValue[] => [
    unique('profile_admission_changes_request_uq').on(t.userId, t.requestId),
    foreignKey({
      name: 'profile_admission_changes_attempt_fk',
      columns: [t.attemptId, t.profileId],
      foreignColumns: [profileAdmissionAttempts.id, profileAdmissionAttempts.profileId],
    }).onDelete('restrict'),
    check('profile_admission_changes_hash_ck', sql`${t.requestHash} ~ '^[0-9a-f]{64}$'`),
  ],
)

/** Negative ACK only: no fabricated profile/attempt, no TTL that reopens old commands. */
export const closedProfileRequests = auth.table(
  'closed_profile_requests',
  {
    userId: uuid('user_id').notNull(),
    kind: text('kind').$type<'create' | 'change'>().notNull(),
    requestId: uuid('request_id').notNull(),
    closedAt: timestamp('closed_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.kind, t.requestId] }),
    check('closed_profile_requests_kind_ck', sql`${t.kind} in ('create','change')`),
  ],
)

// ── E5 (Sistema Zero Escola): o aluno da escola, o bilhete, o tablet e o crachá ───────────────────

/** Estados do bilhete: aberto, resgatado, trocado por um novo ou cancelado (matrícula encerrada). */
export const SCHOOL_TICKET_STATES = ['pending', 'redeemed', 'replaced', 'cancelled'] as const
/** Estados do crachá: em uso, trocado por um novo (reimpressão) ou cancelado. */
export const SCHOOL_BADGE_STATES = ['active', 'replaced', 'revoked'] as const
/** Quem desligou o tablet: a equipe da escola ou o próprio tablet ("Desligar este tablet"). */
export const SCHOOL_DEVICE_REVOKE_REASONS = ['equipe', 'tablet'] as const
/** Por que a sessão do crachá acabou. */
export const SCHOOL_SESSION_END_REASONS = [
  'saiu',
  'outro_aluno',
  'outro_tablet',
  'tablet_desligado',
  'cracha_cancelado',
  'perfil_ligado',
  'matricula_encerrada',
] as const

/**
 * O perfil de cada aluno da escola, pela matrícula (o cadastro do serviço das escolas). É a chave
 * de idempotência da criação do perfil provisório e a fonte de qual perfil representa o aluno hoje:
 * nasce apontando o provisório; quando a família resgata o bilhete ligando o perfil que já tem,
 * passa a apontar esse perfil (o provisório fica arquivado, sem somar). O serviço das escolas lê
 * daqui o `profile_id` de cada matrícula. Nunca é apagada (o perfil da escola é histórico).
 */
export const institutionLearnerProfiles = auth.table(
  'institution_learner_profiles',
  {
    institutionId: uuid('institution_id').notNull(),
    registrationId: uuid('registration_id').notNull(),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'restrict' }),
    provisionalProfileId: uuid('provisional_profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'restrict' }),
    /** sha256 do nome e do nascimento normalizados: o mesmo pedido com outros dados é conflito. */
    requestHash: text('request_hash').notNull(),
    linkMode: text('link_mode', { enum: SCHOOL_TICKET_REDEMPTION_MODES }),
    linkedBy: uuid('linked_by'),
    linkedAt: timestamp('linked_at', { withTimezone: true }),
    /**
     * Revisão do E5: a matrícula acabou (o serviço das escolas revogou o aluno). Nulo = em curso.
     * Ativar de novo limpa. O provisório sem conta é arquivado no fim e, 90 dias depois, perde o
     * nome e o nascimento na purga.
     */
    endedAt: timestamp('ended_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({
      name: 'institution_learner_profiles_pk',
      columns: [t.institutionId, t.registrationId],
    }),
    uniqueIndex('institution_learner_profiles_provisional_uq').on(t.provisionalProfileId),
    // Um perfil representa um aluno só em cada escola.
    uniqueIndex('institution_learner_profiles_profile_uq').on(t.institutionId, t.profileId),
    index('institution_learner_profiles_profile_idx').on(t.profileId),
    index('institution_learner_profiles_updated_idx').on(t.updatedAt),
    check('institution_learner_profiles_hash_ck', sql`${t.requestHash} ~ '^[0-9a-f]{64}$'`),
    check(
      'institution_learner_profiles_link_ck',
      sql`
      (${t.linkMode} is null and ${t.linkedBy} is null and ${t.linkedAt} is null and ${t.profileId} = ${t.provisionalProfileId})
      or (${t.linkMode} is not null and ${t.linkMode} = 'take_provisional' and ${t.linkedBy} is not null and ${t.linkedAt} is not null and ${t.profileId} = ${t.provisionalProfileId})
      or (${t.linkMode} is not null and ${t.linkMode} = 'link_existing' and ${t.linkedBy} is not null and ${t.linkedAt} is not null and ${t.profileId} <> ${t.provisionalProfileId})
    `,
    ),
    check('institution_learner_profiles_dates_ck', sql`${t.updatedAt} >= ${t.createdAt}`),
    check(
      'institution_learner_profiles_ended_ck',
      sql`${t.endedAt} is null or ${t.endedAt} >= ${t.createdAt}`,
    ),
  ],
)

/**
 * O bilhete que vai para casa: o primeiro acesso da família ao aluno da escola. Só o hash do código;
 * o nascimento é conferido contra `profiles.birth_date` do perfil provisório. Vale 30 dias e uma
 * vez só. Reemitir troca o anterior (`replaced`), como em `guardian_invitations`. Na 5ª data de
 * nascimento errada o bilhete trava (`locked_at`) e a escola emite outro.
 */
export const institutionAccessTickets = auth.table(
  'institution_access_tickets',
  {
    id: uuid('id').primaryKey(),
    institutionId: uuid('institution_id').notNull(),
    registrationId: uuid('registration_id').notNull(),
    /** O perfil provisório da escola quando o bilhete saiu. */
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'restrict' }),
    codeHash: text('code_hash').notNull(),
    /** A escola e a turma do papel: a família vê depois que o código e o nascimento conferem. */
    institutionName: text('institution_name').notNull(),
    className: text('class_name').notNull(),
    generation: integer('generation').notNull(),
    state: text('state', { enum: SCHOOL_TICKET_STATES }).notNull(),
    failedAttempts: integer('failed_attempts').notNull().default(0),
    lockedAt: timestamp('locked_at', { withTimezone: true }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    issuedBy: uuid('issued_by').notNull(),
    redeemedBy: uuid('redeemed_by'),
    redeemedAt: timestamp('redeemed_at', { withTimezone: true }),
    redeemedProfileId: uuid('redeemed_profile_id').references(() => profiles.id, {
      onDelete: 'restrict',
    }),
    redemptionMode: text('redemption_mode', { enum: SCHOOL_TICKET_REDEMPTION_MODES }),
    endedAt: timestamp('ended_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    foreignKey({
      name: 'institution_access_tickets_learner_fk',
      columns: [t.institutionId, t.registrationId],
      foreignColumns: [
        institutionLearnerProfiles.institutionId,
        institutionLearnerProfiles.registrationId,
      ],
    }).onDelete('restrict'),
    uniqueIndex('institution_access_tickets_code_uq').on(t.codeHash),
    uniqueIndex('institution_access_tickets_generation_uq').on(
      t.institutionId,
      t.registrationId,
      t.generation,
    ),
    // No máximo um bilhete aberto por aluno: reemitir troca o anterior na mesma transação.
    uniqueIndex('institution_access_tickets_pending_uq')
      .on(t.institutionId, t.registrationId)
      .where(sql`${t.state} = 'pending'`),
    check('institution_access_tickets_hash_ck', sql`${t.codeHash} ~ '^[0-9a-f]{64}$'`),
    check(
      'institution_access_tickets_state_ck',
      sql`${t.state} in ('pending','redeemed','replaced','cancelled')`,
    ),
    check('institution_access_tickets_generation_ck', sql`${t.generation} > 0`),
    check(
      'institution_access_tickets_text_ck',
      sql`char_length(${t.institutionName}) between 1 and 160 and char_length(${t.className}) between 1 and 40`,
    ),
    check(
      'institution_access_tickets_attempts_ck',
      sql`${t.failedAttempts} between 0 and ${sql.raw(String(SCHOOL_TICKET_MAX_BIRTH_DATE_FAILURES))} and (${t.lockedAt} is not null) = (${t.failedAttempts} >= ${sql.raw(String(SCHOOL_TICKET_MAX_BIRTH_DATE_FAILURES))})`,
    ),
    check(
      'institution_access_tickets_redeemed_ck',
      sql`
      (${t.state} = 'redeemed' and ${t.redeemedBy} is not null and ${t.redeemedAt} is not null and ${t.redeemedProfileId} is not null and ${t.redemptionMode} is not null and ${t.redemptionMode} in ('link_existing','take_provisional'))
      or (${t.state} <> 'redeemed' and ${t.redeemedBy} is null and ${t.redeemedAt} is null and ${t.redeemedProfileId} is null and ${t.redemptionMode} is null)
    `,
    ),
    check(
      'institution_access_tickets_ended_ck',
      sql`(${t.state} in ('replaced','cancelled')) = (${t.endedAt} is not null)`,
    ),
    check(
      'institution_access_tickets_dates_ck',
      sql`${t.expiresAt} > ${t.createdAt} and ${t.expiresAt} <= ${t.createdAt} + interval '${sql.raw(String(SCHOOL_TICKET_VALID_DAYS))} days'`,
    ),
  ],
)

/**
 * O tablet da escola. A credencial é só o hash do token do aparelho (o tablet guarda o token);
 * desligar (pela equipe ou pelo próprio tablet) apaga o hash e encerra a sessão aberta nele. O nome
 * da escola fica copiado para o tablet mostrar no topo ("Tablet da escola · Escola Ipê Amarelo").
 */
export const institutionDevices = auth.table(
  'institution_devices',
  {
    id: uuid('id').primaryKey(),
    institutionId: uuid('institution_id').notNull(),
    institutionName: text('institution_name').notNull(),
    label: text('label').notNull(),
    location: text('location'),
    tokenHash: text('token_hash'),
    createdBy: uuid('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    lastEntryAt: timestamp('last_entry_at', { withTimezone: true }),
    lastClassName: text('last_class_name'),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    revokedBy: uuid('revoked_by'),
    revokeReason: text('revoke_reason', { enum: SCHOOL_DEVICE_REVOKE_REASONS }),
  },
  (t) => [
    uniqueIndex('institution_devices_token_uq').on(t.tokenHash),
    index('institution_devices_institution_idx').on(t.institutionId, t.createdAt),
    check(
      'institution_devices_credential_ck',
      sql`
      (${t.tokenHash} is not null and ${t.tokenHash} ~ '^[0-9a-f]{64}$' and ${t.revokedAt} is null and ${t.revokedBy} is null and ${t.revokeReason} is null)
      or (${t.tokenHash} is null and ${t.revokedAt} is not null and ${t.revokeReason} is not null and ((${t.revokeReason} = 'equipe' and ${t.revokedBy} is not null) or (${t.revokeReason} = 'tablet' and ${t.revokedBy} is null)))
    `,
    ),
    check(
      'institution_devices_text_ck',
      sql`char_length(${t.label}) between ${sql.raw(String(SCHOOL_DEVICE_LABEL_MIN))} and ${sql.raw(String(SCHOOL_DEVICE_LABEL_MAX))} and (${t.location} is null or char_length(${t.location}) between 1 and ${sql.raw(String(SCHOOL_DEVICE_LOCATION_MAX))}) and char_length(${t.institutionName}) between 1 and 160 and (${t.lastClassName} is null or char_length(${t.lastClassName}) between 1 and 40)`,
    ),
    check('institution_devices_dates_ck', sql`${t.expiresAt} > ${t.createdAt}`),
  ],
)

/**
 * O código de 10 minutos para preparar um tablet, emitido por quem trabalha na escola (o serviço das
 * escolas confere o vínculo). Uso único; gerar outro código cancela o anterior da mesma pessoa.
 */
export const institutionDeviceCodes = auth.table(
  'institution_device_codes',
  {
    id: uuid('id').primaryKey(),
    institutionId: uuid('institution_id').notNull(),
    institutionName: text('institution_name').notNull(),
    codeHash: text('code_hash').notNull(),
    label: text('label').notNull(),
    location: text('location'),
    createdBy: uuid('created_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    consumedAt: timestamp('consumed_at', { withTimezone: true }),
    consumedDeviceId: uuid('consumed_device_id').references(() => institutionDevices.id, {
      onDelete: 'restrict',
    }),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
  },
  (t) => [
    uniqueIndex('institution_device_codes_code_uq').on(t.codeHash),
    index('institution_device_codes_open_idx')
      .on(t.institutionId, t.createdBy)
      .where(sql`${t.consumedAt} is null and ${t.revokedAt} is null`),
    index('institution_device_codes_expires_idx').on(t.expiresAt),
    check('institution_device_codes_hash_ck', sql`${t.codeHash} ~ '^[0-9a-f]{64}$'`),
    check(
      'institution_device_codes_consumed_ck',
      sql`(${t.consumedAt} is null) = (${t.consumedDeviceId} is null) and (${t.consumedAt} is null or ${t.revokedAt} is null)`,
    ),
    check(
      'institution_device_codes_text_ck',
      sql`char_length(${t.label}) between ${sql.raw(String(SCHOOL_DEVICE_LABEL_MIN))} and ${sql.raw(String(SCHOOL_DEVICE_LABEL_MAX))} and (${t.location} is null or char_length(${t.location}) between 1 and ${sql.raw(String(SCHOOL_DEVICE_LOCATION_MAX))}) and char_length(${t.institutionName}) between 1 and 160`,
    ),
    check(
      'institution_device_codes_dates_ck',
      sql`${t.expiresAt} > ${t.createdAt} and ${t.expiresAt} <= ${t.createdAt} + interval '${sql.raw(String(SCHOOL_DEVICE_CODE_TTL_MINUTES))} minutes'`,
    ),
  ],
)

/**
 * O crachá do aluno: o código curto e o QR (só os hashes), o apelido impresso (nunca o nome
 * completo), a turma e a escola do papel. Vale até o fim do ano letivo. Reimprimir troca o anterior
 * (`replaced`), que para de funcionar na hora. Quando a família liga o perfil que já tem, o crachá
 * passa para esse perfil (o papel continua o mesmo).
 */
export const institutionBadges = auth.table(
  'institution_badges',
  {
    id: uuid('id').primaryKey(),
    institutionId: uuid('institution_id').notNull(),
    registrationId: uuid('registration_id').notNull(),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'restrict' }),
    codeHash: text('code_hash').notNull(),
    qrHash: text('qr_hash').notNull(),
    nickname: text('nickname').notNull(),
    className: text('class_name').notNull(),
    institutionName: text('institution_name').notNull(),
    generation: integer('generation').notNull(),
    state: text('state', { enum: SCHOOL_BADGE_STATES }).notNull(),
    validUntil: timestamp('valid_until', { withTimezone: true }).notNull(),
    issuedBy: uuid('issued_by').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    endedAt: timestamp('ended_at', { withTimezone: true }),
  },
  (t) => [
    foreignKey({
      name: 'institution_badges_learner_fk',
      columns: [t.institutionId, t.registrationId],
      foreignColumns: [
        institutionLearnerProfiles.institutionId,
        institutionLearnerProfiles.registrationId,
      ],
    }).onDelete('restrict'),
    uniqueIndex('institution_badges_code_uq').on(t.codeHash),
    uniqueIndex('institution_badges_qr_uq').on(t.qrHash),
    uniqueIndex('institution_badges_generation_uq').on(
      t.institutionId,
      t.registrationId,
      t.generation,
    ),
    // Um crachá em uso por aluno: reimprimir troca o anterior na mesma transação.
    uniqueIndex('institution_badges_active_uq')
      .on(t.institutionId, t.registrationId)
      .where(sql`${t.state} = 'active'`),
    index('institution_badges_profile_idx').on(t.profileId),
    check(
      'institution_badges_hash_ck',
      sql`${t.codeHash} ~ '^[0-9a-f]{64}$' and ${t.qrHash} ~ '^[0-9a-f]{64}$'`,
    ),
    check('institution_badges_state_ck', sql`${t.state} in ('active','replaced','revoked')`),
    check('institution_badges_ended_ck', sql`(${t.state} = 'active') = (${t.endedAt} is null)`),
    check('institution_badges_generation_ck', sql`${t.generation} > 0`),
    check(
      'institution_badges_text_ck',
      sql`char_length(${t.nickname}) between 1 and ${sql.raw(String(SCHOOL_BADGE_NICKNAME_MAX))} and char_length(${t.className}) between 1 and 40 and char_length(${t.institutionName}) between 1 and 160`,
    ),
    check('institution_badges_dates_ck', sql`${t.validUntil} > ${t.createdAt}`),
  ],
)

/**
 * A sessão do crachá num tablet (`KidsSessionClaim` `school`). O Gateway confere a cada pedido:
 * aberta, dentro dos 10 minutos parados e das 4 horas, com o tablet, o crachá e o perfil de agora.
 * Uma sessão aberta por tablet: o próximo crachá encerra a anterior.
 */
export const institutionSchoolSessions = auth.table(
  'institution_school_sessions',
  {
    id: uuid('id').primaryKey(),
    institutionId: uuid('institution_id').notNull(),
    deviceId: uuid('device_id')
      .notNull()
      .references(() => institutionDevices.id, { onDelete: 'restrict' }),
    badgeId: uuid('badge_id')
      .notNull()
      .references(() => institutionBadges.id, { onDelete: 'restrict' }),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'restrict' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    idleExpiresAt: timestamp('idle_expires_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    endedAt: timestamp('ended_at', { withTimezone: true }),
    endReason: text('end_reason', { enum: SCHOOL_SESSION_END_REASONS }),
  },
  (t) => [
    uniqueIndex('institution_school_sessions_open_device_uq')
      .on(t.deviceId)
      .where(sql`${t.endedAt} is null`),
    index('institution_school_sessions_open_badge_idx')
      .on(t.badgeId)
      .where(sql`${t.endedAt} is null`),
    index('institution_school_sessions_open_profile_idx')
      .on(t.profileId)
      .where(sql`${t.endedAt} is null`),
    index('institution_school_sessions_expires_idx').on(t.expiresAt),
    check(
      'institution_school_sessions_end_ck',
      sql`(${t.endedAt} is null) = (${t.endReason} is null) and (${t.endReason} is null or ${t.endReason} in ('saiu','outro_aluno','outro_tablet','tablet_desligado','cracha_cancelado','perfil_ligado','matricula_encerrada'))`,
    ),
    check(
      'institution_school_sessions_dates_ck',
      sql`${t.idleExpiresAt} > ${t.createdAt} and ${t.idleExpiresAt} <= ${t.expiresAt} and ${t.expiresAt} <= ${t.createdAt} + interval '${sql.raw(String(SCHOOL_SESSION_MAX_HOURS))} hours'`,
    ),
  ],
)

/**
 * Lote M do Sistema Zero Escola: a junção do perfil da escola (S) no perfil da família (F). O Auth
 * coordena: a prévia de cada par, o consentimento do responsável (quem, quando, o hash da prévia e
 * a escolha de cada item), os passos na ordem de `PROFILE_MERGE_STEPS` com o recibo e o "antes" de
 * cada um, e a volta. Uma junção viva por perfil (os dois índices únicos parciais). Nada aqui é
 * apagado: a junção é o registro.
 */
export const profileMergeRuns = auth.table(
  'profile_merge_runs',
  {
    id: uuid('id').primaryKey(),
    origin: text('origin', { enum: PROFILE_MERGE_ORIGINS }).notNull(),
    sourceProfileId: uuid('source_profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'restrict' }),
    targetProfileId: uuid('target_profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'restrict' }),
    /** A matrícula do vínculo (`institution_learner_profiles`) que liga S à escola. */
    institutionId: uuid('institution_id').notNull(),
    registrationId: uuid('registration_id').notNull(),
    /** Só na origem do bilhete: o bilhete aberto que o responsável conferiu. */
    ticketId: uuid('ticket_id').references(() => institutionAccessTickets.id, {
      onDelete: 'restrict',
    }),
    startedBy: uuid('started_by').notNull(),
    startedSessionId: uuid('started_session_id').notNull(),
    state: text('state', { enum: PROFILE_MERGE_STATES }).notNull(),
    reason: text('reason', { enum: PROFILE_MERGE_REASONS }),
    /** As prévias dos pares (`ProfileMergePeerPreview[]`), o hash e o prazo. */
    preview: jsonb('preview').$type<unknown[]>(),
    previewHash: text('preview_hash'),
    previewExpiresAt: timestamp('preview_expires_at', { withTimezone: true }),
    consentRecord: jsonb('consent_record').$type<Record<string, unknown>>(),
    /** Aceites em coleta; não autoriza fila, cerca ou movimentação. */
    pendingConsent:
      jsonb('pending_consent').$type<
        import('@sistemazero/core/profile-merge').ProfileMergeConsentRecord
      >(),
    consentHash: text('consent_hash'),
    consentedAt: timestamp('consented_at', { withTimezone: true }),
    /**
     * Por passo: `{ state: 'done' | 'reverted', at, receipt?, before? }`. O `before` dos passos do
     * Auth é o que a volta restaura (o estado de S, o vínculo, o crachá e o bilhete).
     */
    steps: jsonb('steps')
      .$type<Record<string, Record<string, unknown>>>()
      .notNull()
      .default(sql`'{}'::jsonb`),
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true }),
    leaseUntil: timestamp('lease_until', { withTimezone: true }),
    /**
     * O token do arrendamento (sorteado a cada pegada do trabalhador): o passo, o fim e a volta só
     * gravam com ele, então dois trabalhadores nunca andam a mesma junção.
     */
    leaseToken: uuid('lease_token'),
    lastError: text('last_error'),
    /** A equipe que pediu a volta de uma junção pronta (só o superadmin). */
    revertRequestedBy: uuid('revert_requested_by'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
  },
  (t) => [
    // Uma junção que prende o perfil por papel (`failed` também prende, até a equipe resolver). O
    // gatilho `profile_merge_runs_one_live` (migration 0059, à mão) cobre os dois papéis juntos.
    uniqueIndex('profile_merge_runs_source_live_uq')
      .on(t.sourceProfileId)
      .where(
        sql`${t.state} in ('previewing','preview','consented','running','reverting','failed')`,
      ),
    uniqueIndex('profile_merge_runs_target_live_uq')
      .on(t.targetProfileId)
      .where(
        sql`${t.state} in ('previewing','preview','consented','running','reverting','failed')`,
      ),
    index('profile_merge_runs_due_idx')
      .on(t.nextAttemptAt, t.id)
      .where(sql`${t.state} in ('consented','running','reverting')`),
    index('profile_merge_runs_learner_idx').on(t.institutionId, t.registrationId),
    // Histórico do par: índice operacional concorrente em scripts/migration-operations.ts.
    check(
      'profile_merge_runs_state_ck',
      sql`${t.state} in ('previewing','preview','unavailable','expired','consented','running','done','reverting','reverted','failed')`,
    ),
    check(
      'profile_merge_runs_origin_ck',
      sql`${t.origin} in ('school_ticket','linked_archived','taken_provisional') and (${t.origin} = 'school_ticket') = (${t.ticketId} is not null)`,
    ),
    check('profile_merge_runs_pair_ck', sql`${t.sourceProfileId} <> ${t.targetProfileId}`),
    check(
      'profile_merge_runs_hashes_ck',
      sql`(${t.previewHash} is null or ${t.previewHash} ~ '^[0-9a-f]{64}$') and (${t.consentHash} is null or ${t.consentHash} ~ '^[0-9a-f]{64}$') and (${t.consentHash} is null) = (${t.consentedAt} is null) and (${t.consentHash} is null) = (${t.consentRecord} is null) and (${t.consentHash} is null or ${t.previewHash} is not null) and ${t.attempts} >= 0`,
    ),
    check(
      'profile_merge_runs_consent_ck',
      sql`${t.state} in ('previewing','preview','unavailable','expired') or ${t.consentHash} is not null`,
    ),
    check(
      'profile_merge_runs_pending_consent_ck',
      sql`${t.pendingConsent} is null or (${t.state} in ('preview','expired','unavailable') and ${t.consentRecord} is null and jsonb_typeof(${t.pendingConsent})='object')`,
    ),
    check(
      'profile_merge_runs_finished_ck',
      sql`(${t.state} in ('unavailable','expired','done','reverted','failed')) = (${t.finishedAt} is not null) and ${t.updatedAt} >= ${t.createdAt}`,
    ),
  ],
)

/** Confirmação nominal do vínculo; não concede estudo, consentimento ou titularidade. */
export const profileContinuityInvitations = auth.table(
  'profile_continuity_invitations',
  {
    id: uuid('id').primaryKey(),
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    confirmerUserId: uuid('confirmer_user_id').references(() => users.id, { onDelete: 'set null' }),
    confirmerGuardianVersion: integer('confirmer_guardian_version').notNull(),
    profileAgeVersion: integer('profile_age_version').notNull(),
    recipientEmail: text('recipient_email'),
    requestHash: text('request_hash').notNull(),
    tokenHash: text('token_hash').notNull(),
    state: text('state', { enum: ['pending', 'completed', 'withdrawn', 'expired'] }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    completedAt: timestamp('completed_at', { withTimezone: true }),
  },
  (t) => [
    uniqueIndex('profile_continuity_invitation_token_uq').on(t.tokenHash),
    uniqueIndex('profile_continuity_invitation_pending_uq')
      .on(t.profileId)
      .where(sql`${t.state} = 'pending'`),
    index('profile_continuity_invitation_confirmer_idx').on(t.confirmerUserId, t.profileId),
    check(
      'profile_continuity_invitation_versions_ck',
      sql`${t.confirmerGuardianVersion} >= 1 and ${t.profileAgeVersion} >= 1`,
    ),
    check(
      'profile_continuity_invitation_hashes_ck',
      sql`${t.tokenHash} ~ '^[a-f0-9]{64}$' and ${t.requestHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check('profile_continuity_invitation_window_ck', sql`${t.expiresAt} > ${t.createdAt}`),
    check(
      'profile_continuity_invitation_state_ck',
      sql`
      (${t.state} = 'pending' and ${t.recipientEmail} is not null and ${t.completedAt} is null)
      or (${t.state} = 'completed' and ${t.recipientEmail} is null and ${t.completedAt} is not null)
      or (${t.state} in ('withdrawn','expired') and ${t.completedAt} is null)
    `,
    ),
  ],
)

/** Caso nominal da exceção; removido com a junção, sem impedir a remoção da conta do operador. */
export const profileMergeStaffCases = auth.table(
  'profile_merge_staff_cases',
  {
    id: uuid('id').primaryKey(),
    policy: text('policy').notNull().default(PROFILE_MERGE_STAFF_CASE_POLICY),
    runId: uuid('run_id')
      .notNull()
      .references(() => profileMergeRuns.id, { onDelete: 'cascade' }),
    requestId: uuid('request_id').notNull(),
    operatorUserId: uuid('operator_user_id').notNull(),
    operatorSessionId: uuid('operator_session_id').notNull(),
    requestHash: text('request_hash').notNull(),
    state: text('state', { enum: ['prepared', 'confirmed'] }).notNull(),
    reason: text('reason', { enum: ['dispute', 'recovery'] }).notNull(),
    note: text('note').notNull(),
    nonce: uuid('nonce').notNull(),
    scopeHash: text('scope_hash').notNull(),
    inspectionHash: text('inspection_hash').notNull(),
    reviewed: jsonb('reviewed')
      .$type<import('@sistemazero/core/profile-merge').ProfileMergeStaffSummary>()
      .notNull(),
    preparedAt: timestamp('prepared_at', { withTimezone: true }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
  },
  (t) => [
    uniqueIndex('profile_merge_staff_cases_request_uq').on(t.operatorUserId, t.requestId),
    uniqueIndex('profile_merge_staff_cases_nonce_uq').on(t.nonce),
    index('profile_merge_staff_cases_run_idx').on(t.runId, t.preparedAt, t.id),
    check(
      'profile_merge_staff_cases_policy_ck',
      sql`${t.policy} = 'profile_merge_staff_revert_v1'`,
    ),
    check('profile_merge_staff_cases_reason_ck', sql`${t.reason} in ('dispute','recovery')`),
    check(
      'profile_merge_staff_cases_note_ck',
      sql`char_length(btrim(${t.note})) between 10 and 2000`,
    ),
    check(
      'profile_merge_staff_cases_hashes_ck',
      sql`${t.requestHash} ~ '^[a-f0-9]{64}$' and ${t.scopeHash} ~ '^[a-f0-9]{64}$' and ${t.inspectionHash} ~ '^[a-f0-9]{64}$'`,
    ),
    check(
      'profile_merge_staff_cases_reviewed_ck',
      sql`jsonb_typeof(${t.reviewed}) = 'object' and pg_column_size(${t.reviewed}) <= 65536`,
    ),
    check(
      'profile_merge_staff_cases_window_ck',
      sql`${t.expiresAt} > ${t.preparedAt} and ${t.expiresAt} <= ${t.preparedAt} + interval '15 minutes'`,
    ),
    check(
      'profile_merge_staff_cases_state_ck',
      sql`(${t.state} = 'prepared' and ${t.confirmedAt} is null) or (${t.state} = 'confirmed' and ${t.confirmedAt} is not null and ${t.confirmedAt} >= ${t.preparedAt} and ${t.confirmedAt} < ${t.expiresAt})`,
    ),
  ],
)

/** Titularidade explícita do perfil adulto; o snapshot histórico do criador nunca é substituído. */
export const profileAdultOwners = auth.table(
  'profile_adult_owners',
  {
    profileId: uuid('profile_id')
      .primaryKey()
      .references(() => profiles.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'restrict' }),
    invitationId: uuid('invitation_id')
      .notNull()
      .references(() => profileContinuityInvitations.id, { onDelete: 'cascade' }),
    contactProofId: uuid('contact_proof_id').notNull(),
    policyVersion: text('policy_version').notNull(),
    acknowledgementSha256: text('acknowledgement_sha256').notNull(),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }).notNull(),
    version: integer('version').notNull().default(1),
  },
  (t) => [
    uniqueIndex('profile_adult_owner_user_uq').on(t.userId),
    uniqueIndex('profile_adult_owner_invitation_uq').on(t.invitationId),
    uniqueIndex('profile_adult_owner_contact_proof_uq').on(t.contactProofId),
    check('profile_adult_owner_version_ck', sql`${t.version} >= 1`),
    check(
      'profile_adult_owner_acknowledgement_ck',
      sql`${t.acknowledgementSha256} ~ '^[a-f0-9]{64}$'`,
    ),
  ],
)

/** Permissões adultas separadas da guarda infantil; retirada conserva a versão contra replay. */
export const profileAdultDelegations = auth.table(
  'profile_adult_delegations',
  {
    profileId: uuid('profile_id')
      .notNull()
      .references(() => profileAdultOwners.profileId, { onDelete: 'cascade' }),
    guardianUserId: uuid('guardian_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    permissions: text('permissions').array().$type<AdultLearnerDelegablePermission[]>().notNull(),
    version: integer('version').notNull(),
    grantedAt: timestamp('granted_at', { withTimezone: true }),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.profileId, t.guardianUserId] }),
    check('profile_adult_delegation_version_ck', sql`${t.version} >= 1`),
    check(
      'profile_adult_delegation_permissions_ck',
      sql`${t.permissions} <@ array['read_progress','communicate','organize_activities']::text[]`,
    ),
    check(
      'profile_adult_delegation_state_ck',
      sql`
      (cardinality(${t.permissions}) = 0 and ${t.revokedAt} is not null)
      or (cardinality(${t.permissions}) > 0 and ${t.grantedAt} is not null
        and ${t.revokedAt} is null and ${t.expiresAt} > ${t.grantedAt})
    `,
    ),
  ],
)

/** Coalescing outbox for DOB scheduling; hints survive profile deletion and confer no access. */
export const familyDependencyChanges = auth.table(
  'family_dependency_changes',
  {
    profileId: uuid('profile_id').primaryKey(),
    profileAgeVersion: integer('profile_age_version').notNull(),
    changedAt: timestamp('changed_at', { withTimezone: true }).notNull(),
    claimId: uuid('claim_id'),
    leaseUntil: timestamp('lease_until', { withTimezone: true }),
  },
  (t) => [
    check('family_dependency_changes_age_version_ck', sql`${t.profileAgeVersion} > 0`),
    check('family_dependency_changes_changed_at_ck', sql`isfinite(${t.changedAt})`),
    check(
      'family_dependency_changes_lease_ck',
      sql`(${t.claimId} is null and ${t.leaseUntil} is null) or (${t.claimId} is not null and ${t.leaseUntil} is not null and isfinite(${t.leaseUntil}))`,
    ),
    index('family_dependency_changes_pending_idx').on(t.leaseUntil, t.changedAt, t.profileId),
  ],
)

export const schema = {
  familyDependencyChanges,
  profileContinuityInvitations,
  profileAdultOwners,
  profileAdultDelegations,
  closedProfileRequests,
  profileAdmissionAttempts,
  profileAdmissionChanges,
  guardianCreationDeclarations,
  profileCreationIntents,
  guardianshipPolicies,
  guardianshipPolicyReviews,
  guardianshipPolicyWithdrawals,
  assurancePolicies,
  assurancePolicyReviews,
  assurancePolicyWithdrawals,
  assurancePolicyMethods,
  assuranceEvidence,
  assuranceDecisions,
  assuranceDecisionRevocations,
  profileDetailsOperations,
  familyIdentityBackfillRuns,
  familyIdentityBackfillItems,
  familyAccounts,
  familyMembers,
  guardianAuthorities,
  profileGuardians,
  guardianInvitations,
  consentPolicies,
  consentPolicyReviews,
  consentPolicyWithdrawals,
  profileConsentDecisions,
  browserSessions,
  desktopPairings,
  desktopDevices,
  studyDevices,
  studyGrants,
  studyGrantHistory,
  studyCodes,
  studyAttempts,
  users,
  accountDeletionPreparations,
  userDeletionReceipts,
  adultRemovalCases,
  adultRemovalOperations,
  learnerRemovalOperations,
  adultAuthDetachments,
  refreshTokenFamilies,
  refreshTokens,
  passwordResetTokens,
  otpCodes,
  impersonationTokens,
  profiles,
  profileAdmissions,
  profileVoiceInputEvents,
  profileAdultNotices,
  auditLogs,
  institutionLinks,
  institutionLinkSources,
  institutionLearnerProfiles,
  institutionAccessTickets,
  institutionDevices,
  institutionDeviceCodes,
  institutionBadges,
  institutionSchoolSessions,
  profileMergeRuns,
  profileMergeStaffCases,
}
