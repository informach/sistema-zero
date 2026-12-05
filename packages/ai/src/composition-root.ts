import { AI_USES, type AiUse } from '@sistemazero/ai-contracts'
import { createLogger, type Logger } from '@sistemazero/core/logging'
import { sql } from 'drizzle-orm'
import { AdminService } from './application/admin.service'
import { AiEngine } from './application/engine'
import { SettingsService } from './application/settings.service'
import type { AiAdminAuthoritySource } from './domain/current-admin-authority'
import type { ProviderGateway } from './domain/ports'
import { parsePriceOverrides } from './domain/prices'
import type { SettingsEnv } from './domain/settings'
import { type Env, providerKey, providerKeys } from './infrastructure/config/env'
import { AiAdminAuthorityClient } from './infrastructure/gateways/current-admin-authority.client'
import { withSentryMirror } from './infrastructure/observability/sentry'
import { createDbConnection } from './infrastructure/persistence/drizzle/db'
import {
  DrizzleCallLedger,
  DrizzlePauseStore,
  DrizzleSettingsStore,
} from './infrastructure/persistence/drizzle/repositories'
import { AiSdkProviderGateway } from './infrastructure/providers/ai-sdk-gateway'
import { createServer } from './interfaces/http/server'

/**
 * Slug padrão de cada uso: o MESMO encadeamento das variáveis `OPENROUTER_*_MODEL` de antes
 * (Zappy → Pensa → padrão; montador → Pensa → padrão; descrição → Zappy → padrão).
 */
export function settingsEnvFrom(env: Env): SettingsEnv {
  const d = env.AI_MODEL_DEFAULT
  const pensa = env.AI_MODEL_PENSA ?? d
  const zappy = env.AI_MODEL_ZAPPY ?? pensa
  const slugs: Record<AiUse, string[]> = {
    zappy: [zappy],
    'studio-builder': [env.AI_MODEL_STUDIO_BUILDER ?? pensa],
    'studio-description': [env.AI_MODEL_STUDIO_DESCRIPTION ?? env.AI_MODEL_ZAPPY ?? d],
    pensa: [pensa],
    voice: [env.AI_MODEL_VOICE, env.AI_MODEL_VOICE_FALLBACK].filter(
      (v, i, all) => all.indexOf(v) === i,
    ),
    helpdesk: [env.AI_MODEL_HELPDESK ?? d],
    marketing: [env.AI_MODEL_MARKETING ?? d],
  }
  for (const use of AI_USES) if (!slugs[use].length) slugs[use] = [d]
  return {
    defaultOrder: env.AI_DEFAULT_ORDER,
    slugs,
    limits: {
      openai: env.AI_MONTHLY_LIMIT_USD_OPENAI ?? null,
      anthropic: env.AI_MONTHLY_LIMIT_USD_ANTHROPIC ?? null,
      openrouter: env.AI_MONTHLY_LIMIT_USD_OPENROUTER ?? null,
    },
    resetDays: {
      openai: env.AI_CREDIT_RESET_DAY_OPENAI,
      anthropic: env.AI_CREDIT_RESET_DAY_ANTHROPIC,
      openrouter: env.AI_CREDIT_RESET_DAY_OPENROUTER,
    },
  }
}

export interface Application {
  logger: Logger
  start(): Promise<void>
  stop(): Promise<void>
}

export function createApplication(
  env: Env,
  overrides: {
    gateway?: ProviderGateway
    logger?: Logger
    adminAuthority?: AiAdminAuthoritySource
  } = {},
): Application {
  const logger =
    overrides.logger ??
    withSentryMirror(
      createLogger({
        level: env.NODE_ENV === 'production' ? 'info' : 'debug',
        pretty: env.NODE_ENV !== 'production',
      }),
    )
  const connection = createDbConnection(env.DATABASE_URL, {
    max: env.DATABASE_POOL_MAX,
    ssl: env.DATABASE_SSL,
  })
  const ledger = new DrizzleCallLedger(connection.db)
  const pauses = new DrizzlePauseStore(connection.db)
  const settings = new SettingsService({
    store: new DrizzleSettingsStore(connection.db),
    env: settingsEnvFrom(env),
    keys: providerKeys(env),
    envPrices: parsePriceOverrides(env.AI_MODEL_PRICES),
    cacheMs: env.AI_SETTINGS_CACHE_MS,
  })
  const engine = new AiEngine({
    gateway:
      overrides.gateway ?? new AiSdkProviderGateway({ openRouterReferer: env.OPENROUTER_REFERER }),
    ledger,
    pauses,
    settings,
    apiKey: (provider) => providerKey(env, provider),
    cooldownMs: env.AI_PROVIDER_COOLDOWN_MS,
    logger,
  })
  const admin = new AdminService({ settings, ledger, pauses })
  const app = createServer({
    logger,
    internalToken: env.INTERNAL_API_TOKEN,
    requireStaff: env.REQUIRE_STAFF,
    maxBodyBytes: env.MAX_REQUEST_BODY_BYTES,
    engine,
    admin,
    adminAuthority:
      overrides.adminAuthority ??
      new AiAdminAuthorityClient({ baseUrl: env.GATEWAY_URL, hmacSecret: env.AI_HMAC_SECRET }),
    readiness: async () => {
      try {
        await connection.db.execute(sql`select 1`)
        return { ready: true, checks: { database: 'ok' } }
      } catch {
        return { ready: false, checks: { database: 'unavailable' } }
      }
    },
  })

  return {
    logger,
    async start() {
      // O padrão do Elysia fecha a conexão ociosa em 30 s; uma geração longa (Pensa, montador)
      // passa disso sem mandar byte. 200 s > os 190 s da rota do gateway (teto do Bun: 255).
      app.listen({ port: env.PORT, hostname: env.HOST, idleTimeout: 200 })
      const keys = providerKeys(env)
      logger.info('app.started', { port: env.PORT, keys })
      if (!keys.openai && !keys.anthropic && !keys.openrouter)
        logger.warn('ai.no_provider_keys', {
          hint: 'OPENAI_API_KEY/ANTHROPIC_API_KEY/OPENROUTER_API_KEY ausentes — toda IA responderá "não configurada"',
        })
    },
    async stop() {
      await app.stop()
      await connection.close()
    },
  }
}
