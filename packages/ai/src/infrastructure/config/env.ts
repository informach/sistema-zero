import { AI_PROVIDERS, type AiProvider, aiProviderSchema } from '@sistemazero/ai-contracts'
import { z } from 'zod'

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
 * Variável vazia, ou com o valor `pendente`, conta como ausente (não como chave). O `pendente`
 * deixa a variável já criada no Railway (e declarada em `.railway/variables.ts`) até a chave real
 * chegar: trocar o valor no painel não exige mudar o repositório.
 */
const optionalSecret = z
  .string()
  .optional()
  .transform((v) => {
    const trimmed = v?.trim()
    return trimmed && trimmed.toLowerCase() !== 'pendente' ? trimmed : undefined
  })

/** Slug do OpenRouter (`openai/gpt-4.1`): é a forma em que os modelos já estão configurados hoje. */
const optionalSlug = z
  .string()
  .optional()
  .transform((v) => (v?.trim() ? v.trim() : undefined))
  .refine((v) => v === undefined || /^~?[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.:~-]+$/.test(v), {
    message: 'deve ser um slug do OpenRouter, como openai/gpt-4.1',
  })

const optionalUsd = z
  .string()
  .optional()
  .transform((v) => (v?.trim() ? Number(v) : undefined))
  .refine((v) => v === undefined || (Number.isFinite(v) && v >= 0 && v <= 100_000), {
    message: 'deve ser um valor em dólares entre 0 e 100000',
  })

const resetDay = z.coerce.number().int().min(1).max(28).default(1)

const EnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(3017),
    // `::` é dual-stack — obrigatório para o private networking do Railway (IPv6).
    HOST: z.string().min(1).default('::'),
    // Áudio da voz chega em base64 (até ~12 MB); texto fica bem abaixo.
    MAX_REQUEST_BODY_BYTES: z.coerce
      .number()
      .int()
      .positive()
      .default(16 * 1024 * 1024),

    DATABASE_URL: z.string().min(1, 'DATABASE_URL é obrigatória'),
    DATABASE_POOL_MAX: z.coerce.number().int().positive().default(10),
    DATABASE_SSL: optionalBool(false),

    SENTRY_DSN: z.string().url().optional(),

    // O gateway injeta `x-internal-token` com ESTE valor; o serviço o exige em todas as rotas.
    INTERNAL_API_TOKEN: z.string().min(16, 'INTERNAL_API_TOKEN deve ter ao menos 16 caracteres'),
    // A administração exige sessão/papel atuais na fonte Auth, além do RBAC da borda.
    REQUIRE_STAFF: optionalBool(true),
    GATEWAY_URL: z.preprocess(
      (value) => (typeof value === 'string' && value.trim() ? value.trim() : undefined),
      z
        .url()
        .refine((value) => /^https?:\/\//.test(value), 'GATEWAY_URL deve usar HTTP(S)')
        .optional(),
    ),
    AI_HMAC_SECRET: optionalSecret.refine(
      (value) => value === undefined || value.length >= 16,
      'AI_HMAC_SECRET deve ter ao menos16 caracteres',
    ),

    // ── Chaves dos fornecedores: SÓ aqui (nenhum outro serviço chama fornecedor de IA) ──
    OPENAI_API_KEY: optionalSecret,
    ANTHROPIC_API_KEY: optionalSecret,
    OPENROUTER_API_KEY: optionalSecret,
    OPENROUTER_REFERER: z.string().url().optional(),

    // ── Modelos padrão de cada uso, no formato do OpenRouter (o mesmo de antes) ──
    // Sem nada salvo no Admin, cada uso tenta o MESMO modelo direto no fornecedor de origem
    // (openai/… na OpenAI, anthropic/… na Anthropic) e depois no OpenRouter.
    AI_MODEL_DEFAULT: optionalSlug.transform((v) => v ?? 'openai/gpt-4o-mini'),
    AI_MODEL_ZAPPY: optionalSlug,
    AI_MODEL_PENSA: optionalSlug,
    AI_MODEL_STUDIO_BUILDER: optionalSlug,
    AI_MODEL_STUDIO_DESCRIPTION: optionalSlug,
    AI_MODEL_HELPDESK: optionalSlug,
    AI_MODEL_MARKETING: optionalSlug,
    AI_MODEL_VOICE: optionalSlug.transform((v) => v ?? 'openai/gpt-transcribe'),
    AI_MODEL_VOICE_FALLBACK: optionalSlug.transform((v) => v ?? 'openai/gpt-4o-mini-transcribe'),

    // Ordem padrão dos fornecedores (o Admin pode mudar).
    AI_DEFAULT_ORDER: z
      .string()
      .optional()
      .transform((v, ctx) => {
        const list = (v ?? 'openai,anthropic,openrouter')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
        const parsed = z.array(aiProviderSchema).min(1).safeParse(list)
        if (!parsed.success || new Set(parsed.data).size !== parsed.data.length) {
          ctx.addIssue({ code: 'custom', message: 'lista de fornecedores inválida' })
          return z.NEVER
        }
        return parsed.data
      }),

    // Tetos mensais (USD) e dia em que o crédito renova — valores iniciais; o Admin pode mudar.
    AI_MONTHLY_LIMIT_USD_OPENAI: optionalUsd,
    AI_MONTHLY_LIMIT_USD_ANTHROPIC: optionalUsd,
    AI_MONTHLY_LIMIT_USD_OPENROUTER: optionalUsd,
    AI_CREDIT_RESET_DAY_OPENAI: resetDay,
    AI_CREDIT_RESET_DAY_ANTHROPIC: resetDay,
    AI_CREDIT_RESET_DAY_OPENROUTER: resetDay,

    // Pausa do fornecedor depois de "sem crédito" ou chave recusada.
    AI_PROVIDER_COOLDOWN_MS: z.coerce
      .number()
      .int()
      .min(60_000)
      .default(30 * 60_000),
    // Preços extras/corrigidos (JSON `{ "openai:gpt-x": { "input": 1, "output": 4 } }`).
    AI_MODEL_PRICES: z.string().optional(),
    // Quanto tempo a configuração do Admin fica em memória antes de reler o banco.
    AI_SETTINGS_CACHE_MS: z.coerce.number().int().min(1_000).max(300_000).default(30_000),
  })
  .superRefine((env, ctx) => {
    if (
      env.NODE_ENV === 'production' &&
      (!env.GATEWAY_URL || !env.AI_HMAC_SECRET || !env.REQUIRE_STAFF)
    )
      ctx.addIssue({
        code: 'custom',
        path: ['GATEWAY_URL'],
        message:
          'Produção exige fonte atual da equipe: GATEWAY_URL, AI_HMAC_SECRET e REQUIRE_STAFF=true',
      })
  })

export type Env = z.infer<typeof EnvSchema>

/** Valida o ambiente no boot: erro de configuração derruba o processo com mensagem clara. */
export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  const parsed = EnvSchema.safeParse(source)
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')
    throw new Error(`Ambiente inválido: ${issues}`)
  }
  return parsed.data
}

export function providerKey(env: Env, provider: AiProvider): string | undefined {
  if (provider === 'openai') return env.OPENAI_API_KEY
  if (provider === 'anthropic') return env.ANTHROPIC_API_KEY
  return env.OPENROUTER_API_KEY
}

export function providerKeys(env: Env): Record<AiProvider, boolean> {
  return Object.fromEntries(AI_PROVIDERS.map((p) => [p, Boolean(providerKey(env, p))])) as Record<
    AiProvider,
    boolean
  >
}
