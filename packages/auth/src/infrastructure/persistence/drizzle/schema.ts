import {
  INSTITUTION_GRADES,
  INSTITUTION_KINDS,
  INSTITUTION_LINK_ROLES,
  INSTITUTION_LINK_STATUSES,
} from '@sistemazero/core/institutions'
import type { DesktopSessionClaim, KidsSessionClaim } from '@sistemazero/core/security'
import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgSchema,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { INSTITUTION_LINK_SUBJECT_KINDS } from '../../../domain/institution-links/institution-link'

// Este package compartilha o MESMO Postgres do payments/funnel, mas é dono do
// schema `auth` (isolamento por `pgSchema`). Todo o DDL gerado fica em `auth.*`.
export const auth = pgSchema('auth')

export const userRoleEnum = auth.enum('user_role', ['superadmin', 'admin', 'staff', 'customer'])
export const userStatusEnum = auth.enum('user_status', [
  'active',
  'pending',
  'suspended',
  'blocked',
])
export const otpPurposeEnum = auth.enum('otp_purpose', ['sign_in', 'password_reset'])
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
export const userDeletionReceipts = auth.table('user_deletion_receipts', {
  userId: uuid('user_id').primaryKey(),
  profileIds: uuid('profile_ids').array().notNull(),
  completedAt: timestamp('completed_at', { withTimezone: true }).notNull().defaultNow(),
})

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
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    revokedAt: timestamp('revoked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('refresh_token_families_user_idx').on(t.userId),
    index('refresh_token_families_expires_idx').on(t.expiresAt),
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
    /** Responsável dono do perfil (`auth.users.id`). */
    accountUserId: uuid('account_user_id').notNull(),
    name: text('name').notNull(),
    publicNickname: text('public_nickname'),
    identityConfirmedAt: timestamp('identity_confirmed_at', { withTimezone: true }),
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
    lastErrorCode: text('last_error_code'),
    completedAt: timestamp('completed_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull(),
  },
  (t) => [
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
    accountUserId: uuid('account_user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    activeSessionId: uuid('active_session_id'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex('study_devices_token_uq').on(t.tokenHash),
    index('study_devices_account_idx').on(t.accountUserId),
    index('study_devices_expires_idx').on(t.expiresAt),
  ],
)

export const studyGrants = auth.table(
  'study_grants',
  {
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
  },
  (t) => [
    uniqueIndex('study_grants_device_profile_uq').on(t.deviceId, t.profileId),
    index('study_grants_account_idx').on(t.accountUserId, t.profileId),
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

export const schema = {
  browserSessions,
  desktopPairings,
  desktopDevices,
  studyDevices,
  studyGrants,
  studyCodes,
  studyAttempts,
  users,
  userDeletionReceipts,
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
}
