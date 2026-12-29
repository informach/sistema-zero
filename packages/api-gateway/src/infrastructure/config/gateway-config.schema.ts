import { isValidKeyRing } from '@sistemazero/core/multiplayer/key-ring'
import { z } from 'zod'
import {
  AUTH_STRATEGY_KINDS,
  HTTP_METHODS,
  LB_STRATEGIES,
  SOCKET_ROUTE_KINDS,
} from '../../domain/routing/route'

/**
 * Schema declarativo do gateway (fonte única dos tipos de config). Validado no
 * boot (fail-fast). Os tipos de domínio/aplicação importam os tipos inferidos
 * daqui como `import type` (acoplamento só-de-tipo, apagado em runtime).
 */
const httpMethod = z.enum(HTTP_METHODS)
const lbStrategy = z.enum(LB_STRATEGIES)
const authStrategyKind = z.enum(AUTH_STRATEGY_KINDS)

export const upstreamConfigSchema = z.object({
  id: z.string().optional(), // se ausente, derivado da url
  url: z.string().url(), // base URL, ex.: http://payments.railway.internal:3001
  weight: z.number().int().positive().default(1),
  healthCheckPath: z.string().default('/health'),
})

export const circuitBreakerConfigSchema = z.object({
  enabled: z.boolean().default(true),
  failureRate: z.number().min(0).max(1).default(0.5),
  minThroughput: z.number().int().positive().default(20),
  cooldownMs: z.number().int().positive().default(10_000),
})

export const retryPolicyConfigSchema = z.object({
  maxRetries: z.number().int().nonnegative().default(0),
  perTryTimeoutMs: z.number().int().positive().optional(),
  budgetMs: z.number().int().positive().optional(),
  baseDelayMs: z.number().int().positive().default(50),
  maxDelayMs: z.number().int().positive().default(1_000),
})

export const authPolicySchema = z.union([
  z.literal('public'),
  z.object({
    required: z.boolean().default(true),
    mode: z.enum(['any', 'all']).default('any'),
    strategies: z.array(authStrategyKind).min(1),
    /**
     * Allowlist de consumers HMAC: quando presente, um principal `hmac` cujo
     * subject não esteja na lista leva 403 (mesmo com assinatura VÁLIDA). É o
     * que impede um consumer legítimo de OUTRO contexto (ex.: `auth`, que só
     * envia e-mail) de alcançar uma rota que concede acesso (grant-manual).
     * Não afeta principals jwt/session.
     */
    allowedConsumers: z.array(z.string().min(1)).optional(),
  }),
])

/**
 * Política de autorização (RBAC) por rota. Aplicada após a autenticação sobre o
 * usuário resolvido. Campos omitidos = sem restrição naquele eixo (mas a presença
 * do bloco `authorize` já exige um usuário autenticado e ativo).
 */
export const authorizePolicySchema = z.object({
  roles: z.array(z.string()).optional(),
  // Status de conta permitidos. Default (quando omitido): apenas `active`.
  statuses: z.array(z.string()).optional(),
  scopes: z.array(z.string()).optional(),
})

export const rateLimitRuleSchema = z
  .object({
    max: z.number().int().positive(),
    /** Bucket compartilhado explícito; separa política de telemetria sem reiniciar a cota existente. */
    bucketId: z.string().min(1).max(120).optional(),
    windowMs: z.number().int().positive().default(60_000),
    by: z.enum(['principal', 'ip', 'json-field']).default('principal'),
    field: z
      .string()
      .regex(/^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*$/)
      .optional(),
  })
  .superRefine((rule, ctx) => {
    if (rule.by === 'json-field' && !rule.field) {
      ctx.addIssue({ code: 'custom', path: ['field'], message: 'field é obrigatório' })
    }
    if (rule.by !== 'json-field' && rule.field) {
      ctx.addIssue({ code: 'custom', path: ['field'], message: 'field exige by=json-field' })
    }
  })

export const stickyConfigSchema = z.object({
  // Origem da chave de afinidade: IP do cliente, principal autenticado ou um header.
  by: z.enum(['ip', 'principal', 'header']).default('ip'),
  header: z.string().optional(), // obrigatório quando by='header'
})

export const corsConfigSchema = z
  .object({
    origins: z.array(z.string()).optional(), // strings exatas, regex `/.../` ou '*'
    methods: z.array(httpMethod).optional(),
    allowedHeaders: z.array(z.string()).optional(),
    exposeHeaders: z.array(z.string()).optional(),
    credentials: z.boolean().optional(),
    maxAge: z.number().int().nonnegative().optional(),
  })
  // Refletir qualquer origem (`*` ou sem allowlist) COM credentials é proibido pela
  // spec de CORS e perigoso. Force uma allowlist explícita quando credentials=true.
  .refine((c) => !(c.credentials === true && (!c.origins?.length || c.origins.includes('*'))), {
    message: 'credentials=true exige uma allowlist de origins explícita (sem "*")',
    path: ['credentials'],
  })

