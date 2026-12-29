import { GUEST_SESSION_VALIDATE_PATH } from '@sistemazero/core/family-identity/sponsored-play'
import { createLogger, type Logger } from '@sistemazero/core/logging'
import { type AuthStrategyMap, createAuthChain } from './application/auth/auth-chain'
import { createClaimsUserResolver } from './application/auth/claims-user-resolver'
import { createHmacStrategy } from './application/auth/hmac.strategy'
import { createJwtStrategy } from './application/auth/jwt.strategy'
import { createSessionStrategy } from './application/auth/session.strategy'
import {
  createSocketSlots,
  createUpgradeAuthorizer,
} from './application/multiplayer/authorize-upgrade'
import { createPipeline, type Pipeline } from './application/pipeline/pipeline'
import { createAuditStage } from './application/pipeline/stages/audit.stage'
import { createAuthStage } from './application/pipeline/stages/auth.stage'
import { createAuthorizationStage } from './application/pipeline/stages/authorization.stage'
import { createCorsStage } from './application/pipeline/stages/cors.stage'
import { createFinalizeStage } from './application/pipeline/stages/finalize.stage'
import { createGlobalRateLimitStage } from './application/pipeline/stages/global-rate-limit.stage'
import { createImpersonationWriteStage } from './application/pipeline/stages/impersonation-write.stage'
import { createProxyStage } from './application/pipeline/stages/proxy.stage'
import { createRateLimitStage } from './application/pipeline/stages/rate-limit.stage'
import { createRequestTransformStage } from './application/pipeline/stages/request-transform.stage'
import { createResponseTransformStage } from './application/pipeline/stages/response-transform.stage'
import { createRouteResolveStage } from './application/pipeline/stages/route-resolve.stage'
import { createUserResolutionStage } from './application/pipeline/stages/user-resolution.stage'
import { createRateLimiter } from './application/rate-limit/rate-limiter'
import { buildTransformers } from './application/transform/transform-chain'
import type { Transformer } from './application/transform/transformer.port'
import { defaultTransformerRegistry } from './application/transform/transformers/index'
import type { LoadBalancer, UpstreamTarget } from './domain/load-balancing/load-balancer.port'
import type { GatewayStore } from './domain/ports/gateway-store.port'
import type { Forwarder } from './domain/proxy/forwarder.port'
import { SOCKET_CLOSE_CODES } from './domain/ws/socket-transport.port'
import { createHttpAuditEmitter } from './infrastructure/audit/http-audit-emitter'
import type { Env } from './infrastructure/config/env'
import type { ServiceConfig } from './infrastructure/config/gateway-config.schema'
import { loadGatewayConfig } from './infrastructure/config/load-gateway-config'
import { createLoadBalancer } from './infrastructure/load-balancing/load-balancer.factory'
import { UpstreamStats } from './infrastructure/load-balancing/upstream-stats'
import { MetricsRegistry } from './infrastructure/observability/metrics-registry'
import { withSentryMirror } from './infrastructure/observability/sentry'
import { createFetchForwarder } from './infrastructure/proxy/fetch-forwarder'
import { ProxyEngine } from './infrastructure/proxy/proxy-engine'
import {
  ActiveHealthProbe,
  type ProbeTarget,
} from './infrastructure/resilience/active-health-probe'
import { InMemoryHealthRegistry } from './infrastructure/resilience/health-registry'
import { StoreCircuitBreaker } from './infrastructure/resilience/store-circuit-breaker'
import { createStaticConsumerRepository } from './infrastructure/routing/consumer-registry'
import { RouteRegistry } from './infrastructure/routing/route-registry'
import { createInMemoryStore } from './infrastructure/store/in-memory-store'
import { createRedisStore } from './infrastructure/store/redis-store'
import { createResigner, type Resigner } from './infrastructure/upstream/resign.transformer'
import { createMultiplayerNodeResolver } from './infrastructure/ws/multiplayer-node-resolver'
import { createMultiplayerSocketTransport } from './infrastructure/ws/multiplayer-tunnel'
import { createGatewayApp } from './interfaces/http/gateway-plugin'

export interface Application {
  logger: Logger
  handle(request: Request): Promise<Response>
  start(): Promise<void>
  stop(): Promise<void>
}

