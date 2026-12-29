import { z } from 'zod'

/** Vazia, só com espaços ou `pendente`: ausente (a variável pode existir no painel antes do valor). */
function pendingAsAbsent(value: unknown): unknown {
  if (typeof value !== 'string') return value
  const trimmed = value.trim()
  return trimmed === '' || trimmed.toLowerCase() === 'pendente' ? undefined : trimmed
}

/** URL aponta para o próprio computador? Entre serviços em deploy (e num e-mail), é erro. */
function isLoopbackUrl(value: string): boolean {
  try {
    const host = new URL(value).hostname.toLowerCase().replace(/^\[|\]$/g, '')
    return (
      host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.localhost')
    )
  } catch {
    return false
  }
}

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
 * staging, que também roda com NODE_ENV=production) o token interno e o APP_ENV são obrigatórios,
 * e, desde o lote 11, a borda (GATEWAY_URL e INSTITUTIONS_HMAC_SECRET) e a COMMUNITY_URL do link do
 * e-mail, sem loopback. Fora de produção, sem elas o cliente da borda é nulo: o aceite e o retirar
 * respondem 502 e o convite sai com `emailSent: false`. E1 (04/12/2026): a `KIDS_COMMUNITY_URL` e o
 * `COURTESY_CYCLE_INTERVAL_MS` (o plano de cortesia) saíram; a variável que ficar no painel é ignorada.
 */
const EnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    /** Distingue produção de staging no Railway (os dois rodam NODE_ENV=production). */
    APP_ENV: z.enum(['staging', 'production']).optional(),
    PORT: z.coerce.number().int().positive().default(3016),
    HOST: z.string().min(1).default('::'),
    /**
     * Teto do corpo das rotas do serviço (413). Revisão da E3 (04/12/2026): volta a 16 KB; só a
     * prévia da planilha da secretaria (`POST …/school/imports`) aceita até 512 KB
     * (`SCHOOL_IMPORT_MAX_BODY_BYTES`, no código). O Bun.serve aceita até o maior dos dois e o
     * `onParse` do servidor confere o teto de cada rota.
     */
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

    // ── Pela borda (lote 11): vínculos no auth e e-mail do convite, consumidor HMAC ──────────
    /** Base do api-gateway (rede privada no Railway). */
    GATEWAY_URL: z.string().url().optional(),
    /** Segredo do consumidor HMAC `institutions` na borda (o MESMO valor lá). */
    INSTITUTIONS_HMAC_SECRET: z.string().trim().min(16).optional(),
    /** Teto de cada chamada pela borda (o aceite pode fazer duas: gravar e, na corrida, encerrar). */
    S2S_TIMEOUT_MS: z.coerce.number().int().positive().default(5_000),
    /** Base da comunidade adulta: o link do e-mail é `<COMMUNITY_URL>/convite/instituicao?token=`. */
    COMMUNITY_URL: z.string().url().optional(),
    /**
     * A2 do Sistema Zero Escola (05/12/2026): a base do app Escola. O convite da equipe de uma escola
     * (gestão, coordenação ou professor) leva a `<ESCOLA_URL>/convite/instituicao?token=`, onde a
     * pessoa aceita (G1). Sem ela, o link continua na `COMMUNITY_URL`, como antes. Revisão: vazia (ou
     * só com espaços) vale como ausente; a variável nasce no painel na ativação do serviço `escola`
     * (`.railway/staging-gates.mjs`) e um valor vazio não pode derrubar o boot.
     */
    ESCOLA_URL: z.preprocess(
      (value) => (typeof value === 'string' ? value.trim() || undefined : value),
      z.string().url().optional(),
    ),

    // ── O mural de cada instituição (lote 17) ────────────────────────────────────────────────
    /**
     * O intervalo do ciclo que empurra ao hub as instituições com a sincronização do mural
     * pendente (5 min; `0` desliga). Tem padrão no código e não vai ao painel.
     */
    MURAL_SYNC_INTERVAL_MS: z.coerce.number().int().min(0).default(300_000),

    // ── A tarefa e o plano combinado (lote 18) ─────────────────────────────────────────────────
    /**
     * O intervalo do ciclo que grava o resultado no fim do prazo, ao encerrar e no atraso (5 min;
     * `0` desliga). Tem padrão no código e não vai ao painel.
     */
    ASSIGNMENT_CYCLE_INTERVAL_MS: z.coerce.number().int().min(0).default(300_000),
    // ── A aula em sala (E4, Sistema Zero Escola) ─────────────────────────────────────────────
    /**
     * O teto da aula em sala em minutos (a janela do Zappy do 6º ao 9º desliga no fim): de 15 a 240
     * (o teto do banco), 120 sem dizer. Tem padrão no código e não vai ao painel.
     */
    CLASS_SESSION_MAX_MINUTES: z.coerce.number().int().min(15).max(240).default(120),
    /** Entregas duráveis de identidade; produção sempre retoma as alterações de autoridade pendentes. */
    IDENTITY_SYNC_INTERVAL_MS: z.coerce.number().int().min(0).default(30_000),
    /**
     * Multiplayer na escola (23/12/2026): o endereço privado do serviço de salas e o token PRÓPRIO do
     * par (o mesmo valor de `MP_SCHOOL_TOKEN` do `multiplayer`), usado nos dois sentidos. Sem os
     * dois (vazios ou `pendente` contam como ausentes), as salas de jogo da escola ficam
     * indisponíveis e a pergunta do serviço de salas não existe.
     */
    MULTIPLAYER_SCHOOL_URL: z.preprocess(pendingAsAbsent, z.string().url().optional()),
    MULTIPLAYER_SCHOOL_TOKEN: z.preprocess(pendingAsAbsent, z.string().min(32).optional()),
  })
  .refine((env) => env.NODE_ENV !== 'production' || env.IDENTITY_SYNC_INTERVAL_MS > 0, {
    message: 'O reconciliador de identidade é obrigatório em produção',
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
  .refine(
    (env) =>
      env.NODE_ENV !== 'production' ||
      Boolean(env.GATEWAY_URL && env.INSTITUTIONS_HMAC_SECRET && env.COMMUNITY_URL),
    {
      message:
        'Em produção são obrigatórios: GATEWAY_URL, INSTITUTIONS_HMAC_SECRET e COMMUNITY_URL',
    },
  )
  .refine(
    (env) => env.NODE_ENV !== 'production' || !env.GATEWAY_URL || !isLoopbackUrl(env.GATEWAY_URL),
    { message: 'GATEWAY_URL não pode apontar para localhost em produção/staging' },
  )
  .refine(
    (env) =>
      env.NODE_ENV !== 'production' || !env.COMMUNITY_URL || !isLoopbackUrl(env.COMMUNITY_URL),
    {
      message: 'COMMUNITY_URL não pode apontar para localhost em produção/staging (vai em e-mail)',
    },
  )
  .refine(
    (env) => env.NODE_ENV !== 'production' || !env.ESCOLA_URL || !isLoopbackUrl(env.ESCOLA_URL),
    { message: 'ESCOLA_URL não pode apontar para localhost em produção/staging (vai em e-mail)' },
  )

export type Env = z.infer<typeof EnvSchema>

export function loadEnv(overrides: Record<string, string | undefined> = {}): Env {
  const parsed = EnvSchema.safeParse({ ...process.env, ...overrides })
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `- ${i.path.join('.') || '(env)'}: ${i.message}`)
    throw new Error(`Configuração inválida:\n${issues.join('\n')}`)
  }
  return parsed.data
}