/**
 * CORS POR ROTA: só a checagem de `origins` (403 na requisição real — cors.stage).
 * O preflight (OPTIONS) e os demais headers CORS são da config GLOBAL (plugin no
 * onRequest, antes da resolução de rota) — por isso o schema é ESTRITO: declarar
 * `methods`/`credentials`/etc. aqui prometeria um comportamento que não existe
 * e deve falhar no boot, não ser ignorado em silêncio.
 */
export const routeCorsConfigSchema = z.strictObject({
  origins: z.array(z.string()).min(1), // strings exatas, regex `/.../` ou '*'
})

export const transformRefSchema = z.union([
  z.string(),
  z.object({ type: z.string(), options: z.record(z.string(), z.unknown()).optional() }),
])

export const versionMappingSchema = z.object({
  version: z.string(),
  upstreamGroup: z.string().optional(),
  rewritePrefix: z.string().optional(),
  deprecated: z.boolean().default(false),
  sunset: z.string().optional(), // HTTP-date ou ISO
})

export const routeConfigSchema = z.object({
  id: z.string(),
  methods: z.array(httpMethod).min(1),
  pathPattern: z.string(), // ex.: '/payments', '/payments/:id', '/payments/*'
  service: z.string(),
  /** Rotas que podem receber casos protegidos nunca registram identidade ou conteúdo em logs/auditoria comuns. */
  telemetry: z.enum(['standard', 'protected']).optional(),
  upstreamGroup: z.string().default('default'),
  auth: authPolicySchema.default('public'),
  authorize: authorizePolicySchema.optional(),
  upstreamAuth: z.enum(['passthrough', 'resign']).optional(),
  rateLimit: rateLimitRuleSchema.optional(),
  cors: routeCorsConfigSchema.optional(),
  transforms: z.array(transformRefSchema).default([]),
  /**
   * Teto do corpo POR ROTA (bytes), checado contra o Content-Length declarado no
   * route-resolve. AFINA o teto global (`MAX_REQUEST_BODY_BYTES`) — nunca o
   * aumenta (validado no boot): o teto duro real é o `maxRequestBodySize` do
   * Bun.serve. O proxy mede os bytes inclusive em pedidos sem Content-Length.
   */
  maxBodyBytes: z.number().int().positive().optional(),
  timeoutMs: z.number().int().positive().optional(),
  retries: z.number().int().nonnegative().optional(),
  lb: lbStrategy.optional(),
  sticky: stickyConfigSchema.optional(),
  stripPrefix: z.boolean().default(false),
  rewritePrefix: z.string().optional(),
  versions: z.array(versionMappingSchema).optional(),
  /**
   * Emissão de AUDITORIA (opt-in): após a rota responder com SUCESSO (2xx), o gateway
   * emite um registro S2S best-effort ao auth (`POST /auth/internal/audit`). Só faz
   * sentido em rotas ADMIN MUTANTES — todos os métodos declarados devem ser
   * POST/PUT/PATCH/DELETE; o boot valida. `action` sobrescreve o rótulo (default =
   * id da rota). `targetField` captura um campo string do corpo JSON quando a rota
   * não tem path param; `targetResponseField` captura um campo string do JSON de
   * resposta (ex.: `user.id`) quando o id nasce no upstream. Nunca afeta a resposta.
   */
  audit: z
    .object({
      action: z.string().min(1).optional(),
      targetField: z.string().min(1).optional(),
      targetResponseField: z.string().min(1).optional(),
    })
    .optional(),
})

export const serviceConfigSchema = z.object({
  name: z.string(),
  upstreamGroups: z.record(z.string(), z.array(upstreamConfigSchema).min(1)),
  loadBalancer: lbStrategy.default('round-robin'),
  circuitBreaker: circuitBreakerConfigSchema.prefault({}),
  retry: retryPolicyConfigSchema.prefault({}),
  timeoutMs: z.number().int().positive().default(15_000),
})

export const consumerConfigSchema = z.object({
  id: z.string(),
  // Segredo HMAC do consumer. Mínimo de 16 chars: impede que um env ausente
  // (default '') suba com auth efetivamente desabilitada (assinatura com chave vazia).
  hmacSecret: z.string().min(16, 'hmacSecret deve ter ao menos 16 caracteres'),
  allowedCidrs: z.array(z.string()).default(['0.0.0.0/0']),
  allowedRouteIds: z.array(z.string().min(1).max(200)).max(1_000).optional(),
  isActive: z.boolean().default(true),
})

/** Origem exata (`https://host[:porta]`), sem caminho, curinga ou `null`. Loopback aceita `http`. */
const exactOrigin = z.string().refine(
  (value) => {
    try {
      const url = new URL(value)
      const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
      return (
        url.origin === value &&
        (url.protocol === 'https:' || (loopback && url.protocol === 'http:'))
      )
    } catch {
      return false
    }
  },
  { message: 'origem exata https (sem caminho, curinga ou barra final)' },
)