export interface CreateApplicationOptions {
  /** Config bruta (para testes); senão é carregada de GATEWAY_CONFIG_*. */
  rawConfig?: unknown
  /** Store sobrescrito (testes). */
  store?: GatewayStore
  /** Forwarder sobrescrito (testes — stub do upstream). */
  forwarder?: Forwarder
  /** Logger sobrescrito (testes — conferir o que vai para o log). */
  logger?: Logger
  /** Teto da espera pelo HTTP em voo no desligamento (ms). Padrão: 10 s, abaixo do watchdog de 15 s. */
  stopRequestsTimeoutMs?: number
}

/**
 * Composition root: instancia e conecta TUDO (store, LB, breaker, auth, transforms,
 * pipeline, server) num único lugar. Sem container de DI — fábrica pura.
 */
export async function createApplication(
  env: Env,
  opts: CreateApplicationOptions = {},
): Promise<Application> {
  // Espelho do Sentry: logs ERROR viram evento alertável — com a política da
  // BORDA p/ o access log (502/503/504 = sinal único do gateway; 500 = dup do
  // upstream/pipeline, não espelha). No-op sem SENTRY_DSN.
  const logger =
    opts.logger ??
    withSentryMirror(createLogger({ level: env.LOG_LEVEL, pretty: env.NODE_ENV !== 'production' }))
  const config = await loadGatewayConfig(env, opts.rawConfig, {
    validTransformTypes: Object.keys(defaultTransformerRegistry),
  })

  const store =
    opts.store ??
    (env.STATE_BACKEND === 'redis' && env.REDIS_URL
      ? createRedisStore(env.REDIS_URL)
      : createInMemoryStore())
  const rateLimiter = createRateLimiter(store)
  const health = new InMemoryHealthRegistry()
  const stats = new UpstreamStats()
  const breaker = new StoreCircuitBreaker(store, (svc) => config.services[svc]?.circuitBreaker)
  const forwarder = opts.forwarder ?? createFetchForwarder()
  const engine = new ProxyEngine({ forwarder, health, stats, breaker, logger })
  const metrics = new MetricsRegistry()

  // Destinos por (serviço:grupo) + alvos de probe + ids.
  const targetsByGroup = new Map<string, UpstreamTarget[]>()
  const probeTargets: (ProbeTarget & { serviceId: string })[] = []
  const allTargetIds: string[] = []
  for (const [serviceName, service] of Object.entries(config.services)) {
    for (const [group, upstreams] of Object.entries(service.upstreamGroups)) {
      const targets = upstreams.map((u, i): UpstreamTarget => {
        const id = u.id ?? `${serviceName}:${group}#${i}`
        return { id, baseUrl: u.url, weight: u.weight }
      })
      targetsByGroup.set(`${serviceName}:${group}`, targets)
      upstreams.forEach((u, i) => {
        const id = u.id ?? `${serviceName}:${group}#${i}`
        probeTargets.push({
          id,
          baseUrl: u.url,
          healthCheckPath: u.healthCheckPath,
          serviceId: serviceName,
        })
        allTargetIds.push(id)
      })
    }
  }

  // LB + transformers por rota (instâncias persistentes entre requisições).
  const lbByRoute = new Map<string, LoadBalancer>()
  const transformersByRoute = new Map<string, Transformer[]>()
  for (const route of config.routes) {
    const lbName = route.lb ?? config.services[route.service]?.loadBalancer ?? 'round-robin'
    lbByRoute.set(route.id, createLoadBalancer(lbName, Boolean(route.sticky)))
    transformersByRoute.set(
      route.id,
      buildTransformers(route.transforms, defaultTransformerRegistry),
    )
  }

  // Cadeia de auth (estratégias plugáveis).
  const consumers = createStaticConsumerRepository(config.consumers)
  const strategies: AuthStrategyMap = {
    hmac: createHmacStrategy({ consumers, toleranceSeconds: env.HMAC_TOLERANCE_SECONDS }),
    session: createSessionStrategy(store),
  }
  if (env.JWT_JWKS_URL || env.JWT_HS256_SECRET) {
    strategies.jwt = createJwtStrategy({
      jwksUrl: env.JWT_JWKS_URL,
      hs256Secret: env.JWT_HS256_SECRET,
      issuer: env.JWT_ISSUER,
      audience: env.JWT_AUDIENCE,
      algorithms: env.JWT_ALGORITHMS,
      validateDesktopSession: async (token) => {
        const target = targetsByGroup.get('auth:default')?.[0]
        if (!target) throw new Error('Auth indisponível para validar desktop')
        const response = await fetch(new URL('/auth/desktop/session/validate', target.baseUrl), {
          method: 'POST',
          headers: { authorization: `Bearer ${token}`, 'cache-control': 'no-store' },
          signal: AbortSignal.timeout(5000),
        })
        if (response.ok) return true
        if (response.status === 401 || response.status === 403) return false
        throw new Error(`Validação desktop indisponível: ${response.status}`)
      },
      validateGuestSession: async (token) => {
        const target = targetsByGroup.get('auth:default')?.[0]
        if (!target) throw new Error('Auth indisponível para validar o convidado')
        const response = await fetch(new URL(GUEST_SESSION_VALIDATE_PATH, target.baseUrl), {
          method: 'POST',
          headers: { authorization: `Bearer ${token}`, 'cache-control': 'no-store' },
          signal: AbortSignal.timeout(5000),
        })
        if (response.ok) return true
        if (response.status === 401 || response.status === 403) return false
        throw new Error(`Auth indisponível para validar o convidado: ${response.status}`)
      },
      validateKidsSession: async (token) => {
        const target = targetsByGroup.get('auth:default')?.[0]
        if (!target) throw new Error('Auth indisponível para validar a sessão Kids')
        const response = await fetch(new URL('/auth/kids/session/validate', target.baseUrl), {
          method: 'POST',
          headers: { authorization: `Bearer ${token}`, 'cache-control': 'no-store' },
          signal: AbortSignal.timeout(5000),
        })
        if (response.ok) return true
        if (response.status === 401 || response.status === 403) return false
        throw new Error(`Auth indisponível para validar sessão: ${response.status}`)
      },
    })
  }
  const authChain = createAuthChain(strategies)
  // Resolve o usuário a partir das claims do JWT verificado (stateless).
  const userResolver = createClaimsUserResolver()

  let resigner: Resigner | undefined
  if (env.GATEWAY_CONSUMER_ID && env.GATEWAY_HMAC_SECRET) {
    resigner = createResigner({
      consumerId: env.GATEWAY_CONSUMER_ID,
      secret: env.GATEWAY_HMAC_SECRET,
    })
  }

  const resolver = new RouteRegistry(config.routes)
  const getService = (name: string): ServiceConfig => {
    const s = config.services[name]
    if (!s) throw new Error(`Serviço "${name}" não configurado`)
    return s
  }
  const getTargets = (service: string, group: string): readonly UpstreamTarget[] =>
    targetsByGroup.get(`${service}:${group}`) ?? []
  const getLoadBalancer = (routeId: string): LoadBalancer =>
    lbByRoute.get(routeId) ?? createLoadBalancer('round-robin')
  const getTransformers = (routeId: string): readonly Transformer[] =>
    transformersByRoute.get(routeId) ?? []

  const stages = [
    createRouteResolveStage({
      resolver,
      defaultVersion: config.defaultVersion,
      versionHeaders: config.versionHeaders,
      maxBodyBytes: env.MAX_REQUEST_BODY_BYTES,
    }),
    createCorsStage(),
    createAuthStage(authChain),
    // Resolve o usuário (claims → ctx.user) e aplica RBAC (role/status/scope) por rota.
    createUserResolutionStage(userResolver),
    createAuthorizationStage(),
    createImpersonationWriteStage(),
    // Safety-net global por IP (só tráfego anônimo) — antes do limite por-rota.
    // Habilitado só quando configurado (>0); roda após o auth para isentar principals.
    ...(env.GLOBAL_RATE_LIMIT_PER_MINUTE > 0
      ? [
          createGlobalRateLimitStage({
            rateLimiter,
            max: env.GLOBAL_RATE_LIMIT_PER_MINUTE,
            windowMs: env.GLOBAL_RATE_LIMIT_WINDOW_MS,
            metrics,
          }),
        ]
      : []),
    createRateLimitStage({
      rateLimiter,
      defaultMax: env.RATE_LIMIT_PER_MINUTE,
      defaultWindowMs: env.RATE_LIMIT_WINDOW_MS,
      metrics,
    }),
    createRequestTransformStage({ getTransformers, resigner }),
    createProxyStage({
      engine,
      getService,
      getTargets,
      getLoadBalancer,
      via: '1.1 sistemazero-gateway',
      maxBodyBytes: env.MAX_REQUEST_BODY_BYTES,
    }),
  ]
  // Auditoria de ações admin: emite S2S ao auth (best-effort) nas rotas `audit`-marcadas.
  const auditEmitter = createHttpAuditEmitter({
    authUrl: env.AUTH_URL,
    internalToken: env.AUTH_INTERNAL_TOKEN,
    logger,
  })
  const finalizers = [
    createResponseTransformStage({ getTransformers }),
    createAuditStage({ emitter: auditEmitter }),
    createFinalizeStage(rateLimiter, metrics, env.LOG_LEVEL === 'debug'),
  ]
  const pipeline: Pipeline = createPipeline(stages, finalizers)

  // Consumer com CIDR aberto em produção: a única defesa vira o segredo HMAC.
  // Não falha o boot (pode ser deliberado), mas precisa aparecer no log.
  if (env.NODE_ENV === 'production') {
    for (const consumer of config.consumers) {
      if (consumer.allowedCidrs.some((c) => c === '0.0.0.0/0' || c === '::/0')) {
        logger.warn('gateway.consumer_cidr_open', {
          consumer: consumer.id,
          hint: 'restrinja allowedCidrs à rede privada (ex.: fd00::/8 no Railway)',
        })
      }
    }
  }

  // Maior timeout de upstream da config → dimensiona o idleTimeout do Bun.serve
  // (o default de 10s resetaria conexões antes do upstream mais lento responder).
  const maxUpstreamTimeoutMs = Math.max(
    0,
    ...Object.values(config.services).map((s) => s.timeoutMs),
    ...config.routes.map((r) => r.timeoutMs ?? 0),
  )

  // MP-20: upgrade WebSocket real (Multiplayer), fora do pipeline HTTP e do Forwarder.
  const socketSlots = createSocketSlots()
  const socketTransport = createMultiplayerSocketTransport({
    authorize: createUpgradeAuthorizer({ rateLimiter, reserveSocket: socketSlots.reserve }),
    resolveNode: createMultiplayerNodeResolver({
      getTargets,
      allowLoopback: env.NODE_ENV !== 'production',
      logger,
    }),
    logger,
  })

  const lifecycle = { draining: false }
  const app = createGatewayApp({
    env,
    logger,
    pipeline,
    routing: {
      resolver,
      defaultVersion: config.defaultVersion,
      versionHeaders: config.versionHeaders,
    },
    corsConfig: config.cors,
    health,
    store,
    metrics,
    targetIds: allTargetIds,
    circuits: () =>
      Promise.all(probeTargets.map((target) => breaker.inspect(target.serviceId, target.id))),
    getDraining: () => lifecycle.draining,
    maxUpstreamTimeoutMs,
    sockets: { routes: config.sockets, transport: socketTransport },
  })

  const probe = new ActiveHealthProbe(probeTargets, health, env.HEALTH_PROBE_INTERVAL_MS, logger)

  return {
    logger,
    handle: (request) => app.handle(request),
    async start() {
      await store.init()
      probe.start()
      app.listen(env.PORT)
      logger.info('gateway.listening', {
        port: env.PORT,
        services: Object.keys(config.services).length,
        routes: config.routes.length,
        sockets: config.sockets.length,
        stateBackend: env.STATE_BACKEND,
      })
    },
    async stop() {
      // Drain: /readyz vira 503 → o LB para de mandar tráfego novo; aguarda o
      // grace para as requisições em voo terminarem antes de parar o servidor.
      lifecycle.draining = true
      if (env.SHUTDOWN_DRAIN_MS > 0) await Bun.sleep(env.SHUTDOWN_DRAIN_MS)
      // Os túneis abertos fecham dos dois lados (o processo dono vê a queda e guarda o lugar).
      socketTransport.closeAll(SOCKET_CLOSE_CODES.unavailable)
      probe.stop()
      // Só para o servidor se ele chegou a escutar (app.handle em testes não escuta).
      const server = app.server
      if (server) {
        // O `stop()` fecha a escuta na hora, mas no Bun 1.3.11 a promessa dele nunca resolve
        // depois de um WebSocket (o `pendingWebSockets` não volta a zero nem com o socket fechado
        // e coletado). Os túneis já fecharam acima; aqui só se espera o HTTP em voo terminar.
        try {
          server.stop().catch((error: unknown) =>
            logger.warn('gateway.stop_failed', {
              error: error instanceof Error ? error.name : 'unknown',
            }),
          )
        } catch (error) {
          logger.warn('gateway.stop_failed', {
            error: error instanceof Error ? error.name : 'unknown',
          })
        }
        const deadline = Date.now() + (opts.stopRequestsTimeoutMs ?? 10_000)
        while (server.pendingRequests > 0 && Date.now() < deadline) await Bun.sleep(25)
        if (server.pendingRequests > 0)
          logger.warn('gateway.stop_requests_pending', { pending: server.pendingRequests })
      }
      await store.kill()
    },
  }
}
