import { preserve } from 'railway/iac'
import { gatedStagingVariables, type StagingGateEnv } from './staging-gates.mjs'

// Apenas nomes. Valores e referências permanecem no Railway de cada ambiente. As variáveis que só
// existem com um serviço do staging com portão (a `ESCOLA_URL` do institutions, com o `escola`)
// moram em `staging-gates.mjs` e entram aqui só com o portão aberto.
const common: Record<string, string[]> = {
  hub: [
    'ADULT_BFF_BASE_URL',
    'DATABASE_POOL_MAX',
    'DATABASE_URL',
    'GATEWAY_HMAC_SECRET',
    'HOST',
    'INTERNAL_API_TOKEN',
    'KIDS_BFF_BASE_URL',
    'MEMBERS_BASE_URL',
    'MEMBERS_INTERNAL_TOKEN',
    'NODE_ENV',
    'PORT',
  ],
  catalog: [
    'FAMILY_CHECKOUT_TERMS_VERSION',
    'FAMILY_COMMERCE_ENABLED',
    'FAMILY_QUOTE_TTL_SECONDS',
    'DATABASE_POOL_MAX',
    'DATABASE_URL',
    'INTERNAL_API_TOKEN',
    'NODE_ENV',
    'PORT',
    'REFERRALS_BASE_URL',
    'REFERRALS_INTERNAL_TOKEN',
  ],
  referrals: [
    'APP_ENV',
    'BONUS_AMOUNT_CENTS',
    'BONUS_ANNUAL_AMOUNT_CENTS',
    'BONUS_MATURE_HOURS',
    // Origem por aquisição (25/11/2026): criar no painel antes do deploy da 0013.
    'BONUS_WINDOW_DAYS',
    'CATALOG_BASE_URL',
    'CATALOG_INTERNAL_TOKEN',
    'COMMUNITY_URL',
    'CONVERSION_OFFER_SLUGS',
    'DATABASE_URL',
    'FUNNEL_PUBLIC_URL',
    'GATEWAY_URL',
    'HOST',
    'INTERNAL_API_TOKEN',
    'KIDS_COMMUNITY_URL',
    'METRICS_TOKEN',
    'NODE_ENV',
    'ORIGIN_LEGACY_BEFORE',
    'PAYMENTS_BASE_URL',
    'PAYMENTS_INTERNAL_TOKEN',
    'PAYMENTS_WEBHOOK_HMAC_SECRET',
    'PORT',
    'REFERRALS_HMAC_SECRET',
    'SENTRY_DSN',
  ],
  payments: [
    'ASYNC_CHARGE_CREATION',
    'DATABASE_POOL_MAX',
    'DATABASE_URL',
    'EFI_ACCOUNT_IDENTIFIER',
    'EFI_BOLETO_NOTIFICATION_URL',
    'EFI_CERTIFICATE_BASE64',
    'EFI_CLIENT_ID',
    'EFI_CLIENT_SECRET',
    'EFI_PIX_KEY',
    'EFI_SANDBOX',
    'EFI_WEBHOOK_SECRET',
    'GATEWAY_URL',
    'INTERNAL_API_TOKEN',
    'METRICS_TOKEN',
    'NODE_ENV',
    'PAYMENTS_HMAC_SECRET',
    'RECOVERY_ADULT_BILLING_URL',
    'RECOVERY_KIDS_BILLING_URL',
    'TRUST_PROXY',
  ],
  'arquipelago-api': [
    'APP_ENV',
    'ARQUIPELAGO_COINS_TOKEN',
    'ARQUIPELAGO_DESAFIOS',
    'ARQUIPELAGO_MEMBERS_TOKEN',
    'ARQUIPELAGO_MODO',
    'ARQUIPELAGO_PUBLICOS',
    'DATABASE_URL',
    'DATABASE_POOL_MAX',
    'INTERNAL_API_TOKEN',
    'MEMBERS_URL',
    'NODE_ENV',
    'PORT',
  ],
  'api-gateway': [
    'ARQUIPELAGO_URL',
    'ARQUIPELAGO_INTERNAL_TOKEN',
    'AUTH_ALLOWED_CIDRS',
    'AUTH_HMAC_SECRET',
    'AUTH_INTERNAL_TOKEN',
    'AUTH_URL',
    'CATALOG_INTERNAL_TOKEN',
    'CATALOG_URL',
    'FISCAL_ALLOWED_CIDRS',
    'FISCAL_HMAC_SECRET',
    'FISCAL_INTERNAL_TOKEN',
    'FISCAL_URL',
    'FUNNEL_ALLOWED_CIDRS',
    'FUNNEL_HMAC_SECRET',
    'FUNNEL_INTERNAL_TOKEN',
    'FUNNEL_URL',
    'GATEWAY_CONSUMER_ID',
    'GATEWAY_HMAC_SECRET',
    'HELPDESK_ALLOWED_CIDRS',
    'HELPDESK_HMAC_SECRET',
    'HELPDESK_INTERNAL_TOKEN',
    'HELPDESK_URL',
    'HUB_INTERNAL_TOKEN',
    'HUB_URL',
    'JWT_AUDIENCE',
    'JWT_ISSUER',
    'JWT_JWKS_URL',
    'LOG_LEVEL',
    'MARKETING_HMAC_SECRET',
    'MARKETING_INTERNAL_TOKEN',
    'MARKETING_URL',
    'MEMBERS_HMAC_SECRET',
    'MEMBERS_INTERNAL_TOKEN',
    'MEMBERS_URL',
    'MEMBER_SHELL_HMAC_SECRET',
    'MESSAGING_INTERNAL_TOKEN',
    'MESSAGING_URL',
    'METRICS_TOKEN',
    'NODE_ENV',
    'PAYMENTS_ALLOWED_CIDRS',
    'PAYMENTS_HMAC_SECRET',
    'PAYMENTS_INTERNAL_TOKEN',
    'PAYMENTS_URL',
    'PORT',
    'REFERRALS_ALLOWED_CIDRS',
    'REFERRALS_HMAC_SECRET',
    'REFERRALS_INTERNAL_TOKEN',
    'REFERRALS_URL',
    'TRUSTED_PROXY_HOPS',
    'TRUST_PROXY',
  ],
  fiscal: [
    'APP_ENV',
    'CATALOG_BASE_URL',
    'DATABASE_URL',
    'FISCAL_HMAC_SECRET',
    'FISCAL_SELF_URL',
    'GATEWAY_URL',
    'HOST',
    'INTERNAL_API_TOKEN',
    'METRICS_TOKEN',
    'NFSE_AMBIENTE',
    'NFSE_CERT_PASSWORD',
    'NFSE_CERT_PFX_BASE64',
    'NFSE_CTRIB_MUN',
    'NFSE_DPS_SERIE',
    'NFSE_IM',
    'NFSE_PTOTTRIB_SN',
    'NFSE_SERVICE_DESC_PREFIX',
    'NODE_ENV',
    'PAYMENTS_BASE_URL',
    'PAYMENTS_INTERNAL_TOKEN',
    'PAYMENTS_WEBHOOK_HMAC_SECRET',
    'PORT',
  ],
  marketing: [
    'MARKETING_ENGAGEMENT_IDENTITY_KEY',
    'META_ENGAGEMENT_VERIFY_TOKEN',
    'GATEWAY_URL',
    'MARKETING_APP_URL',
    'MARKETING_TOKEN_ENC_KEY',
    'OAUTH_PUBLIC_BASE_URL',
    'DATABASE_URL',
    'HOST',
    'INTERNAL_API_TOKEN',
    'MARKETING_HMAC_SECRET',
    'NODE_ENV',
    'OPENROUTER_API_KEY',
    'OPENROUTER_MARKETING_MODEL',
    'PORT',
    'R2_ACCESS_KEY_ID',
    'R2_ACCOUNT_ID',
    'R2_MARKETING_BUCKET',
    'R2_SECRET_ACCESS_KEY',
  ],
  auth: [
    'STUDIO_PRO_RUNTIME_TOKEN',
    'STUDIO_PRO_RUNTIME_URL',
    'AUTH_HMAC_SECRET',
    'AUTH_INTERNAL_TOKEN',
    'COMMUNITY_URL',
    'DATABASE_POOL_MAX',
    'DATABASE_URL',
    'GATEWAY_URL',
    'INVITE_TOKEN_TTL_MINUTES',
    'JWT_ALG',
    'JWT_KID',
    'JWT_PRIVATE_KEY',
    'KIDS_COMMUNITY_URL',
    'MEMBERS_BASE_URL',
    'MEMBERS_INTERNAL_TOKEN',
    'MEMBERS_PROFILE_ADMISSION_TOKEN',
    'NODE_ENV',
    'PORT',
    'TRUSTED_PROXY_HOPS',
    'TRUST_PROXY',
  ],
  messaging: [
    'ATTACHMENT_FETCH_ALLOWED_HOSTS',
    'DATABASE_POOL_MAX',
    'DATABASE_URL',
    'EVOLUTION_API_KEY',
    'EVOLUTION_URL',
    'MESSAGING_INTERNAL_TOKEN',
    'MESSAGING_WEBHOOK_TOKEN',
    'METRICS_TOKEN',
    'NODE_ENV',
    'PORT',
    'RAILWAY_DOCKERFILE_PATH',
    'SENDGRID_API_KEY',
    'SENDGRID_WEBHOOK_PUBLIC_KEY',
    'SENDGRID_STAGING_RELAY_SECRET',
  ],
  'marketing-app': [
    'ADMIN_APP_URL',
    'GATEWAY_URL',
    'HELPDESK_APP_URL',
    'JWT_AUDIENCE',
    'JWT_ISSUER',
    'JWT_JWKS_URL',
  ],
  helpdesk: [
    'COMMUNITY_URL',
    'DATABASE_URL',
    'GATEWAY_URL',
    'GOOGLE_CLIENT_ID',
    'GOOGLE_CLIENT_SECRET',
    'HELPDESK_APP_URL',
    'HELPDESK_HMAC_SECRET',
    'HELPDESK_MAILBOX_ADDRESS',
    'HELPDESK_TOKEN_ENC_KEY',
    'HOST',
    'INTERNAL_API_TOKEN',
    'KIDS_COMMUNITY_URL',
    'NODE_ENV',
    'OAUTH_PUBLIC_BASE_URL',
    'OPENROUTER_API_KEY',
    'OPENROUTER_HELPDESK_MODEL',
    'PORT',
  ],
  'evolution-api': [
    'AUTHENTICATION_API_KEY',
    'CACHE_LOCAL_ENABLED',
    'CACHE_REDIS_ENABLED',
    'DATABASE_CONNECTION_CLIENT_NAME',
    'DATABASE_CONNECTION_URI',
    'DATABASE_ENABLED',
    'DATABASE_PROVIDER',
    'DATABASE_SAVE_DATA_CHATS',
    'DATABASE_SAVE_DATA_CONTACTS',
    'DATABASE_SAVE_DATA_HISTORIC',
    'DATABASE_SAVE_DATA_INSTANCE',
    'DATABASE_SAVE_DATA_LABELS',
    'DATABASE_SAVE_DATA_NEW_MESSAGE',
    'DATABASE_SAVE_MESSAGE_UPDATE',
    'DEL_INSTANCE',
    'LANGUAGE',
    'SERVER_PORT',
    'SERVER_URL',
  ],
  community: [
    'STUDIO_PYTHON_FRAME_ORIGINS',
    'STUDIO_PYTHON_RUNTIME_URL',
    'STUDIO_PYTHON_RUNTIME_TOKEN',
    'STUDIO_PYTHON_LANGUAGE_URL',
    'STUDIO_PYTHON_LANGUAGE_TOKEN',
    'APP_PUBLIC_URL',
    'CREATION_CLEANUP_CRON_SECRET',
    'GATEWAY_HMAC_SECRET',
    'STUDIO_BUILDER_EXECUTOR_SECRET',
    'STUDIO_PRO_RUNTIME_TOKEN',
    'STUDIO_PRO_RUNTIME_URL',
    'OPENROUTER_API_KEY',
    'OPENROUTER_PENSA_MODEL',
    'OPENROUTER_ZAPPY_MODEL',
    'OPENROUTER_STUDIO_BUILDER_MODEL',
    'ELEVENLABS_API_KEY',
    'ELEVENLABS_VOICE_ID',
    'VOICE_INPUT_ENABLED',
    'FUNNEL_URL',
    'GATEWAY_URL',
    'JWT_AUDIENCE',
    'JWT_ISSUER',
    'JWT_JWKS_URL',
    'MEMBER_SHELL_HMAC_SECRET',
    'NODE_ENV',
    'PORT',
    'R2_ACCESS_KEY_ID',
    'R2_ACCOUNT_ID',
    'R2_BUCKET',
    'R2_PRIVATE_BUCKET',
    'R2_PUBLIC_URL',
    'R2_SECRET_ACCESS_KEY',
    'R2_UGC_BUCKET',
  ],
  funnel: [
    'COMMUNITY_URL',
    'DATABASE_POOL_MAX',
    'DATABASE_URL',
    'FUNNEL_CONSUMER_ID',
    'FUNNEL_HMAC_SECRET',
    'FUNNEL_INTERNAL_TOKEN',
    // Preservar na transição para primary_offer_id: réplicas anteriores e rollback
    // ainda podem precisar desses slugs. O código novo consulta o catálogo.
    'FUNNEL_OFFER_KIDS_COMUNIDADE_DOS_CRIADORES',
    'FUNNEL_OFFER_KIDS_DESAFIO_PRIMEIRO_JOGO',
    'FUNNEL_OFFER_PRO_COMUNIDADE_DOS_CRIADORES',
    'FUNNEL_OFFER_PRO_DESAFIO_PRIMEIRO_JOGO',
    'FUNNEL_OFFER_PRO_NO_COMANDO_DA_IA',
    'FUNNEL_PUBLIC_URL',
    'GATEWAY_URL',
    'HOST',
    'KIDS_COMMUNITY_URL',
    'NODE_ENV',
    'PORT',
    'PUBLIC_EFI_ACCOUNT_IDENTIFIER',
    'PUBLIC_EFI_SANDBOX',
    'TRUST_PROXY',
  ],
  'live-recorder': [
    'LIVE_BROWSER_MODE',
    'LIVE_BROWSER_RAILWAY_TOKEN',
    'LIVE_BROWSER_CHECKPOINT',
    'CF_SFU_APP_ID',
    'CF_SFU_APP_SECRET',
    'CF_TURN_KEY_ID',
    'CF_TURN_API_TOKEN',
    'LIVE_RECORDER_CALLBACK_URL',
    'LIVE_RECORDER_DATA_DIR',
    'LIVE_RECORDER_MAX_JOBS',
    'LIVE_RECORDER_TOKEN',
    'LIVE_SUPERVISOR_TOKEN',
    'LIVE_SUPERVISOR_URL',
    'NODE_ENV',
    'PORT',
    'R2_ACCESS_KEY_ID',
    'R2_BUCKET',
    'R2_ENDPOINT',
    'R2_SECRET_ACCESS_KEY',
  ],
  members: [
    'COURSE_PUBLICATION_ENVIRONMENT',
    // Na staging, só o endereço autorizado recebe o lembrete do Plano.
    'PLAN_REMINDER_TEST_EMAIL',
    'COURSE_PUBLICATION_ADMIN_URL',
    'COURSE_PUBLICATION_MEDIA_TOKEN',
    'COURSE_PUBLICATION_PEER_TOKEN',
    'COURSE_PUBLICATION_SOURCE_TOKEN',
    'ARQUIPELAGO_COINS_TOKEN',
    'ARQUIPELAGO_MEMBERS_TOKEN',
    'STUDIO_AI_VAULT_KEYS',
    'STUDIO_AI_VAULT_ACTIVE_ID',
    'STUDIO_AI_CALLBACK_ORIGINS',
    'STUDIO_AUTHORING_POLICY_JSON',
    'STUDIO_AUTHORING_POLICY_SHA256',
    'STUDIO_RUNTIME_HOSTS_JSON',
    'STUDIO_PYTHON_RUNTIME_URL',
    'STUDIO_PYTHON_RUNTIME_TOKEN',
    // CT03: provisionadas sem deploy nos dois ambientes antes de declarar preserve.
    'STUDIO_GALLERY_STORAGE_BASE_URL',
    'STUDIO_LESSON_MODEL_STORAGE_BASE_URL',
    'ADULT_STUDIO_BUILDER_EXECUTOR_URL',
    'STUDIO_BUILDER_EXECUTOR_URL',
    'STUDIO_BUILDER_EXECUTOR_SECRET',
    // Objetivos que rodam o jogo (18/10/2026): o executor `/v1/check` do studio-runtime. Os
    // mesmos nomes do Admin e do Kids; o token é o INTERNAL_TOKEN do Worker.
    'STUDIO_PRO_RUNTIME_TOKEN',
    'STUDIO_PRO_RUNTIME_URL',
    'LIVE_MEDIA_READY',
    'LIVE_SFU_APP_ID',
    'LIVE_SFU_APP_SECRET',
    'LIVE_TURN_KEY_ID',
    'LIVE_TURN_API_TOKEN',
    'LIVE_SUPERVISOR_URL',
    'LIVE_SUPERVISOR_TOKEN',
    'LIVE_RECORDER_URL',
    'LIVE_RECORDER_TOKEN',
    'LIVE_RECORDING_BUCKET',
    'AUTH_BASE_URL',
    'AUTH_INTERNAL_TOKEN',
    'AVATAR_PHOTO_URL_PREFIXES',
    'CATALOG_BASE_URL',
    'CATALOG_INTERNAL_TOKEN',
    // URL do app adulto (21/10/2026): os links dos avisos do Desafio adulto.
    'COMMUNITY_URL',
    'DATABASE_POOL_MAX',
    'DATABASE_URL',
    'FUNNEL_URL',
    'GATEWAY_HMAC_SECRET',
    'GATEWAY_URL',
    'HUB_BASE_URL',
    'INTERNAL_API_TOKEN',
    'KIDS_COMMUNITY_URL',
    'MEMBERS_HMAC_SECRET',
    'MEMBERS_PROFILE_ADMISSION_TOKEN',
    'NODE_ENV',
    'PORT',
  ],
  'helpdesk-app': [
    'ADMIN_APP_URL',
    'GATEWAY_URL',
    'HOSTNAME',
    'JWT_AUDIENCE',
    'JWT_ISSUER',
    'JWT_JWKS_URL',
    'MARKETING_APP_URL',
    'NODE_ENV',
    'PORT',
  ],
  admin: [
    'FUNNEL_PUBLIC_URL',
    'COURSE_PUBLICATION_ENVIRONMENT',
    'COURSE_PUBLICATION_MEDIA_TOKEN',
    'COURSE_PUBLICATION_MEMBERS_URL',
    'STUDIO_PYTHON_FRAME_ORIGINS',
    'STUDIO_PYTHON_LANGUAGE_URL',
    'STUDIO_PYTHON_LANGUAGE_TOKEN',
    'MEMBER_SHELL_HMAC_SECRET',
    'COMMUNITY_URL',
    'ELEVENLABS_API_KEY',
    'ELEVENLABS_VOICE_ID',
    'GATEWAY_URL',
    'HELPDESK_APP_URL',
    'JWT_AUDIENCE',
    'JWT_ISSUER',
    'JWT_JWKS_URL',
    'KIDS_COMMUNITY_URL',
    'MARKETING_APP_URL',
    'NODE_ENV',
    'R2_ACCESS_KEY_ID',
    'R2_ACCOUNT_ID',
    'R2_BUCKET',
    'R2_PRIVATE_BUCKET',
    'R2_PUBLIC_URL',
    'R2_SECRET_ACCESS_KEY',
    'R2_UGC_BUCKET',
    'STUDIO_PRO_RUNTIME_TOKEN',
    'STUDIO_PRO_RUNTIME_URL',
    'VIMEO_ACCESS_TOKEN',
    'LIVE_RECORDING_BUCKET',
    'VIMEO_FOLDER_ID',
    'VIMEO_WHITELIST_DOMAINS',
  ],
  'community-kids': [
    'STUDIO_AI_RECONCILE_CRON_SECRET',
    'FUNNEL_URL',
    'STUDIO_PYTHON_FRAME_ORIGINS',
    'STUDIO_PYTHON_RUNTIME_URL',
    'STUDIO_PYTHON_RUNTIME_TOKEN',
    'STUDIO_PYTHON_LANGUAGE_URL',
    'STUDIO_PYTHON_LANGUAGE_TOKEN',
    'STUDIO_BUILDER_EXECUTOR_SECRET',
    'APP_PUBLIC_URL',
    'CREATION_CLEANUP_CRON_SECRET',
    // Voz do Zappy no Pensa v2 e no tutor (14/10/2026): a chave e a voz da ElevenLabs.
    'ELEVENLABS_API_KEY',
    'ELEVENLABS_VOICE_ID',
    'GATEWAY_HMAC_SECRET',
    'GATEWAY_URL',
    'JWT_AUDIENCE',
    'JWT_ISSUER',
    'JWT_JWKS_URL',
    'MEMBER_SHELL_HMAC_SECRET',
    'NODE_ENV',
    'OPENROUTER_API_KEY',
    'OPENROUTER_PENSA_MODEL',
    'OPENROUTER_ZAPPY_MODEL',
    'PARENT_GATE_HMAC_SECRET',
    'PORT',
    'R2_ACCESS_KEY_ID',
    'R2_ACCOUNT_ID',
    'R2_BUCKET',
    'R2_PRIVATE_BUCKET',
    'R2_PUBLIC_URL',
    'R2_SECRET_ACCESS_KEY',
    'R2_UGC_BUCKET',
    'STUDIO_PRO_RUNTIME_TOKEN',
    'STUDIO_PRO_RUNTIME_URL',
    // Interruptor da fala da criança (14/10/2026): nasce desligado e é ligado no Railway.
    'VOICE_INPUT_ENABLED',
    'ZAPPY_ENABLED',
  ],
  // Palco de gravação (01/11/2026), só no staging: a conta da equipe pelo gateway e o PDF do
  // livro pelo bucket privado. Os valores são os mesmos do community-kids do staging.
  'palco-gravacao': [
    'GATEWAY_URL',
    'JWT_AUDIENCE',
    'JWT_ISSUER',
    'JWT_JWKS_URL',
    'MEMBER_SHELL_HMAC_SECRET',
    'NODE_ENV',
    'PORT',
    'R2_ACCESS_KEY_ID',
    'R2_ACCOUNT_ID',
    'R2_PRIVATE_BUCKET',
    'R2_SECRET_ACCESS_KEY',
  ],
  // Serviço de IA (05/12/2026), só no staging por enquanto (`staging-services/ai.json`). Destinado a centralizar
  // OpenAI, Anthropic e OpenRouter após o corte dos consumidores na etapa2. As chaves da OpenAI e da Anthropic nascem com o valor
  // `pendente` (conta como ausente): trocar no painel não exige mudar este arquivo.
  ai: [
    'AI_HMAC_SECRET',
    'GATEWAY_URL',
    'AI_MODEL_HELPDESK',
    'AI_MODEL_MARKETING',
    'AI_MODEL_PENSA',
    'AI_MODEL_ZAPPY',
    'ANTHROPIC_API_KEY',
    'DATABASE_URL',
    'HOST',
    'INTERNAL_API_TOKEN',
    'NODE_ENV',
    'OPENAI_API_KEY',
    'OPENROUTER_API_KEY',
    'PORT',
  ],
  // Instituições (28/11/2026), só no staging por enquanto: a definição mora em
  // `staging-services/` e o serviço não tem entrada em `extra.production`. Criar as variáveis no
  // painel do staging antes do push que declara o serviço.
  institutions: [
    'APP_ENV',
    // Lote 11 (28/11/2026): o link do e-mail do convite e a borda (consumidor HMAC `institutions`,
    // o MESMO segredo do gateway). Criar no painel do staging antes do push.
    'COMMUNITY_URL',
    'DATABASE_URL',
    // A2 do Sistema Zero Escola (05/12/2026): a `ESCOLA_URL` (a base do app Escola no link do
    // convite da equipe da escola) NÃO mora aqui: ela entra com o portão do `escola`
    // (`staging-gates.mjs`, `variables.institutions`), só com `ESCOLA_SERVICE_ID`. Criar no painel
    // do staging (o domínio do serviço `escola`) na ativação, antes da variável de repositório.
    'GATEWAY_URL',
    'INSTITUTIONS_HMAC_SECRET',
    // Reconciliação durável de vínculos: 30000 ms, obrigatoriamente > 0 em staging/produção.
    'IDENTITY_SYNC_INTERVAL_MS',
    'INTERNAL_API_TOKEN',
    // Lote 16 (29/11/2026): a base do app Kids nos links dos e-mails do plano de cortesia. E1 do
    // Sistema Zero Escola (04/12/2026): a cortesia saiu e o serviço não lê mais esta variável; ela
    // fica na lista até sair do painel do staging (sobrar no painel não quebra o boot).
    'KIDS_COMMUNITY_URL',
    'METRICS_TOKEN',
    // Multiplayer na escola (23/12/2026): o endereço privado do serviço de salas e o token PRÓPRIO
    // do par (o mesmo valor de `MP_SCHOOL_TOKEN` do multiplayer). Criar no painel do staging (com
    // `pendente` até o valor real, que conta como ausente) antes de esta lista chegar à origin; sem
    // os dois, as salas de jogo da escola ficam indisponíveis.
    'MULTIPLAYER_SCHOOL_TOKEN',
    'MULTIPLAYER_SCHOOL_URL',
    'NODE_ENV',
    'PORT',
  ],
  // App Escola (A1 do Sistema Zero Escola, 05/12/2026), só no staging: a definição mora em
  // `staging-services/` e o serviço não tem entrada em `extra.production`. É o BFF do member-shell
  // como o Família: a borda, a verificação do token pelo JWKS do gateway e o consumidor HMAC
  // `member-shell`. Os valores são os mesmos do `community` do staging. Criar no painel do staging
  // antes da variável de repositório `RAILWAY_ESCOLA_SERVICE_ID`, que põe o serviço na IaC
  // (`staging-gates.mjs`).
  escola: [
    // Lote F: a `FAMILIA_URL` (o QR e o endereço impresso do bilhete da família,
    // `<FAMILIA_URL>/bilhete#codigo=…`) é a URL pública do Família (a do `community`), que agora tem
    // o `/bilhete`. Entra com o portão do `escola` (o serviço só é declarado com
    // `ESCOLA_SERVICE_ID`): criar no painel na ativação (A1, passo 3), antes da variável de
    // repositório. Sem ela, o bilhete sai sem QR, com o caminho da Conta em texto.
    // A4: a aula da professora usa as rotas de aula do member-shell, como o Família: o R2 (anexos e
    // envios) e os runtimes do Estúdio (Pro e Python), com os valores do `community`. Revisão da A4:
    // a voz do Zappy (ElevenLabs) saiu com as rotas do Estúdio livre, que a aula não chama.
    // Revisão da A4: a base do QR e do link do certificado (`<APP_PUBLIC_URL>/validar/<id>`). O
    // Escola não tem a página `/validar`: o valor do staging é a URL pública do Família (a do
    // `community`), que a serve. Sem ela o certificado sai sem QR. As outras rotas do member-shell
    // que leem a variável como a própria origem (publicar no Mural, OpenRouter, Estúdio livre,
    // arquivos do avatar e da morada) não existem no Escola (`escola/tests/aula-rotas.test.ts`).
    'APP_PUBLIC_URL',
    'FAMILIA_URL',
    'GATEWAY_URL',
    'JWT_AUDIENCE',
    'JWT_ISSUER',
    'JWT_JWKS_URL',
    'MEMBER_SHELL_HMAC_SECRET',
    'NODE_ENV',
    'PORT',
    'R2_ACCESS_KEY_ID',
    'R2_ACCOUNT_ID',
    'R2_BUCKET',
    'R2_PRIVATE_BUCKET',
    'R2_PUBLIC_URL',
    'R2_SECRET_ACCESS_KEY',
    'R2_UGC_BUCKET',
    'STUDIO_PRO_RUNTIME_TOKEN',
    'STUDIO_PRO_RUNTIME_URL',
    'STUDIO_PYTHON_FRAME_ORIGINS',
    'STUDIO_PYTHON_LANGUAGE_TOKEN',
    'STUDIO_PYTHON_LANGUAGE_URL',
    'STUDIO_PYTHON_RUNTIME_TOKEN',
    'STUDIO_PYTHON_RUNTIME_URL',
  ],
  // Serviço Multiplayer (lote 6.1, 07/12/2026), só no staging: a definição mora em
  // `staging-services/` atrás do portão `MULTIPLAYER_SERVICE_ID` e não tem entrada em
  // `extra.production`. O banco é só `MP_DATABASE_URL` (o mesmo Postgres, schema `multiplayer`).
  // Criar no painel do staging antes da variável de repositório `RAILWAY_MULTIPLAYER_SERVICE_ID`.
  multiplayer: [
    'APP_ENV',
    'DATABASE_POOL_MAX',
    'HOST',
    'INTERNAL_API_TOKEN',
    'MP_DATABASE_URL',
    // Etapa 5.1 (direitos): a regra de quem abre sala (`construction` ou `members`), o endereço
    // interno do Members e o token exclusivo da pergunta (`${{members.MEMBERS_MULTIPLAYER_HOSTING_TOKEN}}`).
    'MP_HOSTING_POLICY',
    // Multiplayer na escola (23/12/2026): o endereço privado do serviço das escolas (a turma de agora
    // do aluno do crachá) e o token PRÓPRIO do par (o mesmo valor de `MULTIPLAYER_SCHOOL_TOKEN` do
    // institutions), usado nos dois sentidos. Criar no painel com `pendente` antes de esta lista
    // chegar à origin; sem os dois, o aluno da escola não joga.
    'MP_INSTITUTIONS_URL',
    'MP_MEMBERS_HOSTING_TOKEN',
    'MP_MEMBERS_URL',
    // Etapa 5.5c: o token exclusivo do aviso imediato que o Members e o Auth mandam ao serviço
    // (`MULTIPLAYER_REVOCATION_TOKEN` dos dois). Sem ele, a rota do aviso não existe.
    'MP_REVOCATION_TOKEN',
    'MP_SCHOOL_TOKEN',
    // Etapa 6.4: a base dos endereços assinados das cópias seladas dos projetos salvos (a mesma
    // origem do `STUDIO_GALLERY_STORAGE_BASE_URL` do Members). Sem ela, a sala do projeto salvo
    // não abre.
    'MP_SAVED_PROJECT_STORAGE_BASE_URL',
    'MP_SOCKET_TICKET_KEYS',
    // Mundo 3D na sala online (23/12/2026): a base do studio-runtime do ambiente, que monta o mapa
    // do mundo (o serviço nunca roda o código da criança), e o segredo PRÓPRIO da foto (o mesmo
    // valor do `MULTIPLAYER_WORLD_MAP_SECRET` do Worker; nunca o `STUDIO_PRO_RUNTIME_TOKEN`).
    // Criar no painel com `pendente` antes de esta lista chegar à origin; sem os dois, o Mundo 3D
    // continua recusado.
    'MP_WORLD_MAP_RUNTIME_URL',
    'MP_WORLD_MAP_SECRET',
    // Etapa 6.5 (retomada): o bucket PRIVADO do R2 dos checkpoints e do diário, a credencial do
    // serviço e o anel de chaves próprio do diário (`id:base64`, a primeira cifra). Criar no painel
    // (com `pendente` até o valor real, que conta como ausente) antes de esta lista chegar à
    // origin; sem os valores reais, a retomada fica desligada.
    'MP_CHECKPOINT_R2_BUCKET',
    'MP_JOURNAL_KEYS',
    // MP-54 (capacidade e custo): a capacidade ativa global (só BAIXA o teto da versão: 21 salas
    // sem certificado de carga; acima disso o serviço não sobe) e o orçamento mensal em reais dos
    // alertas de 70/85/95% no Admin. Os dois são opcionais: ausentes (ou `pendente`), vale o teto e
    // o painel fica sem orçamento. Criar no painel do staging depois de esta lista chegar à origin.
    'MP_MAX_ACTIVE_ROOMS',
    'MP_MONTHLY_BUDGET_BRL',
    // Etapa 6.6 (várias réplicas): o Redis da presença dos nós (`${{redis-multiplayer.REDIS_URL}}`),
    // o segredo da assinatura dos anúncios e o endereço interno anunciado (`auto`: o IP privado da
    // réplica). Criar no painel na ativação, antes da variável de repositório.
    'MP_NODE_ADDRESS',
    'MP_NODE_REGISTRY_KEY',
    // MP-59 (27/12/2026): os anéis com `kid` do bilhete do socket (o MESMO valor do
    // `MULTIPLAYER_SOCKET_TICKET_KEYS` do api-gateway) e do anúncio dos nós. Opcionais: ausentes
    // (ou `pendente`), vale só a chave de antes. Criar no painel depois de esta lista chegar à
    // origin; o roteiro dos três passos está em `docs/operacao/multiplayer/rotacao-chaves.md`.
    'MP_NODE_REGISTRY_KEYS',
    'MP_REDIS_URL',
    'NODE_ENV',
    'PORT',
    'R2_ACCESS_KEY_ID',
    'R2_ACCOUNT_ID',
    'R2_SECRET_ACCESS_KEY',
  ],
}

