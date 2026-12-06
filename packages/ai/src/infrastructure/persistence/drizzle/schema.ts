import type { AiSettings } from '@sistemazero/ai-contracts'
import { sql } from 'drizzle-orm'
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgSchema,
  smallint,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core'

/** Mesmo Postgres do monorepo; o serviço de IA é dono só do schema `ai`. */
export const aiSchema = pgSchema('ai')

/**
 * Contador central: uma linha por elo tentado (fornecedor + modelo). Antes da chamada nasce como
 * `reserved` com a estimativa; depois vira `confirmed` (custo real), `uncertain` (pode ter cobrado,
 * vale a estimativa) ou `rejected` (nada cobrado). O teto do mês soma confirmados + incertos +
 * reservas abertas do fornecedor, só das chamadas pagas pela plataforma.
 */
export const calls = aiSchema.table(
  'calls',
  {
    id: uuid().primaryKey().defaultRandom(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    use: varchar({ length: 32 }).notNull(),
    consumer: varchar({ length: 32 }).notNull(),
    /** `platform` = créditos da plataforma (conta no teto); `family` = chave do responsável. */
    funding: varchar({ length: 8 }).notNull(),
    provider: varchar({ length: 16 }).notNull(),
    model: varchar({ length: 160 }).notNull(),
    status: varchar({ length: 12 }).notNull(),
    estimateMicroUsd: bigint({ mode: 'number' }).notNull(),
    actualMicroUsd: bigint({ mode: 'number' }),
    /** O custo saiu da tabela de preços (direto), não do fornecedor. */
    estimated: boolean().notNull().default(false),
    inputTokens: integer(),
    outputTokens: integer(),
    generationId: varchar({ length: 128 }),
    reason: varchar({ length: 24 }),
    durationMs: integer(),
    expiresAt: timestamp({ withTimezone: true }).notNull(),
    settledAt: timestamp({ withTimezone: true }),
  },
  (t) => [
    index('calls_provider_created_idx').on(t.provider, t.createdAt),
    index('calls_reserved_idx').on(t.expiresAt).where(sql`${t.status} = 'reserved'`),
    check(
      'calls_status_ck',
      sql`${t.status} in ('reserved', 'confirmed', 'uncertain', 'rejected')`,
    ),
    check('calls_funding_ck', sql`${t.funding} in ('platform', 'family')`),
    check('calls_provider_ck', sql`${t.provider} in ('openai', 'anthropic', 'openrouter')`),
    check(
      'calls_estimate_ck',
      sql`${t.estimateMicroUsd} >= 0 and ${t.estimateMicroUsd} <= 9007199254740991`,
    ),
    check(
      'calls_actual_ck',
      sql`${t.actualMicroUsd} is null or (${t.actualMicroUsd} >= 0 and ${t.actualMicroUsd} <= 9007199254740991)`,
    ),
  ],
)

/** Fornecedor fora da fila até `until` ("sem crédito" ou chave recusada). Vale em todas as réplicas. */
export const providerPauses = aiSchema.table(
  'provider_pauses',
  {
    provider: varchar({ length: 16 }).primaryKey(),
    until: timestamp({ withTimezone: true }).notNull(),
    reason: varchar({ length: 16 }).notNull(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [check('provider_pauses_reason_ck', sql`${t.reason} in ('quota', 'auth')`)],
)

/** Configuração do Admin (linha única): ordem, modelos por uso, tetos e preços. */
export const settings = aiSchema.table(
  'settings',
  {
    id: smallint().primaryKey(),
    document: jsonb().$type<AiSettings>().notNull(),
    updatedAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updatedBy: varchar({ length: 120 }),
    version: integer().notNull().default(1),
  },
  (t) => [
    check('settings_single_row_ck', sql`${t.id} = 1`),
    check('settings_version_ck', sql`${t.version} > 0`),
  ],
)

export const schema = { calls, providerPauses, settings }