/**
 * Rota de WebSocket (MP-20): upgrade real no Bun.serve, fora do pipeline HTTP. O caminho é
 * `<pathPrefix>/:nodeBinding/:roomId`; o destino é sempre o upstream do serviço (o visitante nunca
 * escolhe host, porta ou URL). A autorização é o bilhete curto assinado pelo serviço; a borda
 * repassa só a prova interna, nunca credencial ou identidade vinda de fora.
 */
export const socketRouteConfigSchema = z
  .strictObject({
    id: z.string().min(1),
    kind: z.enum(SOCKET_ROUTE_KINDS),
    pathPrefix: z.string().regex(/^(\/[a-z0-9-]+)+$/),
    service: z.string(),
    upstreamGroup: z.string().default('default'),
    origins: z.array(exactOrigin).min(1),
    /** O `INTERNAL_API_TOKEN` do serviço: as rotas internas e, sem anel, o bilhete e a prova. */
    internalToken: z.string().trim().min(16),
    /**
     * MP-59: o anel do bilhete e da prova (`MULTIPLAYER_SOCKET_TICKET_KEYS`, o mesmo valor do
     * `MP_SOCKET_TICKET_KEYS` do serviço): `kid:base64` ou `legado`, separados por vírgula; a
     * primeira assina a prova e todas conferem. Ausente: só a chave de antes (do `internalToken`).
     */
    ticketKeys: z.string().trim().min(1).optional(),
    limits: z
      .strictObject({
        /** Teto de um quadro do cliente. Acima disso o Bun fecha com 1009. */
        maxFrameBytes: z
          .number()
          .int()
          .positive()
          .max(64 * 1024)
          .default(4 * 1024),
        messagesPerSecond: z.number().int().positive().default(60),
        messageBurst: z.number().int().positive().default(60),
        upgradesPerMinutePerSubject: z.number().int().positive().default(30),
        upgradesPerMinutePerIp: z.number().int().positive().default(120),
        /** Sockets abertos da mesma pessoa nesta réplica (o atual e a troca de conexão). */
        maxSocketsPerSubject: z.number().int().positive().default(2),
        /** Fila de envio para o cliente (e para o processo dono) antes de fechar por lentidão. */
        backpressureBytes: z
          .number()
          .int()
          .positive()
          .default(256 * 1024),
        /** O que o cliente pode mandar antes de o processo dono aceitar o socket. */
        pendingBytes: z
          .number()
          .int()
          .positive()
          .default(16 * 1024),
        upstreamOpenTimeoutMs: z.number().int().positive().default(5_000),
        /** Prazo do limitador (Redis): sem resposta nele, o upgrade é recusado (falha fechada). */
        limiterTimeoutMs: z.number().int().positive().max(10_000).default(2_000),
        /** Sem bytes nem pong por este tempo, o Bun fecha (com ping automático no meio). */
        idleTimeoutSeconds: z.number().int().min(10).max(960).default(60),
      })
      .prefault({}),
  })
  .refine((route) => !route.ticketKeys || isValidKeyRing(route.ticketKeys, route.internalToken), {
    message:
      'anel do bilhete inválido: kid:base64 (32 bytes ou mais) ou legado, separados por vírgula',
    path: ['ticketKeys'],
  })

export const gatewayConfigSchema = z.object({
  defaultVersion: z.string().default('v1'),
  versionHeaders: z
    .object({
      accept: z.string().default('accept-version'),
      explicit: z.string().default('x-api-version'),
    })
    .prefault({}),
  cors: corsConfigSchema.optional(), // CORS global default
  // Consumidores HMAC do gateway (clientes sistema-a-sistema). Estático via config.
  consumers: z.array(consumerConfigSchema).default([]),
  services: z.record(z.string(), serviceConfigSchema),
  routes: z.array(routeConfigSchema),
  sockets: z.array(socketRouteConfigSchema).default([]),
})

export type UpstreamConfig = z.infer<typeof upstreamConfigSchema>
export type CircuitBreakerConfig = z.infer<typeof circuitBreakerConfigSchema>
export type RetryPolicyConfig = z.infer<typeof retryPolicyConfigSchema>
export type RouteAuthPolicy = z.infer<typeof authPolicySchema>
export type AuthorizePolicy = z.infer<typeof authorizePolicySchema>
export type RateLimitRule = z.infer<typeof rateLimitRuleSchema>
export type StickyConfig = z.infer<typeof stickyConfigSchema>
export type CorsConfig = z.infer<typeof corsConfigSchema>
export type RouteCorsConfig = z.infer<typeof routeCorsConfigSchema>
export type TransformRef = z.infer<typeof transformRefSchema>
export type VersionMapping = z.infer<typeof versionMappingSchema>
export type RouteConfig = z.infer<typeof routeConfigSchema>
export type ServiceConfig = z.infer<typeof serviceConfigSchema>
export type ConsumerConfig = z.infer<typeof consumerConfigSchema>
export type SocketRouteConfig = z.infer<typeof socketRouteConfigSchema>
export type GatewayConfig = z.infer<typeof gatewayConfigSchema>
export type GatewayConfigInput = z.input<typeof gatewayConfigSchema>