const platformVariables: Record<string, string[]> = {
  institutions: ['ESCOLA_URL', 'HOST'],
  escola: ['STUDIO_CLASSIC_SHELL_ENABLED'],
  ai: [],
  multiplayer: [],
}

// Conexões dos serviços existentes na promoção integrada. Nunca herdar o conjunto
// de staging, que contém configurações de homologação e restrições de teste.
const productionConnections: Record<string, string[]> = {
  auth: [
    'ADULT_REMOVAL_V2_ENABLED',
    'ARQUIPELAGO_BASE_URL',
    'ARQUIPELAGO_INTERNAL_TOKEN',
    'HELPDESK_BASE_URL',
    'HELPDESK_INTERNAL_TOKEN',
    'HUB_BASE_URL',
    'HUB_INTERNAL_TOKEN',
    'INSTITUTIONS_BASE_URL',
    'INSTITUTIONS_INTERNAL_TOKEN',
    'LEARNER_REMOVAL_ENABLED',
    'MULTIPLAYER_REVOCATION_TOKEN',
    'MULTIPLAYER_REVOCATION_URL',
    'PROFILE_MERGE_ENABLED',
  ],
  members: [
    'MEMBERS_COMMERCE_DELIVERY_TOKEN',
    'MEMBERS_MULTIPLAYER_HOSTING_TOKEN',
    'MULTIPLAYER_HOSTED_PLAY_RULE',
    'MULTIPLAYER_REVOCATION_TOKEN',
    'MULTIPLAYER_REVOCATION_URL',
    'R2_ACCESS_KEY_ID',
    'R2_ACCOUNT_ID',
    'R2_PRIVATE_BUCKET',
    'R2_SECRET_ACCESS_KEY',
    'R2_UGC_BUCKET',
    'VIMEO_ACCESS_TOKEN',
  ],
  admin: ['ADMIN_HMAC_SECRET'],
  catalog: ['MEMBERS_BASE_URL', 'MEMBERS_INTERNAL_TOKEN'],
  'api-gateway': [
    'ADMIN_HMAC_SECRET',
    'AI_HMAC_SECRET',
    'AI_INTERNAL_TOKEN',
    'AI_URL',
    'INSTITUTIONS_HMAC_SECRET',
    'INSTITUTIONS_INTERNAL_TOKEN',
    'INSTITUTIONS_URL',
    'MEMBERS_COMMERCE_DELIVERY_TOKEN',
    'MULTIPLAYER_INTERNAL_TOKEN',
    'MULTIPLAYER_SOCKET_ORIGINS',
    'MULTIPLAYER_SOCKET_TICKET_KEYS',
    'MULTIPLAYER_URL',
  ],
  community: [
    'KIDS_COMMUNITY_URL',
    'MULTIPLAYER_FAMILY_CONTROLS',
    'MULTIPLAYER_HOSTED_PLAY_RULE',
    'MULTIPLAYER_SOCKET_URL',
  ],
  'community-kids': [
    'COMMUNITY_URL',
    'MULTIPLAYER_FAMILY_CONTROLS',
    'MULTIPLAYER_HOSTED_PLAY_RULE',
    'MULTIPLAYER_SOCKET_URL',
  ],
  'arquipelago-api': ['AUTH_BASE_URL', 'AUTH_INTERNAL_TOKEN'],
  helpdesk: ['AUTH_BASE_URL', 'AUTH_INTERNAL_TOKEN'],
  hub: [
    'AUTH_BASE_URL',
    'AUTH_INTERNAL_TOKEN',
    'MULTIPLAYER_REVOCATION_TOKEN',
    'MULTIPLAYER_REVOCATION_URL',
  ],
  funnel: ['FAMILY_COMMERCE_ENABLED'],
}

