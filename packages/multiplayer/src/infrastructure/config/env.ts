import { z } from 'zod'

/**
 * Env do serviço Multiplayer. Fail-fast no boot. Em produção (e na staging, que também roda com
 * NODE_ENV=production) o token interno da borda é obrigatório. O banco é só `MP_DATABASE_URL`:
 * não há fallback para o banco de outro serviço.
 */
const EnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    APP_ENV: z.enum(['staging', 'production']).optional(),
    PORT: z.coerce.number().int().positive().default(3019),
    HOST: z.string().min(1).default('::'),
    MP_DATABASE_URL: z.string().min(1, 'MP_DATABASE_URL é obrigatória'),
    DATABASE_POOL_MAX: z.coerce.number().int().positive().max(50).default(10),
    INTERNAL_API_TOKEN: z.string().trim().min(16).optional(),
    /**
     * A base dos endereços assinados das cópias seladas dos projetos salvos (o bucket UGC do R2
     * atrás do BFF; a mesma origem do `STUDIO_GALLERY_STORAGE_BASE_URL` do Members). Sem ela, a
     * origem "projeto salvo" fica recusada. https; http só em loopback fora da produção.
     */
    MP_SAVED_PROJECT_STORAGE_BASE_URL: z.string().url().max(2048).optional(),
  })
  .refine((env) => env.NODE_ENV !== 'production' || Boolean(env.INTERNAL_API_TOKEN), {
    message: 'Em produção é obrigatório: INTERNAL_API_TOKEN',
    path: ['INTERNAL_API_TOKEN'],
  })
  .refine((env) => env.NODE_ENV !== 'production' || Boolean(env.APP_ENV), {
    message: 'Em produção é obrigatório: APP_ENV',
    path: ['APP_ENV'],
  })

export type Env = z.infer<typeof EnvSchema>

export function loadEnv(source: Record<string, string | undefined> = process.env): Env {
  const parsed = EnvSchema.safeParse(source)
  if (!parsed.success) {
    const fields = parsed.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    throw new Error(`Configuração inválida do Multiplayer: ${fields.join('; ')}`)
  }
  return parsed.data
}
