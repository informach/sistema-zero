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
 * Env do serviço das instituições. Fail-fast no boot (padrão do monorepo): em produção (e na
 * staging, que também roda com NODE_ENV=production) o token interno e o APP_ENV são obrigatórios.
 */
const EnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    /** Distingue produção de staging no Railway (os dois rodam NODE_ENV=production). */
    APP_ENV: z.enum(['staging', 'production']).optional(),
    PORT: z.coerce.number().int().positive().default(3016),
    HOST: z.string().min(1).default('::'),
    MAX_REQUEST_BODY_BYTES: z.coerce
      .number()
      .int()
      .positive()
      .default(16 * 1024),

    DATABASE_URL: z.string().min(1, 'DATABASE_URL é obrigatória'),
    DATABASE_POOL_MAX: z.coerce.number().int().positive().default(10),

    /**
     * Prova de origem do gateway (header-inject) nas rotas /institutions/*. Aparado como no
     * gateway: um espaço ou fim de linha colado no painel não pode recusar tudo.
     */
    INTERNAL_API_TOKEN: z.string().trim().min(16).optional(),
    REQUIRE_ADMIN: optionalBool(true),
    /** Sem ele, o `/metrics` não existe. */
    METRICS_TOKEN: z.string().min(16).optional(),
    SENTRY_DSN: z.string().url().optional(),
  })
  .refine((env) => env.NODE_ENV !== 'production' || Boolean(env.APP_ENV), {
    message: 'APP_ENV (staging|production) é obrigatório quando NODE_ENV=production',
  })
  .refine((env) => env.NODE_ENV !== 'production' || env.REQUIRE_ADMIN, {
    message: 'REQUIRE_ADMIN deve estar habilitado em produção',
  })
  .refine((env) => env.NODE_ENV !== 'production' || Boolean(env.INTERNAL_API_TOKEN), {
    message: 'Em produção é obrigatório: INTERNAL_API_TOKEN',
  })

export type Env = z.infer<typeof EnvSchema>

export function loadEnv(overrides: Record<string, string | undefined> = {}): Env {
  const parsed = EnvSchema.safeParse({ ...process.env, ...overrides })
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `- ${i.path.join('.') || '(env)'}: ${i.message}`)
    throw new Error(`Configuração inválida:\n${issues.join('\n')}`)
  }
  return parsed.data
}
