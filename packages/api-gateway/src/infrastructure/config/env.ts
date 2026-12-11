import { fileURLToPath } from 'node:url'
import { SECTION_PYTHON_PROJECT_TEST_BODY_BYTES } from '@sistemazero/core/learning'
import { z } from 'zod'

/**
 * Booleano a partir de string de ambiente, com default. Aceita apenas
 * `true/false/1/0` (case-insensitive) — valores inválidos FALHAM no boot.
 */
const BOOL_VALUES = new Set(['true', 'false', '1', '0'])
const optionalBool = (def: boolean) =>
  z
    .string()
    .optional()
    .refine((v) => v === undefined || BOOL_VALUES.has(v.toLowerCase()), {
      message: "deve ser 'true', 'false', '1' ou '0'",
    })
    .transform((v) => (v === undefined ? def : v.toLowerCase() === 'true' || v === '1'))

/**
 * Segredo opcional: vazio/whitespace = ausente (igual ao tratamento do
 * gateway.config.ts); quando presente, exige ≥16 chars (segredo curto = auth
 * efetivamente desabilitada).
 */
const optionalSecretWithMin = (min: number) =>
  z
    .string()
    .optional()
    .transform((v) => v?.trim() || undefined)
    .refine((v) => v === undefined || v.length >= min, {
      message: `deve ter ao menos ${min} caracteres`,
    })

const optionalSecret = optionalSecretWithMin(16)
const optionalStrongSecret = optionalSecretWithMin(32)

/** URL aponta p/ loopback? Invalida conexoes entre containers em deploy. */
function isLoopbackUrl(value: string | undefined): boolean {
  if (!value) return false
  try {
    const host = new URL(value).hostname.toLowerCase().replace(/^\[|\]$/g, '')
    return (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host.endsWith('.localhost')
    )
  } catch {
    return false
  }
}

const nonLoopbackProdUrls: ReadonlyArray<{ key: string; why: string }> = [
  { key: 'PAYMENTS_URL', why: 'upstream payments' },
  { key: 'AUTH_URL', why: 'upstream auth' },
  { key: 'FUNNEL_URL', why: 'upstream funnel' },
  { key: 'CATALOG_URL', why: 'upstream catalog' },
  { key: 'MEMBERS_URL', why: 'upstream members' },
  { key: 'MESSAGING_URL', why: 'upstream messaging' },
  { key: 'FISCAL_URL', why: 'upstream fiscal' },
  { key: 'HUB_URL', why: 'upstream hub' },
  { key: 'REFERRALS_URL', why: 'upstream referrals' },
]

const nonEmptyString = z
  .string()
  .optional()
  .transform((v) => v?.trim() || undefined)
  .refine((v) => v === undefined || v.length > 0, { message: 'nao pode ser vazio' })

