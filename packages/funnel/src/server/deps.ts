import { getDb } from '../db/client'
import { createFunnelRepo, type FunnelRepo } from '../db/repo'
import { startWebhookRetention } from '../db/retention'
import { type Env, getEnv } from '../lib/env'
import { createGatewayClient, type GatewayClient } from '../lib/gateway-client'
import { initSentry, mirrorErrorEvent } from '../lib/sentry'
import { type CampaignRedirects, createCampaignRedirects } from './campaign-redirect'
import { startFamilyOrderCycle } from './family-order/wiring'
import { startPlanChangeCycle } from './plan-change-cycle'

export interface Deps {
  repo: FunnelRepo
  env: Env
  gateway: GatewayClient
  /** Log de diagnóstico (stderr) p/ os handlers que aceitam `log?:` via deps. */
  log: (msg: string, meta?: Record<string, unknown>) => void
  /**
   * Erro alertável (acerto 3 do lote 15): stderr e Sentry SEMPRE, qualquer que seja o nome do
   * evento (o `log` só espelha os que terminam em `error`/`failed`). Usado nas falhas de dinheiro
   * da troca de plano (`funnel.plan_change.old_renewed_after_switch`, cancelamento que não passa).
   */
  alert: (msg: string, meta?: Record<string, unknown>) => void
  /** Endereços antigos de campanha (lista do referrals guardada por um minuto). */
  campaignRedirects: CampaignRedirects
}

let cached: Deps | undefined

/** Dependências reais (repo + env + cliente do gateway), montadas uma vez e
 *  cacheadas como singleton — o pool do Postgres deve ser reutilizado entre requests. */
export function getDeps(): Deps {
  if (!cached) {
    const env = getEnv()
    // Em produção o init real acontece no boot (`scripts/start.mjs`); aqui é o
    // fallback p/ dev (`astro dev`) — idempotente quando o wrapper já iniciou.
    initSentry({
      dsn: env.SENTRY_DSN,
      environment: env.NODE_ENV,
      release: process.env.RAILWAY_GIT_COMMIT_SHA,
    })
    const gateway = createGatewayClient({
      baseUrl: env.GATEWAY_URL,
      consumerId: env.FUNNEL_CONSUMER_ID,
      hmacSecret: env.FUNNEL_HMAC_SECRET,
    })
    const log: Deps['log'] = (msg, meta) => {
      console.error(msg, meta ?? '')
      // Convenção do monorepo: evento `*_error`/`*_failed` é sinal alertável →
      // espelha no Sentry (issue por nome). Sucessos (welcome.sent, grant.done…)
      // ficam só no stderr.
      if (/(error|failed)$/.test(msg)) mirrorErrorEvent(msg, meta)
    }
    const alert: Deps['alert'] = (msg, meta) => {
      console.error(msg, meta ?? '')
      mirrorErrorEvent(msg, meta)
    }
    cached = {
      env,
      repo: createFunnelRepo(getDb()),
      gateway,
      log,
      alert,
      campaignRedirects: createCampaignRedirects({ gateway, now: Date.now, log }),
    }
    // Limpeza periódica do dedupe de webhooks (1x por processo, advisory lock).
    startWebhookRetention(getDb(), cached.log)
    // Lote 15: o ciclo da troca de plano (e-mail da troca pronta, cancelamento que falhou, compra
    // parada, pedido vencido). Uma vez por processo; seguro com várias réplicas (SKIP LOCKED).
    startPlanChangeCycle(
      getDb(),
      {
        gateway,
        kidsCommunityUrl: env.KIDS_COMMUNITY_URL,
        familiaUrl: env.COMMUNITY_URL,
        alert,
      },
      log,
    )
    // P1-05: retomada das entregas do pedido familiar (pago sem entrega volta sozinho) e os
    // avisos de 30 e 7 dias do plano de 12 meses, com o link da conta no Família.
    startFamilyOrderCycle(getDb(), gateway, log, {
      accountUrl: new URL('/conta', env.COMMUNITY_URL).href,
      // A fila das desistências da turma exclusiva (devoluções paradas no meio).
      commerceEnabled: env.FAMILY_COMMERCE_ENABLED,
    })
  }
  return cached
}