const extra: Record<string, Record<string, string[]>> = {
  staging: {
    'arquipelago-api': [
      // As listas de testes são administradas no Railway. O deploy não deve alterar os perfis.
      'ARQUIPELAGO_LISTA',
      'ARQUIPELAGO_PATIO_PERFIS',
      // Proposta Família (07/12/2026): criadas só no staging; produção quando a direção pedir.
      'AUTH_BASE_URL',
      'AUTH_INTERNAL_TOKEN',
    ],
    'live-recorder': [],
    // A6: criadas apenas no staging, sem deploy. Não declarar preserve em produção.
    hub: [
      'AUTH_BASE_URL',
      'AUTH_INTERNAL_TOKEN',
      // Multiplayer, MP-25 (24/12/2026): o aviso de publicação retirada (endereço privado e o
      // token igual ao `MP_REVOCATION_TOKEN` do multiplayer, o mesmo par do Members e do Auth).
      // Só no staging, como o serviço.
      'MULTIPLAYER_REVOCATION_TOKEN',
      'MULTIPLAYER_REVOCATION_URL',
    ],
    // Catálogo aberto: criadas em staging sem deploy; não preservar em produção.
    catalog: ['MEMBERS_BASE_URL', 'MEMBERS_INTERNAL_TOKEN'],
    referrals: [],
    payments: [],
    // Instituições (28/11/2026): o serviço só existe no staging, então a URL e o token interno
    // ficam fora da lista comum (a produção não tem as variáveis). Lote 11: o segredo do
    // consumidor HMAC `institutions` (o MESMO do serviço).
    'api-gateway': [
      'INSTITUTIONS_HMAC_SECRET',
      'INSTITUTIONS_INTERNAL_TOKEN',
      'INSTITUTIONS_URL',
      // P1-05: par exclusivo Gateway/Members criado só no staging, sem deploy.
      'MEMBERS_COMMERCE_DELIVERY_TOKEN',
      // P1-10: mesmo par Admin/Gateway criado na staging; recebe no próximo deploy com gates.
      'ADMIN_HMAC_SECRET',
      // Serviço de IA (05/12/2026), só no staging: a rota /ai/* existe com AI_URL; o token é o
      // INTERNAL_API_TOKEN do serviço (referência no painel).
      'AI_HMAC_SECRET',
      'AI_INTERNAL_TOKEN',
      'AI_URL',
      // Borda do Multiplayer (lote 6.3, MP-20): `MULTIPLAYER_URL`, `MULTIPLAYER_INTERNAL_TOKEN` e
      // `MULTIPLAYER_SOCKET_ORIGINS` entram pelo portão do serviço (`staging-gates.mjs`), só com
      // `RAILWAY_MULTIPLAYER_SERVICE_ID` preenchida. Sem elas, a borda não tem rota nem socket.
    ],
    fiscal: [],
    marketing: [],
    auth: [
      'ADULT_REMOVAL_V2_ENABLED',
      // Multiplayer, Etapa 5.5c (21/12/2026): o aviso imediato ao serviço (endereço privado e o
      // token igual ao `MP_REVOCATION_TOKEN` do multiplayer). Só no staging, como o serviço.
      'MULTIPLAYER_REVOCATION_TOKEN',
      'MULTIPLAYER_REVOCATION_URL',
      'HUB_BASE_URL',
      'HUB_INTERNAL_TOKEN',
      // Proposta Família (07/12/2026): criadas só no staging; produção quando a direção pedir.
      'LEARNER_REMOVAL_ENABLED',
      'HELPDESK_BASE_URL',
      'HELPDESK_INTERNAL_TOKEN',
      'ARQUIPELAGO_BASE_URL',
      'ARQUIPELAGO_INTERNAL_TOKEN',
      // Lote M do Sistema Zero Escola (08/12/2026): a junção do perfil da escola no da família.
      // Criar no painel do staging antes de ligar; o serviço das escolas só existe no staging.
      'PROFILE_MERGE_ENABLED',
      'INSTITUTIONS_BASE_URL',
      'INSTITUTIONS_INTERNAL_TOKEN',
    ],
    // O número fica no painel. Preservar o filtro enquanto o remetente de teste
    // estiver conectado evita liberar a fila compartilhada para outros destinatários.
    messaging: ['WA_TEST_RECIPIENT'],
    'marketing-app': [],
    helpdesk: [
      // Proposta Família (07/12/2026): criadas só no staging; produção quando a direção pedir.
      'AUTH_BASE_URL',
      'AUTH_INTERNAL_TOKEN',
    ],
    'evolution-api': [],
    // Casca isolada da prévia do Clássico (etapa 4 da missão do Estúdio, 20/11/2026): só staging.
    // O endereço dos exemplos grandes da galeria do Estúdio (o R2 público do ambiente, lote 9 de
    // 22/11/2026): staging; a origem própria de produção é declarada na CT04.
    community: [
      'STUDIO_CLASSIC_SHELL_ENABLED',
      'STUDIO_EXAMPLES_ORIGIN',
      // Proposta Família (07/12/2026): criadas só no staging; produção quando a direção pedir.
      'KIDS_COMMUNITY_URL',
      // Multiplayer, Etapa 5.2 (11/12/2026): `on` mostra as chaves de jogar online na aba Limites.
      // Só quando o Multiplayer abrir para as famílias (depois dos convites da 5.3).
      'MULTIPLAYER_FAMILY_CONTROLS',
      // Multiplayer, MP-28 (24/12/2026): `enforced` liga a regra de hospedagem dos jogos do Mural
      // (T + 12 meses) na staging; `observed` (o valor criado) só observa até a dona ver a prévia.
      'MULTIPLAYER_HOSTED_PLAY_RULE',
    ],
    // O checkout de homologação usa a chave também no Funnel. O valor fica no Railway.
    funnel: ['FAMILY_COMMERCE_ENABLED'],
    // Cenários e regiões: controles independentes preservados nos dois ambientes (LG06).
    members: [
      // Multiplayer, MP-28 (24/12/2026): `enforced` liga a regra de hospedagem dos jogos do Mural
      // (T + 12 meses) na staging; `observed` (o valor criado) só observa até a dona ver a prévia.
      'MULTIPLAYER_HOSTED_PLAY_RULE',
      'CENARIOS_MODO',
      'CENARIOS_REGIOES',
      'COURSE_PUBLICATION_PRODUCTION_ADMIN_URL',
      'MEMBERS_COMMERCE_DELIVERY_TOKEN',
      // Multiplayer, Etapa 5.1 (11/12/2026): o token exclusivo da pergunta "quem pode hospedar"
      // (o mesmo valor de `MP_MEMBERS_HOSTING_TOKEN` do multiplayer). Só no staging, como o serviço.
      'MEMBERS_MULTIPLAYER_HOSTING_TOKEN',
      // Multiplayer, Etapa 5.5c (21/12/2026): o aviso imediato ao serviço (endereço privado e o
      // token igual ao `MP_REVOCATION_TOKEN` do multiplayer). Só no staging, como o serviço.
      'MULTIPLAYER_REVOCATION_TOKEN',
      'MULTIPLAYER_REVOCATION_URL',
      // Proposta Família, item 10 (06/12/2026): leitura das criações no bucket privado, com a
      // mesma credencial do `community`. Criadas só no staging, sem deploy; produção recebe na
      // promoção do item 10 (aí passam para `common`).
      'R2_ACCESS_KEY_ID',
      'R2_ACCOUNT_ID',
      'R2_PRIVATE_BUCKET',
      'R2_SECRET_ACCESS_KEY',
      // As criações moram no bucket UGC (o mesmo nome do `community`).
      'R2_UGC_BUCKET',
      // Proposta Família (07/12/2026): criadas só no staging; produção quando a direção pedir.
      'VIMEO_ACCESS_TOKEN',
    ],
    'helpdesk-app': [],
    admin: ['COURSE_PUBLICATION_SOURCE_TOKEN', 'ADMIN_HMAC_SECRET'],
    'community-kids': [
      'STUDIO_CLASSIC_SHELL_ENABLED',
      'STUDIO_EXAMPLES_ORIGIN',
      // Proposta Família (07/12/2026): criadas só no staging; produção quando a direção pedir.
      'COMMUNITY_URL',
      // Multiplayer, MP-45 (23/12/2026): `on` mostra à criança a aba "Jogar junto" e a sala de
      // jogo, a mesma chave do Família. Só quando o Multiplayer abrir para as famílias.
      'MULTIPLAYER_FAMILY_CONTROLS',
      // Multiplayer, MP-28 (24/12/2026): `enforced` liga a regra de hospedagem dos jogos do Mural
      // (T + 12 meses) na staging; `observed` (o valor criado) só observa até a dona ver a prévia.
      'MULTIPLAYER_HOSTED_PLAY_RULE',
    ],
    'palco-gravacao': [],
    institutions: [],
    // A4: a casca da prévia do Clássico na aula, como no Família. Revisão da A4: os exemplos grandes
    // (`STUDIO_EXAMPLES_ORIGIN`) são da galeria do Estúdio livre, que o Escola não tem.
    escola: ['STUDIO_CLASSIC_SHELL_ENABLED'],
    ai: [],
    multiplayer: [],
  },
  production: {
    'arquipelago-api': [],
    'live-recorder': [],
    hub: ['RELEASE_MAINTENANCE_MODE', 'SENTRY_DSN'],
    catalog: ['SENTRY_DSN'],
    referrals: [],
    payments: ['SENTRY_DSN', 'WEBHOOK_DELIVERY_MAX_ATTEMPTS'],
    'api-gateway': ['SENTRY_DSN'],
    fiscal: ['SENTRY_DSN'],
    marketing: [],
    auth: ['SENTRY_DSN'],
    messaging: ['ALERT_EMAIL', 'SENTRY_DSN'],
    'marketing-app': [],
    helpdesk: [],
    'evolution-api': [],
    // LG07: a casca existente é ativada por configuração, preservada nos dois apps.
    community: [
      'RELEASE_MAINTENANCE_MODE',
      'SENTRY_DSN',
      'STUDIO_CLASSIC_SHELL_ENABLED',
      'STUDIO_EXAMPLES_ORIGIN',
    ],
    funnel: ['CATALOG_OFFER_SLUG', 'SENTRY_DSN'],
    members: [
      'CENARIOS_MODO',
      'CENARIOS_REGIOES',
      'COURSE_PUBLICATION_STAGING_ADMIN_URL',
      'FUNNEL_INTERNAL_TOKEN',
      'RELEASE_MAINTENANCE_MODE',
      'RELEASE_SCHEMA_STAGE',
      'SENTRY_DSN',
    ],
    'helpdesk-app': [],
    admin: [
      'RELEASE_MAINTENANCE_MODE',
      'SENTRY_DSN',
      'COURSE_PUBLICATION_PEER_TOKEN',
      'COURSE_PROMOTION_SOURCE_PUBLIC_URL',
      'COURSE_PROMOTION_SOURCE_BUCKET',
      'COURSE_PROMOTION_SOURCE_PRIVATE_BUCKET',
      'COURSE_PROMOTION_SOURCE_FUNNEL_URL',
      'COURSE_PROMOTION_TARGET_FUNNEL_URL',
    ],
    'community-kids': [
      'STUDIO_CLASSIC_SHELL_ENABLED',
      'STUDIO_EXAMPLES_ORIGIN',
      'KIDS_REFORM_NOTICE_ENABLED',
      'OPENROUTER_MODEL',
      'RELEASE_MAINTENANCE_MODE',
      'SENTRY_DSN',
    ],
  },
}

/**
 * Os nomes preservados do serviço no ambiente. `gateEnv` é o ambiente do processo que avalia a
 * definição (o `railway.ts` passa `process.env`): no staging, as variáveis dos portões abertos
 * entram junto (`ESCOLA_SERVICE_ID` válida põe a `ESCOLA_URL` no institutions).
 */
export function preservedVariables(
  environment: string,
  service: string,
  gateEnv?: StagingGateEnv,
  platform = false,
) {
  if (!common[service] || !extra[environment]) throw new Error('Ambiente ou serviço desconhecido')
  const gated = environment === 'staging' ? gatedStagingVariables(service, gateEnv) : []
  const specific =
    platform && Object.hasOwn(platformVariables, service)
      ? platformVariables[service]
      : extra[environment][service]
  return Object.fromEntries(
    [
      ...common[service],
      ...specific,
      ...gated,
      ...(platform && environment === 'production' ? (productionConnections[service] ?? []) : []),
    ].map((key) => [key, preserve()]),
  )
}