/** Segredos opcionais em dev que viram OBRIGATÓRIOS em produção (fail-fast no boot). */
const PROD_REQUIRED_SECRETS: ReadonlyArray<{ key: string; why: string }> = [
  { key: 'METRICS_TOKEN', why: 'protege GET /metrics e o snapshot do /readyz na borda pública' },
  { key: 'MEMBERS_INTERNAL_TOKEN', why: 'prova ao members que a chamada veio do gateway' },
  { key: 'CATALOG_INTERNAL_TOKEN', why: 'prova ao catalog que a chamada veio do gateway' },
  { key: 'MESSAGING_INTERNAL_TOKEN', why: 'prova ao messaging que a chamada veio do gateway' },
  {
    key: 'MEMBER_SHELL_HMAC_SECRET',
    why: 'autentica o BFF nas mutações privadas do Zappy',
  },
  { key: 'AUTH_HMAC_SECRET', why: 'cadastra o auth como consumer HMAC da mensageria' },
  { key: 'AUTH_INTERNAL_TOKEN', why: 'prova ao auth que a chamada veio do gateway' },
  {
    key: 'PAYMENTS_INTERNAL_TOKEN',
    why: 'prova ao payments que a chamada veio do gateway (admin + minhas compras)',
  },
  { key: 'FISCAL_INTERNAL_TOKEN', why: 'prova ao fiscal que a chamada veio do gateway' },
  { key: 'FISCAL_HMAC_SECRET', why: 'cadastra o fiscal como consumer HMAC da mensageria' },
  { key: 'HUB_INTERNAL_TOKEN', why: 'prova ao hub (comunidade) que a chamada veio do gateway' },
  {
    key: 'MARKETING_INTERNAL_TOKEN',
    why: 'prova ao marketing que a chamada veio do gateway (ferramenta interna staff+)',
  },
  {
    key: 'MARKETING_HMAC_SECRET',
    why: 'cadastra o marketing como consumer HMAC da mensageria (lembrete de publicação)',
  },
  {
    key: 'HELPDESK_INTERNAL_TOKEN',
    why: 'prova ao helpdesk que a chamada veio do gateway (ferramenta interna staff+)',
  },
  {
    key: 'REFERRALS_INTERNAL_TOKEN',
    why: 'prova ao referrals que a chamada veio do gateway (indicações e bolsas)',
  },
  {
    key: 'REFERRALS_HMAC_SECRET',
    why: 'cadastra o referrals como consumer HMAC (auth/members/messaging da bolsa)',
  },
]

const EnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(3000),
    LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),

    // Backend de estado compartilhado (rate limit, cache de sessão/JWKS, circuit breaker).
    STATE_BACKEND: z.enum(['memory', 'redis']).default('memory'),
    REDIS_URL: z.string().optional(),

    // Config declarativa do gateway: por caminho de arquivo OU inline (JSON).
    // O padrão pertence ao pacote; overrides relativos continuam seguindo o cwd.
    GATEWAY_CONFIG_PATH: z
      .string()
      .default(fileURLToPath(new URL('../../../gateway.config.ts', import.meta.url))),
    GATEWAY_CONFIG_JSON: z.string().optional(),

    // Resolução de IP do cliente atrás de proxy/LB (Railway injeta X-Forwarded-For).
    // Em produção DEVE ser definido explicitamente (validado em loadEnv): o default
    // silencioso atrás de proxy colapsaria todos os clientes no IP do edge — um
    // único balde de rate limit (lockout/outage coletivo).
    TRUST_PROXY: optionalBool(false),
    TRUSTED_PROXY_HOPS: z.coerce.number().int().positive().default(1),

    // Teto GLOBAL do corpo (bytes) — enforçado pelo `maxRequestBodySize` do
    // Bun.serve (413 automático). A verificação Python precisa do teto canônico;
    // o builder mantém seu próprio limite de 3.004.096 bytes por rota;
    // os webhooks da SendGrid continuam limitados a 2 MB por rota.
    // Rotas individuais AFINAM o teto via
    // `maxBodyBytes` na config (nunca o aumentam — validado no boot). 9 MB cobre o lote do
    // relevo dos cenários (`CENARIOS_LOTE_MAX_BYTES`, 8 MB + 64 KB) com folga; era a constante
    // do piloto antigo dos cenários, que saiu no lote 10 (20/11/2026), com o mesmo valor.
    MAX_REQUEST_BODY_BYTES: z.coerce
      .number()
      .int()
      .positive()
      .default(Math.max(SECTION_PYTHON_PROJECT_TEST_BODY_BYTES, 9 * 1024 * 1024)),

    // Rate limit global default (por identidade).
    RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().default(600),
    RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),

    // Safety-net GLOBAL por IP, sobre TODAS as rotas (só tráfego anônimo — clientes
    // autenticados são isentos). Teto alto = não atrapalha uso normal, corta flood.
    // 0 desabilita o stage. Ver global-rate-limit.stage.ts.
    GLOBAL_RATE_LIMIT_PER_MINUTE: z.coerce.number().int().nonnegative().default(1200),
    GLOBAL_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60_000),

    // Auth JWT. A `jwt` strategy liga quando JWT_JWKS_URL e/ou JWT_HS256_SECRET
    // existem (validado por rota no loader da config). O emissor é o @sistemazero/auth.
    // Em produção, rotas jwt exigem TAMBÉM issuer+audience (validado no loader).
    JWT_ISSUER: z.string().optional(),
    JWT_AUDIENCE: z.string().optional(),
    JWT_JWKS_URL: z.string().optional(),
    // Segredo HS256 compartilhado com o emissor (auth) — verifica tokens HS256 sem JWKS.
    JWT_HS256_SECRET: optionalStrongSecret,
    // Algoritmos aceitos (CSV). Pin contra alg-confusion/downgrade. Default: RS256.
    JWT_ALGORITHMS: z
      .string()
      .optional()
      .transform((v) =>
        v
          ?.split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      ),

    // Auth HMAC (clientes sistema-a-sistema do gateway) — anti-replay.
    HMAC_TOLERANCE_SECONDS: z.coerce.number().int().positive().default(300),

    // Credenciais do gateway como consumer de um upstream (rotas upstreamAuth=resign).
    GATEWAY_CONSUMER_ID: nonEmptyString,
    GATEWAY_HMAC_SECRET: optionalSecret,

    // Token do GET /metrics e do snapshot do /readyz (o gateway é a BORDA pública).
    // Header `x-metrics-token` ou `Authorization: Bearer`. OBRIGATÓRIO em produção.
    METRICS_TOKEN: optionalSecret,

    // DSN do Sentry (monitoramento de erros). Ausente = desligado (dev/local).
    SENTRY_DSN: z.string().url().optional(),

    // Tokens internos injetados por header-inject no gateway.config.ts (defesa em
    // profundidade: provam ao upstream que a chamada passou pelo gateway). O config
    // os lê DIRETO de process.env; aqui só validamos (≥16 chars; obrigatórios em
    // produção — vazio = injeção silenciosamente desligada, só aceitável em dev).
    MEMBERS_INTERNAL_TOKEN: optionalSecret,
    MEMBERS_COMMERCE_DELIVERY_TOKEN: z
      .string()
      .min(32)
      .regex(/^[!-~]+$/)
      .optional(),
    CATALOG_INTERNAL_TOKEN: optionalSecret,
    MESSAGING_INTERNAL_TOKEN: optionalSecret,
    AUTH_INTERNAL_TOKEN: optionalSecret,
    PAYMENTS_INTERNAL_TOKEN: optionalSecret,
    FISCAL_INTERNAL_TOKEN: optionalSecret,
    HUB_INTERNAL_TOKEN: optionalSecret,
    MARKETING_INTERNAL_TOKEN: optionalSecret,
    HELPDESK_INTERNAL_TOKEN: optionalSecret,
    REFERRALS_INTERNAL_TOKEN: optionalSecret,

    // Resiliência.
    HEALTH_PROBE_INTERVAL_MS: z.coerce.number().int().positive().default(5_000),
    CB_FAILURE_RATE: z.coerce.number().min(0).max(1).default(0.5),
    CB_MIN_THROUGHPUT: z.coerce.number().int().positive().default(20),
    CB_COOLDOWN_MS: z.coerce.number().int().positive().default(10_000),

    // Drain gracioso: no SIGTERM, /readyz vira 503 por este tempo (o LB para de
    // rotear) antes de parar o servidor. 0 = sem espera (dev/local).
    SHUTDOWN_DRAIN_MS: z.coerce.number().int().nonnegative().default(0),

    // URL do upstream payments (lida pelo gateway.config.ts).
    PAYMENTS_URL: z.string().default('http://localhost:3001'),

    // URL do serviço de identidade (@sistemazero/auth) — lida pelo gateway.config.ts.
    AUTH_URL: z.string().default('http://localhost:3002'),

    // URL do catalog (@sistemazero/catalog) — lida pelo gateway.config.ts.
    CATALOG_URL: z.string().default('http://localhost:3003'),

    // URL do members (@sistemazero/members) — lida pelo gateway.config.ts.
    MEMBERS_URL: z.string().default('http://localhost:3004'),

    // URL do messaging (@sistemazero/messaging) — lida pelo gateway.config.ts.
    MESSAGING_URL: z.string().default('http://localhost:3006'),

    // URL do fiscal (@sistemazero/fiscal) — lida pelo gateway.config.ts.
    FISCAL_URL: z.string().default('http://localhost:3009'),
    FISCAL_HMAC_SECRET: optionalSecret,
    FISCAL_ALLOWED_CIDRS: z.string().optional(),

    // URL do referrals (@sistemazero/referrals) — lida pelo gateway.config.ts.
    REFERRALS_URL: z.string().default('http://localhost:3012'),
    REFERRALS_HMAC_SECRET: optionalSecret,
    REFERRALS_ALLOWED_CIDRS: z.string().optional(),

    // URL do hub (@sistemazero/hub) — lida pelo gateway.config.ts.
    HUB_URL: z.string().default('http://localhost:3010'),

    // Funil (@sistemazero/funnel) como upstream + cliente HMAC de borda (BFF de
    // pagamentos). Lidas pelo gateway.config.ts.
    FUNNEL_URL: z.string().default('http://localhost:4321'),
    FUNNEL_HMAC_SECRET: z.string().optional(),
    FUNNEL_INTERNAL_TOKEN: z.string().optional(),
    FUNNEL_ALLOWED_CIDRS: z.string().optional(),

    // Consumer HMAC do auth (reset/OTP/convite via /messaging/send).
    AUTH_HMAC_SECRET: optionalSecret,
    AUTH_ALLOWED_CIDRS: z.string().optional(),

    // Payments: comunicação de recuperação de assinaturas, com capacidades limitadas.
    PAYMENTS_HMAC_SECRET: optionalSecret,
    PAYMENTS_ALLOWED_CIDRS: z.string().optional(),

    // Consumer HMAC do BFF compartilhado das comunidades (persistência do Zappy).
    MEMBER_SHELL_HMAC_SECRET: optionalSecret,
    MEMBER_SHELL_ALLOWED_CIDRS: z.string().optional(),

    // Consumer HMAC do BFF do Admin (P1-10: confirmação de material da biblioteca).
    ADMIN_HMAC_SECRET: optionalSecret,
    ADMIN_ALLOWED_CIDRS: z.string().optional(),

    // Consumer HMAC do marketing (lembrete de publicação manual via /messaging/send).
    MARKETING_HMAC_SECRET: optionalSecret,
    MARKETING_ALLOWED_CIDRS: z.string().optional(),

    // Consumer HMAC do helpdesk (aviso por e-mail da resposta a chamado do portal via
    // /messaging/send). Opcional TAMBÉM em produção enquanto o helpdesk não estiver
    // lá (fora do PROD_REQUIRED_SECRETS de propósito): sem a env o consumer não
    // existe e o boot do gateway não depende de um serviço que ainda não subiu.
    HELPDESK_HMAC_SECRET: optionalSecret,
    HELPDESK_ALLOWED_CIDRS: z.string().optional(),

    // Instituições (@sistemazero/institutions), só no staging por enquanto. SEM default: sem a
    // URL o serviço e as rotas não existem (gateway.config.ts). Fora do PROD_REQUIRED_SECRETS e do
    // nonLoopbackProdUrls de propósito: a produção não tem o serviço nem as variáveis. O token tem
    // o MESMO valor do INTERNAL_API_TOKEN do serviço; tamanho, URL e loopback são conferidos em
    // `institutionsGatewayFromEnv`, que desliga só estas rotas (a borda nunca cai por elas).
    INSTITUTIONS_URL: z.string().optional(),
    INSTITUTIONS_INTERNAL_TOKEN: z.string().optional(),
    // Lote 11: o consumidor HMAC `institutions` (vínculos no auth e e-mail do convite). O MESMO
    // valor do INSTITUTIONS_HMAC_SECRET do serviço. Tamanho conferido em
    // `institutionsGatewayFromEnv` (curto desliga só o consumidor, a borda nunca cai por ele).
    INSTITUTIONS_HMAC_SECRET: z.string().optional(),
    INSTITUTIONS_ALLOWED_CIDRS: z.string().optional(),

    // Serviço de IA (@sistemazero/ai). SEM default e fora do PROD_REQUIRED_SECRETS: sem a URL o
    // serviço e as rotas não existem (rollout à parte). URL, loopback e tamanho do token são
    // conferidos em `aiGatewayFromEnv`, que desliga só estas rotas (a borda nunca cai por elas).
    AI_URL: z.string().optional(),
    AI_INTERNAL_TOKEN: z.string().optional(),
    AI_HMAC_SECRET: optionalSecret,
    AI_ALLOWED_CIDRS: z.string().optional(),
  })
  .refine((e) => e.STATE_BACKEND !== 'redis' || Boolean(e.REDIS_URL?.trim()), {
    message: 'REDIS_URL é obrigatória quando STATE_BACKEND=redis',
    path: ['REDIS_URL'],
  })
  .refine(
    (e) =>
      !e.MEMBERS_COMMERCE_DELIVERY_TOKEN ||
      e.MEMBERS_COMMERCE_DELIVERY_TOKEN !== e.MEMBERS_INTERNAL_TOKEN,
    {
      message: 'A credencial de entrega comercial deve ser exclusiva.',
      path: ['MEMBERS_COMMERCE_DELIVERY_TOKEN'],
    },
  )
  .superRefine((e, ctx) => {
    if (e.NODE_ENV !== 'production') return
    for (const { key, why } of PROD_REQUIRED_SECRETS) {
      if (!(e as Record<string, unknown>)[key]) {
        ctx.addIssue({ code: 'custom', path: [key], message: `obrigatório em produção (${why})` })
      }
    }
    for (const { key, why } of nonLoopbackProdUrls) {
      const value = (e as Record<string, unknown>)[key]
      if (typeof value === 'string' && isLoopbackUrl(value)) {
        ctx.addIssue({
          code: 'custom',
          path: [key],
          message: `${key} nao pode apontar para localhost/loopback em produção (${why})`,
        })
      }
    }
  })

