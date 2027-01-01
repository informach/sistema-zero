import { galleryStudioStorageBaseURL } from '@sistemazero/core/learning'
import { z } from 'zod'

/**
 * Booleano a partir de string de ambiente, com default. Aceita `true/false/1/0`
 * (case-insensitive); valores inválidos FALHAM no boot.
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
 * csv → prefixos da allowlist da foto do avatar. Prefixo que termina no HOST (sem
 * `/` de path) casaria por `startsWith` com `https://host.evil.com/…` e
 * `https://host@evil.com/…` — força o `/` que fecha o host. Prefixo com path já é
 * seguro (o host termina no `/`). Exportado puro p/ teste.
 */
export function normalizeAvatarPhotoPrefixes(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((prefix) => prefix.trim())
    .filter(Boolean)
    .map((prefix) => {
      const afterScheme = prefix.replace(/^https?:\/\//i, '')
      return afterScheme.includes('/') ? prefix : `${prefix}/`
    })
}

const EnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(3004),
    // Endereço de bind. `::` (default) é dual-stack (IPv4 + IPv6) — obrigatório
    // para o private networking do Railway (`members.railway.internal` resolve
    // IPv6; um bind `0.0.0.0` fica inalcançável). Espelha o payments.
    HOST: z.string().min(1).default('::'),
    PLAN_REMINDER_TEST_EMAIL: z.email().optional(),
    COURSE_PUBLICATION_ENVIRONMENT: z.enum(['local', 'staging', 'production']).optional(),
    COURSE_PUBLICATION_ADMIN_URL: z.string().url().optional(),
    COURSE_PUBLICATION_MEDIA_TOKEN: z.string().min(32).optional(),
    COURSE_PUBLICATION_PRODUCTION_ADMIN_URL: z.url().optional(),
    COURSE_PUBLICATION_STAGING_ADMIN_URL: z.url().optional(),
    COURSE_PUBLICATION_PEER_TOKEN: z.string().min(32).optional(),
    COURSE_PUBLICATION_SOURCE_TOKEN: z.string().min(32).optional(),
    // Conteúdo de aula (blocos) pode ser maior que um login — 64 KB.
    MAX_REQUEST_BODY_BYTES: z.coerce
      .number()
      .int()
      .positive()
      .default(64 * 1024),
    // Rotas do Estúdio (entrega do aluno + autoria do bloco) carregam o projeto
    // INTEIRO — bem maior que os JSONs do aluno. Teto próprio (default 2 MB = teto
    // global da borda/gateway); o serviço ainda reforça `MAX_STUDIO_PROJECT_CHARS`
    // (1.5 M) na camada de aplicação. Sem isto, o teto de 64 KB rejeitava (413)
    // toda entrega de Estúdio não trivial ANTES do handler (era 100% quebrado em
    // prod, onde a env não é setada — ver server.ts `bodyLimitForPath`).
    MAX_STUDIO_BODY_BYTES: z.coerce
      .number()
      .int()
      .positive()
      .default(2 * 1024 * 1024),
    // Trusted deployment configuration. Never populated from an authoring/project request.
    // Missing preserves JS v2; v3 publication requires a verified approved catalog.
    STUDIO_AUTHORING_POLICY_JSON: z.string().min(1).max(2_000_000).optional(),
    STUDIO_AUTHORING_POLICY_SHA256: z
      .string()
      .regex(/^[a-f0-9]{64}$/)
      .optional(),
    STUDIO_RUNTIME_HOSTS_JSON: z.string().min(1).max(200_000).optional(),
    /**
     * Molda Cenários: para quem a oficina de cenários 3D está aberta neste ambiente.
     * `desligado` (padrão) fecha para todos; `equipe` abre só para a equipe; `lista` soma as
     * contas de CENARIOS_LISTA; `aberto` abre para todas as contas.
     */
    CENARIOS_MODO: z.enum(['desligado', 'equipe', 'lista', 'aberto']).default('desligado'),
    /** Ids de conta liberados no modo `lista`, separados por vírgula. */
    CENARIOS_LISTA: z.string().max(20_000).optional(),
    /**
     * As regiões dos cenários 3D (22/11/2026). Desligado (padrão): nenhum lote cria, muda ou
     * apaga regiões (403 `CENARIO_REGIOES_DESLIGADAS`) e a oficina não mostra a ferramenta. Só
     * liga depois de os leitores (Estúdio, motor dos cenários e imagem do studio-runtime)
     * aceitarem o campo `regioes`. Nome novo: criar no Railway antes do `.railway/variables.ts`.
     */
    CENARIOS_REGIOES: optionalBool(false),
    /** A cota de cada conta nos cenários, em MB (padrão 2048). Vale também para os espaços que
     * já existem. Opcional: só entra no Railway quando a cota mudar. */
    CENARIOS_COTA_DA_CONTA_MB: z.coerce.number().int().min(100).max(1_000_000).optional(),
    ARQUIPELAGO_COINS_TOKEN: z.string().min(32).optional(),
    /** Leituras do serviço do jogo (jornada, blocos): token próprio, separado do das moedas. */
    ARQUIPELAGO_MEMBERS_TOKEN: z.string().min(32).optional(),
    // Dedicated authenticated Python service. Never fall back to the JS/Pro service.
    STUDIO_PYTHON_RUNTIME_URL: z.string().url().optional(),
    STUDIO_PYTHON_RUNTIME_TOKEN: z.string().min(16).optional(),
    STUDIO_GALLERY_STORAGE_BASE_URL: z.string().url().max(2048).optional(),
    STUDIO_LESSON_MODEL_STORAGE_BASE_URL: z.string().url().max(2048).optional(),

    DATABASE_URL: z.string().min(1, 'DATABASE_URL é obrigatória'),
    DATABASE_POOL_MAX: z.coerce.number().int().positive().default(10),
    // TLS na conexão com o Postgres. Default `false` (rede privada do Railway —
    // postura aceita); ligue (`DATABASE_SSL=true`) se o banco passar a exigir TLS
    // (ex.: Postgres externo/público) sem precisar mexer no código.
    DATABASE_SSL: optionalBool(false),

    // Sentry (monitoramento de erros). Ausente = desligado (dev/local).
    SENTRY_DSN: z.string().url().optional(),

    // Catálogo (S2S direto na rede interna). A rota de entitlements expõe o
    // manifesto de entrega e exige o `x-internal-token` do catalog (06/2026).
    CATALOG_BASE_URL: z.string().url().default('http://localhost:3003'),
    // Timeout por chamada ao catálogo (resolve da oferta no grant). Sem ele, um
    // catálogo travado penduraria o handler do webhook (conexões acumulando).
    CATALOG_REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),
    // Token interno enviado na chamada S2S de entitlements (= INTERNAL_API_TOKEN do
    // catalog e CATALOG_INTERNAL_TOKEN do gateway). Opcional em dev/local (catálogo
    // sem token); OBRIGATÓRIO em produção (ver refine abaixo) — sem ele o grant
    // levaria 401 do catálogo em runtime.
    CATALOG_INTERNAL_TOKEN: z
      .string()
      .min(16, 'CATALOG_INTERNAL_TOKEN deve ter ao menos 16 caracteres')
      .optional(),

    // Verificação dos webhooks de entrada. O gateway re-assina (resign) a chamada do
    // funil como consumer `gateway` usando ESTE segredo (= GATEWAY_HMAC_SECRET do gateway).
    GATEWAY_HMAC_SECRET: z.string().min(16, 'GATEWAY_HMAC_SECRET deve ter ao menos 16 caracteres'),
    HMAC_TOLERANCE_SECONDS: z.coerce.number().int().positive().default(300),

    // Notificação ao HUB (comunidade) quando o acesso muda (grant) → o hub invalida o
    // micro-cache de acesso na hora, sem esperar o TTL. Chamada S2S DIRETA na rede interna,
    // assinada com o `GATEWAY_HMAC_SECRET` acima (o hub verifica com ele). OPCIONAL
    // (ausente = não notifica; o TTL do hub, ~30s, cobre como rede de segurança).
    HUB_BASE_URL: z.string().url().optional(),
    HUB_INTERNAL_TOKEN: z.string().min(16).optional(),
    HUB_REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(4_000),

    // Defesa em profundidade da API do ALUNO: o gateway injeta `x-internal-token` com
    // ESTE valor (header-inject) e o members o exige nas rotas do aluno — garante que a
    // chamada veio do gateway (o `x-auth-user-id` confiável só vale se passou por ele).
    // Opcional em dev/local (sem gateway); OBRIGATÓRIO em produção (ver refine abaixo).
    INTERNAL_API_TOKEN: z
      .string()
      .min(16, 'INTERNAL_API_TOKEN deve ter ao menos 16 caracteres')
      .optional(),
    // Dedicated Auth→Members admission credential; missing always denies this private route.
    MEMBERS_PROFILE_ADMISSION_TOKEN: z.string().min(16).optional(),
    // P1-03: produtores de fonte e donos de conteúdo (S2S, sem Gateway). Ausente = rotas recusam.
    MEMBERS_ACCESS_RIGHTS_TOKEN: z.string().min(32).optional(),
    // Etapa 5.1 do Multiplayer: só a pergunta "quem pode hospedar" (S2S, sem Gateway). Ausente =
    // a rota recusa e o Multiplayer não abre sala pela regra do editor.
    MEMBERS_MULTIPLAYER_HOSTING_TOKEN: z.string().min(32).optional(),
    // Exclusiva Gateway→Members, só entrega/seleção de compras; ausência sempre recusa essas rotas.
    MEMBERS_COMMERCE_DELIVERY_TOKEN: z
      .string()
      .min(32)
      .regex(/^[!-~]+$/)
      .optional(),
    // P1-03: fração das observações de sombra gravadas (a métrica de log conta todas).
    ACCESS_SHADOW_SAMPLE_RATE: z.coerce.number().min(0).max(1).default(0.1),

    // Carência (dias) somada ao fim do ciclo da assinatura ao calcular `expiresAt`.
    SUBSCRIPTION_GRACE_DAYS: z.coerce.number().int().nonnegative().default(3),

    // Quota de IA por CONTA (interações/dia e /mês — Pensa, descrição do Mural e
    // recursos futuros). Calibrada p/ o cliente não sentir o teto com o custo em
    // centavos (gpt-4o-mini); ajustável por env sem retrabalho. Equipe é isenta
    // (grava mas nunca recusa).
    AI_LIMIT_DAILY: z.coerce.number().int().positive().default(50),
    AI_LIMIT_MONTHLY: z.coerce.number().int().positive().default(500),
    // Independent AES-256 keys ({version: 64 hex chars}); retain old versions during rotation.
    STUDIO_AI_VAULT_KEYS: z.string().optional(),
    // O executor dos objetivos que RODAM o jogo (`POST /v1/check` do studio-runtime). Os mesmos
    // nomes do Kids e do Admin: o token é o INTERNAL_TOKEN do Worker. Sem os dois, as partes com
    // esses objetivos respondem "não consegui testar agora".
    STUDIO_PRO_RUNTIME_URL: z.string().url().optional(),
    STUDIO_PRO_RUNTIME_TOKEN: z.string().min(16).optional(),
    STUDIO_BUILDER_EXECUTOR_URL: z.string().url().optional(),
    ADULT_STUDIO_BUILDER_EXECUTOR_URL: z.string().url().optional(),
    STUDIO_BUILDER_EXECUTOR_SECRET: z.string().min(32).optional(),
    STUDIO_AI_VAULT_ACTIVE_ID: z.string().optional(),
    STUDIO_AI_CALLBACK_ORIGINS: z.string().optional(),
    // Technical ceilings for Studio inference; subscription interaction quotas remain separate.
    STUDIO_AI_DAILY_MICRO_USD: z.coerce.number().int().min(1).max(1_000_000_000).default(1_000_000),
    STUDIO_AI_MONTHLY_MICRO_USD: z.coerce
      .number()
      .int()
      .min(1)
      .max(1_000_000_000)
      .default(10_000_000),
    STUDIO_AI_MAX_CONCURRENT: z.coerce.number().int().min(1).max(4).default(2),
    STUDIO_AI_EXTERNAL_DAILY_RUNS: z.coerce.number().int().min(1).max(2000).default(200),
    STUDIO_AI_MAX_PROMPT_PRICE: z.coerce.number().positive().max(100).default(1),
    STUDIO_AI_MAX_COMPLETION_PRICE: z.coerce.number().positive().max(500).default(4),

    // Retenção do dedupe de webhooks (`processed_webhooks`): linhas mais antigas
    // que isto são apagadas pelo ciclo periódico de limpeza (fora do hot path;
    // advisory lock garante 1 réplica por ciclo). Reprocessar entrega antiga é
    // inócuo (grant/revoke idempotentes) — a tabela só não pode crescer sem fim.
    PROCESSED_WEBHOOKS_RETENTION_DAYS: z.coerce.number().int().positive().default(30),
    RETENTION_CLEANUP_INTERVAL_MS: z.coerce
      .number()
      .int()
      .positive()
      .default(6 * 60 * 60 * 1000),
    /** Teto por ciclo da varredura de matrículas vencidas (roda junto da retenção). */
    EXPIRE_LAPSED_BATCH_SIZE: z.coerce.number().int().positive().default(500),

    // RBAC das rotas admin (`/members/admin/*`). O gateway aplica o RBAC real (JWT +
    // role); o serviço confere os headers X-Auth-User-* (defesa em profundidade).
    // Em dev, fora do gateway, pode-se desligar a checagem.
    REQUIRE_ADMIN: optionalBool(true),

    // Teto de perfis (kids, estilo Netflix) p/ contas com matrícula ativa mas SEM
    // `maxProfiles` no snapshot (compradores legados, anteriores ao campo). O teto
    // real vem do produto (catalog → snapshot); este é só o piso de compat/rollout.
    DEFAULT_KIDS_MAX_PROFILES: z.coerce.number().int().positive().default(1),

    // ── Report SEMANAL dos pais (Fase 5, 07/2026) ─────────────────────────────
    // O job só liga com o QUARTETO configurado (AUTH_BASE_URL + AUTH_INTERNAL_TOKEN
    // + GATEWAY_URL + MEMBERS_HMAC_SECRET) — sem eles é no-op silencioso (dev).
    // AUTH (S2S direto): e-mail/nome do responsável + nomes das crianças.
    AUTH_BASE_URL: z.string().url().optional(),
    /**
     * Multiplayer (5.5c): o aviso imediato (URL privada do serviço e o token próprio do aviso).
     * Sem os dois, o Members não avisa e as salas seguem só com a reconferência periódica.
     */
    MULTIPLAYER_REVOCATION_URL: z.string().url().optional(),
    MULTIPLAYER_REVOCATION_TOKEN: z.string().trim().min(32).optional(),
    // Explicit operational rehearsal gate; credentials alone never enable a classroom.
    LIVE_MEDIA_READY: z
      .preprocess((value) => value === true || value === 'true' || value === '1', z.boolean())
      .default(false),
    LIVE_SFU_APP_ID: z.string().optional(),
    LIVE_SFU_APP_SECRET: z.string().optional(),
    LIVE_TURN_KEY_ID: z.string().optional(),
    LIVE_TURN_API_TOKEN: z.string().optional(),
    LIVE_SUPERVISOR_URL: z.string().url().optional(),
    LIVE_SUPERVISOR_TOKEN: z.string().min(32).optional(),
    LIVE_RECORDER_URL: z.string().url().optional(),
    LIVE_RECORDER_TOKEN: z.string().min(32).optional(),
    // O bucket REAL onde o gravador grava o MP4 (o `R2_BUCKET` do live-recorder): o Admin assina
    // a URL temporária da gravação revisada para mandá-la ao Vimeo. Vazio = ausente.
    LIVE_RECORDING_BUCKET: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.string().min(1).max(63).optional(),
    ),
    // O mesmo token do Admin: apaga do Vimeo a gravação publicada quando o prazo da política
    // termina. Vazio = ausente (os arquivos do armazenamento saem e o Vimeo fica pendente).
    VIMEO_ACCESS_TOKEN: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.string().min(16).optional(),
    ),
    AUTH_INTERNAL_TOKEN: z
      .string()
      .min(16, 'AUTH_INTERNAL_TOKEN deve ter ao menos 16 caracteres')
      .optional(),
    AUTH_REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(8_000),
    // Envio do e-mail VIA GATEWAY (consumer HMAC `members` — o x-consumer-id
    // confiável só o gateway injeta; NUNCA falar com o messaging direto).
    GATEWAY_URL: z.string().url().optional(),
    MEMBERS_HMAC_SECRET: z
      .string()
      .min(16, 'MEMBERS_HMAC_SECRET deve ter ao menos 16 caracteres')
      .optional(),
    // Gatilho: dia da semana (0=domingo … 6=sábado; default 5 = sexta) + hora SP.
    PARENT_REPORT_DOW: z.coerce.number().int().min(0).max(6).default(5),
    PARENT_REPORT_HOUR: z.coerce.number().int().min(0).max(23).default(17),
    // Ciclo do job (horário) + teto de contas por ciclo.
    PARENT_REPORT_INTERVAL_MS: z.coerce
      .number()
      .int()
      .positive()
      .default(60 * 60 * 1000),
    PARENT_REPORT_BATCH_LIMIT: z.coerce.number().int().positive().default(200),
    // Trilhas por faixa (T4): a varredura que relê os retratos da faixa de antes de hoje.
    LEARNER_BAND_SWEEP_INTERVAL_MS: z.coerce
      .number()
      .int()
      .positive()
      .default(30 * 60 * 1000),
    LEARNER_BAND_SWEEP_LIMIT: z.coerce.number().int().positive().max(5000).default(1000),
    // URL pública do app kids (CTA "Ver na plataforma" do e-mail → /perfis).
    KIDS_COMMUNITY_URL: z.string().url().optional(),
    // URL pública do app adulto (21/10/2026): links dos avisos do Desafio adulto. Ausente, os
    // avisos adultos que levam ao app esperam (os que levam ao funil saem).
    COMMUNITY_URL: z.string().url().optional(),
    // Projeto de casa na oficina (proposta Família, item 10): o Members lê a criação do Estúdio no
    // bucket UGC e guarda a cópia no privado. A mesma credencial do app Família. Sem as cinco, a
    // família não traz projeto de casa (a oficina segue com a semente do bloco).
    R2_ACCOUNT_ID: z.string().min(1).optional(),
    R2_ACCESS_KEY_ID: z.string().min(1).optional(),
    R2_SECRET_ACCESS_KEY: z.string().min(1).optional(),
    R2_UGC_BUCKET: z.string().min(1).optional(),
    R2_PRIVATE_BUCKET: z.string().min(1).optional(),
    // ── Lembrete de RENOVAÇÃO (anual à vista) ───────────────────────────────
    // Janela (dias antes do vencimento) + ciclo do job + teto por ciclo.
    RENEWAL_REMINDER_DAYS_BEFORE: z.coerce.number().int().min(1).max(60).default(7),
    RENEWAL_REMINDER_INTERVAL_MS: z.coerce
      .number()
      .int()
      .positive()
      .default(6 * 60 * 60 * 1000),
    RENEWAL_REMINDER_BATCH_LIMIT: z.coerce.number().int().positive().default(200),
    // URL pública do FUNIL (base do link /renovar?oferta=<slug> do e-mail).
    FUNNEL_URL: z.string().url().optional(),
    // Token S2S do funil para publicar marcos do Desafio sem PII. Se ausente,
    // e-mails seguem funcionando e apenas a telemetria cross-service fica desligada.
    FUNNEL_INTERNAL_TOKEN: z
      .string()
      .min(16, 'FUNNEL_INTERNAL_TOKEN deve ter ao menos 16 caracteres')
      .optional(),

    // ── Foto do avatar (snapshot 3D) ─────────────────────────────────────────
    // Allowlist de PREFIXOS aceitos no `PUT /members/avatar/photo` (csv). A URL
    // vira <img> renderizada p/ OUTRAS crianças (liga/Clube/perfil público) —
    // aceitar URL externa arbitrária seria pixel-rastreador + conteúdo não
    // moderado (full review 24/07). O fluxo legítimo (BFF → R2 público) sempre
    // manda o prefixo do bucket. Vazio em dev = aceita qualquer http(s);
    // OBRIGATÓRIO em produção (refine abaixo).
    AVATAR_PHOTO_URL_PREFIXES: z
      .string()
      .optional()
      .transform((value) => normalizeAvatarPhotoPrefixes(value)),
  })
  .refine(
    (env) => {
      const values = [
        env.COURSE_PUBLICATION_PRODUCTION_ADMIN_URL,
        env.COURSE_PUBLICATION_STAGING_ADMIN_URL,
        env.COURSE_PUBLICATION_PEER_TOKEN,
        env.COURSE_PUBLICATION_SOURCE_TOKEN,
      ]
      if (values.every((value) => !value)) return true
      if (
        env.NODE_ENV === 'production' &&
        [
          env.COURSE_PUBLICATION_PRODUCTION_ADMIN_URL,
          env.COURSE_PUBLICATION_STAGING_ADMIN_URL,
        ].some((value) => value && new URL(value).protocol !== 'https:')
      )
        return false
      if (
        !env.COURSE_PUBLICATION_ADMIN_URL ||
        !env.COURSE_PUBLICATION_MEDIA_TOKEN ||
        !env.COURSE_PUBLICATION_PEER_TOKEN ||
        !env.COURSE_PUBLICATION_SOURCE_TOKEN ||
        env.COURSE_PUBLICATION_SOURCE_TOKEN === env.COURSE_PUBLICATION_PEER_TOKEN ||
        env.COURSE_PUBLICATION_MEDIA_TOKEN === env.COURSE_PUBLICATION_PEER_TOKEN ||
        env.COURSE_PUBLICATION_MEDIA_TOKEN === env.COURSE_PUBLICATION_SOURCE_TOKEN
      )
        return false
      return env.COURSE_PUBLICATION_ENVIRONMENT === 'staging'
        ? Boolean(
            env.COURSE_PUBLICATION_PRODUCTION_ADMIN_URL &&
              !env.COURSE_PUBLICATION_STAGING_ADMIN_URL,
          )
        : env.COURSE_PUBLICATION_ENVIRONMENT === 'production' &&
            Boolean(
              env.COURSE_PUBLICATION_STAGING_ADMIN_URL &&
                !env.COURSE_PUBLICATION_PRODUCTION_ADMIN_URL,
            )
    },
    {
      message:
        'Configure a porta entre staging e produção com URLs e tokens próprios para cada direção.',
      path: ['COURSE_PUBLICATION_PEER_TOKEN'],
    },
  )
  .refine(
    (env) => {
      const count = [
        env.COURSE_PUBLICATION_ENVIRONMENT,
        env.COURSE_PUBLICATION_ADMIN_URL,
        env.COURSE_PUBLICATION_MEDIA_TOKEN,
      ].filter(Boolean).length
      return count === 0 || count === 3
    },
    {
      message:
        'Configure ambiente, URL do Admin e token de mídia juntos para a publicação de cursos.',
      path: ['COURSE_PUBLICATION_ADMIN_URL'],
    },
  )
  .refine(
    (env) =>
      env.STUDIO_AUTHORING_POLICY_JSON === undefined ||
      env.STUDIO_AUTHORING_POLICY_SHA256 === undefined,
    {
      message: 'Configure apenas uma origem do catálogo do Estúdio: JSON ou SHA256.',
      path: ['STUDIO_AUTHORING_POLICY_SHA256'],
    },
  )
  .refine(
    (env) => {
      if (!env.STUDIO_GALLERY_STORAGE_BASE_URL) return true
      try {
        galleryStudioStorageBaseURL(
          env.STUDIO_GALLERY_STORAGE_BASE_URL,
          env.NODE_ENV !== 'production',
        )
        return true
      } catch {
        return false
      }
    },
    {
      message: 'A base das cópias da galeria deve usar HTTPS, sem credenciais, query ou fragmento.',
      path: ['STUDIO_GALLERY_STORAGE_BASE_URL'],
    },
  )
  .refine(
    (env) => {
      if (!env.STUDIO_LESSON_MODEL_STORAGE_BASE_URL) return true
      try {
        galleryStudioStorageBaseURL(
          env.STUDIO_LESSON_MODEL_STORAGE_BASE_URL,
          env.NODE_ENV !== 'production',
        )
        return true
      } catch {
        return false
      }
    },
    {
      message: 'A base dos modelos didáticos deve usar HTTPS, sem credenciais, query ou fragmento.',
      path: ['STUDIO_LESSON_MODEL_STORAGE_BASE_URL'],
    },
  )
  .refine(
    (env) => Boolean(env.STUDIO_PYTHON_RUNTIME_URL) === Boolean(env.STUDIO_PYTHON_RUNTIME_TOKEN),
    {
      message: 'Configure URL e token do serviço Python juntos.',
      path: ['STUDIO_PYTHON_RUNTIME_URL'],
    },
  )
  .refine(
    (env) => {
      if (!env.STUDIO_PYTHON_RUNTIME_URL) return true
      const url = new URL(env.STUDIO_PYTHON_RUNTIME_URL)
      return (
        !url.username &&
        !url.password &&
        !url.hash &&
        !url.search &&
        (url.protocol === 'https:' ||
          (url.protocol === 'http:' &&
            env.NODE_ENV !== 'production' &&
            ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)))
      )
    },
    {
      message: 'O serviço Python deve usar HTTPS (HTTP somente em localhost de desenvolvimento).',
      path: ['STUDIO_PYTHON_RUNTIME_URL'],
    },
  )
  .refine(
    (env) =>
      Boolean(env.STUDIO_BUILDER_EXECUTOR_URL || env.ADULT_STUDIO_BUILDER_EXECUTOR_URL) ===
      Boolean(env.STUDIO_BUILDER_EXECUTOR_SECRET),
    {
      message: 'Configure URL e segredo do executor Studio juntos.',
      path: ['STUDIO_BUILDER_EXECUTOR_URL'],
    },
  )
  .refine(
    (env) => {
      return [env.STUDIO_BUILDER_EXECUTOR_URL, env.ADULT_STUDIO_BUILDER_EXECUTOR_URL].every(
        (value) => {
          if (!value) return true
          const url = new URL(value)
          return (
            !url.username &&
            !url.password &&
            !url.hash &&
            !url.search &&
            (url.protocol === 'https:' ||
              (url.protocol === 'http:' &&
                env.NODE_ENV !== 'production' &&
                ['localhost', '127.0.0.1'].includes(url.hostname)))
          )
        },
      )
    },
    {
      message: 'O executor Studio deve usar HTTPS (HTTP somente em localhost de desenvolvimento).',
      path: ['STUDIO_BUILDER_EXECUTOR_URL'],
    },
  )
  .refine((env) => env.NODE_ENV !== 'production' || Boolean(env.INTERNAL_API_TOKEN), {
    message:
      'INTERNAL_API_TOKEN é obrigatório em produção (defesa em profundidade da API do aluno)',
    path: ['INTERNAL_API_TOKEN'],
  })
  .refine(
    (env) =>
      !env.MEMBERS_COMMERCE_DELIVERY_TOKEN ||
      ![
        env.INTERNAL_API_TOKEN,
        env.MEMBERS_PROFILE_ADMISSION_TOKEN,
        env.MEMBERS_ACCESS_RIGHTS_TOKEN,
      ].includes(env.MEMBERS_COMMERCE_DELIVERY_TOKEN),
    {
      message: 'A credencial de entrega comercial deve ser exclusiva.',
      path: ['MEMBERS_COMMERCE_DELIVERY_TOKEN'],
    },
  )
  .refine(
    (env) =>
      !env.MEMBERS_MULTIPLAYER_HOSTING_TOKEN ||
      ![
        env.INTERNAL_API_TOKEN,
        env.MEMBERS_PROFILE_ADMISSION_TOKEN,
        env.MEMBERS_ACCESS_RIGHTS_TOKEN,
        env.MEMBERS_COMMERCE_DELIVERY_TOKEN,
      ].includes(env.MEMBERS_MULTIPLAYER_HOSTING_TOKEN),
    {
      message: 'A credencial do Multiplayer deve ser exclusiva.',
      path: ['MEMBERS_MULTIPLAYER_HOSTING_TOKEN'],
    },
  )
  .refine((env) => env.NODE_ENV !== 'production' || Boolean(env.MEMBERS_PROFILE_ADMISSION_TOKEN), {
    message: 'MEMBERS_PROFILE_ADMISSION_TOKEN é obrigatório em produção para a admissão Kids',
    path: ['MEMBERS_PROFILE_ADMISSION_TOKEN'],
  })
  .refine((env) => env.NODE_ENV !== 'production' || Boolean(env.CATALOG_INTERNAL_TOKEN), {
    message:
      'CATALOG_INTERNAL_TOKEN é obrigatório em produção (o catálogo exige o token na rota S2S de entitlements)',
    path: ['CATALOG_INTERNAL_TOKEN'],
  })
  .refine((env) => env.NODE_ENV !== 'production' || env.AVATAR_PHOTO_URL_PREFIXES.length > 0, {
    message:
      'AVATAR_PHOTO_URL_PREFIXES é obrigatório em produção (allowlist da foto do avatar — sem ela qualquer URL externa viraria a cara da criança p/ os colegas)',
    path: ['AVATAR_PHOTO_URL_PREFIXES'],
  })
  // `CATALOG_BASE_URL` tem default `localhost:3003` (conveniência de dev). Esquecer
  // a env em produção bootava VERDE e quebrava TODO grant em runtime (502
  // OFFER_UNRESOLVED — comprador sem acesso em silêncio). Falha no boot em prod se
  // o host ainda apontar para localhost (vira o host interno: catalog.railway.internal).
  .refine(
    (env) => {
      if (env.NODE_ENV !== 'production') return true
      const host = new URL(env.CATALOG_BASE_URL).hostname
      return host !== 'localhost' && host !== '127.0.0.1' && host !== '::1'
    },
    {
      message:
        'CATALOG_BASE_URL não pode apontar para localhost em produção (defina o host interno, ex.: http://catalog.railway.internal:3003)',
      path: ['CATALOG_BASE_URL'],
    },
  )
  // Mesma régua p/ o HUB_BASE_URL (quando configurado): em produção precisa do host
  // interno, não localhost. Ausente é OK (notificação é best-effort; o TTL do hub cobre).
  .refine(
    (env) => {
      if (env.NODE_ENV !== 'production' || !env.HUB_BASE_URL) return true
      const host = new URL(env.HUB_BASE_URL).hostname
      return host !== 'localhost' && host !== '127.0.0.1' && host !== '::1'
    },
    {
      message:
        'HUB_BASE_URL não pode apontar para localhost em produção (defina o host interno, ex.: http://hub.railway.internal:3010)',
      path: ['HUB_BASE_URL'],
    },
  )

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
  return parsed.data
}
