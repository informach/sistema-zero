import 'server-only'
import { z } from 'zod'

/**
 * URL pública de outro console (opcional). Em branco ou inválida conta como AUSENTE: é só um
 * link, e o `getEnv` roda em toda página — uma variável mal preenchida no Railway não pode
 * derrubar o app inteiro (o sintoma do erro é o link não aparecer). Só http(s): o valor vira
 * `href`.
 */
export const optionalAppUrl = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z
    .url({ protocol: /^https?$/ })
    .optional()
    .catch(undefined),
)

/**
 * Env do servidor (fail-fast). NUNCA é importado por Client Component — `server-only`
 * garante o erro de build se vazar para o bundle do cliente.
 */
const EnvSchema = z
  .object({
    GATEWAY_URL: z.string().url().default('http://localhost:3000'),
    FUNNEL_PUBLIC_URL: optionalAppUrl,
    MEMBER_SHELL_HMAC_SECRET: z.string().min(24).optional(),
    // Segredo do consumidor HMAC `admin-bff` na borda (P1-10): confirmação de material das
    // bibliotecas depois de o BFF reler o arquivo. Ausente = a confirmação responde 503.
    ADMIN_HMAC_SECRET: z.string().min(24).optional(),
    COURSE_PUBLICATION_MEDIA_TOKEN: z.string().min(32).optional(),
    COURSE_PUBLICATION_ENVIRONMENT: z.enum(['local', 'staging', 'production']).optional(),
    COURSE_PUBLICATION_MEMBERS_URL: z.url().optional(),
    COURSE_PUBLICATION_PEER_TOKEN: z.string().min(32).optional(),
    COURSE_PUBLICATION_SOURCE_TOKEN: z.string().min(32).optional(),
    COURSE_PROMOTION_SOURCE_PUBLIC_URL: z.url().optional(),
    COURSE_PROMOTION_SOURCE_BUCKET: z.string().min(1).optional(),
    COURSE_PROMOTION_SOURCE_PRIVATE_BUCKET: z.string().min(1).optional(),
    COURSE_PROMOTION_SOURCE_FUNNEL_URL: z.url().optional(),
    COURSE_PROMOTION_TARGET_FUNNEL_URL: z.url().optional(),
    // Verificação do access JWT — HS256 (segredo compartilhado; dev/local) e/ou
    // RS256 via JWKS (PRODUÇÃO: o auth emite RS256 e não há segredo HS256 lá —
    // aponte p/ o gateway: <GATEWAY_URL>/auth/.well-known/jwks.json).
    // Pelo menos UM dos dois é obrigatório (refine abaixo).
    JWT_HS256_SECRET: z.string().min(16, 'JWT_HS256_SECRET deve ter ≥16 chars').optional(),
    JWT_JWKS_URL: z.string().url().optional(),
    JWT_ISSUER: z.string().optional(),
    JWT_AUDIENCE: z.string().optional(),
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

    // Sentry (opcional): ausente = no-op. Espelho de erros LOCAIS do painel.
    SENTRY_DSN: z.string().url().optional(),

    // Executor remoto das atividades Pro. O par é opcional em desenvolvimento,
    // mas precisa estar completo quando a autoria Pro for utilizada.
    STUDIO_PRO_RUNTIME_URL: z.string().url().optional(),
    STUDIO_PRO_RUNTIME_TOKEN: z.string().min(24).optional(),
    // Serviço privado de análise do Pro Python; credenciais nunca chegam ao editor.
    STUDIO_PYTHON_LANGUAGE_URL: z.string().url().optional(),
    STUDIO_PYTHON_LANGUAGE_TOKEN: z.string().min(32).optional(),

    // "Ver como aluno" (editor de aula): URLs públicas dos apps de aluno — a
    // equipe abre a aula PUBLICADA no app certo pela audience (passe livre da
    // equipe). OPCIONAIS: ausentes → o botão fica oculto.
    COMMUNITY_URL: z.string().url().optional(),
    KIDS_COMMUNITY_URL: z.string().url().optional(),

    // Os outros consoles da equipe (menu do avatar + botão do painel de Atendimento), abertos
    // em nova aba. OPCIONAIS: ausentes → o link some.
    HELPDESK_APP_URL: optionalAppUrl,
    MARKETING_APP_URL: optionalAppUrl,

    // ── Upload de mídia (opcionais: sem eles a feature responde "indisponível",
    //    não derruba o boot — os adapters validam presença com erro amigável) ──
    // Cloudflare R2 (imagens/anexos/legendas VTT).
    R2_ACCOUNT_ID: z.string().optional(),
    R2_ACCESS_KEY_ID: z.string().optional(),
    R2_SECRET_ACCESS_KEY: z.string().optional(),
    R2_BUCKET: z.string().optional(),
    R2_PUBLIC_URL: z.string().url().optional(),
    // Bucket PRIVADO (materiais didáticos/anexos) — sem URL pública; mesmas credenciais.
    R2_PRIVATE_BUCKET: z.string().optional(),
    // Bucket PRIVADO de UGC da comunidade (anexos de tópicos/comentários).
    R2_UGC_BUCKET: z.string().optional(),
    // Bucket das GRAVAÇÕES dos encontros ao vivo (o `R2_BUCKET` do live-recorder), quando não é
    // o `R2_PRIVATE_BUCKET`. O Admin assina nele a URL que o Vimeo baixa ao publicar a gravação;
    // as credenciais R2 acima precisam ler esse bucket. Ausente = só o privado é aceito.
    LIVE_RECORDING_BUCKET: z.string().optional(),
    // A voz do Zappy (ElevenLabs): geração do áudio das falas na AUTORIA.
    // ⚠⚠ A chave vive SÓ no admin. O community/kids nunca fala com o ElevenLabs: o que chega
    // na criança é MP3 no R2. Sem a chave, o botão de gerar responde 503 e a cena continua na
    // voz do navegador — nada quebra, só não gera.
    ELEVENLABS_API_KEY: z.string().optional(),
    // Voz própria do Zappy. A env permite substituir o padrão sem alterar o código;
    // reinicie o serviço após mudar a configuração do ambiente.
    ELEVENLABS_VOICE_ID: z.string().optional(),
    // Vimeo (vídeos das aulas: upload TUS + capa + transcrição).
    VIMEO_ACCESS_TOKEN: z.string().optional(),
    VIMEO_WHITELIST_DOMAINS: z.string().optional(),
    // Pasta (project) do Vimeo onde os vídeos entram: dev=Testes, prod=Comunidade Sistema Zero.
    VIMEO_FOLDER_ID: z.string().optional(),
  })
  .refine(
    (env) => {
      const values = [
        env.COURSE_PUBLICATION_MEMBERS_URL,
        env.COURSE_PUBLICATION_PEER_TOKEN,
        env.COURSE_PUBLICATION_SOURCE_TOKEN,
      ]
      if (values.every((value) => !value)) return true
      if (
        !env.COURSE_PUBLICATION_MEMBERS_URL ||
        !env.COURSE_PUBLICATION_MEDIA_TOKEN ||
        env.COURSE_PUBLICATION_MEDIA_TOKEN === env.COURSE_PUBLICATION_PEER_TOKEN ||
        env.COURSE_PUBLICATION_MEDIA_TOKEN === env.COURSE_PUBLICATION_SOURCE_TOKEN
      )
        return false
      return env.COURSE_PUBLICATION_ENVIRONMENT === 'staging'
        ? Boolean(env.COURSE_PUBLICATION_SOURCE_TOKEN && !env.COURSE_PUBLICATION_PEER_TOKEN)
        : env.COURSE_PUBLICATION_ENVIRONMENT === 'production' &&
            Boolean(env.COURSE_PUBLICATION_PEER_TOKEN && !env.COURSE_PUBLICATION_SOURCE_TOKEN)
    },
    {
      message:
        'Configure a porta de publicação do Admin com o Members do mesmo ambiente e um token próprio.',
      path: ['COURSE_PUBLICATION_MEMBERS_URL'],
    },
  )
  .refine(
    (env) => {
      const values = [
        env.COURSE_PROMOTION_SOURCE_PUBLIC_URL,
        env.COURSE_PROMOTION_SOURCE_BUCKET,
        env.COURSE_PROMOTION_SOURCE_PRIVATE_BUCKET,
        env.COURSE_PROMOTION_SOURCE_FUNNEL_URL,
        env.COURSE_PROMOTION_TARGET_FUNNEL_URL,
      ]
      return (
        values.every((value) => !value) ||
        (values.every(Boolean) &&
          env.COURSE_PUBLICATION_ENVIRONMENT === 'production' &&
          Boolean(
            env.R2_BUCKET &&
              env.R2_PUBLIC_URL &&
              env.R2_PRIVATE_BUCKET &&
              env.VIMEO_ACCESS_TOKEN &&
              env.VIMEO_FOLDER_ID &&
              env.VIMEO_WHITELIST_DOMAINS,
          ))
      )
    },
    {
      message: 'Configure a promoção completa somente no Admin de produção.',
      path: ['COURSE_PROMOTION_SOURCE_PUBLIC_URL'],
    },
  )
  .refine(
    (env) =>
      Boolean(env.COURSE_PUBLICATION_MEDIA_TOKEN) === Boolean(env.COURSE_PUBLICATION_ENVIRONMENT),
    {
      message: 'Configure ambiente e token da publicação de cursos juntos.',
      path: ['COURSE_PUBLICATION_ENVIRONMENT'],
    },
  )
  // Sem nenhuma forma de verificar o token, toda sessão seria inválida em silêncio.
  .refine((e) => Boolean(e.JWT_HS256_SECRET || e.JWT_JWKS_URL), {
    message:
      'Configure JWT_HS256_SECRET (dev/HS256) e/ou JWT_JWKS_URL (produção/RS256 via gateway)',
    path: ['JWT_JWKS_URL'],
  })
  // Em PRODUÇÃO o auth emite RS256 e o gateway verifica via JWKS — HS256 não tem
  // lugar aqui. Exigir JWKS e RECUSAR um segredo HS256 fecha o vetor de um segredo
  // fraco copiado de dev forjar token aceito na autorização LOCAL de `/api/media/*`.
  .refine((e) => e.NODE_ENV !== 'production' || Boolean(e.JWT_JWKS_URL), {
    message: 'Em produção, JWT_JWKS_URL é obrigatório (o auth emite RS256 via JWKS)',
    path: ['JWT_JWKS_URL'],
  })
  .refine((e) => e.NODE_ENV !== 'production' || !e.JWT_HS256_SECRET, {
    message:
      'Em produção, NÃO configure JWT_HS256_SECRET (um segredo HS256 forjaria sessão local de /api/media)',
    path: ['JWT_HS256_SECRET'],
  })
  .refine((e) => Boolean(e.STUDIO_PRO_RUNTIME_URL) === Boolean(e.STUDIO_PRO_RUNTIME_TOKEN), {
    message: 'Configure STUDIO_PRO_RUNTIME_URL e STUDIO_PRO_RUNTIME_TOKEN juntos',
    path: ['STUDIO_PRO_RUNTIME_URL'],
  })
  .refine(
    (e) => Boolean(e.STUDIO_PYTHON_LANGUAGE_URL) === Boolean(e.STUDIO_PYTHON_LANGUAGE_TOKEN),
    {
      message: 'Configure STUDIO_PYTHON_LANGUAGE_URL e STUDIO_PYTHON_LANGUAGE_TOKEN juntos',
      path: ['STUDIO_PYTHON_LANGUAGE_URL'],
    },
  )

export type Env = z.infer<typeof EnvSchema>

let cached: Env | null = null

export function getEnv(): Env {
  if (cached) return cached
  const parsed = EnvSchema.safeParse(process.env)
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ')
    throw new Error(`Env inválida no @sistemazero/admin: ${issues}`)
  }
  cached = parsed.data
  return cached
}

export function isProd(): boolean {
  return getEnv().NODE_ENV === 'production'
}