export type Env = z.infer<typeof EnvSchema>

/** Valida e tipa as variáveis de ambiente no boot (fail-fast). */
export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  const parsed = EnvSchema.safeParse(source)
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join('.') || '(root)'}: ${i.message}`)
      .join('\n')
    throw new Error(`Variáveis de ambiente inválidas:\n${issues}`)
  }
  // Em produção TRUST_PROXY precisa ser uma DECISÃO explícita do operador (a
  // checagem é na fonte crua — o default do schema mascararia a ausência).
  if (parsed.data.NODE_ENV === 'production' && source.TRUST_PROXY === undefined) {
    throw new Error(
      'Em produção defina TRUST_PROXY explicitamente: true atrás de proxy/LB ' +
        '(ex.: domínio público do Railway), false apenas com tráfego direto/rede ' +
        'privada. O default silencioso (false) atrás de proxy faria todos os ' +
        'clientes compartilharem o IP do edge num único balde de rate limit.',
    )
  }
  // Em produção o drain do SIGTERM só vale com espera > 0 (readyz 503 → o LB
  // para de rotear → requisições em voo terminam). Sem a env, default de 5s —
  // o default 0 do schema (dev/local) tornaria o graceful shutdown inócuo.
  if (parsed.data.NODE_ENV === 'production' && source.SHUTDOWN_DRAIN_MS === undefined) {
    return { ...parsed.data, SHUTDOWN_DRAIN_MS: 5_000 }
  }
  return parsed.data
}
