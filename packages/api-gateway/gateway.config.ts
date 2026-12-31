import { ACTIVITY_MATERIAL_CONFIRM_CONSUMER } from '@sistemazero/core/activity-library'
import {
  CURRENT_OWNED_LESSON_BASE_PATH,
  CurrentOwnedLessonOperationSchema,
} from '@sistemazero/core/creations/current-owned-lesson'
import { GUARDED_PROFILE_DISCOVERY_PATH } from '@sistemazero/core/family-identity/guarded-profile-discovery'
import { SUPERADMIN_ONLY, TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import { SECTION_PYTHON_PROJECT_TEST_BODY_BYTES } from '@sistemazero/core/learning'
import { MORADA_LIMITS } from '@sistemazero/core/morada/schema'
import {
  ZAPPY_KNOWLEDGE_BACKFILL_RATE_LIMIT_PER_MINUTE,
  ZAPPY_SOURCE_REQUEST_MAX_BYTES,
} from '@sistemazero/core/zappy'
import { accessRightsGatewayRoutes } from './src/infrastructure/config/access-rights-routes'
import { activityLibraryGatewayRoutes } from './src/infrastructure/config/activity-library-routes'
import { activityPlayerGatewayRoutes } from './src/infrastructure/config/activity-player-routes'
import { aiGatewayFromEnv } from './src/infrastructure/config/ai-routes'
import { arquipelagoGateway } from './src/infrastructure/config/arquipelago-routes'
import { assuranceGatewayRoutes } from './src/infrastructure/config/assurance-routes'
import { bandAuthoringGatewayRoutes } from './src/infrastructure/config/band-authoring-routes'
import { businessMetricsGatewayRoutes } from './src/infrastructure/config/business-metrics-routes'
import { canonicalCreationsGatewayRoutes } from './src/infrastructure/config/canonical-creations-routes'
import { cenariosRoutes } from './src/infrastructure/config/cenarios-routes'
import { communityAgreementsGatewayRoutes } from './src/infrastructure/config/community-agreements-routes'
import { consentPolicyGatewayRoutes } from './src/infrastructure/config/consent-policy-routes'
import { conversationHistoryGatewayRoutes } from './src/infrastructure/config/conversation-history-routes'
import { creationSourceCutAdminGatewayRoutes } from './src/infrastructure/config/creation-source-cut-admin-routes'
import { earlyExitAuthorityGatewayRoutes } from './src/infrastructure/config/early-exit-authority-routes'
import { editorialGatewayRoutes } from './src/infrastructure/config/editorial-routes'
import { familyAccountGatewayRoutes } from './src/infrastructure/config/family-account-routes'
import { familyDirectoryGatewayRoutes } from './src/infrastructure/config/family-directory-routes'
import { familyEarlyExitGatewayRoutes } from './src/infrastructure/config/family-early-exit-routes'
import {
  adultRemovalAdminGatewayRoutes,
  familyIdentityGatewayRoutes,
} from './src/infrastructure/config/family-identity-routes'
import { familyMembershipGatewayRoutes } from './src/infrastructure/config/family-membership-routes'
import { familyOrderGatewayRoutes } from './src/infrastructure/config/family-order-routes'
import {
  FAMILY_PAUSE_RETURN_ROUTE_ID,
  familyPauseGatewayRoutes,
} from './src/infrastructure/config/family-pause-routes'
import { familyPricingGatewayRoutes } from './src/infrastructure/config/family-pricing-routes'
import { familyRiderReviewGatewayRoutes } from './src/infrastructure/config/family-rider-review-routes'
import type { GatewayConfigInput } from './src/infrastructure/config/gateway-config.schema'
import { guardianshipPolicyGatewayRoutes } from './src/infrastructure/config/guardianship-policy-routes'
import { institutionsGatewayFromEnv } from './src/infrastructure/config/institutions-routes'
import { learningHistoryGatewayRoutes } from './src/infrastructure/config/learning-history-routes'
import { multiplayerGatewayFromEnv } from './src/infrastructure/config/multiplayer-routes'
import {
  PARENT_REPORT_SOURCE_ROUTE_ID,
  parentReportGatewayRoutes,
} from './src/infrastructure/config/parent-report-routes'
import {
  pintaCausalRoutes,
  studioSealedRoutes,
} from './src/infrastructure/config/pinta-causal-routes'
import { profileMergeGatewayRoutes } from './src/infrastructure/config/profile-merge-routes'
import { scholarshipGatewayRoutes } from './src/infrastructure/config/scholarship-routes'
import {
  schoolLessonCreationsGatewayRoutes,
  schoolLessonDeliveriesGatewayRoutes,
} from './src/infrastructure/config/school-lesson-creations-routes'
import { lessonCurriculumRefsGatewayRoutes } from './src/infrastructure/config/school-licenses-routes'
import { schoolOriginLessonCreationsGatewayRoutes } from './src/infrastructure/config/school-origin-lesson-creations-routes'
import { schoolOriginLessonDeliveriesGatewayRoutes } from './src/infrastructure/config/school-origin-lesson-deliveries-routes'
import { schoolWallRuntimeGatewayRoutes } from './src/infrastructure/config/school-wall-routes'
import { sponsoredPlayGatewayRoutes } from './src/infrastructure/config/sponsored-play-routes'
import { subscriptionRecoveryRoutes } from './src/infrastructure/config/subscription-recovery-routes'
import {
  supportChannelsHelpdeskRoutes,
  supportRoutingGatewayRoutes,
} from './src/infrastructure/config/support-routing-routes'
import { teamAuthorityGatewayRoutes } from './src/infrastructure/config/team-authority-routes'
import { teamOperationsGatewayRoutes } from './src/infrastructure/config/team-operations-routes'

/**
 * Config declarativa do gateway. Adicionar/expor um serviço = editar este arquivo
 * (não código). Validado no boot (fail-fast).
 *
 * O gateway é o BFF de pagamentos do funil (@sistemazero/funnel):
 *  - O funil autentica-se no gateway por HMAC de borda (consumer `funnel`).
 *  - O gateway RE-ASSINA a chamada ao payments como seu próprio consumer
 *    (`upstreamAuth: 'resign'` + GATEWAY_CONSUMER_ID/GATEWAY_HMAC_SECRET).
 *    → o segredo do payments vive SÓ no gateway; o funil nunca fala com o payments.
 *  - O webhook `payment.paid` do payments chega em POST /webhooks/payments: o
 *    gateway valida a assinatura (verify-webhook, com GATEWAY_HMAC_SECRET), injeta
 *    um token interno e encaminha ao funil em /api/webhooks/payments.
 */
const PAYMENTS_URL = process.env.PAYMENTS_URL ?? 'http://localhost:3001'
const AUTH_URL = process.env.AUTH_URL ?? 'http://localhost:3002'
// Token interno injetado nas rotas admin + "minhas compras" do payments (defesa
// em profundidade, igual aos demais serviços): prova ao payments que os
// X-Auth-User-* vieram do gateway — sem ele, qualquer processo na rede interna
// forjaria um admin (estorno!) ou um e-mail de comprador chamando o serviço
// direto. DEVE bater com o INTERNAL_API_TOKEN do payments. As rotas consumer
// (`/payments`, `/payments/:id`) ficam de fora: têm HMAC próprio.
const PAYMENTS_INTERNAL_TOKEN = process.env.PAYMENTS_INTERNAL_TOKEN ?? ''
const paymentsInternalTransforms = PAYMENTS_INTERNAL_TOKEN
  ? [
      {
        type: 'header-inject' as const,
        options: { headers: { 'x-internal-token': PAYMENTS_INTERNAL_TOKEN } },
      },
    ]
  : []
const CATALOG_URL = process.env.CATALOG_URL ?? 'http://localhost:3003'
const MEMBERS_URL = process.env.MEMBERS_URL ?? 'http://localhost:3004'
// Token interno injetado nas rotas do ALUNO (members) como defesa em profundidade:
// prova ao members que a chamada veio do gateway (o `x-auth-user-id` confiável só
// vale se passou por aqui). DEVE bater com o INTERNAL_API_TOKEN do members.
const MEMBERS_INTERNAL_TOKEN = process.env.MEMBERS_INTERNAL_TOKEN ?? ''
// Só injeta quando configurado (header-inject vazio falha no boot); vazio em dev.
const membersInternalTransforms = MEMBERS_INTERNAL_TOKEN
  ? [
      {
        type: 'header-inject' as const,
        options: { headers: { 'x-internal-token': MEMBERS_INTERNAL_TOKEN } },
      },
    ]
  : []
// Token interno injetado nas rotas admin/escrita + redeem do catálogo (defesa em
// profundidade, igual ao members): prova ao catalog que a chamada veio do gateway
// (os X-Auth-User-* só são confiáveis se passaram por aqui). DEVE bater com o
// INTERNAL_API_TOKEN do catalog (o members usa o MESMO valor na chamada S2S direta
// de entitlements).
const CATALOG_INTERNAL_TOKEN = process.env.CATALOG_INTERNAL_TOKEN ?? ''
const catalogInternalTransforms = CATALOG_INTERNAL_TOKEN
  ? [
      {
        type: 'header-inject' as const,
        options: { headers: { 'x-internal-token': CATALOG_INTERNAL_TOKEN } },
      },
    ]
  : []
// Mensageria (@sistemazero/messaging): envio S2S de e-mail/WhatsApp por template.
// O gateway injeta o x-internal-token nas rotas de envio (defesa em profundidade,
// igual ao members). DEVE bater com o MESSAGING_INTERNAL_TOKEN do serviço.
const MESSAGING_URL = process.env.MESSAGING_URL ?? 'http://localhost:3006'
const MESSAGING_INTERNAL_TOKEN = process.env.MESSAGING_INTERNAL_TOKEN ?? ''
const messagingInternalTransforms = MESSAGING_INTERNAL_TOKEN
  ? [
      {
        type: 'header-inject' as const,
        options: { headers: { 'x-internal-token': MESSAGING_INTERNAL_TOKEN } },
      },
    ]
  : []
// Fiscal (@sistemazero/fiscal): emissão automática de NFS-e pós-garantia. O
// gateway injeta o x-internal-token nas rotas admin (defesa em profundidade,
// igual aos demais). DEVE bater com o INTERNAL_API_TOKEN do fiscal. O webhook
// payments→fiscal NÃO passa por aqui (private networking direto).
const FISCAL_URL = process.env.FISCAL_URL ?? 'http://localhost:3009'
const FISCAL_INTERNAL_TOKEN = process.env.FISCAL_INTERNAL_TOKEN ?? ''
const fiscalInternalTransforms = FISCAL_INTERNAL_TOKEN
  ? [
      {
        type: 'header-inject' as const,
        options: { headers: { 'x-internal-token': FISCAL_INTERNAL_TOKEN } },
      },
    ]
  : []
// O fiscal como consumer HMAC de borda (e-mail da NFS-e via /messaging/send).
const FISCAL_HMAC_SECRET = process.env.FISCAL_HMAC_SECRET ?? ''
const FISCAL_ALLOWED_CIDRS = (process.env.FISCAL_ALLOWED_CIDRS ?? '0.0.0.0/0,::/0')
  .split(',')
  .map((c) => c.trim())
  .filter(Boolean)
const FUNNEL_URL = process.env.FUNNEL_URL ?? 'http://localhost:4321'
const FUNNEL_HMAC_SECRET = process.env.FUNNEL_HMAC_SECRET ?? ''
const FUNNEL_INTERNAL_TOKEN = process.env.FUNNEL_INTERNAL_TOKEN ?? ''
const FUNNEL_ALLOWED_CIDRS = (process.env.FUNNEL_ALLOWED_CIDRS ?? '0.0.0.0/0,::/0')
  .split(',')
  .map((c) => c.trim())
  .filter(Boolean)
// O auth como consumer HMAC de borda (para chamar /messaging/send — e-mail de
// reset de senha). Espelha o funnel. DEVE bater com o AUTH_HMAC_SECRET do auth.
const AUTH_HMAC_SECRET = process.env.AUTH_HMAC_SECRET ?? ''
const PAYMENTS_HMAC_SECRET = process.env.PAYMENTS_HMAC_SECRET ?? ''
const PAYMENTS_ALLOWED_CIDRS = (process.env.PAYMENTS_ALLOWED_CIDRS ?? '0.0.0.0/0,::/0')
  .split(',')
  .map((c) => c.trim())
  .filter(Boolean)
const AUTH_ALLOWED_CIDRS = (process.env.AUTH_ALLOWED_CIDRS ?? '0.0.0.0/0,::/0')
  .split(',')
  .map((c) => c.trim())
  .filter(Boolean)
// O members como consumer HMAC de borda (report SEMANAL dos pais via
// /messaging/send — Fase 5, 07/2026). Espelha o auth/fiscal. DEVE bater com o
// MEMBERS_HMAC_SECRET do members.
const MEMBERS_HMAC_SECRET = process.env.MEMBERS_HMAC_SECRET ?? ''
const MESSAGING_HMAC_SECRET = process.env.MESSAGING_HMAC_SECRET ?? ''
// Identidade nominal atual para o Admin da IA; nunca habilita outras rotas.
const AI_HMAC_SECRET = process.env.AI_HMAC_SECRET?.trim() ?? ''
const AI_ALLOWED_CIDRS = (process.env.AI_ALLOWED_CIDRS ?? '0.0.0.0/0,::/0')
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean)
const MEMBERS_ALLOWED_CIDRS = (process.env.MEMBERS_ALLOWED_CIDRS ?? '0.0.0.0/0,::/0')
  .split(',')
  .map((c) => c.trim())
  .filter(Boolean)
// BFF compartilhado das comunidades: persiste perguntas/respostas do Zappy só
// depois de executar acesso, piloto, segurança infantil, RAG e quota.
const MEMBER_SHELL_HMAC_SECRET = process.env.MEMBER_SHELL_HMAC_SECRET ?? ''
const MEMBER_SHELL_ALLOWED_CIDRS = (process.env.MEMBER_SHELL_ALLOWED_CIDRS ?? '0.0.0.0/0,::/0')
  .split(',')
  .map((c) => c.trim())
  .filter(Boolean)
// O BFF do Admin como consumer HMAC (P1-10): confirma o material da biblioteca de atividades
// depois de reler o objeto e conferir o SHA-256. Condicional: sem segredo, nada é confirmado.
const ADMIN_HMAC_SECRET = process.env.ADMIN_HMAC_SECRET ?? ''
const ADMIN_ALLOWED_CIDRS = (process.env.ADMIN_ALLOWED_CIDRS ?? '0.0.0.0/0,::/0')
  .split(',')
  .map((c) => c.trim())
  .filter(Boolean)
// O marketing como consumer HMAC de borda (lembrete de publicação MANUAL via
// /messaging/send — F1 do app de marketing, 07/2026). Espelha o members. DEVE
// bater com o MARKETING_HMAC_SECRET do marketing.
const MARKETING_HMAC_SECRET = process.env.MARKETING_HMAC_SECRET ?? ''
const MARKETING_ALLOWED_CIDRS = (process.env.MARKETING_ALLOWED_CIDRS ?? '0.0.0.0/0,::/0')
  .split(',')
  .map((c) => c.trim())
  .filter(Boolean)
// Token interno injetado nas rotas S2S do auth (/auth/internal/*) como defesa em
// profundidade (igual ao members/messaging). DEVE bater com o AUTH_INTERNAL_TOKEN do auth.
const AUTH_INTERNAL_TOKEN = process.env.AUTH_INTERNAL_TOKEN ?? ''
const authInternalTransforms = AUTH_INTERNAL_TOKEN
  ? [
      {
        type: 'header-inject' as const,
        options: { headers: { 'x-internal-token': AUTH_INTERNAL_TOKEN } },
      },
    ]
  : []

// Comunidade em fórum (@sistemazero/hub): spaces/canais/tópicos/comentários +
// reações + moderação. O gateway injeta o x-internal-token nas rotas do aluno e
// admin (defesa em profundidade, igual ao members). DEVE bater com o
// INTERNAL_API_TOKEN do hub.
const HUB_URL = process.env.HUB_URL ?? 'http://localhost:3010'
const HUB_INTERNAL_TOKEN = process.env.HUB_INTERNAL_TOKEN ?? ''
const hubInternalTransforms = HUB_INTERNAL_TOKEN
  ? [
      {
        type: 'header-inject' as const,
        options: { headers: { 'x-internal-token': HUB_INTERNAL_TOKEN } },
      },
    ]
  : []

// Gerenciamento de marketing digital (@sistemazero/marketing): pipeline de
// produção de conteúdo, publicações em redes sociais, mídia e métricas.
// Ferramenta INTERNA da equipe (staff+). O gateway injeta o x-internal-token
// (defesa em profundidade, igual ao hub). DEVE bater com o INTERNAL_API_TOKEN
// do marketing.
const MARKETING_URL = process.env.MARKETING_URL ?? 'http://localhost:3011'
const MARKETING_INTERNAL_TOKEN = process.env.MARKETING_INTERNAL_TOKEN ?? ''
const marketingInternalTransforms = MARKETING_INTERNAL_TOKEN
  ? [
      {
        type: 'header-inject' as const,
        options: { headers: { 'x-internal-token': MARKETING_INTERNAL_TOKEN } },
      },
    ]
  : []
// Sem o token o serviço recusa TUDO com 401 (fail-closed) e o sintoma na UI é um
// erro genérico — avise alto no boot (em prod nem sobe: PROD_REQUIRED_SECRETS).
if (!MARKETING_INTERNAL_TOKEN && process.env.NODE_ENV !== 'test') {
  console.warn(
    '[gateway] MARKETING_INTERNAL_TOKEN ausente — as rotas /marketing/* responderão 401 (o serviço exige o token interno)',
  )
}

// Help desk com IA (@sistemazero/helpdesk): tickets a partir do Gmail (contato@),
// base de conhecimento e rascunhos assistidos por IA. Ferramenta INTERNA da equipe (staff+).
// O gateway injeta o x-internal-token (defesa em profundidade, igual ao
// marketing). DEVE bater com o INTERNAL_API_TOKEN do helpdesk.
const HELPDESK_URL = process.env.HELPDESK_URL ?? 'http://localhost:3013'
const HELPDESK_INTERNAL_TOKEN = process.env.HELPDESK_INTERNAL_TOKEN ?? ''
const helpdeskInternalTransforms = HELPDESK_INTERNAL_TOKEN
  ? [
      {
        type: 'header-inject' as const,
        options: { headers: { 'x-internal-token': HELPDESK_INTERNAL_TOKEN } },
      },
    ]
  : []
if (!HELPDESK_INTERNAL_TOKEN && process.env.NODE_ENV !== 'test') {
  console.warn(
    '[gateway] HELPDESK_INTERNAL_TOKEN ausente — as rotas /helpdesk/* responderão 401 (o serviço exige o token interno)',
  )
}
// O helpdesk como consumer HMAC de borda (aviso por e-mail da resposta a um chamado
// do PORTAL via /messaging/send). Condicional, igual aos demais — sem a env o
// consumer não existe. DEVE bater com o HELPDESK_HMAC_SECRET do helpdesk.
const HELPDESK_HMAC_SECRET = process.env.HELPDESK_HMAC_SECRET ?? ''
const HELPDESK_ALLOWED_CIDRS = (process.env.HELPDESK_ALLOWED_CIDRS ?? '0.0.0.0/0,::/0')
  .split(',')
  .map((c) => c.trim())
  .filter(Boolean)

// Indicações e bolsas (@sistemazero/referrals): embaixadores, códigos e a Bolsa
// do Primeiro Jogo (fases futuras: atribuição ?ref + carteira de créditos). O
// gateway injeta o x-internal-token em TODAS as rotas /referrals/* (defesa em
// profundidade). DEVE bater com o INTERNAL_API_TOKEN do referrals. O consumer
// HMAC `referrals` é como o serviço chama /messaging/send e
// /auth/internal/{ensure-buyer,password-tokens} (e /members/webhooks/grant-manual).
const REFERRALS_URL = process.env.REFERRALS_URL ?? 'http://localhost:3012'
const REFERRALS_INTERNAL_TOKEN = process.env.REFERRALS_INTERNAL_TOKEN ?? ''
const referralsInternalTransforms = REFERRALS_INTERNAL_TOKEN
  ? [
      {
        type: 'header-inject' as const,
        options: { headers: { 'x-internal-token': REFERRALS_INTERNAL_TOKEN } },
      },
    ]
  : []
const REFERRALS_HMAC_SECRET = process.env.REFERRALS_HMAC_SECRET ?? ''
const REFERRALS_ALLOWED_CIDRS = (process.env.REFERRALS_ALLOWED_CIDRS ?? '0.0.0.0/0,::/0')
  .split(',')
  .map((c) => c.trim())
  .filter(Boolean)

const sharedResilience = {
  loadBalancer: 'round-robin' as const,
  timeoutMs: 15_000,
  circuitBreaker: { enabled: true, failureRate: 0.5, minThroughput: 20, cooldownMs: 10_000 },
  retry: { maxRetries: 1, baseDelayMs: 50, maxDelayMs: 1_000 },
}

// Teto de corpo p/ rotas públicas de JSON pequeno (login/OTP/quote/webhooks de
// pagamento): AFINA o teto global (`MAX_REQUEST_BODY_BYTES`, 9 MB por causa do lote do
// relevo dos cenários) — 64 KB já é generoso p/ esses payloads e corta abuso barato em
// rota sem auth.
const SMALL_JSON_BODY_BYTES = 64 * 1024
// Entrega do bloco de Pinta e do de Molda: o documento inteiro (o members recusa acima de 1,8
// milhão de caracteres, com mensagem) mais o recado. 2 MB + 32 KB, o mesmo teto das outras rotas
// de projeto grande (`maxBffRequestBytes` do Pro), abaixo dos 2 MiB que o members aceita.
const LESSON_ART_SUBMISSION_BODY_BYTES = 2_032_768
// Arquipélago Vagalume (@sistemazero/arquipelago-api). SEM default de propósito: sem
// ARQUIPELAGO_URL o serviço e as rotas não existem (o jogo é um rollout à parte). O token
// interno DEVE bater com o INTERNAL_API_TOKEN do serviço.
const ARQUIPELAGO_INTERNAL_TOKEN = process.env.ARQUIPELAGO_INTERNAL_TOKEN ?? ''
// Uma variável do JOGO nunca derruba a plataforma: URL inválida ou sem o token interno = o jogo
// fica fora do gateway, com aviso no boot (o serviço recusaria tudo sem o token).
const ARQUIPELAGO_URL = (() => {
  const url = process.env.ARQUIPELAGO_URL?.trim() ?? ''
  if (!url) return ''
  try {
    new URL(url)
  } catch {
    console.warn('[gateway] ARQUIPELAGO_URL inválida: as rotas /arquipelago/* ficam desligadas')
    return ''
  }
  if (!ARQUIPELAGO_INTERNAL_TOKEN && process.env.NODE_ENV === 'production') {
    console.warn(
      '[gateway] ARQUIPELAGO_INTERNAL_TOKEN ausente: as rotas /arquipelago/* ficam desligadas',
    )
    return ''
  }
  return url
})()
const arquipelagoInternalTransforms = ARQUIPELAGO_INTERNAL_TOKEN
  ? [
      {
        type: 'header-inject' as const,
        options: { headers: { 'x-internal-token': ARQUIPELAGO_INTERNAL_TOKEN } },
      },
    ]
  : []

// Tutoriais do "Como fazer": passos em markdown + import em lote. É ESTE teto que vale (o do
// members é maior); o lote inicial tem ~35 KB. Subir aqui quando a biblioteca crescer.
const HELP_JSON_BODY_BYTES = 512 * 1024

const config: GatewayConfigInput = {
  defaultVersion: 'v1',
  // CORS global. O funil chama o gateway server-to-server (sem Origin), então não
  // precisa liberar origem; mantenha restritivo se algum dia expor ao browser.
  cors: { origins: ['*'], credentials: false },
  consumers: [
    ...(MESSAGING_HMAC_SECRET
      ? [
          {
            id: 'messaging',
            hmacSecret: MESSAGING_HMAC_SECRET,
            allowedCidrs: ['0.0.0.0/0', '::/0'],
            allowedRouteIds: [PARENT_REPORT_SOURCE_ROUTE_ID],
          },
        ]
      : []),
    // Credencial própria do Payments: não concede operações de outros serviços.
    ...(PAYMENTS_HMAC_SECRET
      ? [
          {
            id: 'payments',
            hmacSecret: PAYMENTS_HMAC_SECRET,
            allowedCidrs: PAYMENTS_ALLOWED_CIDRS,
            allowedRouteIds: [
              'messaging-send',
              'messaging-message-get',
              'messaging-message-suppress',
              'messaging-intent-suppress',
              FAMILY_PAUSE_RETURN_ROUTE_ID,
              // Conferência de mensalidades: o Auth confirma a sessão do operador a cada leitura.
              'auth-early-exit-own-session',
              // Mesa da família, lote 6: a família da conta e os contatos dos adultos (avisos).
              'auth-internal-family-commerce-authority',
              'auth-internal-users-emails',
            ],
          },
        ]
      : []),
    // O funil como cliente HMAC de borda do gateway. Segredo via FUNNEL_HMAC_SECRET.
    {
      id: 'funnel',
      hmacSecret: FUNNEL_HMAC_SECRET,
      allowedCidrs: FUNNEL_ALLOWED_CIDRS,
    },
    // O auth como cliente HMAC de borda (envio de e-mail via /messaging/send).
    // Condicional: sem AUTH_HMAC_SECRET o consumer não existe (o boot exige ≥16
    // chars) — e o auth, sem o segredo, usa o cliente no-op de qualquer forma.
    ...(AUTH_HMAC_SECRET
      ? [
          {
            id: 'auth',
            hmacSecret: AUTH_HMAC_SECRET,
            allowedCidrs: AUTH_ALLOWED_CIDRS,
          },
        ]
      : []),
    // O fiscal como consumer HMAC de borda (e-mail da NFS-e via /messaging/send).
    ...(FISCAL_HMAC_SECRET
      ? [
          {
            id: 'fiscal',
            hmacSecret: FISCAL_HMAC_SECRET,
            allowedCidrs: FISCAL_ALLOWED_CIDRS,
          },
        ]
      : []),
    // O members como consumer HMAC de borda (report semanal dos pais via
    // /messaging/send). Condicional, igual ao auth/fiscal.
    ...(MEMBERS_HMAC_SECRET
      ? [
          {
            id: 'members',
            hmacSecret: MEMBERS_HMAC_SECRET,
            allowedCidrs: MEMBERS_ALLOWED_CIDRS,
          },
        ]
      : []),
    ...(MEMBER_SHELL_HMAC_SECRET
      ? [
          {
            id: 'member-shell',
            hmacSecret: MEMBER_SHELL_HMAC_SECRET,
            allowedCidrs: MEMBER_SHELL_ALLOWED_CIDRS,
          },
        ]
      : []),
    ...(AI_HMAC_SECRET
      ? [
          {
            id: 'ai',
            hmacSecret: AI_HMAC_SECRET,
            allowedCidrs: AI_ALLOWED_CIDRS,
            allowedRouteIds: ['auth-early-exit-own-session'],
          },
        ]
      : []),
    ...(ADMIN_HMAC_SECRET
      ? [
          {
            id: ACTIVITY_MATERIAL_CONFIRM_CONSUMER,
            hmacSecret: ADMIN_HMAC_SECRET,
            allowedCidrs: ADMIN_ALLOWED_CIDRS,
            // Só a confirmação de material: o Admin não ganha outras rotas por HMAC.
            allowedRouteIds: ['members-activity-libraries-internal-material-confirm'],
          },
        ]
      : []),
    // O referrals como consumer HMAC de borda (bolsa: ensure-buyer/password-tokens
    // no auth, grant-manual no members, e-mails via /messaging/send). Condicional.
    ...(REFERRALS_HMAC_SECRET
      ? [
          {
            id: 'referrals',
            hmacSecret: REFERRALS_HMAC_SECRET,
            allowedCidrs: REFERRALS_ALLOWED_CIDRS,
          },
        ]
      : []),
    // O marketing como consumer HMAC de borda (lembrete de publicação manual
    // via /messaging/send). Condicional, igual aos demais.
    ...(MARKETING_HMAC_SECRET
      ? [
          {
            id: 'marketing',
            hmacSecret: MARKETING_HMAC_SECRET,
            allowedCidrs: MARKETING_ALLOWED_CIDRS,
          },
        ]
      : []),
    // O helpdesk como consumer HMAC de borda (aviso por e-mail da resposta a chamado
    // do portal via /messaging/send). Condicional, igual aos demais.
    ...(HELPDESK_HMAC_SECRET
      ? [
          {
            id: 'helpdesk',
            hmacSecret: HELPDESK_HMAC_SECRET,
            allowedCidrs: HELPDESK_ALLOWED_CIDRS,
          },
        ]
      : []),
  ],
  services: {
    payments: {
      name: 'payments',
      upstreamGroups: {
        default: [{ url: PAYMENTS_URL, healthCheckPath: '/health' }],
      },
      loadBalancer: 'p2c-ewma',
      timeoutMs: 15_000,
      circuitBreaker: { enabled: true, failureRate: 0.5, minThroughput: 20, cooldownMs: 10_000 },
      retry: { maxRetries: 1, baseDelayMs: 50, maxDelayMs: 1_000 },
    },
    funnel: {
      name: 'funnel',
      upstreamGroups: {
        default: [{ url: FUNNEL_URL, healthCheckPath: '/health' }],
      },
      ...sharedResilience,
    },
    // Serviço de identidade (IdP): registro/login + emissão de JWT.
    auth: {
      name: 'auth',
      upstreamGroups: {
        default: [{ url: AUTH_URL, healthCheckPath: '/health' }],
      },
      ...sharedResilience,
    },
    // Catálogo: produtos, combos e ofertas (fonte da verdade comercial) + entitlements.
    catalog: {
      name: 'catalog',
      upstreamGroups: {
        default: [{ url: CATALOG_URL, healthCheckPath: '/readyz' }],
      },
      ...sharedResilience,
    },
    // Área de membros: matrícula/entitlement, cursos e progresso (consumo do aluno).
    members: {
      name: 'members',
      upstreamGroups: {
        default: [{ url: MEMBERS_URL, healthCheckPath: '/health' }],
      },
      ...sharedResilience,
    },
    // Mensageria: envio transacional de e-mail (SendGrid) e WhatsApp (Evolution).
    messaging: {
      name: 'messaging',
      upstreamGroups: {
        default: [{ url: MESSAGING_URL, healthCheckPath: '/health' }],
      },
      ...sharedResilience,
    },
    // Serviço fiscal: NFS-e automática pós-garantia (admin-only via gateway).
    fiscal: {
      name: 'fiscal',
      upstreamGroups: {
        default: [{ url: FISCAL_URL, healthCheckPath: '/healthz' }],
      },
      ...sharedResilience,
    },
    // Indicações e bolsas: embaixadores + Bolsa do Primeiro Jogo (admin via JWT;
    // landings do funil via HMAC de borda do consumer `funnel`).
    referrals: {
      name: 'referrals',
      upstreamGroups: {
        default: [{ url: REFERRALS_URL, healthCheckPath: '/healthz' }],
      },
      ...sharedResilience,
    },
    // Comunidade em fórum: servidores/canais/tópicos/comentários + moderação.
    hub: {
      name: 'hub',
      upstreamGroups: {
        default: [{ url: HUB_URL, healthCheckPath: '/health' }],
      },
      ...sharedResilience,
    },
    // Marketing digital: pipeline de conteúdo, publicações, mídia e métricas.
    marketing: {
      name: 'marketing',
      upstreamGroups: {
        default: [{ url: MARKETING_URL, healthCheckPath: '/health' }],
      },
      ...sharedResilience,
    },
    // Help desk com IA: tickets do Gmail, base de conhecimento e rascunhos para revisão humana.
    helpdesk: {
      name: 'helpdesk',
      upstreamGroups: {
        default: [{ url: HELPDESK_URL, healthCheckPath: '/health' }],
      },
      ...sharedResilience,
    },
  },
  routes: [
    ...parentReportGatewayRoutes({
      members: membersInternalTransforms,
      messaging: messagingInternalTransforms,
    }),
    // Funil → gateway (HMAC de borda) → payments (gateway re-assina).
    {
      id: 'payments-create',
      methods: ['POST'],
      pathPattern: '/payments',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['hmac'] },
      upstreamAuth: 'resign',
      // Criação síncrona de cobrança chama a Efí (mTLS + OAuth + cob + QR). No 1º
      // checkout pós-restart (cache frio) isso pode passar dos 15s do default →
      // 504/502. Damos folga aqui (o payments tem seu próprio timeout/retry interno).
      timeoutMs: 35_000,
      // ⚠️ Todo o funil é UM principal (`funnel`) → este teto é o limite AGREGADO
      // de checkouts do produto (10/s). O payments tem o próprio rate limit por
      // consumidor; aqui é proteção contra runaway, não controle de capacidade.
      rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'payments-get',
      methods: ['GET'],
      pathPattern: '/payments/:id',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['hmac'] },
      upstreamAuth: 'resign',
      // Teto AGREGADO do polling de status de TODOS os compradores pendentes
      // (funil = um principal): 50/s comporta ~150 PIX pendentes simultâneos
      // pollando a cada 3s — dimensionado p/ pico de lançamento.
      rateLimit: { max: 3000, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'payments-lookup',
      methods: ['POST'],
      pathPattern: '/payments/lookup',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['funnel'] },
      upstreamAuth: 'resign',
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    // Assinatura de cartão (checkout recorrente do funil). Mesmo perfil do
    // `payments-create` (HMAC de borda + resign); o path repassa como está —
    // o payments serve `POST /subscriptions` direto. Síncrona na Efí (plano +
    // assinatura + 1ª cobrança) → mesma folga de timeout do create.
    {
      id: 'payments-subscriptions-create',
      methods: ['POST'],
      pathPattern: '/subscriptions',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['hmac'] },
      upstreamAuth: 'resign',
      timeoutMs: 35_000,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'member-checkout-subscription-state',
      methods: ['GET'],
      pathPattern: '/subscriptions/:id',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['funnel'] },
      upstreamAuth: 'resign',
      rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
    },
    // Famílias e Escolas, lote 15: a troca de plano da família cancela a assinatura antiga
    // (origem `PLAN_CHANGE`; corpo `{origin, accountId, planChangeId}`). Só o funil; o payments
    // confirma na Efí (por isso o prazo do `payments-create`). Sem `audit`: é S2S, e a trilha fica
    // na auditoria de cancelamento do payments. Não colide com o GET `/subscriptions/:id` (o
    // `/cancel` é um segmento a mais).
    {
      id: 'member-checkout-subscription-cancel',
      methods: ['POST'],
      pathPattern: '/subscriptions/:id/cancel',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['funnel'] },
      upstreamAuth: 'resign',
      timeoutMs: 35_000,
      maxBodyBytes: 1024,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // ── Admin de pagamentos (painel @sistemazero/admin) ──────────────────────
    // LEITURA + ações (estorno/cancelar) para o dono operar. JWT + RBAC no gateway
    // (admin/staff); o payments confere os X-Auth-* (requireAdmin, defesa em
    // profundidade). SEM `resign`: o default strip-a as credenciais do cliente e
    // injeta X-Auth-User-* (≠ das rotas consumer `/payments`,`/payments/:id`, HMAC).
    // Caminho `/payments/admin/*` (≥3 segmentos) NÃO colide com `/payments/:id`.
    {
      id: 'payments-admin-list',
      methods: ['GET'],
      pathPattern: '/payments/admin/payments',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: paymentsInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'payments-admin-get',
      methods: ['GET'],
      pathPattern: '/payments/admin/payments/:id',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: paymentsInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'payments-admin-subscriptions-list',
      methods: ['GET'],
      pathPattern: '/payments/admin/subscriptions',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: paymentsInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'payments-admin-subscription-get',
      methods: ['GET'],
      pathPattern: '/payments/admin/subscriptions/:id',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: paymentsInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'payments-admin-stats',
      methods: ['GET'],
      pathPattern: '/payments/admin/stats',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: paymentsInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Série diária do painel "Gestão de vendas". Rota PRÓPRIA: o matcher exige
    // igualdade de nº de segmentos (sem prefix matching), então `/stats` não cobre.
    {
      id: 'payments-admin-stats-daily',
      methods: ['GET'],
      pathPattern: '/payments/admin/stats/daily',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: paymentsInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Recorrência (ativas por intervalo + MRR + churn) — cards do painel.
    {
      id: 'payments-admin-stats-subscriptions',
      methods: ['GET'],
      pathPattern: '/payments/admin/stats/subscriptions',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: paymentsInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'payments-admin-ops',
      methods: ['GET'],
      pathPattern: '/payments/admin/ops',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: paymentsInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Ações (escrita): estorno e cancelamento. Admin+; staff acompanha, mas não
    // executa mutações financeiras. Rate limit mais baixo.
    {
      id: 'payments-admin-refund',
      methods: ['POST'],
      pathPattern: '/payments/admin/payments/:id/refund',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: paymentsInternalTransforms,
      // Corpo opcional: só a conferência do curso já usado (`courseCreditAcknowledgment`).
      maxBodyBytes: 1024,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    {
      id: 'payments-admin-subscription-cancel',
      methods: ['DELETE'],
      pathPattern: '/payments/admin/subscriptions/:id',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: paymentsInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    ...subscriptionRecoveryRoutes(paymentsInternalTransforms),
    // ── Minhas compras (app community — self-service do COMPRADOR) ──────────
    {
      id: 'payments-admin-recovery-policy-read',
      methods: ['GET'],
      pathPattern: '/payments/admin/subscription-recovery/policy',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: paymentsInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'payments-admin-recovery-policy-write',
      methods: ['PUT'],
      pathPattern: '/payments/admin/subscription-recovery/policy',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: paymentsInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
      audit: {},
    },
    // JWT obrigatório (qualquer conta ativa, inclusive `customer` — sem `roles`).
    // O gateway injeta X-Auth-User-* (inclui o e-mail) e o payments filtra as
    // compras por `customer->>'email'` = e-mail das claims. O literal `my` vence
    // o param `:id` na especificidade do matcher (não colide com a rota HMAC).
    {
      id: 'payments-my-list',
      methods: ['GET'],
      pathPattern: '/payments/my',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: paymentsInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'payments-my-get',
      methods: ['GET'],
      pathPattern: '/payments/my/:id',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: paymentsInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    // "Minhas assinaturas" (community /compras + Área dos pais do kids). O
    // literal `subscriptions` vence o param `/payments/my/:id` (coberto no
    // route-registry test). Cancelar é MUTANTE → audit.
    {
      id: 'payments-my-subscriptions',
      methods: ['GET'],
      pathPattern: '/payments/my/subscriptions',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: paymentsInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'payments-my-subscription-cancel',
      methods: ['DELETE'],
      pathPattern: '/payments/my/subscriptions/:id',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: paymentsInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    {
      // Proposta Família: pausa mensal (cancela a renovação e agenda o lembrete de 30 ou 60 dias).
      id: 'payments-my-subscription-pause',
      methods: ['POST'],
      pathPattern: '/payments/my/subscriptions/:id/pause',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: paymentsInternalTransforms,
      maxBodyBytes: 1024,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    // Mesa da família, lote 6: a cobrança da família. Qualquer adulto atual vê a assinatura do
    // pacote e pausa ou cancela a renovação; a família vem do Auth pela conta (o payments chama
    // `billing_view_scope`), nunca do corpo nem da query. Literal `family-subscriptions` vence
    // o param `/payments/my/:id`. Pausar e cancelar pedem login recente (no payments).
    // As leituras da família pedem o Auth (escopo e contatos) por um balde agregado do consumidor
    // `payments`: o limite por pessoa é baixo para ninguém esgotar o balde de todas as famílias.
    {
      id: 'payments-my-family-subscriptions',
      methods: ['GET'],
      pathPattern: '/payments/my/family-subscriptions',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: paymentsInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    {
      // O histórico da família (o Família chama `/api/payments/my?scope=family`; o BFF troca pela
      // rota própria para o limite menor valer). Literal vence o param `/payments/my/:id`.
      id: 'payments-my-family-payments',
      methods: ['GET'],
      pathPattern: '/payments/my/family-payments',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: paymentsInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'payments-my-family-subscription-cancel',
      methods: ['DELETE'],
      pathPattern: '/payments/my/family-subscriptions/:id',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: paymentsInternalTransforms,
      maxBodyBytes: 1024,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    {
      id: 'payments-my-family-subscription-pause',
      methods: ['POST'],
      pathPattern: '/payments/my/family-subscriptions/:id/pause',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: paymentsInternalTransforms,
      maxBodyBytes: 1024,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    {
      id: 'payments-my-card-config',
      methods: ['GET'],
      pathPattern: '/payments/my/card-config',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: paymentsInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'payments-my-card-intent-read',
      methods: ['GET'],
      pathPattern: '/payments/my/subscriptions/:id/card-intents',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: paymentsInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'payments-my-card-intent-create',
      methods: ['POST'],
      pathPattern: '/payments/my/subscriptions/:id/card-intents',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: paymentsInternalTransforms,
      maxBodyBytes: 1024,
      rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    {
      id: 'payments-my-card-intent-status',
      methods: ['GET'],
      pathPattern: '/payments/my/subscriptions/:id/card-intents/:intentId',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: paymentsInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'payments-my-card-update',
      methods: ['POST'],
      pathPattern: '/payments/my/subscriptions/:id/card-intents/:intentId',
      service: 'payments',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: paymentsInternalTransforms,
      maxBodyBytes: 1024,
      rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    // payments → gateway → funil. O gateway valida a assinatura do webhook
    // (verify-webhook), injeta o token interno e reescreve o path para /api/...
    {
      id: 'webhooks-payments',
      methods: ['POST'],
      pathPattern: '/webhooks/payments',
      service: 'funnel',
      auth: 'public',
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 600, windowMs: 60_000, by: 'ip' },
      transforms: [
        { type: 'verify-webhook', options: { secretEnvVar: 'GATEWAY_HMAC_SECRET' } },
        {
          type: 'header-inject',
          options: { headers: { 'x-internal-token': FUNNEL_INTERNAL_TOKEN } },
        },
        { type: 'path-rewrite', options: { addPrefix: '/api' } },
      ],
    },
    {
      id: 'funnel-marketing-attribution',
      methods: ['POST'],
      pathPattern: '/funnel/internal/marketing-attribution',
      service: 'funnel',
      auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['marketing'] },
      maxBodyBytes: 8192,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      transforms: [
        {
          type: 'header-inject',
          options: { headers: { 'x-internal-token': FUNNEL_INTERNAL_TOKEN } },
        },
        { type: 'path-rewrite', options: { stripPrefix: '/funnel', addPrefix: '/api' } },
      ],
    },

    {
      id: 'member-gift',
      methods: ['POST'],
      pathPattern: '/referrals/internal/member-gifts',
      service: 'referrals',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: referralsInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'member-commerce',
      methods: ['POST'],
      pathPattern: '/funnel/internal/commerce/:action',
      service: 'funnel',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: [
        {
          type: 'header-inject',
          options: { headers: { 'x-internal-token': FUNNEL_INTERNAL_TOKEN } },
        },
        { type: 'path-rewrite', options: { stripPrefix: '/funnel', addPrefix: '/api' } },
      ],
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 1200, windowMs: 60_000, by: 'principal' },
      // Lote 15 (Famílias e Escolas): o `status` e o `pay` com a conclusão da troca de plano depois
      // do pagamento (cancelar a assinatura antiga) passam dos 15 s de sempre. O `enroll-existing-plan`
      // do lote 14 saiu no E1 do Sistema Zero Escola (04/12/2026); o prazo fica.
      timeoutMs: 45_000,
    },
    {
      id: 'member-promotions',
      methods: ['GET'],
      pathPattern: '/catalog/member-promotions',
      service: 'catalog',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'member-commerce-access',
      methods: ['GET'],
      pathPattern: '/members/commerce/access',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'member-commerce-internal-access',
      methods: ['GET'],
      pathPattern: '/members/internal/commerce/access',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['funnel'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Kids: conferência da sessão pelo BFF. ⚠️ Assinada por HMAC (consumer `member-shell`):
    // com principal autenticado ela sai do limite ANÔNIMO global por IP, que derrubava
    // escolas e CGNAT (centenas de crianças atrás do mesmo IP → 429 → 503 no Kids). O teto
    // da rota é por PRINCIPAL (o agregado do BFF), dimensionado como disjuntor. Sem a
    // assinatura (dev sem MEMBER_SHELL_HMAC_SECRET) a chamada segue anônima, sob o limite
    // global por IP. O passthrough preserva o Bearer; o JWT do gateway não roda aqui (a
    // própria rota É a introspecção, sem recursão).
    {
      id: 'auth-kids-session-validate',
      methods: ['POST'],
      pathPattern: '/auth/kids/session/validate',
      service: 'auth',
      auth: {
        required: false,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      upstreamAuth: 'passthrough',
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 30_000, windowMs: 60_000, by: 'principal' },
    },
    ...(['kids', 'family'] as const).map((scope) => ({
      id: `auth-${scope}-access-help`,
      methods: ['GET', 'POST'] as ('GET' | 'POST')[],
      pathPattern: `/auth/${scope}/access-help`,
      service: 'auth',
      auth: { required: true as const, mode: 'any' as const, strategies: ['jwt' as const] },
      authorize: { statuses: ['active' as const] },
      upstreamAuth: 'passthrough' as const,
      transforms: authInternalTransforms,
      maxBodyBytes: 1024,
      rateLimit: { max: 30, windowMs: 60000, by: 'principal' as const },
    })),
    // Autoedição do aluno: JWT na borda, Bearer original e sessão/escopo atuais no Auth.
    ...(['GET', 'PATCH'] as const).map((method) => ({
      id: `auth-kids-profile-${method.toLowerCase()}`,
      methods: [method],
      pathPattern: '/auth/kids/profile/details',
      service: 'auth',
      auth: { required: true as const, mode: 'any' as const, strategies: ['jwt' as const] },
      authorize: { statuses: ['active' as const] },
      upstreamAuth: 'passthrough' as const,
      transforms: authInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: method === 'GET' ? 120 : 30, windowMs: 60_000, by: 'principal' as const },
      ...(method === 'PATCH' ? { audit: {} } : {}),
    })),
    // Kids: estas rotas verificam a sessão/credencial no Auth. O passthrough
    // preserva o Bearer; introspecção não usa JWT no gateway para evitar recursão.
    ...[
      'grants/list',
      'grants',
      'pin',
      'device',
      'redeem',
      'enter',
      'suspend',
      'disconnect',
      'forget',
    ].map((path) => ({
      id: `auth-kids-${path.replaceAll('/', '-')}`,
      methods: ['POST' as const],
      pathPattern: `/auth/kids/${path}`,
      service: 'auth',
      auth: 'public' as const,
      upstreamAuth: 'passthrough' as const,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: {
        max: path === 'redeem' ? 10 : 120,
        windowMs: 60_000,
        by: 'ip' as const,
      },
    })),
    {
      id: 'auth-kids-grant-update',
      methods: ['PATCH'],
      pathPattern: '/auth/kids/grants/:id',
      service: 'auth',
      auth: 'public',
      upstreamAuth: 'passthrough',
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 60, windowMs: 60_000, by: 'ip' },
    },
    // Desktop pairing: Auth validates the browser identity and single-use PKCE grant.
    ...['pairings', 'pairings/describe', 'pairings/approve', 'pairings/exchange'].map<
      NonNullable<GatewayConfigInput['routes']>[number]
    >((path) => ({
      id: `auth-desktop-${path.replaceAll('/', '-')}`,
      methods: ['POST'],
      pathPattern: `/auth/desktop/${path}`,
      service: 'auth',
      auth: 'public' as const,
      upstreamAuth: 'passthrough' as const,
      maxBodyBytes: 4096,
      rateLimit: {
        max: path === 'pairings/exchange' ? 60 : 20,
        windowMs: 60_000,
        by: 'ip' as const,
      },
    })),
    {
      id: 'auth-desktop-session',
      methods: ['POST'],
      pathPattern: '/auth/desktop/session/validate',
      service: 'auth',
      auth: 'public',
      upstreamAuth: 'passthrough',
      rateLimit: { max: 300, windowMs: 60_000, by: 'ip' },
    },
    {
      id: 'auth-desktop-access',
      methods: ['POST'],
      pathPattern: '/auth/desktop/session/access',
      service: 'auth',
      auth: 'public',
      upstreamAuth: 'passthrough',
      rateLimit: { max: 300, windowMs: 60_000, by: 'ip' },
    },
    {
      id: 'auth-desktop-disconnect',
      methods: ['POST'],
      pathPattern: '/auth/desktop/session/disconnect',
      service: 'auth',
      auth: 'public',
      upstreamAuth: 'passthrough',
      rateLimit: { max: 30, windowMs: 60_000, by: 'ip' },
    },
    {
      id: 'auth-desktop-devices',
      methods: ['GET'],
      pathPattern: '/auth/desktop/devices',
      service: 'auth',
      auth: 'public',
      upstreamAuth: 'passthrough',
      rateLimit: { max: 60, windowMs: 60_000, by: 'ip' },
    },
    {
      id: 'auth-desktop-revoke',
      methods: ['DELETE'],
      pathPattern: '/auth/desktop/devices/:id',
      service: 'auth',
      auth: 'public',
      upstreamAuth: 'passthrough',
      rateLimit: { max: 20, windowMs: 60_000, by: 'ip' },
    },
    // Stable browser session: Auth consumes the initial login refresh once;
    // subsequent BFF requests resolve the revocable credential without rotation.
    ...(['exchange', 'access', 'disconnect'] as const).map<
      NonNullable<GatewayConfigInput['routes']>[number]
    >((action) => ({
      id: `auth-browser-${action}`,
      methods: ['POST'],
      pathPattern: `/auth/browser/session/${action}`,
      service: 'auth',
      auth: 'public',
      upstreamAuth: 'passthrough',
      maxBodyBytes: 4096,
      rateLimit: { max: action === 'access' ? 300 : 30, windowMs: 60_000, by: 'ip' },
    })),
    // ── Identidade (@sistemazero/auth) ──────────────────────────────────────
    // O IdP é a autoridade da sua própria auth: o gateway só ROTEIA (+ rate limit
    // por IP contra brute-force) e repassa o corpo/headers (`passthrough` mantém o
    // Authorization do /me chegando ao serviço). Cadastro/login são públicos.
    {
      id: 'auth-register',
      methods: ['POST'],
      pathPattern: '/auth/register',
      service: 'auth',
      auth: 'public',
      upstreamAuth: 'passthrough',
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 20, windowMs: 60_000, by: 'ip' },
    },
    {
      id: 'auth-login',
      methods: ['POST'],
      pathPattern: '/auth/login',
      service: 'auth',
      auth: 'public',
      upstreamAuth: 'passthrough',
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 20, windowMs: 60_000, by: 'ip' },
    },
    {
      id: 'auth-refresh',
      methods: ['POST'],
      pathPattern: '/auth/refresh',
      service: 'auth',
      auth: 'public',
      upstreamAuth: 'passthrough',
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 60, windowMs: 60_000, by: 'ip' },
    },
    {
      id: 'auth-logout',
      methods: ['POST'],
      pathPattern: '/auth/logout',
      service: 'auth',
      auth: 'public',
      upstreamAuth: 'passthrough',
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 60, windowMs: 60_000, by: 'ip' },
    },
    {
      id: 'auth-me',
      methods: ['GET'],
      pathPattern: '/auth/me',
      service: 'auth',
      auth: 'public',
      // passthrough: o Authorization (Bearer) precisa chegar ao auth, que o verifica.
      upstreamAuth: 'passthrough',
      rateLimit: { max: 120, windowMs: 60_000, by: 'ip' },
    },
    {
      id: 'auth-staff-operations',
      methods: ['POST'],
      pathPattern: '/auth/staff/operations',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      upstreamAuth: 'passthrough',
      maxBodyBytes: 2_032_768,
      timeoutMs: 65_000,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    // "Esqueci minha senha": rate limit AGRESSIVO por IP (anti-enumeração/spam de
    // e-mail). O auth responde SEMPRE 200; o e-mail é enviado via messaging.
    {
      id: 'auth-forgot-password',
      methods: ['POST'],
      pathPattern: '/auth/forgot-password',
      service: 'auth',
      auth: 'public',
      upstreamAuth: 'passthrough',
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 5, windowMs: 60_000, by: 'ip' },
    },
    // Redefinição/definição de senha por token single-use (reset + 1º acesso).
    {
      id: 'auth-reset-password',
      methods: ['POST'],
      pathPattern: '/auth/reset-password',
      service: 'auth',
      auth: 'public',
      upstreamAuth: 'passthrough',
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 20, windowMs: 60_000, by: 'ip' },
    },
    // OTP: pede um código por e-mail. Rate limit AGRESSIVO por IP (anti-enumeração/
    // spam de e-mail); o auth responde SEMPRE 200.
    {
      id: 'auth-otp-request',
      methods: ['POST'],
      pathPattern: '/auth/otp/request',
      service: 'auth',
      auth: 'public',
      upstreamAuth: 'passthrough',
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 5, windowMs: 60_000, by: 'ip' },
    },
    // OTP: verifica o código e loga (passwordless). Limite por IP cobre o brute-force
    // do código (o auth também trava por tentativas no código).
    {
      id: 'auth-otp-verify',
      methods: ['POST'],
      pathPattern: '/auth/otp/verify',
      service: 'auth',
      auth: 'public',
      upstreamAuth: 'passthrough',
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 20, windowMs: 60_000, by: 'ip' },
    },
    // Recuperação de senha por OTP (consome o código + define a nova senha).
    {
      id: 'auth-password-reset-otp',
      methods: ['POST'],
      pathPattern: '/auth/password/reset-otp',
      service: 'auth',
      auth: 'public',
      upstreamAuth: 'passthrough',
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 20, windowMs: 60_000, by: 'ip' },
    },
    // Self-service de perfil (app community): o gateway TAMBÉM verifica o JWT para
    // materializar `ctx.user` e aplicar a barreira de impersonação. `passthrough`
    // preserva o mesmo Bearer para a defesa em profundidade do próprio auth.
    {
      id: 'auth-me-update',
      methods: ['PATCH'],
      pathPattern: '/auth/me',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      upstreamAuth: 'passthrough',
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    // Troca de senha logado (exige a senha atual; revoga as sessões no auth).
    {
      id: 'auth-me-password',
      methods: ['POST'],
      pathPattern: '/auth/me/password',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      upstreamAuth: 'passthrough',
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
    },
    // Confirmar de novo quem está na sessão regular (senha ou código), antes das ações sensíveis
    // do responsável. O Auth confere a própria sessão pelo Bearer; o teto por conta segura a
    // tentativa de adivinhar a senha (a falha também vai ao log do Auth).
    {
      id: 'auth-session-step-up',
      methods: ['POST'],
      pathPattern: '/auth/session/step-up',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      upstreamAuth: 'passthrough',
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 5, windowMs: 60_000, by: 'principal' },
    },
    // O código de confirmação vai só para o e-mail da própria sessão.
    {
      id: 'auth-session-step-up-request',
      methods: ['POST'],
      pathPattern: '/auth/session/step-up/request',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      upstreamAuth: 'passthrough',
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 3, windowMs: 60_000, by: 'principal' },
    },
    // Token de DEFINIÇÃO de senha do 1º acesso pós-compra (S2S: funil → auth).
    // HMAC de borda (consumer `funnel`) + injeção do token interno do auth
    // (defesa em profundidade, igual ao members/messaging). SEM `resign`.
    {
      id: 'auth-internal-password-token',
      methods: ['POST'],
      pathPattern: '/auth/internal/password-tokens',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['hmac'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'auth-internal-staff-directory',
      methods: ['POST'],
      pathPattern: '/auth/internal/staff-directory',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['marketing'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 120, windowMs: 60000, by: 'principal' },
    },
    // Garante o usuário do comprador (novo/recorrente) no pós-pagamento e devolve o
    // `userId` — destrava a concessão ao comprador recorrente. Mesma proteção S2S do
    // password-token (HMAC do funil + injeção do `x-internal-token`). SEM `resign`.
    {
      id: 'auth-internal-ensure-buyer',
      methods: ['POST'],
      pathPattern: '/auth/internal/ensure-buyer',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['hmac'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      // P1-02 → P1-05: família de quem compra, gestão para escolher perfis e perfis admitidos.
      id: 'auth-internal-family-commerce-authority',
      methods: ['POST'],
      pathPattern: '/auth/internal/family-commerce-authority',
      service: 'auth',
      // Mesa da família, lote 6: o payments lê `billing_view_scope` (a cobrança da família).
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['funnel', 'payments'],
      },
      transforms: authInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 1200, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'auth-activity-demo-retention-recipient',
      methods: ['POST'],
      pathPattern: '/auth/internal/activity-demo-retention-recipient',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['members'] },
      transforms: authInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      // Proposta Família, avisos de 30 e 7 dias do plano de 12 meses: e-mail e primeiro nome de
      // quem comprou, em lotes de até 100 contas. Só por HMAC; nunca JWT nem criança. Desde o lote
      // 6 da Mesa da família também o payments (os avisos de pausa e cancelamento aos adultos e o
      // histórico da família); o limite é por consumidor e subiu para o histórico caber.
      id: 'auth-internal-users-emails',
      methods: ['POST'],
      pathPattern: '/auth/internal/users/emails',
      service: 'auth',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['funnel', 'payments'],
      },
      transforms: authInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'auth-jwks',
      methods: ['GET'],
      pathPattern: '/auth/.well-known/jwks.json',
      service: 'auth',
      auth: 'public',
      rateLimit: { max: 120, windowMs: 60_000, by: 'ip' },
    },
    // GESTÃO admin de usuários (painel @sistemazero/admin): JWT + RBAC, espelhando o
    // admin do catálogo. Caminho `/auth/admin/*` distinto das rotas públicas de
    // identidade acima. NÃO é `passthrough`: o gateway verifica o token, tira o
    // Bearer e injeta X-Auth-User-* confiável — o `auth` lê o ator daí, re-checa o
    // papel (defesa em profundidade) e aplica os guards hierárquicos. Leitura aceita
    // staff; a edição (PATCH) afina para superadmin/admin (o auth ainda barra admin↛admin).
    // COM `authInternalTransforms` (igual ao members-admin): o auth exige o
    // `x-internal-token` também no admin — sem ele os X-Auth-User-* seriam forjáveis
    // por quem alcançasse o serviço direto na rede interna.
    {
      id: 'auth-admin-users-list',
      methods: ['GET'],
      pathPattern: '/auth/admin/users',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Só os nomes de quem trabalha no conteúdo (equipe e professores), sem dados da conta: o
    // admin escolhe autor e revisor por aqui (melhoria do admin, Lote 16).
    {
      id: 'auth-admin-teaching-people',
      methods: ['GET'],
      pathPattern: '/auth/admin/teaching-people',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    // Criação pelo painel (fluxo CONVITE: senha aleatória + e-mail de definição).
    // Mesmo path literal do list — o matcher distingue pelo MÉTODO. Escrita →
    // superadmin/admin (o auth ainda barra admin criando admin/superadmin).
    {
      id: 'auth-admin-user-create',
      methods: ['POST'],
      pathPattern: '/auth/admin/users',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: { targetResponseField: 'user.id' },
    },
    {
      id: 'auth-admin-user-get',
      methods: ['GET'],
      pathPattern: '/auth/admin/users/:id',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'auth-admin-user-update',
      methods: ['PATCH'],
      pathPattern: '/auth/admin/users/:id',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    // EXCLUSÃO de usuário (limpeza de contas de teste/lixo). DESTRUTIVA + cascata —
    // SÓ superadmin (o auth re-checa: não-self, alvo não-admin/superadmin). Mesmo
    // path literal do GET/PATCH — o matcher distingue pelo MÉTODO. O painel orquestra
    // a purga em members/hub ANTES desta chamada (financeiro/fiscal são retidos).
    {
      id: 'auth-admin-user-delete',
      methods: ['DELETE'],
      pathPattern: '/auth/admin/users/:id',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...SUPERADMIN_ONLY], statuses: ['active'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    {
      id: 'auth-admin-user-deletion-prepare',
      methods: ['POST'],
      pathPattern: '/auth/admin/users/:id/deletion/prepare',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...SUPERADMIN_ONLY], statuses: ['active'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    // Virada, lote V3b ("exclusão sem trava"): o que o prepare responderia, só lendo (sem bloquear
    // a conta nem gravar nada). O painel confere aqui primeiro. Mesmo papel do prepare; 5
    // segmentos, literal `eligibility` (GET) não colide com `prepare` (POST).
    {
      id: 'auth-admin-user-deletion-eligibility',
      methods: ['GET'],
      pathPattern: '/auth/admin/users/:id/deletion/eligibility',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...SUPERADMIN_ONLY], statuses: ['active'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    // Hidratação de identidade em LOTE (≤100 ids) — usada pelo painel admin (área de
    // membros lista userIds e precisa de nome/email). Leitura → superadmin/admin/staff.
    {
      id: 'auth-admin-users-batch',
      methods: ['POST'],
      pathPattern: '/auth/admin/users/batch',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Identidade mínima de PERFIS kids em lote (≤100 ids). O painel combina esta
    // chamada com users/batch para hidratar aluno + responsável sem N+1.
    {
      id: 'auth-admin-profiles-batch',
      methods: ['POST'],
      pathPattern: '/auth/admin/profiles/batch',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // BUSCA de perfis por nome de CRIANÇA (unificada: acha também pelo nome/e-mail
    // do responsável) — a listagem kids do painel. Literal de 3 segmentos, GET —
    // não colide com o `POST /auth/admin/profiles/batch` (4 seg, outro método).
    {
      id: 'auth-admin-profiles-list',
      methods: ['GET'],
      pathPattern: '/auth/admin/profiles',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // "Entrar como" (impersonação p/ suporte): emite o token de HANDOFF single-use.
    // ESCRITA → superadmin/admin (o auth re-checa a matriz: admin só impersona
    // customer/staff; superadmin qualquer um; nunca a si mesmo). 4 segmentos —
    // não colide com `/auth/admin/users/:id` (o matcher exige nº igual de segmentos).
    {
      id: 'auth-admin-user-impersonate',
      methods: ['POST'],
      pathPattern: '/auth/admin/users/:id/impersonate',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    // Reenviar CONVITE (link de 1º acesso): cliente cujo link expirou / sem senha.
    // ESCRITA → superadmin/admin. 4 segmentos, literal `resend-invite` ≠ os demais.
    {
      id: 'auth-admin-user-resend-invite',
      methods: ['POST'],
      pathPattern: '/auth/admin/users/:id/resend-invite',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    // Definir a senha MANUALMENTE (suporte): o auth re-checa não-self + alvo
    // não-admin/superadmin. ESCRITA → superadmin/admin. 4 segmentos, `set-password`.
    {
      id: 'auth-admin-user-set-password',
      methods: ['POST'],
      pathPattern: '/auth/admin/users/:id/set-password',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    // Perfis (estilo Netflix) de uma conta — o painel de membros hidrata o progresso
    // por perfil. LEITURA staff+. 4 segmentos, literal `profiles` ≠ `impersonate`.
    {
      id: 'auth-admin-user-profiles',
      methods: ['GET'],
      pathPattern: '/auth/admin/users/:id/profiles',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Auditoria de ações administrativas — leitura sensível (admin+; staff não vê
    // ações de outros operadores). Deve ir pelo gateway para injetar o token interno.
    {
      id: 'auth-admin-audit-list',
      methods: ['GET'],
      pathPattern: '/auth/admin/audit',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Exchange do handoff de impersonação (chamado pelo SERVIDOR da community, sem
    // Bearer — como o /login). A segurança é do próprio token (single-use, TTL 60s,
    // consumo atômico no auth); aqui só rate limit por IP contra brute-force.
    {
      id: 'auth-impersonate-exchange',
      methods: ['POST'],
      pathPattern: '/auth/impersonate/exchange',
      service: 'auth',
      auth: 'public',
      upstreamAuth: 'passthrough',
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 20, windowMs: 60_000, by: 'ip' },
    },
    // Eleva/rebaixa a capacidade da sessão de suporte. O refresh opaco autentica a
    // operação idempotente, mas NÃO é rotacionado; o auth devolve só um access novo.
    {
      id: 'auth-impersonate-mode',
      methods: ['POST'],
      pathPattern: '/auth/impersonate/mode',
      service: 'auth',
      auth: 'public',
      upstreamAuth: 'passthrough',
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 20, windowMs: 60_000, by: 'ip' },
    },

    // Perfis (estilo Netflix) gerenciados pelo RESPONSÁVEL — QUALQUER conta ATIVA
    // (sem roles, igual ao `/payments/my`). O gateway injeta X-Auth-User-* +
    // `x-internal-token` (`authInternalTransforms`); o auth lê o `accountUserId` daí
    // e aplica o ownership. Path literal `/auth/profiles` (2 segmentos) não colide
    // com `/auth/admin/*`. PR2 fará o auth recusar a gestão em sessão DE PERFIL.
    ...familyIdentityGatewayRoutes(authInternalTransforms),
    ...familyMembershipGatewayRoutes(authInternalTransforms),
    // Multiplayer 5.4: os convidados gratuitos do responsável e a sessão de convidado.
    ...sponsoredPlayGatewayRoutes(authInternalTransforms),
    ...adultRemovalAdminGatewayRoutes(authInternalTransforms),
    // Lote M do Sistema Zero Escola: a junção do perfil da escola no da família.
    ...profileMergeGatewayRoutes(authInternalTransforms),
    {
      id: 'auth-profiles-list',
      methods: ['GET'],
      pathPattern: '/auth/profiles',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'auth-profile-create',
      methods: ['POST'],
      pathPattern: '/auth/profiles',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: authInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'auth-profile-update',
      methods: ['PATCH'],
      pathPattern: '/auth/profiles/:id',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: authInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'auth-profile-archive',
      methods: ['DELETE'],
      pathPattern: '/auth/profiles/:id',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    // Entrar/trocar de perfil (a "troca de um clique"): emite a sessão de perfil.
    // Aceita conta OU outra sessão de perfil (o auth resolve o accountUserId do
    // x-auth-account-id/x-auth-user-id). 4 segmentos — não colide com `/auth/profiles/:id`.
    {
      id: 'auth-profile-select',
      methods: ['POST'],
      pathPattern: '/auth/profiles/:id/select',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    // Suporte na área da criança (08/12/2026): a sessão de suporte da conta de um responsável lista
    // as crianças convertidas e entra, só para olhar, na que tem a autorização `support_access`. O
    // Auth confere a sessão de suporte, a guarda e a autorização; a entrada emite uma sessão também
    // de leitura (controle permitido em `impersonation-write`).
    {
      id: 'auth-support-children',
      methods: ['GET'],
      pathPattern: '/auth/support/children',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    // Mesa da família, lote 6 (16/12/2026): a entrada também vai à auditoria da borda (ator real
    // pelo `act.sub`, criança no `targetId`). O registro que a família lê é o do Auth
    // (`support_child_views`, gravado antes da sessão sair); este é a trilha da equipe.
    {
      id: 'auth-support-child-view',
      methods: ['POST'],
      pathPattern: '/auth/support/children/:id/view',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 20, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    // Os irmãos da criança na sessão de PERFIL (Arquipélago, fase3-12): só id e nome dos outros
    // perfis ativos da mesma conta, para o BFF pôr o nome nos recordes e nas visitas do jogo. O
    // auth recusa fora da sessão de perfil; a política do Kids libera só este GET ao aluno.
    {
      id: 'auth-profile-session-siblings',
      methods: ['GET'],
      pathPattern: '/auth/profile-session/siblings',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    // Sair do perfil para a área dos pais (gateado pela senha do responsável no auth).
    {
      id: 'auth-profile-session-exit',
      methods: ['POST'],
      pathPattern: '/auth/profile-session/exit',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: authInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    // Identidade PÚBLICA de um perfil (BFF do perfil público kids): nome + flag de
    // visibilidade — o auth NÃO devolve PII. JWT + conta ativa (o visitante) +
    // `x-internal-token`. 5 segmentos (`/auth/internal/profiles/:id/public`) — não
    // colide com `/auth/profiles/:id` nem `/auth/profiles/:id/select`.
    {
      id: 'auth-internal-profile-public',
      methods: ['GET'],
      pathPattern: '/auth/internal/profiles/:id/public',
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },

    // ── Catálogo (@sistemazero/catalog) ──────────────────────────────────────
    // LEITURA pública (dados de marketing, não sensíveis) — o funil consome via
    // gateway. ESCRITA exige JWT do auth + RBAC (admin/staff): o gateway verifica
    // o token, resolve o usuário e injeta X-Auth-* (o catálogo confere o role como
    // defesa em profundidade). `:slug` é só placeholder de match — o path real
    // (slug OU id) é repassado intacto ao upstream.
    {
      id: 'catalog-offer-get',
      methods: ['GET'],
      pathPattern: '/catalog/offers/:slug',
      service: 'catalog',
      auth: 'public',
      upstreamAuth: 'passthrough',
      rateLimit: { max: 600, windowMs: 60_000, by: 'ip' },
    },
    // `GET /catalog/offers/:slug/entitlements` NÃO é exposto aqui de propósito: ele
    // devolve o `fulfillment` completo (asset url/ref, courseRef) e seria leitura
    // pública. Quem consome é a área de membros, S2S na rede interna (CATALOG_URL),
    // fora do gateway — enviando o `x-internal-token` (CATALOG_INTERNAL_TOKEN) que o
    // catalog exige. Se um dia precisar via gateway, exponha como `auth: hmac`.
    {
      id: 'catalog-product-get',
      methods: ['GET'],
      pathPattern: '/catalog/products/:slug',
      service: 'catalog',
      auth: 'public',
      upstreamAuth: 'passthrough',
      rateLimit: { max: 600, windowMs: 60_000, by: 'ip' },
    },
    // Leitura pública do produto pelo SKU (25/11/2026): o funil abre a página de venda pela
    // oferta principal do produto. Rota própria (slug e SKU são espaços de nome separados).
    {
      id: 'catalog-product-by-sku',
      methods: ['GET'],
      pathPattern: '/catalog/products/by-sku/:sku',
      service: 'catalog',
      auth: 'public',
      upstreamAuth: 'passthrough',
      rateLimit: { max: 600, windowMs: 60_000, by: 'ip' },
    },
    {
      id: 'catalog-products-write',
      methods: ['POST'],
      pathPattern: '/catalog/products',
      service: 'catalog',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: catalogInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'catalog-product-update',
      methods: ['PATCH'],
      pathPattern: '/catalog/products/:slug',
      service: 'catalog',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: catalogInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'catalog-offers-write',
      methods: ['POST'],
      pathPattern: '/catalog/offers',
      service: 'catalog',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: catalogInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'catalog-offer-update',
      methods: ['PATCH'],
      pathPattern: '/catalog/offers/:slug',
      service: 'catalog',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: catalogInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    // Cotação com cupom (checkout): pública + rate limit por IP (mitiga brute-force de código).
    {
      id: 'catalog-offer-quote',
      methods: ['POST'],
      pathPattern: '/catalog/offers/:slug/quote',
      service: 'catalog',
      auth: 'public',
      upstreamAuth: 'passthrough',
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'ip' },
    },
    // Cadastro/edição de cupons (admin via JWT + RBAC).
    {
      id: 'catalog-coupons-write',
      methods: ['POST'],
      pathPattern: '/catalog/coupons',
      service: 'catalog',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: catalogInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'catalog-coupon-update',
      methods: ['PATCH'],
      pathPattern: '/catalog/coupons/:id',
      service: 'catalog',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: catalogInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    ...familyPricingGatewayRoutes(catalogInternalTransforms),
    ...familyDirectoryGatewayRoutes({
      auth: authInternalTransforms,
      members: membersInternalTransforms,
      payments: paymentsInternalTransforms,
    }),
    ...familyOrderGatewayRoutes({
      deliveryToken: process.env.MEMBERS_COMMERCE_DELIVERY_TOKEN,
      membersInternalToken: MEMBERS_INTERNAL_TOKEN,
    }),
    ...familyPauseGatewayRoutes({
      funnelInternalToken: FUNNEL_INTERNAL_TOKEN,
      payments: paymentsInternalTransforms,
    }),
    ...accessRightsGatewayRoutes(membersInternalTransforms),
    ...scholarshipGatewayRoutes(membersInternalTransforms),
    // E6 (Sistema Zero Escola): gravar as referências da BNCC da aula (editor de curso do Admin).
    ...lessonCurriculumRefsGatewayRoutes(membersInternalTransforms),
    ...supportRoutingGatewayRoutes(membersInternalTransforms),
    ...editorialGatewayRoutes(membersInternalTransforms),
    {
      id: 'members-adult-creation-ideas',
      methods: ['GET'],
      pathPattern: '/members/parents/creation-ideas',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Trilhas por faixa (T5): faixas, áreas e marcações dos cursos.
    ...bandAuthoringGatewayRoutes(membersInternalTransforms),
    ...earlyExitAuthorityGatewayRoutes(authInternalTransforms, FUNNEL_INTERNAL_TOKEN),
    ...familyEarlyExitGatewayRoutes({ funnelInternalToken: FUNNEL_INTERNAL_TOKEN }),
    ...familyRiderReviewGatewayRoutes({ funnelInternalToken: FUNNEL_INTERNAL_TOKEN }),
    ...familyAccountGatewayRoutes({ funnelInternalToken: FUNNEL_INTERNAL_TOKEN }),
    ...businessMetricsGatewayRoutes({
      payments: paymentsInternalTransforms,
      funnelInternalToken: FUNNEL_INTERNAL_TOKEN,
    }),
    ...activityPlayerGatewayRoutes(membersInternalTransforms),
    ...activityLibraryGatewayRoutes(membersInternalTransforms),
    ...learningHistoryGatewayRoutes(membersInternalTransforms),
    // Virada das criações, lote V7b-admin: a página "Virada das criações" do Admin.
    ...creationSourceCutAdminGatewayRoutes(membersInternalTransforms),
    ...conversationHistoryGatewayRoutes(membersInternalTransforms),
    ...consentPolicyGatewayRoutes(authInternalTransforms),
    ...assuranceGatewayRoutes(authInternalTransforms),
    ...guardianshipPolicyGatewayRoutes(authInternalTransforms),
    // LEITURA admin (listagens paginadas p/ o painel @sistemazero/admin): JWT + RBAC.
    // Caminho `/catalog/admin/*` distinto das leituras públicas `/:slug`.
    {
      id: 'catalog-admin-products-list',
      methods: ['GET'],
      pathPattern: '/catalog/admin/products',
      service: 'catalog',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: catalogInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // GET-one de produto (página de edição do painel: deep-link/refresh).
    {
      id: 'catalog-admin-product-get',
      methods: ['GET'],
      pathPattern: '/catalog/admin/products/:id',
      service: 'catalog',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: catalogInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'catalog-admin-offers-list',
      methods: ['GET'],
      pathPattern: '/catalog/admin/offers',
      service: 'catalog',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: catalogInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'catalog-admin-coupons-list',
      methods: ['GET'],
      pathPattern: '/catalog/admin/coupons',
      service: 'catalog',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: catalogInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Resgate de uso do cupom (funil, na confirmação do pagamento): HMAC de borda do
    // funil + x-internal-token (o catalog exige a prova de origem — sem ela, acesso
    // direto na rede interna queimaria contador de cupom).
    {
      id: 'catalog-coupon-redeem',
      methods: ['POST'],
      pathPattern: '/catalog/coupons/:id/redeem',
      service: 'catalog',
      auth: { required: true, mode: 'any', strategies: ['hmac'] },
      transforms: catalogInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },

    // ── Área de membros (@sistemazero/members) ───────────────────────────────
    // Members verifies per-lesson grants, assigned teacher, device and occurrence on every action.
    {
      id: 'members-live-material-register',
      methods: ['POST'],
      pathPattern: '/members/internal/live/materials',
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: membersInternalTransforms,
      maxBodyBytes: 4096,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-live-cursor',
      methods: ['POST'],
      pathPattern: '/members/admin/live/workspaces/:id/cursor',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES, 'professor'], statuses: ['active'] },
      transforms: membersInternalTransforms,
      maxBodyBytes: 4096,
      rateLimit: { max: 360, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-live',
      methods: ['GET', 'POST', 'PUT'],
      pathPattern: '/members/live/*',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 360, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-parent-live',
      methods: ['GET', 'POST'],
      pathPattern: '/members/parents/live/*',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-live-runtime',
      methods: ['POST'],
      pathPattern: '/members/live/workspaces/:id/runtime',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      maxBodyBytes: 2_000_000,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-live-recording-publish',
      methods: ['POST'],
      pathPattern: '/members/admin/live/sessions/:id/recording/publish',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES, 'professor'], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-live-replacement',
      methods: ['POST'],
      pathPattern: '/members/admin/live/sessions/:id/occurrences',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES, 'professor'], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Plano de conteúdo do encontro (proposta Família, Etapa 4): a revisão explícita é só da
    // administração e auditada (a leitura da equipe passa pelo `members-admin-live-read`).
    {
      id: 'members-admin-live-content-plan',
      methods: ['POST'],
      pathPattern: '/members/admin/live/sessions/:id/content-plan',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      maxBodyBytes: 16_384,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    {
      id: 'members-live-recording-control',
      methods: ['POST'],
      pathPattern: '/members/admin/live/sessions/:id/recording/:action',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES, 'professor'], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Cursos ao vivo (14/10/2026): as anotações da professora de uma aula PUBLICADA, por parte.
    // Leitura de equipe; o members confere administração OU professora atribuída a uma turma do
    // curso. Rota explícita (o wildcard abaixo também casaria) para o contrato ficar à vista.
    {
      id: 'members-admin-live-teacher-notes',
      methods: ['GET'],
      pathPattern: '/members/admin/live/lessons/:lessonId/teacher-notes',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Cursos ao vivo (14/10/2026). Gravação revisada: o Admin pede onde está o MP4 (assina a
    // URL temporária com as credenciais dele) e devolve o vídeo do Vimeo. Equipe da turma (o
    // members confere professora atribuída ou administração); a escrita é auditada.
    {
      id: 'members-live-recording-source',
      methods: ['GET'],
      pathPattern: '/members/admin/live/occurrences/:id/recording/source',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-live-recording-vimeo',
      methods: ['PUT'],
      pathPattern: '/members/admin/live/occurrences/:id/recording/vimeo',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      maxBodyBytes: 4096,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    // Turma de um curso ao vivo: uma data por aula publicada. Só admin, auditada.
    {
      id: 'members-admin-live-course-cohort-create',
      methods: ['POST'],
      pathPattern: '/members/admin/live/courses/:courseId/cohorts',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      maxBodyBytes: 65_536,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    {
      id: 'members-admin-live-read',
      methods: ['GET'],
      pathPattern: '/members/admin/live/*',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Turma: status e professoras atribuídas (com os nomes de exibição). Só admin, auditado:
    // trocar a professora muda quem conduz, grava e vê as crianças da turma.
    {
      id: 'members-admin-live-cohort-update',
      methods: ['PATCH'],
      pathPattern: '/members/admin/live/cohorts/:id',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    // A troca excepcional de um lugar da turma exclusiva depois do início: só a administração,
    // com o motivo gravado na turma, e auditada aqui também.
    {
      id: 'members-admin-live-group-slot-recover',
      methods: ['POST'],
      pathPattern: '/members/admin/live/cohorts/:id/group/slots/:slotId/recover',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      maxBodyBytes: 4096,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    {
      id: 'members-admin-live-write',
      methods: ['POST', 'PATCH'],
      pathPattern: '/members/admin/live/*',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      // A professora fora da equipe interna (papel `professor`) também conduz, ajuda e revisa a
      // gravação: o members confere o escopo dela em cada turma (proposta Família, Etapa 4).
      id: 'members-live-assistance',
      methods: ['POST'],
      pathPattern: '/members/admin/live/workspaces/:id/:action',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES, 'professor'], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Consumo do ALUNO: JWT do auth obrigatório (gateway verifica, resolve o
    // usuário e injeta X-Auth-User-* ao upstream); `authorize.statuses:['active']`
    // garante só conta ativa. `:slug`/`:lessonId` são placeholders — o path real
    // é repassado intacto.
    {
      id: 'members-my-courses',
      methods: ['GET'],
      pathPattern: '/members/courses',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Catálogo "Todos os cursos" (published + flag hasAccess do aluno).
    {
      id: 'members-catalog',
      methods: ['GET'],
      pathPattern: '/members/catalog',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // "Esta conta tem acesso a estes produtos?" (`?refs=`) — gate de produto que NÃO é
    // curso de trilha (ex.: o Estúdio Completo vendável). O app kids busca num Server
    // Component ao abrir /estudio; resposta pequena, recurso do próprio usuário.
    {
      id: 'members-access',
      methods: ['GET'],
      pathPattern: '/members/access',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // "Como fazer" (biblioteca de ajuda do Kids, 26/09/2026): tutoriais publicados, lidos por
    // QUALQUER conta ativa (inclusive perfil só com o gratuito ou o Desafio). Ler um tutorial
    // não libera ferramenta nem toca progresso — o gate é só "conta ativa". O wildcard cobre
    // `collections`, `tutorials` e `tutorials/:slug`.
    {
      id: 'members-help-read',
      methods: ['GET'],
      pathPattern: '/members/help/*',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Teto de perfis (kids) da conta — o app dos pais trava o "Adicionar" + "X de Y".
    {
      id: 'members-profile-allowance',
      methods: ['GET'],
      pathPattern: '/members/profile-allowance',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Quota de IA por CONTA: o BFF (member-shell) consome 1 crédito ANTES de cada
    // ida ao LLM (Pensa chat/sínteses, descrição do Mural). O members resolve a
    // conta pelos headers confiáveis e devolve `allowed` (recusa é domínio, 200).
    // Literal `/members/ai-usage/consume` (3 seg) — sem colisão com `/members/access`
    // nem `/members/avatar*`. 60/min por principal >> teto real (50/dia) — o rate
    // aqui é só anti-burst; o teto de negócio vive no members.
    {
      id: 'members-ai-usage-consume',
      methods: ['POST'],
      pathPattern: '/members/ai-usage/consume',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    // Quanto AINDA resta da ajuda de IA da conta — o medidor que a criança vê antes
    // de bater na parede (e o painel do mês na área dos pais). Leitura PURA: não
    // consome crédito. Literal `/members/ai-usage/me` (3 seg), sem colisão com o
    // `/consume` irmão. Teto alto como o `members-avatars-batch`: é leitura de load
    // de tela (layout + página + painel), memoizada por request no BFF.
    {
      id: 'members-ai-usage-me',
      methods: ['GET'],
      pathPattern: '/members/ai-usage/me',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    // Persistência privada do Zappy (perfil + projeto local). O BFF é o consumidor;
    // o gateway ainda revalida o JWT e injeta perfil/conta confiáveis no members.
    {
      id: 'members-zappy-history',
      methods: ['GET', 'DELETE'],
      pathPattern: '/members/zappy/history',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-internal-material-downloads',
      methods: ['POST'],
      pathPattern: '/members/internal/material-downloads',
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'json-field', field: 'requesterAccountId' },
      maxBodyBytes: 4096,
    },
    {
      id: 'members-internal-device-avatars',
      methods: ['POST'],
      pathPattern: '/members/internal/device-avatars',
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: membersInternalTransforms,
      // ⚠️ Por NAVEGADOR, não por principal: o principal é sempre o `member-shell`, e um
      // teto único de 600/min valia para todas as famílias juntas. O BFF manda no corpo
      // (coberto pelo HMAC) `rateLimitKey` = hash do cookie do aparelho; o members ignora
      // o campo. Sem a chave, cai no balde agregado do principal.
      rateLimit: { max: 120, windowMs: 60_000, by: 'json-field', field: 'rateLimitKey' },
      maxBodyBytes: 4096,
    },
    {
      id: 'members-internal-zappy-questions',
      methods: ['POST'],
      pathPattern: '/members/internal/zappy/questions',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['hmac'] },
      transforms: membersInternalTransforms,
      rateLimit: {
        max: 10,
        windowMs: 60_000,
        by: 'json-field',
        field: 'actor.userId',
      },
      maxBodyBytes: 4096,
    },
    {
      id: 'members-internal-studio-ai-account',
      methods: ['POST'],
      pathPattern: '/members/internal/studio-ai/account',
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'json-field', field: 'actor.accountId' },
      maxBodyBytes: 4096,
    },
    {
      id: 'members-internal-studio-ai-usage',
      methods: ['POST'],
      pathPattern: '/members/internal/studio-ai/usage',
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: membersInternalTransforms,
      rateLimit: { max: 180, windowMs: 60_000, by: 'json-field', field: 'actor.accountId' },
      maxBodyBytes: 4096,
    },
    {
      id: 'members-internal-studio-ai-reconcile',
      methods: ['POST'],
      pathPattern: '/members/internal/studio-ai/reconcile',
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 4096,
    },
    {
      id: 'members-internal-studio-builder',
      methods: ['POST'],
      pathPattern: '/members/internal/studio-ai/builder',
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: membersInternalTransforms,
      rateLimit: { max: 90, windowMs: 60_000, by: 'json-field', field: 'actor.accountId' },
      maxBodyBytes: 3_004_096,
    },
    {
      id: 'members-internal-studio-builder-availability',
      methods: ['POST'],
      pathPattern: '/members/internal/studio-ai/builder/availability',
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 4096,
    },
    {
      id: 'members-internal-studio-builder-cleanup',
      methods: ['POST'],
      pathPattern: '/members/internal/studio-ai/builder/cleanup',
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 4096,
    },
    {
      id: 'members-internal-zappy-response',
      methods: ['PUT'],
      pathPattern: '/members/internal/zappy/questions/:id/response',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['hmac'] },
      transforms: membersInternalTransforms,
      rateLimit: {
        max: 60,
        windowMs: 60_000,
        by: 'json-field',
        field: 'actor.userId',
      },
      maxBodyBytes: 16 * 1024,
    },
    {
      id: 'members-zappy-feedback',
      methods: ['POST'],
      pathPattern: '/members/zappy/feedback',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 2048,
    },
    {
      id: 'members-zappy-knowledge-search',
      methods: ['POST'],
      pathPattern: '/members/zappy/knowledge/search',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 4096,
    },
    // Perfil de gamificação do aluno (XP/streak/badges) — widgets do kids buscam
    // a cada render de página (layout + home), por isso o teto generoso.
    {
      id: 'members-adult-profile',
      methods: ['GET', 'PUT'],
      pathPattern: '/members/adult/profile',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 16 * 1024,
    },
    {
      id: 'members-adult-public-identities',
      methods: ['GET'],
      pathPattern: '/members/adult/profiles/public-identities',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-kids-platform-context',
      methods: ['GET'],
      pathPattern: '/members/kids/platform-context',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-gamification-me',
      methods: ['GET'],
      pathPattern: '/members/gamification/me',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    // Desafio do MÊS (game jam kids): tema determinístico global + `entered` do perfil.
    // Literal `/gamification/challenge` (2 seg) não colide com `/gamification/me`.
    {
      id: 'members-gamification-challenge',
      methods: ['GET'],
      pathPattern: '/members/gamification/challenge',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Paleta do Estúdio livre montada pelo CURRÍCULO (08/2026): a união dos blocos dos
    // cursos que o perfil concluiu E publicou no Mural. Rota à parte do `/gamification/me`
    // porque a lista é grande e só quem vai montar a paleta (o /estudio) precisa dela.
    {
      id: 'members-studio-unlocks',
      methods: ['GET'],
      pathPattern: '/members/studio/unlocks',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Missões (diárias/semanais) + proteção de sequência — recurso do PRÓPRIO perfil
    // (kids). `/missions/me` (3 seg), `/missions/:slug/claim` (4 seg), `/streak-freeze/buy`
    // (3 seg) e `/vacation` (2 seg) NÃO colidem entre si nem com `/gamification/me`.
    // ⚠️ `/streak-freeze/buy` NÃO vende mais (Famílias e Escolas, lote 3, ECA Digital): o members
    // responde 410 `STREAK_FREEZE_RETIRED` e nenhum BFF chama. Fica só para o app antigo receber a
    // recusa clara; não religar a compra. Pode sair quando os apps antigos tiverem saído do ar.
    {
      id: 'members-missions-me',
      methods: ['GET'],
      pathPattern: '/members/gamification/missions/me',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-mission-claim',
      methods: ['POST'],
      pathPattern: '/members/gamification/missions/:slug/claim',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    // Remix de jogo do Mural ("Fazer a minha versão") — marco da missão gated por
    // estudio-completo (retenção pós-cursos 07/2026). Literal `/gamification/remix`
    // (2 seg após /members) não colide com me/challenge/missions/vacation.
    {
      id: 'members-gamification-remix',
      methods: ['POST'],
      pathPattern: '/members/gamification/remix',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    // XP diário de CRIAR no Estúdio Completo ("criou hoje" → segura o foguinho de
    // quem já terminou os cursos). Literal `/gamification/activity` (2 seg após
    // /members) não colide com me/challenge/missions/remix/vacation. Beacon do
    // autosave: sem corpo (posse + dedupe do dia mandam no members).
    {
      id: 'members-gamification-activity',
      methods: ['POST'],
      pathPattern: '/members/gamification/activity',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    {
      id: 'members-streak-freeze-buy',
      methods: ['POST'],
      pathPattern: '/members/gamification/streak-freeze/buy',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    {
      id: 'members-vacation',
      methods: ['PUT'],
      pathPattern: '/members/gamification/vacation',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    // Liga semanal (board + tier resolvido lazy). `/league/me` (3 seg) não colide com
    // `/missions/me` nem com `/gamification/me`.
    {
      id: 'members-league-me',
      methods: ['GET'],
      pathPattern: '/members/gamification/league/me',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      // Ranking geral acumulado, paginado. A resposta pública já vem redigida do
      // Members (sem ids de conta/perfil privado).
      id: 'members-gamification-ranking',
      methods: ['GET'],
      pathPattern: '/members/gamification/ranking',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Avatar (guarda-roupa por camadas) — recurso do PRÓPRIO perfil (kids). Estado +
    // lojinha (GET), compra de peça com moedas (POST) e salvar a config equipada (PUT).
    // `/members/avatar` (2 segmentos) não colide com `/members/courses…` nem com o
    // wildcard `/members/admin/*`; `/members/avatar/parts/:id/buy` (4 segmentos) idem.
    {
      id: 'members-avatar-get',
      methods: ['GET'],
      pathPattern: '/members/avatar',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-avatar-buy',
      methods: ['POST'],
      pathPattern: '/members/avatar/parts/:partId/buy',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    {
      id: 'members-avatar-equip',
      methods: ['PUT'],
      pathPattern: '/members/avatar',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 4096,
    },
    {
      // Salva a URL do snapshot (foto) do avatar 3D — corpo pequeno (só a URL). 3 segmentos:
      // não colide com `/members/avatar` (2 seg, get/equip) nem com o buy (4 seg).
      id: 'members-avatar-photo',
      methods: ['PUT'],
      pathPattern: '/members/avatar/photo',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 4096,
    },
    // Perfil PÚBLICO de outra criança (gamificação: xp/ranking/conquistas/avatar/quarto)
    // — qualquer conta ATIVA da comunidade lê (peer-viewable). O BFF junta com a
    // identidade do auth e GATEIA pela flag dos pais. `/members/profiles/*` (3 segmentos)
    // não colide com `/members/courses…` nem com o wildcard `/members/admin/*`.
    {
      id: 'members-public-portfolio',
      methods: ['GET'],
      pathPattern: '/members/profiles/:profileId/public/portfolio',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-profile-public',
      methods: ['GET'],
      pathPattern: '/members/profiles/:profileId/public',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Avatar + nível em LOTE por profileId — o BFF do Clube/Mural kids pinta rosto+aura
    // de cada autor de tópico/comentário numa ida (sem N+1). `/members/avatars` (2 seg,
    // com "s") é literal DISTINTO de `/members/avatar` (get/equip) e `/members/avatar/*`
    // (buy/photo) — sem colisão no matcher. Peer-viewable como o perfil público.
    {
      id: 'members-avatars-batch',
      methods: ['GET'],
      pathPattern: '/members/avatars',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    // Quarto virtual (decore-do-seu-jeito) — recurso do PRÓPRIO perfil (kids). Estado +
    // lojinha (GET), salvar o quarto montado (PUT) e comprar item/tema (POST).
    // `/members/room` (2 seg) não colide; `/members/room/items/:id/buy` (4 seg) idem.
    {
      id: 'members-house-get',
      methods: ['GET'],
      pathPattern: '/members/house',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-house-save',
      methods: ['PUT'],
      pathPattern: '/members/house',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: MORADA_LIMITS.bytes + 1024,
    },
    // Compra de peça paga da Morada com moedas (o id da peça vai no corpo: tem barras).
    {
      id: 'members-house-buy',
      methods: ['POST'],
      pathPattern: '/members/house/buy',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    {
      id: 'members-room-get',
      methods: ['GET'],
      pathPattern: '/members/room',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-room-save',
      methods: ['PUT'],
      pathPattern: '/members/room',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-room-buy',
      methods: ['POST'],
      pathPattern: '/members/room/items/:itemId/buy',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    // Pensa: explicit public commands; current capabilities travel only through HMAC.
    {
      id: 'members-pensa-boards',
      methods: ['GET'],
      pathPattern: '/members/pensa/boards',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 180, windowMs: 60_000, by: 'principal' },
    },
    {
      // As dúvidas em aberto dos quadros (proposta visual do Arquiteto). Antes de `:boardId`.
      id: 'members-pensa-board-open-questions',
      methods: ['GET'],
      pathPattern: '/members/pensa/boards/open-questions',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-pensa-board',
      methods: ['GET', 'PUT', 'DELETE'],
      pathPattern: '/members/pensa/boards/:boardId',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 180, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 2_100_000,
    },
    {
      id: 'members-pensa-board-versions',
      methods: ['GET'],
      pathPattern: '/members/pensa/boards/:boardId/versions',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-pensa-board-version',
      methods: ['GET'],
      pathPattern: '/members/pensa/boards/:boardId/versions/:revision',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-pensa-board-help-context',
      methods: ['POST'],
      pathPattern: '/members/pensa/boards/:boardId/help-context',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 12, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 4096,
    },
    {
      id: 'members-pensa-projects',
      methods: ['GET', 'POST'],
      pathPattern: '/members/pensa/projects',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 180, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 16384,
    },
    {
      id: 'members-pensa-join',
      methods: ['POST'],
      pathPattern: '/members/pensa/projects/join',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    {
      id: 'members-pensa-project',
      methods: ['PATCH', 'DELETE'],
      pathPattern: '/members/pensa/projects/:projectId',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 180, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 4096,
    },
    {
      id: 'members-pensa-messages',
      methods: ['GET', 'POST'],
      pathPattern: '/members/pensa/projects/:projectId/messages',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 180, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 16384,
    },
    {
      id: 'members-pensa-operation',
      methods: ['GET'],
      pathPattern: '/members/pensa/projects/:projectId/operations/:operationId',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 180, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    {
      id: 'members-pensa-operation-cancel',
      methods: ['POST'],
      pathPattern: '/members/pensa/projects/:projectId/operations/:operationId/cancel',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 180, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    {
      id: 'members-pensa-draft',
      methods: ['GET', 'DELETE'],
      pathPattern: '/members/pensa/projects/:projectId/draft',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 180, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 524288,
    },
    {
      id: 'members-pensa-share',
      methods: ['POST', 'DELETE'],
      pathPattern: '/members/pensa/projects/:projectId/share',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 180, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    {
      id: 'members-pensa-members',
      methods: ['GET'],
      pathPattern: '/members/pensa/projects/:projectId/members',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 180, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    {
      id: 'members-pensa-member',
      methods: ['DELETE'],
      pathPattern: '/members/pensa/projects/:projectId/members/:profileId',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 180, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    {
      id: 'members-pensa-roles',
      methods: ['GET', 'PUT'],
      pathPattern: '/members/pensa/projects/:projectId/roles',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 180, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 4096,
    },
    {
      id: 'members-pensa-team-art',
      methods: ['GET'],
      pathPattern: '/members/pensa/projects/:projectId/team-art',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 180, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    {
      id: 'members-pensa-team-art-download',
      methods: ['GET'],
      pathPattern: '/members/pensa/projects/:projectId/team-art/:missionId/:slotId/download',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 180, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    {
      id: 'members-pensa-revisions',
      methods: ['GET'],
      pathPattern: '/members/pensa/projects/:projectId/revisions',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 180, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    {
      id: 'members-pensa-checkpoints',
      methods: ['GET'],
      pathPattern: '/members/pensa/projects/:projectId/checkpoints',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 180, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    {
      id: 'members-pensa-credits',
      methods: ['GET'],
      pathPattern: '/members/pensa/credits',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 180, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    {
      id: 'members-pensa-rewards-work',
      methods: ['POST'],
      pathPattern: '/members/internal/pensa/rewards/work',
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    {
      id: 'members-pensa-internal',
      methods: ['POST'],
      pathPattern: '/members/internal/pensa/*',
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: membersInternalTransforms,
      rateLimit: { max: 600, windowMs: 60_000, by: 'json-field', field: 'actor.profileId' },
      maxBodyBytes: 1024 * 1024,
    },
    // ── "Guardado na sua conta": criações do Estúdio Completo e do Pinta (18/08/2026) ──
    // Só o ÍNDICE passa por aqui (metadados pequenos): o blob vai direto ao R2 UGC
    // por URL pré-assinada do BFF (member-shell), então o teto de 2 MB da borda não
    // é tocado. Recurso do PRÓPRIO perfil (ownership por user_id no members); o gate
    // de PRODUTO (`estudio-completo`/`pinta`) é aplicado pelo members na RESERVA.
    // Literal `creations` no 2º segmento — não colide com `/members/courses…` nem
    // `/members/pensa/*`. Rate mais alto na reserva/commit: é o autosave.
    // A autoridade atual adulta é resolvida no Members; a borda aceita só o BFF privado.
    {
      id: 'auth-guarded-profile-discovery',
      methods: ['POST'],
      pathPattern: GUARDED_PROFILE_DISCOVERY_PATH,
      service: 'auth',
      auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['members'] },
      transforms: authInternalTransforms,
      rateLimit: { max: 600, windowMs: 60_000, by: 'json-field', field: 'identity.actor.userId' },
      maxBodyBytes: 4096,
    },
    ...CurrentOwnedLessonOperationSchema.options.map((operation) => ({
      id: `members-current-owned-lesson-${operation}`,
      methods: ['POST'] as ['POST'],
      pathPattern: `${CURRENT_OWNED_LESSON_BASE_PATH}/${operation}`,
      service: 'members',
      auth: {
        required: true,
        mode: 'any' as const,
        strategies: ['hmac'] as ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: membersInternalTransforms,
      rateLimit: {
        max: 600,
        windowMs: 60_000,
        by: 'json-field' as const,
        field: 'actor.accountId',
      },
      maxBodyBytes: operation === 'reserve' ? 64 * 1024 : 32 * 1024,
    })),
    {
      id: 'members-creations-tombstones-compact',
      methods: ['POST'],
      pathPattern: '/members/creations/tombstones/compact',
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    {
      id: 'members-creations-list',
      methods: ['GET'],
      pathPattern: '/members/creations/:tool',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-creations-upload',
      methods: ['POST'],
      pathPattern: '/members/creations/:tool/:itemId/upload',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
      // Nome/kind/data/bytes + miniatura opcional (≤ 20 k chars) + até 128 PARTES
      // (`{hash, bytes}` ≈ 90 bytes cada ≈ 11,5 KB).
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-creations-commit',
      methods: ['POST'],
      pathPattern: '/members/creations/:tool/:itemId/commit',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-creations-download',
      methods: ['GET'],
      pathPattern: '/members/creations/:tool/:itemId/download',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-creations-delete',
      methods: ['DELETE'],
      pathPattern: '/members/creations/:tool/:itemId',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    ...pintaCausalRoutes(membersInternalTransforms),
    ...studioSealedRoutes(membersInternalTransforms),
    // ── Molda Cenários: bibliotecas, mundos e cenários 3D (16/11/2026) ──
    ...cenariosRoutes(membersInternalTransforms),
    // Resumo de progresso dos FILHOS (área dos pais, kids). A conta vem do header
    // confiável `x-auth-user-id` (o members usa resolveUserId — não o accountId do
    // cliente); o BFF chama atrás do portão de senha. Path literal `/members/parents/*`
    // não colide com `/members/courses…` nem com o wildcard `/members/admin/*`.
    {
      id: 'members-children-stats',
      methods: ['GET'],
      pathPattern: '/members/parents/children-stats',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Mesa da família (15/12/2026): só a faixa de cada criança, para a moldura do Família (uma
    // leitura por página). A mesma régua do children-stats: `read_progress` de cada perfil no Auth.
    {
      id: 'members-children-bands',
      methods: ['GET'],
      pathPattern: '/members/parents/children-bands',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 240, windowMs: 60_000, by: 'principal' },
    },
    // Preferência do REPORT semanal dos pais (opt-out) — mesma régua do
    // children-stats: keyada na CONTA; o BFF gateia atrás do portão de senha.
    {
      id: 'members-parent-report-prefs-get',
      methods: ['GET'],
      pathPattern: '/members/parents/report-prefs',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-parent-report-prefs-put',
      methods: ['PUT'],
      pathPattern: '/members/parents/report-prefs',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    // Chaves dos pais por criança (aba Limites; Famílias e Escolas, lote 2). O members confere a
    // posse do perfil pela conta e recusa a sessão de perfil; a política Kids já deixa só o
    // responsável alcançar /members/parents/*.
    {
      id: 'members-parent-child-controls-get',
      methods: ['GET'],
      pathPattern: '/members/parents/children/:profileId/controls',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-parent-child-controls-put',
      methods: ['PUT'],
      pathPattern: '/members/parents/children/:profileId/controls',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    // Tempo de uso (Famílias e Escolas, lote 4; tela B12). Os pais leem o dia e a semana de cada
    // filho (posse conferida no members, como as chaves); a criança manda o batimento a cada 15 s
    // com a área visível e o layout lê se o limite chegou. A política Kids já deixa a criança só
    // em /members/usage/* e o responsável só em /members/parents/*.
    {
      id: 'members-parent-child-usage',
      methods: ['GET'],
      pathPattern: '/members/parents/children/:profileId/usage',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-guardian-course-progress',
      methods: ['GET'],
      pathPattern: '/members/parents/children/:profileId/courses/:courseId/progress',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-guardian-dashboard',
      methods: ['GET'],
      pathPattern: '/members/parents/children/:profileId/dashboard',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-guardian-games',
      methods: ['GET'],
      pathPattern: '/members/parents/children/:profileId/games',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // "O que contou nas aulas" no acompanhamento do Família: só a sessão do responsável (a política
    // Kids fecha `/members/parents/*` à criança; o Members confere `read_progress` no Auth).
    {
      id: 'members-guardian-lesson-notes',
      methods: ['GET'],
      pathPattern: '/members/parents/children/:profileId/lesson-notes',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Os desenhos que a criança fez como resposta na aula (Explorador, 11/12/2026), no mesmo
    // cartão: só a sessão do responsável (`read_progress` conferido no Members).
    {
      id: 'members-guardian-lesson-drawings',
      methods: ['GET'],
      pathPattern: '/members/parents/children/:profileId/lesson-drawings',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Criações na área do responsável (16/12/2026): a aba Criações do Família lista e baixa as
    // criações do Pinta e do Molda da criança (`read_progress`) e manda um arquivo para ela
    // (`manage_consents`). Só a sessão do responsável: a política Kids fecha `/members/parents/*` à
    // criança. O arquivo nunca passa pela borda (o BFF guarda no bucket; aqui vai só a chave).
    {
      id: 'members-guardian-creations',
      methods: ['GET'],
      pathPattern: '/members/parents/children/:profileId/creations/:tool',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-guardian-creation-download',
      methods: ['GET'],
      pathPattern: '/members/parents/children/:profileId/creations/:tool/:creationId/download',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-guardian-creation-drops-get',
      methods: ['GET'],
      pathPattern: '/members/parents/children/:profileId/creations/:tool/drops',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-guardian-creation-drops-post',
      methods: ['POST'],
      pathPattern: '/members/parents/children/:profileId/creations/:tool/drops',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 20, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-guardian-creation-drop-delete',
      methods: ['DELETE'],
      pathPattern: '/members/parents/children/:profileId/creations/:tool/drops/:dropId',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    // Os jogos do Estúdio (galeria do Estúdio da Faísca, 18/12/2026): a lista com os tirados
    // (`read_progress`), trazer de volta e o nome novo (`manage_consents`). Só a sessão do
    // responsável: a política Kids fecha `/members/parents/*` à criança.
    {
      id: 'members-guardian-studio-games',
      methods: ['GET'],
      pathPattern: '/members/parents/children/:profileId/studio-games',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-guardian-studio-game-remove',
      methods: ['POST'],
      pathPattern: '/members/parents/children/:profileId/studio-games/:gameId/remove',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-guardian-studio-game-restore',
      methods: ['POST'],
      pathPattern: '/members/parents/children/:profileId/studio-games/:gameId/restore',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-guardian-studio-game-name',
      methods: ['PUT', 'DELETE'],
      pathPattern: '/members/parents/children/:profileId/studio-games/:gameId/name',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    // Os desenhos do Pinta (galeria do Pinta da Faísca, 19/12/2026): as mesmas regras dos jogos.
    {
      id: 'members-guardian-pinta-drawings',
      methods: ['GET'],
      pathPattern: '/members/parents/children/:profileId/pinta-drawings',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-guardian-pinta-drawing-remove',
      methods: ['POST'],
      pathPattern: '/members/parents/children/:profileId/pinta-drawings/:gameId/remove',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-guardian-pinta-drawing-restore',
      methods: ['POST'],
      pathPattern: '/members/parents/children/:profileId/pinta-drawings/:gameId/restore',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-guardian-pinta-drawing-name',
      methods: ['PUT', 'DELETE'],
      pathPattern: '/members/parents/children/:profileId/pinta-drawings/:gameId/name',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    // Os modelos do Molda e as ideias do Pensa (galerias da Faísca, 19/12/2026): as mesmas regras.
    {
      id: 'members-guardian-molda-models',
      methods: ['GET'],
      pathPattern: '/members/parents/children/:profileId/molda-models',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-guardian-molda-model-remove',
      methods: ['POST'],
      pathPattern: '/members/parents/children/:profileId/molda-models/:gameId/remove',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-guardian-molda-model-restore',
      methods: ['POST'],
      pathPattern: '/members/parents/children/:profileId/molda-models/:gameId/restore',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-guardian-molda-model-name',
      methods: ['PUT', 'DELETE'],
      pathPattern: '/members/parents/children/:profileId/molda-models/:gameId/name',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-guardian-sonora-songs',
      methods: ['GET'],
      pathPattern: '/members/parents/children/:profileId/sonora-songs',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-guardian-sonora-song-remove',
      methods: ['POST'],
      pathPattern: '/members/parents/children/:profileId/sonora-songs/:gameId/remove',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-guardian-sonora-song-restore',
      methods: ['POST'],
      pathPattern: '/members/parents/children/:profileId/sonora-songs/:gameId/restore',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-guardian-sonora-song-name',
      methods: ['PUT', 'DELETE'],
      pathPattern: '/members/parents/children/:profileId/sonora-songs/:gameId/name',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    // As ideias do Pensa: as mesmas três rotas e a baixa do documento do quadro.
    {
      id: 'members-guardian-pensa-ideas',
      methods: ['GET'],
      pathPattern: '/members/parents/children/:profileId/pensa-ideas',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-guardian-pensa-idea-remove',
      methods: ['POST'],
      pathPattern: '/members/parents/children/:profileId/pensa-ideas/:gameId/remove',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-guardian-pensa-idea-restore',
      methods: ['POST'],
      pathPattern: '/members/parents/children/:profileId/pensa-ideas/:gameId/restore',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-guardian-pensa-idea-name',
      methods: ['PUT', 'DELETE'],
      pathPattern: '/members/parents/children/:profileId/pensa-ideas/:gameId/name',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-guardian-pensa-idea-download',
      methods: ['GET'],
      pathPattern: '/members/parents/children/:profileId/pensa-ideas/:gameId/download',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // O diário de testes do Inventor no acompanhamento (11/12/2026): só a sessão do responsável (a
    // política Kids fecha `/members/parents/*` à criança; o Members confere `read_progress`).
    {
      id: 'members-guardian-lesson-investigations',
      methods: ['GET'],
      pathPattern: '/members/parents/children/:profileId/investigations',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Os pedidos do Mural do Explorador no Família (11/12/2026): só a sessão do responsável (a
    // política Kids fecha `/members/parents/*` à criança; o Members confere `manage_consents`).
    {
      id: 'members-guardian-mural-pedidos',
      methods: ['GET'],
      pathPattern: '/members/parents/children/:profileId/mural-pedidos',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-guardian-mural-pedidos-decisao',
      methods: ['POST'],
      pathPattern: '/members/parents/children/:profileId/mural-pedidos/:id/decisao',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-usage-heartbeat',
      methods: ['POST'],
      pathPattern: '/members/usage/heartbeat',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      // Além dos batimentos a cada 15 s, cada navegação completa gera uma pausa na
      // saída e uma entrada na página seguinte. Até 60 pares/min, somando todas as abas.
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-usage-today',
      methods: ['GET'],
      pathPattern: '/members/usage/today',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-course-detail',
      methods: ['GET'],
      pathPattern: '/members/courses/:slug',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    // Baú de fim de unidade da trilha kids: a criança clica e AÍ ganha o XP+moedas
    // (antes caía sozinho ao concluir a última aula do módulo). 5 segmentos, com
    // literais `units` e `chest/claim` — não colide com `/courses/:slug` (2),
    // `/courses/:slug/progress` (3) nem `/courses/:slug/rating` (3). Teto baixo:
    // é escrita, e um baú por módulo para sempre.
    {
      id: 'members-unit-chest-claim',
      methods: ['POST'],
      pathPattern: '/members/courses/:slug/units/:moduleId/chest/claim',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    // Marco B (B5): o baú no fim de uma unidade da trilha (só a criança; o Members confere a
    // trilha, a unidade feita e o ledger, um por unidade e perfil). Abre junto os baús dos módulos
    // dos cursos da unidade.
    {
      id: 'members-band-track-unit-chest-claim',
      methods: ['POST'],
      pathPattern: '/members/band-tracks/:id/units/:unitId/chest/claim',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
      // Pode abrir os baús de vários cursos antes de responder.
      timeoutMs: 20_000,
    },
    {
      id: 'members-course-progress',
      methods: ['GET'],
      pathPattern: '/members/courses/:slug/progress',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-lesson-detail',
      methods: ['GET'],
      pathPattern: '/members/courses/:slug/lessons/:lessonId',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
    },
    // Mesa da família, lote 4 (16/12/2026): a transcrição dos vídeos da aula, sob demanda (o
    // mesmo acesso da leitura da aula) e a dúvida sobre o curso inteiro, que vira conversa nos
    // Recados (o Members recusa a criança: a dela é o "Preciso de ajuda").
    {
      id: 'members-lesson-transcripts',
      methods: ['GET'],
      pathPattern: '/members/courses/:slug/lessons/:lessonId/transcripts',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-course-help',
      methods: ['POST'],
      pathPattern: '/members/courses/:slug/course-help',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    // Resolução de download de anexo (devolve a localização real do arquivo) —
    // consumida SÓ pelo servidor do community; a storageRef nunca chega ao browser.
    {
      id: 'members-attachment-resolve',
      methods: ['GET'],
      pathPattern: '/members/courses/:slug/lessons/:lessonId/attachments/:attachmentId/resolve',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Resolução do PDF do bloco e-book (livro 3D) — mesmo perfil do resolve de
    // anexo: consumida SÓ pelo servidor do community; storageRef nunca vai ao browser.
    {
      id: 'members-block-ebook-resolve',
      methods: ['GET'],
      pathPattern: '/members/courses/:slug/lessons/:lessonId/blocks/:blockId/ebook/resolve',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-lesson-complete',
      methods: ['POST'],
      pathPattern: '/members/lessons/:lessonId/complete',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    // Posição do vídeo (throttled no client, mas chega com frequência) — teto alto.
    {
      id: 'members-video-position',
      methods: ['PUT'],
      pathPattern: '/members/courses/:slug/lessons/:lessonId/position',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
    },
    // Classificação do curso (estilo Udemy): GET = estado do aluno; PUT = upsert
    // incremental (cada passo do fluxo de modais persiste o estado acumulado).
    {
      id: 'members-course-rating-get',
      methods: ['GET'],
      pathPattern: '/members/courses/:slug/rating',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-course-rating-put',
      methods: ['PUT'],
      pathPattern: '/members/courses/:slug/rating',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // "Minha lista" (proposta Família 1.8): marcador privado do sujeito, sem acesso nem progresso.
    // O literal `saved` (2 segmentos depois de `courses`) vence o `:slug` do detalhe; PUT/DELETE
    // sem corpo, mesmo perfil da classificação.
    {
      id: 'members-courses-saved-list',
      methods: ['GET'],
      pathPattern: '/members/courses/saved',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-course-saved-put',
      methods: ['PUT'],
      pathPattern: '/members/courses/:slug/saved',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    {
      id: 'members-course-saved-delete',
      methods: ['DELETE'],
      pathPattern: '/members/courses/:slug/saved',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    // O próximo passo do adulto num curso (redesenho do Família pelo perfil Realizador, 12/12/2026).
    {
      id: 'members-course-tools-get',
      methods: ['GET'],
      pathPattern: '/members/courses/:slug/tools',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-course-tools-put',
      methods: ['PUT'],
      pathPattern: '/members/courses/:slug/tools',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 4096,
    },
    {
      id: 'members-course-next-step-get',
      methods: ['GET'],
      pathPattern: '/members/courses/:slug/next-step',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-course-next-step-put',
      methods: ['PUT'],
      pathPattern: '/members/courses/:slug/next-step',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 2048,
    },
    // Onde parei e ideia para casa (Mesa da família, lote 4, 16/12/2026): a lista da pessoa em
    // todos os cursos (o literal `next-steps` vence o `:slug` do detalhe, como o `saved`) e o
    // "Marcar como feita" da ideia. Mesmo perfil do próximo passo; o members decide o dono.
    {
      id: 'members-course-next-steps-list',
      methods: ['GET'],
      pathPattern: '/members/courses/next-steps',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-course-next-step-idea-patch',
      methods: ['PATCH'],
      pathPattern: '/members/courses/:slug/next-step/idea',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    {
      id: 'members-learning-navigation',
      methods: ['PUT'],
      pathPattern: '/members/lessons/:lessonId/navigation',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-learning-progress',
      methods: ['PUT'],
      pathPattern: '/members/lessons/:lessonId/blocks/:blockId/learning-progress',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-learning-attempt',
      methods: ['POST'],
      pathPattern: '/members/lessons/:lessonId/blocks/:blockId/learning-attempts',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-section-project-check',
      methods: ['POST'],
      pathPattern: '/members/lessons/:lessonId/sections/:sectionId/project-check',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 2 * 1024 * 1024,
      // Objetivos que RODAM o jogo (18/10/2026): o members compila (Pro) e abre o jogo num
      // navegador do studio-runtime antes de responder. O comum é segundos; o teto cobre o pior.
      timeoutMs: 160_000,
    },
    {
      // Aquecimento (23/11/2026): a criança abriu a parte e o executor já liga o contêiner dela.
      // O members responde na hora (202); ninguém espera o contêiner subir.
      id: 'members-section-project-check-warm',
      methods: ['POST'],
      pathPattern: '/members/lessons/:lessonId/sections/:sectionId/project-check/warm',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 20, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      // "Testar agora" da autoria: os objetivos contra o projeto inicial ou o gabarito.
      id: 'members-admin-project-checks-test',
      methods: ['POST'],
      pathPattern: '/members/admin/project-checks/test',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 2 * 1024 * 1024,
      timeoutMs: 160_000,
    },
    {
      id: 'members-admin-python-project-checks-test',
      methods: ['POST'],
      pathPattern: '/members/admin/python-project-checks/test',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SECTION_PYTHON_PROJECT_TEST_BODY_BYTES,
      timeoutMs: 160_000,
    },
    {
      id: 'members-section-action-check',
      methods: ['POST'],
      pathPattern: '/members/lessons/:lessonId/sections/:sectionId/action-check',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-pinta-lesson-seal-prepare',
      methods: ['POST'],
      pathPattern: '/members/creations/lesson-pinta/:blockId/lesson-seal-prepare',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 1024,
    },
    {
      id: 'members-pinta-lesson-seal-commit',
      methods: ['POST'],
      timeoutMs: 55_000,
      pathPattern: '/members/internal/creations/lesson-pinta/:blockId/lesson-seal-commit',
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'json-field', field: 'actor.userId' },
      maxBodyBytes: 8192,
    },
    {
      id: 'members-pinta-document-prepare',
      methods: ['POST'],
      pathPattern: '/members/lessons/:lessonId/blocks/:blockId/pinta-document-prepare',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 20, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 8192,
    },
    {
      id: 'members-pinta-document-commit',
      timeoutMs: 55_000,
      methods: ['POST'],
      pathPattern: '/members/internal/lessons/:lessonId/blocks/:blockId/pinta-document-commit',
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: membersInternalTransforms,
      rateLimit: { max: 20, windowMs: 60_000, by: 'json-field', field: 'actor.userId' },
      maxBodyBytes: 16384,
    },
    // C1 (Sistema Zero Escola): os rascunhos da aula do tablet pelo transporte privado do BFF.
    ...schoolLessonCreationsGatewayRoutes(membersInternalTransforms),
    // C2b: a entrega do desenho do Pinta do crachá, do objeto canônico do C1 (só o BFF, por HMAC).
    ...schoolLessonDeliveriesGatewayRoutes(membersInternalTransforms),
    // C3b: os rascunhos da aula em casa do perfil assumido da escola (só o BFF, por HMAC).
    ...schoolOriginLessonCreationsGatewayRoutes(membersInternalTransforms),
    // Revisão do C3b: a entrega do desenho do Pinta em casa desse perfil (só o BFF, por HMAC).
    ...schoolOriginLessonDeliveriesGatewayRoutes(membersInternalTransforms),
    // Virada, lote V5: os transportes canônicos de todo sujeito (ferramentas livres, grafo causal do
    // Pinta e rascunhos da aula), só o BFF por HMAC, escuros antes da V7 (o Members recusa fora de
    // `canonical`).
    ...canonicalCreationsGatewayRoutes(membersInternalTransforms),
    // D2: o ambiente Python do jogo do mural da escola (só o BFF, por HMAC; o Members confere a
    // fonte de agora). As outras rotas do mural ficam com o módulo do serviço das escolas.
    ...schoolWallRuntimeGatewayRoutes(membersInternalTransforms),
    {
      id: 'members-gallery-prepare',
      methods: ['POST'],
      pathPattern: '/members/lessons/:lessonId/blocks/:blockId/gallery-prepare',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 20, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-gallery-commit',
      timeoutMs: 55_000,
      methods: ['POST'],
      pathPattern: '/members/internal/lessons/:lessonId/blocks/:blockId/gallery-commit',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['hmac'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 20, windowMs: 60_000, by: 'json-field', field: 'actor.userId' },
      maxBodyBytes: 2 * 1024 * 1024,
    },
    // A cor do perfil. ⚠️ O teto de 60/min por principal é CIRCUITO DE SEGURANÇA, não estimativa:
    // foi ele que pegou o laço de `setTheme` que martelava a rota (429 em série). Quem clica
    // rápido nas caixinhas é o CLIENTE que precisa juntar os cliques — não se sobe este número.
    {
      id: 'members-profile-palette',
      methods: ['GET', 'PUT'],
      pathPattern: '/members/preferences',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    // O que a criança conta na aula (11/12/2026): a reflexão do Explorador, a previsão de cada parte
    // e o "aprendi" do Construtor. A política Kids já deixa a criança em `/members/lessons/*` (o
    // crachá da escola não alcança: a lista dele é fechada); o Members confere aula e perfil.
    {
      id: 'members-lesson-learner-notes-get',
      methods: ['GET'],
      pathPattern: '/members/lessons/:lessonId/learner-notes',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-lesson-learner-notes-put',
      methods: ['PUT'],
      pathPattern: '/members/lessons/:lessonId/learner-notes',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    // O desenho como resposta na aula (Explorador, 11/12/2026): o BFF refaz o PNG, guarda no
    // bucket e manda só a chave e as medidas (corpo pequeno). Mesma política Kids dos registros.
    {
      id: 'members-lesson-learner-drawing-get',
      methods: ['GET'],
      pathPattern: '/members/lessons/:lessonId/learner-drawing',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-lesson-learner-drawing-put',
      methods: ['PUT'],
      pathPattern: '/members/lessons/:lessonId/learner-drawing',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 20, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    // O diário de testes do Inventor (11/12/2026): os testes da aula, um teste pelo id da tela e os
    // recentes do perfil todo (Início e Meu espaço). Mesma política Kids dos registros da aula (o
    // crachá da escola não alcança: a lista dele é fechada); o Members confere aula e perfil.
    {
      id: 'members-lesson-investigations-get',
      methods: ['GET'],
      pathPattern: '/members/lessons/:lessonId/investigations',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-lesson-investigation-put',
      methods: ['PUT'],
      pathPattern: '/members/lessons/:lessonId/investigations/:investigationId',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      // A subida do aparelho manda os testes guardados um a um, de uma vez.
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-learner-investigations-recent',
      methods: ['GET'],
      pathPattern: '/members/learner-investigations/recent',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // "Mostrar uma criação" no Mural do Explorador (11/12/2026): a criança pede para um adulto, e a
    // publicação do Estúdio confere o pedido aprovado e o fecha. A política Kids já deixa a criança
    // em `/members/*` (o crachá da escola não alcança: a lista dele é fechada); o Members aceita só o
    // perfil da criança na própria sessão.
    {
      id: 'members-mural-pedidos-get',
      methods: ['GET'],
      pathPattern: '/members/mural/pedidos',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-mural-pedidos-post',
      methods: ['POST'],
      pathPattern: '/members/mural/pedidos',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 20, windowMs: 60_000, by: 'principal' },
      // A miniatura da criação vai junto (data URL de até 20 mil caracteres).
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-mural-pedidos-liberacao',
      methods: ['GET'],
      pathPattern: '/members/mural/pedidos/liberacao',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-mural-pedidos-publicado',
      methods: ['POST'],
      pathPattern: '/members/mural/pedidos/:id/publicado',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    // A imagem que a criança baixou do Pinta (o Meu acervo do Construtor, 11/12/2026): o Pinta
    // registra o formato e a data, e o acervo lê numa consulta só. A política Kids já deixa a criança
    // em `/members/*` (o crachá da escola não alcança); o Members aceita só o perfil da criança.
    // "Trazer arquivo para a criança" (Criações, 16/12/2026), o lado da criança: o host do Pinta e do
    // Molda lê os arquivos que o responsável mandou e confirma o que importou. A política Kids deixa
    // a criança em `/members/*`; o Members aceita só o perfil da criança na própria sessão.
    {
      id: 'members-creation-drops-get',
      methods: ['GET'],
      pathPattern: '/members/creation-drops',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-creation-drop-ack',
      methods: ['POST'],
      pathPattern: '/members/creation-drops/:dropId/ack',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    // As marcas dos jogos do Estúdio, o lado da criança (18/12/2026): o "Tirar daqui" grava a
    // marca e o host do Estúdio lê e confirma as abertas. A política Kids deixa a criança em
    // `/members/*`; o Members aceita só o perfil da criança na própria sessão.
    {
      id: 'members-studio-game-marks-get',
      methods: ['GET'],
      pathPattern: '/members/studio-game-marks',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-studio-game-marks-removed',
      methods: ['POST'],
      pathPattern: '/members/studio-game-marks/removed',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-studio-game-mark-resolve',
      methods: ['POST'],
      pathPattern: '/members/studio-game-marks/:markId/resolve',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    // As marcas dos desenhos do Pinta, o lado da criança (19/12/2026): o mesmo jeito dos jogos.
    {
      id: 'members-pinta-drawing-marks-get',
      methods: ['GET'],
      pathPattern: '/members/pinta-drawing-marks',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-pinta-drawing-marks-removed',
      methods: ['POST'],
      pathPattern: '/members/pinta-drawing-marks/removed',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-pinta-drawing-mark-resolve',
      methods: ['POST'],
      pathPattern: '/members/pinta-drawing-marks/:markId/resolve',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    // As marcas dos modelos do Molda e das ideias do Pensa, o lado da criança (19/12/2026).
    {
      id: 'members-molda-model-marks-get',
      methods: ['GET'],
      pathPattern: '/members/molda-model-marks',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-molda-model-marks-removed',
      methods: ['POST'],
      pathPattern: '/members/molda-model-marks/removed',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-molda-model-mark-resolve',
      methods: ['POST'],
      pathPattern: '/members/molda-model-marks/:markId/resolve',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    // As marcas das músicas do Sonora, o lado da criança (29/12/2026).
    {
      id: 'members-sonora-song-marks-get',
      methods: ['GET'],
      pathPattern: '/members/sonora-song-marks',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-sonora-song-marks-removed',
      methods: ['POST'],
      pathPattern: '/members/sonora-song-marks/removed',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-sonora-song-mark-resolve',
      methods: ['POST'],
      pathPattern: '/members/sonora-song-marks/:markId/resolve',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    // As ideias do Pensa: ler as marcas também apaga de vez as ideias vencidas, no Members.
    {
      id: 'members-pensa-idea-marks-get',
      methods: ['GET'],
      pathPattern: '/members/pensa-idea-marks',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-pensa-idea-marks-removed',
      methods: ['POST'],
      pathPattern: '/members/pensa-idea-marks/removed',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-pensa-idea-mark-resolve',
      methods: ['POST'],
      pathPattern: '/members/pensa-idea-marks/:markId/resolve',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-creation-exports-get',
      methods: ['GET'],
      pathPattern: '/members/creation-exports',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-creation-exports-post',
      methods: ['POST'],
      pathPattern: '/members/creation-exports',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-section-help',
      methods: ['POST'],
      pathPattern: '/members/lessons/:lessonId/section-help',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    // Submit de quiz (score no servidor; cooldown reforçado no members) — moderado.
    {
      id: 'members-quiz-attempt',
      methods: ['POST'],
      pathPattern: '/members/lessons/:lessonId/blocks/:blockId/quiz-attempts',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    // Entrega do projeto do Estúdio (mesmo JSON do "Exportar projeto"). Corpo maior
    // que os JSONs pequenos do aluno (o projeto inteiro): sem teto próprio, vale o global
    // (9 MB) e o members barra acima de 2 MiB (`MAX_STUDIO_BODY_BYTES`) e reforça o próprio
    // teto de negócio. Baixa frequência (envio manual) → 30/min.
    {
      id: 'members-studio-submission',
      timeoutMs: 55_000,
      methods: ['POST'],
      pathPattern: '/members/lessons/:lessonId/blocks/:blockId/studio-submission',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    // GET do MESMO path: o projeto que o aluno ENVIOU (save na nuvem) — 2ª prioridade ao abrir a
    // aula. Distinção GET/POST pelo método (como o certificate). Lazy, resposta pode trazer o
    // projeto inteiro (streaming, sem teto de corpo). Rate limit do carryover (leitura lazy).
    {
      id: 'members-studio-submission-get',
      methods: ['GET'],
      pathPattern: '/members/lessons/:lessonId/blocks/:blockId/studio-submission',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-studio-lesson-context',
      methods: ['POST'],
      pathPattern: '/members/lessons/:lessonId/blocks/:blockId/studio-context',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      maxBodyBytes: 4096,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-studio-lesson-runtime',
      methods: ['POST'],
      pathPattern: '/members/lessons/:lessonId/blocks/:blockId/studio-runtime',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-studio-free-options',
      methods: ['GET'],
      pathPattern: '/members/studio/free-options',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-studio-public-runtime',
      methods: ['POST'],
      pathPattern: '/members/internal/studio/public-runtime',
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: membersInternalTransforms,
      maxBodyBytes: 2_000_000,
      rateLimit: { max: 120, windowMs: 60_000, by: 'json-field', field: 'context.playId' },
    },
    {
      // MP-26: a regra comum de todo player hospedado do Mural (o `/jogar`, o remix, o ambiente
      // Python público e os arquivos Pro), perguntada pelo BFF assinado ANTES de entregar o que
      // executa. Sem esta rota a borda respondia 404 e, com a regra ligada na staging, todo jogo
      // do Mural recusava com 503 (achado da MP-56). Cota por jogo: cada visita pergunta uma vez,
      // e o jogo popular não pode ser guardado por excesso de pedidos.
      id: 'members-studio-hosted-play',
      methods: ['POST'],
      pathPattern: '/members/internal/studio/hosted-play',
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: membersInternalTransforms,
      maxBodyBytes: 4_096,
      rateLimit: { max: 600, windowMs: 60_000, by: 'json-field', field: 'playId' },
    },
    {
      // MP-45: o jogo Python da sala de jogo de quem entra. Só o BFF assinado (que leu o jogo da
      // sala pela borda, com o lugar de quem pede) pergunta; cota por sala.
      id: 'members-studio-multiplayer-room-runtime',
      methods: ['POST'],
      pathPattern: '/members/internal/studio/multiplayer-room-runtime',
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: membersInternalTransforms,
      maxBodyBytes: 2_000_000,
      rateLimit: { max: 120, windowMs: 60_000, by: 'json-field', field: 'context.roomId' },
    },
    {
      id: 'members-studio-live-publication-runtime',
      methods: ['POST'],
      pathPattern: '/members/live/workspaces/:id/publication-runtime',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      maxBodyBytes: 2_000_000,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-studio-free-runtime',
      methods: ['POST'],
      pathPattern: '/members/studio/free-runtime',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      maxBodyBytes: 2_000_000,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      // "Meus testes" no Pro (proposta aprovada em 20/11/2026): os testes da criança no executor
      // do "Verificar projeto" (o members compila e abre o jogo num navegador do studio-runtime),
      // um lote por pedido (até 8 testes); o teto de tempo é o do Verificar projeto.
      id: 'members-studio-student-tests',
      methods: ['POST'],
      pathPattern: '/members/studio/student-tests',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      maxBodyBytes: 2_000_000,
      rateLimit: { max: 20, windowMs: 60_000, by: 'principal' },
      timeoutMs: 160_000,
    },
    {
      // O último resultado dos casos de teste por projeto (Arquiteto): o Estúdio grava ao fim de
      // cada rodada; o Início e o envio leem. Só o dono (o members resolve pela sessão).
      id: 'members-studio-student-test-runs',
      methods: ['PUT'],
      pathPattern: '/members/studio/student-test-runs',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      maxBodyBytes: 4_096,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-studio-student-test-runs-failing',
      methods: ['GET'],
      pathPattern: '/members/studio/student-test-runs/failing',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-studio-student-test-runs-project',
      methods: ['GET'],
      pathPattern: '/members/studio/student-test-runs/projects/:projectId',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-studio-python-analysis',
      methods: ['POST'],
      pathPattern: '/members/studio/python-analysis',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      maxBodyBytes: 2_000_000,
      // Separate from execution: a sync/completion must not spend its quota.
      rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
    },
    // Entrega do DESENHO do Pinta (bloco de aula). Mesma forma da entrega do Estúdio. O corpo
    // carrega o desenho inteiro: o teto da rota (`LESSON_ART_SUBMISSION_BODY_BYTES`) AFINA o
    // global (9 MB, o do lote do relevo dos cenários) e fica abaixo do teto do members (2 MiB); o
    // members reforça um teto de negócio mais apertado, p/ a recusa vir com mensagem em vez de 413.
    {
      id: 'members-pinta-submission',
      methods: ['POST'],
      pathPattern: '/members/lessons/:lessonId/blocks/:blockId/pinta-submission',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      maxBodyBytes: LESSON_ART_SUBMISSION_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    // GET do MESMO path: o desenho que a criança já enviou (retomar num navegador novo).
    {
      id: 'members-pinta-submission-get',
      methods: ['GET'],
      pathPattern: '/members/lessons/:lessonId/blocks/:blockId/pinta-submission',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Entrega do MODELO 3D do Molda (bloco de aula, 29/11/2026): espelho da entrega do Pinta,
    // com o mesmo teto de corpo. O corpo leva o documento inteiro (`sceneToJson`); o members
    // reforça o teto de negócio (1,8 milhão de caracteres) e o de triângulos do bloco, com mensagem.
    {
      id: 'members-molda-submission',
      methods: ['POST'],
      pathPattern: '/members/lessons/:lessonId/blocks/:blockId/molda-submission',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      maxBodyBytes: LESSON_ART_SUBMISSION_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    // GET do MESMO path: o modelo que a criança já enviou (retomar num navegador novo).
    {
      id: 'members-molda-submission-get',
      methods: ['GET'],
      pathPattern: '/members/lessons/:lessonId/blocks/:blockId/molda-submission',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-pensa-submission',
      methods: ['POST'],
      pathPattern: '/members/lessons/:lessonId/blocks/:blockId/pensa-submission',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      maxBodyBytes: LESSON_ART_SUBMISSION_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    // GET do MESMO path: o quadro que a criança já enviou (retomar num navegador novo).
    {
      id: 'members-pensa-submission-get',
      methods: ['GET'],
      pathPattern: '/members/lessons/:lessonId/blocks/:blockId/pensa-submission',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Carrega o projeto da aula contínua anterior (mesma cadeia) p/ semear o editor —
    // GET lazy chamado SÓ na 1ª abertura sem rascunho local; a resposta pode trazer o
    // projeto inteiro (cabe na resposta em streaming, sem teto de corpo de requisição).
    {
      id: 'members-studio-carryover',
      methods: ['GET'],
      pathPattern: '/members/lessons/:lessonId/blocks/:blockId/studio-carryover',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // O mesmo carryover, para o bloco de DESENHO (cadeia de Pinta é independente da do Estúdio).
    {
      id: 'members-pinta-model',
      methods: ['GET'],
      pathPattern: '/members/lessons/:lessonId/blocks/:blockId/pinta-model',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-pinta-carryover',
      methods: ['GET'],
      pathPattern: '/members/lessons/:lessonId/blocks/:blockId/pinta-carryover',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Os desenhos das vagas de arte que o bloco de Estúdio importa (a entrega do PRÓPRIO perfil
    // no bloco de Pinta de cada vaga). GET lazy ao montar o projeto do bloco; a resposta pode
    // trazer até 8 desenhos (em streaming, sem teto de corpo de requisição).
    {
      id: 'members-art-slots',
      methods: ['GET'],
      pathPattern: '/members/lessons/:lessonId/blocks/:blockId/art-slots',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Payload autoritativo da vitrine (Mural): o BFF chama no clique "Publicar no
    // Mural" p/ montar o post (título/resumo do admin) sem confiar no cliente.
    {
      id: 'members-showcase-payload',
      methods: ['GET'],
      pathPattern: '/members/lessons/:lessonId/blocks/:blockId/showcase-payload',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Certificado de conclusão (bloco da última aula). GET = estado (elegível/emitido);
    // POST = emite (idempotente no members). Mesma régua das demais rotas do aluno
    // (JWT + conta ativa + `x-internal-token`); distinção GET/POST pelo método (leaf
    // `certificate` ≠ quiz-attempts/studio-submission). O PDF é montado no BFF.
    {
      id: 'members-certificate-state',
      methods: ['GET'],
      pathPattern: '/members/lessons/:lessonId/blocks/:blockId/certificate',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-certificate-issue',
      methods: ['POST'],
      pathPattern: '/members/lessons/:lessonId/blocks/:blockId/certificate',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    // A lista e a exportação são privadas. O Members resolve o titular pela sessão.
    {
      id: 'members-certificate-list',
      methods: ['GET'],
      pathPattern: '/members/certificates',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-certificate-export',
      methods: ['GET'],
      pathPattern: '/members/certificates/:id/export',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Validação PÚBLICA do certificado pelo id (lido do QR — `/validar/:id`): SEM login
    // (o BFF chama server-side, sem Bearer), mas o gateway injeta o `x-internal-token`
    // (a rota do members é interna). Só dados não-sensíveis; rate limit por IP.
    {
      id: 'members-certificate-validate',
      methods: ['GET'],
      pathPattern: '/members/internal/certificates/:id/validate',
      service: 'members',
      auth: 'public',
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'ip' },
    },
    // Recados (conversas professor↔aluno) — caixa de entrada do ALUNO. Mesma régua
    // das demais rotas do aluno (JWT + conta ativa + `x-internal-token`); recurso do
    // PRÓPRIO usuário (o members filtra por x-auth-user-id + `?audience=`). Literal
    // `/members/teacher-threads` (2 seg) não colide com courses/catalog/avatars; a
    // lista e o `unread-count` alimentam o sino do kids a cada render → teto 300.
    {
      id: 'members-teacher-threads-list',
      methods: ['GET'],
      pathPattern: '/members/teacher-threads',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-teacher-threads-unread-count',
      methods: ['GET'],
      pathPattern: '/members/teacher-threads/unread-count',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    // Literal `unread-count` vence o param `:id` na especificidade do matcher.
    {
      id: 'members-teacher-thread-get',
      methods: ['GET'],
      pathPattern: '/members/teacher-threads/:id',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-pinta-recovery-help',
      methods: ['POST'],
      pathPattern: '/members/teacher-threads/pinta-recovery-help',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-teacher-thread-reply',
      methods: ['POST'],
      pathPattern: '/members/teacher-threads/:id/messages',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-teacher-thread-read',
      methods: ['POST'],
      pathPattern: '/members/teacher-threads/:id/read',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    // Concessão/assinatura (funil → gateway → members): HMAC de borda do funil +
    // o gateway re-assina como consumer `gateway` (members verifica com GATEWAY_HMAC_SECRET).
    {
      id: 'members-webhook-grant',
      methods: ['POST'],
      pathPattern: '/members/webhooks/grant',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['hmac'] },
      upstreamAuth: 'resign',
      rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
    },
    // Decisão 5 (24/12/2026): estorno total de um pagamento do fluxo antigo (só o funil).
    {
      id: 'members-webhook-refund',
      methods: ['POST'],
      pathPattern: '/members/webhooks/refund',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['funnel'] },
      upstreamAuth: 'resign',
      maxBodyBytes: 4096,
      rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-webhook-subscription',
      methods: ['POST'],
      pathPattern: '/members/webhooks/subscription',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['hmac'] },
      upstreamAuth: 'resign',
      rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
    },
    // Consulta do curso-presente: somente referrals pode verificar se o curso
    // kids já foi publicado. A leitura também é re-assinada para o members.
    {
      id: 'members-webhook-gift-course',
      methods: ['GET'],
      pathPattern: '/members/webhooks/gift-course/:slug',
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['referrals'],
      },
      upstreamAuth: 'resign',
      rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
    },
    // Concessão MANUAL S2S (referrals → gateway → members): mantém a oferta
    // legada e permite o novo presente de curso específico, sem pagamento.
    {
      id: 'members-webhook-grant-manual',
      methods: ['POST'],
      pathPattern: '/members/webhooks/grant-manual',
      service: 'members',
      // allowedConsumers: rota que CONCEDE ACESSO — só o referrals (bolsa) chama. O institutions
      // (cada mês do plano de cortesia, lote 16 de Famílias e Escolas) saiu no E1 do Sistema Zero
      // Escola (04/12/2026). Sem a allowlist, qualquer consumer HMAC do registry
      // (auth/fiscal/members/marketing, que só mandam e-mail) alcançaria a concessão com
      // assinatura válida.
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['referrals'],
      },
      upstreamAuth: 'resign',
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },

    // ── Área de membros — Admin (painel `@sistemazero/admin`) ────────────────
    // Gestão de acesso pelo operador. JWT + RBAC no gateway (LEITURA → superadmin/
    // admin/staff; ESCRITA → superadmin/admin). COM `membersInternalTransforms`
    // (06/2026): o members exige o `x-internal-token` também no admin — os
    // X-Auth-User-* só são confiáveis se a chamada passou pelo gateway; sem o
    // token, qualquer processo na rede interna forjaria um admin chamando direto.
    {
      id: 'members-admin-members-list',
      methods: ['GET'],
      pathPattern: '/members/admin/members',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-admin-member-detail',
      methods: ['GET'],
      pathPattern: '/members/admin/members/:userId',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    // Ficha 360 do aluno (LEITURA staff+): gamificação, linha do tempo de atividade,
    // certificados, classificações e USO por ferramenta. Sufixos literais (≥5
    // segmentos) não colidem com `/members/admin/members/:userId` (mais
    // específicos ganham na especificidade).
    {
      // Enriquecimento em LOTE da listagem de CRIANÇAS do painel (?profileIds=csv
      // da página de busca no auth + ?audience=): nível/XP/ofensiva/pendências.
      // Literal de 3 segmentos — não colide com `/members/admin/members*`.
      id: 'members-admin-profiles-overview',
      methods: ['GET'],
      pathPattern: '/members/admin/profiles-overview',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      // Ranking geral Kids/Adultos para o painel. O filtro opcional de ids é
      // aplicado pelo Members depois de calcular a posição global.
      id: 'members-admin-gamification-ranking',
      methods: ['GET'],
      pathPattern: '/members/admin/gamification/ranking',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      // Trilhas por faixa (U4): o placar de cada faixa para a equipe ("XP e liga"): o ranking do
      // mês (ou a semana) como as crianças veem, mais quem está fora e o motivo. Só leitura.
      id: 'members-admin-gamification-band-scoreboard',
      methods: ['GET'],
      pathPattern: '/members/admin/gamification/band-scoreboard',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      // Trilhas por faixa (U4): a ficha da criança, aba "Trilhas e conquistas" (XP, moedas,
      // sequência, liga, trilhas e conquistas). Só leitura; 5 segmentos, não colide com as
      // leituras `/learners/:subjectKind/:subjectId/*` (6 segmentos).
      id: 'members-admin-learner-scorecard',
      methods: ['GET'],
      pathPattern: '/members/admin/learner-scorecards/:profileId',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      // Uso das ferramentas (Pensa/Pinta/Estúdio + Clube/Mural via hub best-effort)
      // por aprendiz da família — cartões da ficha (?profileIds=csv).
      id: 'members-admin-member-tool-usage',
      methods: ['GET'],
      pathPattern: '/members/admin/learners/:subjectKind/:subjectId/tool-usage',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-admin-member-gamification',
      methods: ['GET'],
      pathPattern: '/members/admin/members/:userId/gamification',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-admin-member-activity',
      methods: ['GET'],
      pathPattern: '/members/admin/members/:userId/activity',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-admin-member-certificates',
      methods: ['GET'],
      pathPattern: '/members/admin/learners/:subjectKind/:subjectId/certificates',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-admin-member-ratings',
      methods: ['GET'],
      pathPattern: '/members/admin/learners/:subjectKind/:subjectId/ratings',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      // Mapa de habilidades (Famílias e Escolas, lote 6): a cobertura da marcação por curso.
      id: 'members-admin-skills-coverage',
      methods: ['GET'],
      pathPattern: '/members/admin/skills/coverage',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    // Analytics de aprendizado (LEITURA staff+): overview por curso + funil por aula.
    // `/analytics/courses` (3 seg) e `/analytics/courses/:courseId` (4 seg) não colidem
    // com `/members/admin/members*` nem com a autoria `/members/admin/courses*`.
    // "Começaram o curso do presente" da campanha (25/11/2026): POST porque leva o lote de contas
    // (até 500 por pedido). Literal de 3 segmentos, sem colidir com a autoria `/courses*`.
    {
      id: 'members-admin-course-starts',
      methods: ['POST'],
      pathPattern: '/members/admin/course-starts',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    {
      id: 'members-admin-analytics-overview',
      methods: ['GET'],
      pathPattern: '/members/admin/analytics/courses',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-admin-analytics-funnel',
      methods: ['GET'],
      pathPattern: '/members/admin/analytics/courses/:courseId',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Uso de IA por conta (custo da quota) — página "Uso de IA" do painel.
    // Literal `/members/admin/ai-usage` (3 seg), sem colisão com `/members/admin/members*`.
    {
      id: 'members-admin-ai-usage',
      methods: ['GET'],
      pathPattern: '/members/admin/ai-usage',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // O funil funcional do Pensa: onde as crianças param, só contagens. Literal
    // `/members/admin/pensa/funnel` (4 seg), sem padrão `/members/admin/:x/:y` que o engula.
    {
      id: 'members-admin-pensa-funnel',
      methods: ['GET'],
      pathPattern: '/members/admin/pensa/funnel',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-admin-zappy-knowledge-read',
      methods: ['GET'],
      pathPattern: '/members/admin/zappy/knowledge/report',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-admin-zappy-metrics',
      methods: ['GET'],
      pathPattern: '/members/admin/zappy/metrics',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      // Perguntas que falharam (reprovadas/erro/👎), redigidas e SEM ids de
      // criança/projeto — alimenta a seção "Perguntas que falharam" do /admin/ia.
      id: 'members-admin-zappy-questions',
      methods: ['GET'],
      pathPattern: '/members/admin/zappy/questions',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-admin-zappy-knowledge-backfill',
      methods: ['POST'],
      pathPattern: '/members/admin/zappy/knowledge/backfill',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: {
        max: ZAPPY_KNOWLEDGE_BACKFILL_RATE_LIMIT_PER_MINUTE,
        windowMs: 60_000,
        by: 'principal',
      },
      maxBodyBytes: 1024,
    },
    {
      id: 'members-admin-zappy-knowledge-source-write',
      methods: ['POST'],
      pathPattern: '/members/admin/zappy/knowledge/sources',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: ZAPPY_SOURCE_REQUEST_MAX_BYTES,
    },
    {
      id: 'members-admin-zappy-knowledge-source-delete',
      methods: ['DELETE'],
      pathPattern: '/members/admin/zappy/knowledge/sources/:sourceRef',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-admin-grant',
      methods: ['POST'],
      pathPattern: '/members/admin/entitlements',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      audit: { targetField: 'userId' },
    },
    {
      id: 'members-admin-entitlement-manage',
      methods: ['PATCH'],
      pathPattern: '/members/admin/entitlements/:id',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    // Fila GLOBAL de entregas do Estúdio (página "Entregas" da Sala do Professor):
    // todos os cursos, pendentes primeiro, filtros + paginação. LEITURA staff+
    // (mesma régua das demais leituras admin). Literal de 3 segmentos — não colide
    // com `/members/admin/members/:userId` nem com os wildcards `/courses/*`.
    {
      id: 'members-admin-studio-submissions',
      methods: ['GET'],
      pathPattern: '/members/admin/studio-submissions',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-admin-studio-authoring-options',
      methods: ['GET'],
      pathPattern: '/members/admin/studio/authoring-options',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-admin-studio-authoring-runtime',
      methods: ['POST'],
      pathPattern: '/members/admin/studio/authoring-runtime',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      maxBodyBytes: 2_000_000,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // "Já conferi esta entrega" (`/studio-submissions/:blockId/:userId/review`).
    // É a AÇÃO GÊMEA de responder o recado — a saída da fila para a entrega sem
    // recado — então mesma régua: staff+, que é quem confere entrega todo dia.
    // A rota é EXPLÍCITA: nenhuma mutação futura sob `studio-submissions` herda
    // permissão, limite de corpo ou ausência de auditoria por cair num wildcard.
    {
      id: 'members-admin-studio-submissions-write',
      methods: ['POST'],
      pathPattern: '/members/admin/studio-submissions/:blockId/:userId/review',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    // Swap atual↔anterior: operação administrativa reversível, mas altera a
    // entrega do aluno e zera sua correção automática — por isso tem rota e
    // trilha de auditoria próprias. O primeiro param (`blockId`) identifica o alvo.
    {
      id: 'members-admin-studio-submissions-restore',
      methods: ['POST'],
      pathPattern: '/members/admin/studio-submissions/:blockId/:userId/restore-previous',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      audit: {},
    },
    // Recados (conversas professor↔aluno) — lado do PROFESSOR (painel admin).
    // Responder aluno é tarefa diária de professor/staff → LEITURA e ESCRITA
    // staff+. Os wildcards `/*` casam o resto do path — inclusive a cauda vazia
    // (lista) — e cobrem `by-context`, `:id`, `:id/messages` e `:id/read` sem
    // rotas exatas separadas (mesmo padrão da autoria de cursos). Não colidem
    // com `/members/admin/members*` nem com `/members/admin/courses/*`.
    {
      id: 'members-admin-pedagogical-observation-write',
      methods: ['POST'],
      pathPattern: '/members/admin/teacher-threads/:id/pedagogical-observations',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      maxBodyBytes: 64 * 1024,
      rateLimit: { max: 60, windowMs: 60000, by: 'principal' },
    },
    {
      id: 'members-admin-teacher-threads-read',
      methods: ['GET'],
      pathPattern: '/members/admin/teacher-threads/*',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-admin-teacher-threads-write',
      methods: ['POST'],
      pathPattern: '/members/admin/teacher-threads/*',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
    },
    // Desafio do mês (Sala do Professor) — janela de meses (tema definido ou
    // sorteado), override por mês e biblioteca de temas custom. Gestão é tarefa
    // de professor → leitura E escrita staff+ (mesmo racional dos recados). O
    // wildcard cobre `months`, `months/:month`, `themes` e `themes/:id` (cauda
    // vazia inclusa); não colide com `/members/admin/members*`.
    {
      id: 'members-admin-challenge-read',
      methods: ['GET'],
      pathPattern: '/members/admin/challenge/*',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-admin-challenge-write',
      methods: ['PUT', 'POST', 'PATCH', 'DELETE'],
      pathPattern: '/members/admin/challenge/*',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      // Trilha de auditoria: trocar o tema do mês afeta todos os alunos.
      audit: {},
    },
    // "Como fazer" (autoria): leitura staff+ (a equipe consulta), escrita admin+. O wildcard
    // cobre coleções e tutoriais (`export`, `import`, `:id`, `:id/publish`…). Corpo maior que o
    // JSON pequeno: um tutorial tem passos em markdown e o import vem em lote.
    {
      id: 'members-admin-help-read',
      methods: ['GET'],
      pathPattern: '/members/admin/help/*',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-admin-help-write',
      methods: ['POST', 'PATCH', 'PUT'],
      pathPattern: '/members/admin/help/*',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: HELP_JSON_BODY_BYTES,
      // Publicar/despublicar muda o que toda criança lê e o que o Zappy responde.
      audit: {},
    },

    {
      id: 'members-admin-lesson-draft-read',
      methods: ['GET'],
      pathPattern: '/members/admin/lessons/:id/draft',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 2 * 1024 * 1024,
    },
    {
      id: 'members-admin-lesson-draft-write',
      methods: ['PATCH'],
      pathPattern: '/members/admin/lessons/:id/draft',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 2 * 1024 * 1024,
      audit: {},
    },
    {
      // O que está PUBLICADO, no formato do rascunho (o painel "Comparar com a versão
      // publicada"). ⚠️ Entrada PRÓPRIA porque o matcher exige o número EXATO de segmentos: a
      // `-read` acima tem um a menos, e a `-publication` abaixo é só POST.
      id: 'members-admin-lesson-draft-published',
      methods: ['GET'],
      pathPattern: '/members/admin/lessons/:id/draft/published',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 2 * 1024 * 1024,
    },
    {
      id: 'members-admin-lesson-draft-publication',
      methods: ['POST'],
      pathPattern: '/members/admin/lessons/:id/draft/:action',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 2 * 1024 * 1024,
      audit: {},
    },
    {
      id: 'members-admin-import-preview',
      methods: ['POST'],
      pathPattern: '/members/admin/lessons/:id/import-preview',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 20, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 2 * 1024 * 1024,
      audit: {},
    },
    {
      id: 'members-admin-import-learning',
      methods: ['POST'],
      pathPattern: '/members/admin/lessons/:id/import-learning',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 20, windowMs: 60_000, by: 'principal' },
      maxBodyBytes: 2 * 1024 * 1024,
      audit: {},
    },
    // ── Área de membros — Admin de AUTORIA de conteúdo ───────────────────────
    // Cursos → módulos → aulas → blocos/anexos. LEITURA (lista/árvore/conteúdo) →
    // superadmin/admin/staff; ESCRITA → superadmin/admin. Os `/*` casam o resto do
    // path — INCLUSIVE o próprio `/courses` (wildcard com cauda vazia) — e como rotas
    // mais longas ganham na especificidade, cobrem também a lista/criação (sem precisar
    // de rotas exatas separadas). O gateway repassa o path intacto; o members roteia com
    // precisão. `requireAdmin` confere os X-Auth-User-* + `x-internal-token` injetado
    // (defesa em profundidade — ver comentário do bloco admin acima).
    {
      id: 'members-admin-courses-read',
      methods: ['GET'],
      pathPattern: '/members/admin/courses/*',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-admin-course-publications-read',
      methods: ['GET'],
      pathPattern: '/members/admin/course-publications/*',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-admin-course-publications-write',
      methods: ['POST'],
      pathPattern: '/members/admin/course-publications/*',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 20, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    {
      id: 'members-admin-courses-write',
      methods: ['POST', 'PATCH', 'DELETE'],
      pathPattern: '/members/admin/courses/*',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-admin-modules-write',
      methods: ['POST', 'PATCH', 'DELETE'],
      pathPattern: '/members/admin/modules/*',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-admin-lessons-read',
      methods: ['GET'],
      pathPattern: '/members/admin/lessons/*',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-admin-lessons-write',
      methods: ['POST', 'PATCH', 'DELETE'],
      pathPattern: '/members/admin/lessons/*',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Conjuntos de aulas (Famílias e Escolas, lote 18): a tela "Conteúdo › Conjuntos" do Admin.
    // Molde da autoria dos cursos: LEITURA da equipe, ESCRITA só admin (com trilha e corpo pequeno).
    // O curinga cobre também a lista e a criação (cauda vazia), `courses` e `:id`; o literal
    // `lesson-sets` não colide com `lessons/*`. O members repete o `requireAdmin`.
    {
      id: 'members-admin-lesson-sets-read',
      methods: ['GET'],
      pathPattern: '/members/admin/lesson-sets/*',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-admin-lesson-sets-write',
      methods: ['POST', 'PATCH', 'DELETE'],
      pathPattern: '/members/admin/lesson-sets/*',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    // Leitura admin de blocos (GET `/members/admin/blocks/:id/studio-submissions[/:userId]`):
    // acompanhamento das entregas do Estúdio pelo professor (LEITURA staff+).
    {
      id: 'members-admin-blocks-read',
      methods: ['GET'],
      pathPattern: '/members/admin/blocks/*',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    // Revogar um certificado emitido (a validação pública passa a mostrar inválido).
    // 4 segmentos — não colide com as demais rotas admin.
    {
      id: 'members-admin-certificate-revoke',
      methods: ['POST'],
      pathPattern: '/members/admin/certificates/:id/revoke',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    // PURGA dos dados do aluno (exclusão de usuário pelo painel). DESTRUTIVA — SÓ
    // superadmin (espelha o delete do auth). `?profileIds=` cobre os perfis kids.
    // 5 segmentos — não colide com `/members/admin/members/:userId`.
    {
      id: 'members-admin-user-purge',
      methods: ['DELETE'],
      pathPattern: '/members/admin/users/:id/data',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...SUPERADMIN_ONLY], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    // Virada, lote V3b ("exclusão sem trava"): a conferência prévia da purga acima, só leitura.
    // O Admin chama ANTES de bloquear a conta no Auth; a recusa volta igual. Mesmo papel da purga.
    // 6 segmentos, literal `deletion-preflight`: não colide com a purga (5 seg, DELETE).
    {
      id: 'members-admin-user-purge-preflight',
      methods: ['GET'],
      pathPattern: '/members/admin/users/:id/data/deletion-preflight',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...SUPERADMIN_ONLY], statuses: ['active'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-activity-demo-private-claim',
      methods: ['POST'],
      pathPattern: '/members/internal/activity-demo-private/claim',
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: membersInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-activity-demo-private-confirm',
      methods: ['POST'],
      pathPattern: '/members/internal/activity-demo-private/confirm',
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: membersInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-activity-demo-private-fail',
      methods: ['POST'],
      pathPattern: '/members/internal/activity-demo-private/fail',
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: membersInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // P1-11 F2: a fila de retirada dos arquivos das tentativas (só o trabalhador do member-shell).
    {
      id: 'members-activity-attempt-objects-claim',
      methods: ['POST'],
      pathPattern: '/members/internal/activity-attempt-objects/claim',
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: membersInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // P1-11 F2: a fila de retirada dos arquivos das tentativas (só o trabalhador do member-shell).
    {
      id: 'members-activity-attempt-objects-confirm',
      methods: ['POST'],
      pathPattern: '/members/internal/activity-attempt-objects/confirm',
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: membersInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // P1-11 F2: a fila de retirada dos arquivos das tentativas (só o trabalhador do member-shell).
    {
      id: 'members-activity-attempt-objects-fail',
      methods: ['POST'],
      pathPattern: '/members/internal/activity-attempt-objects/fail',
      service: 'members',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: membersInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-canonical-retirement-claim',
      methods: ['POST'],
      pathPattern: '/members/internal/creation-retirements/claim',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['hmac'] },
      transforms: membersInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-canonical-retirement-confirm',
      methods: ['POST'],
      pathPattern: '/members/internal/creation-retirements/confirm',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['hmac'] },
      transforms: membersInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-canonical-retirement-fail',
      methods: ['POST'],
      pathPattern: '/members/internal/creation-retirements/fail',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['hmac'] },
      transforms: membersInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-creation-cleanup-claim',
      methods: ['POST'],
      pathPattern: '/members/internal/creation-cleanups/claim',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['hmac'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-creation-cleanup-finish',
      methods: ['POST'],
      pathPattern: '/members/internal/creation-cleanups/:id/*',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['hmac'] },
      transforms: membersInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'members-account-deletion-finalize',
      methods: ['POST'],
      pathPattern: '/members/internal/account-deletion/finalize',
      service: 'members',
      auth: { required: true, mode: 'any', strategies: ['hmac'] },
      transforms: membersInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-account-deletion-finalize',
      methods: ['POST'],
      pathPattern: '/hub/internal/account-deletion/finalize',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['hmac'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },

    // ── Mensageria (@sistemazero/messaging) ─────────────────────────────────
    // Envio S2S (backend → gateway por HMAC de borda → messaging). O gateway injeta
    // o `x-internal-token` (defesa em profundidade, como o members); SEM `resign`.
    {
      id: 'messaging-send',
      methods: ['POST'],
      pathPattern: '/messaging/send',
      service: 'messaging',
      auth: { required: true, mode: 'any', strategies: ['hmac'] },
      transforms: messagingInternalTransforms,
      rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'messaging-staff-delegation',
      methods: ['POST'],
      pathPattern: '/messaging/staff/:operation',
      service: 'messaging',
      auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['auth'] },
      transforms: messagingInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'messaging-message-get',
      methods: ['GET'],
      pathPattern: '/messaging/messages/:id',
      service: 'messaging',
      auth: { required: true, mode: 'any', strategies: ['hmac'] },
      transforms: messagingInternalTransforms,
      rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'messaging-message-suppress',
      methods: ['POST'],
      pathPattern: '/messaging/messages/:id/suppress',
      service: 'messaging',
      auth: { required: true, mode: 'any', strategies: ['hmac'] },
      transforms: messagingInternalTransforms,
      maxBodyBytes: 1024,
      rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'messaging-intent-status',
      methods: ['POST'],
      pathPattern: '/messaging/intents/status',
      service: 'messaging',
      auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['members'] },
      transforms: messagingInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'messaging-intent-suppress',
      methods: ['POST'],
      pathPattern: '/messaging/intents/suppress',
      service: 'messaging',
      auth: { required: true, mode: 'any', strategies: ['hmac'] },
      transforms: messagingInternalTransforms,
      maxBodyBytes: 65_536,
      rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
    },
    // Admin (painel): JWT + RBAC. `/messaging/admin/*` distinto das rotas S2S acima.
    // LEITURA (GET) → superadmin/admin/staff; ESCRITA → superadmin/admin. Wildcard
    // `/*` casa todos os subpaths (templates/senders/whatsapp-instances/messages).
    {
      id: 'messaging-admin-read',
      methods: ['GET'],
      pathPattern: '/messaging/admin/*',
      service: 'messaging',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      // 06/2026: o messaging exige o x-internal-token TAMBÉM no admin — prova de
      // que os X-Auth-User-* vieram do gateway (igual members/catalog).
      transforms: messagingInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'messaging-admin-write',
      methods: ['POST', 'PATCH', 'DELETE'],
      pathPattern: '/messaging/admin/*',
      service: 'messaging',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: messagingInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Webhooks de STATUS (provedores → gateway → messaging). Públicos: o serviço
    // valida a assinatura ECDSA (SendGrid) / o `?token=` (Evolution). O corpo é
    // repassado intacto (a assinatura é sobre o corpo bruto). Teto de 2 MB
    // EXPLÍCITO: os lotes de evento da SendGrid chegam a ~768 KB+ e o messaging
    // os aceita até 2 MB (o teto GLOBAL, 9 MB, é maior por causa dos cenários).
    {
      id: 'messaging-webhook-sendgrid',
      methods: ['POST'],
      pathPattern: '/messaging/webhooks/sendgrid',
      service: 'messaging',
      auth: 'public',
      maxBodyBytes: 2 * 1024 * 1024,
      rateLimit: { max: 600, windowMs: 60_000, by: 'ip' },
    },
    {
      id: 'messaging-webhook-evolution',
      methods: ['POST'],
      pathPattern: '/messaging/webhooks/evolution',
      service: 'messaging',
      auth: 'public',
      maxBodyBytes: 2 * 1024 * 1024,
      rateLimit: { max: 600, windowMs: 60_000, by: 'ip' },
    },

    // ── Fiscal (NFS-e): admin do painel. JWT + RBAC no gateway; o fiscal
    // confere os X-Auth-* (requireAdmin) + x-internal-token (prova de origem).
    // Espelha o payments-admin. O webhook payments→fiscal NÃO passa por aqui.
    {
      id: 'fiscal-admin-invoices-list',
      methods: ['GET'],
      pathPattern: '/fiscal/admin/invoices',
      service: 'fiscal',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: fiscalInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'fiscal-admin-invoice-get',
      methods: ['GET'],
      pathPattern: '/fiscal/admin/invoices/:id',
      service: 'fiscal',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: fiscalInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'fiscal-admin-invoice-pdf',
      methods: ['GET'],
      pathPattern: '/fiscal/admin/invoices/:id/pdf',
      service: 'fiscal',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: fiscalInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Ações de escrita: admin+ (staff não cancela/substitui nota fiscal).
    {
      id: 'fiscal-admin-invoice-retry',
      methods: ['POST'],
      pathPattern: '/fiscal/admin/invoices/:id/retry',
      service: 'fiscal',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: fiscalInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'fiscal-admin-invoice-cancel',
      methods: ['POST'],
      pathPattern: '/fiscal/admin/invoices/:id/cancel',
      service: 'fiscal',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: fiscalInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'fiscal-admin-invoice-substitute',
      methods: ['POST'],
      pathPattern: '/fiscal/admin/invoices/:id/substitute',
      service: 'fiscal',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: fiscalInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'fiscal-admin-invoice-emit-now',
      methods: ['POST'],
      pathPattern: '/fiscal/admin/invoices/:id/emit-now',
      service: 'fiscal',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: fiscalInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    // Emissão MANUAL por pagamento (backfill/antecipação — decisão do admin).
    // MESMO path literal do GET list; o matcher distingue pelo método.
    {
      id: 'fiscal-admin-invoice-create',
      methods: ['POST'],
      pathPattern: '/fiscal/admin/invoices',
      service: 'fiscal',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: fiscalInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'fiscal-admin-stats',
      methods: ['GET'],
      pathPattern: '/fiscal/admin/stats',
      service: 'fiscal',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: fiscalInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },

    // ── Comunidade em fórum (@sistemazero/hub) ───────────────────────────────
    // Consumo do ALUNO: JWT + conta ativa; o gateway injeta X-Auth-User-* +
    // `x-internal-token` (defesa em profundidade, igual ao members). Perfil de
    // FÓRUM (não chat): leituras 300/min; escrita (tópico/comentário/edição)
    // 60/min + corpo 64KB; reações/seen/report 120/min. `:slug`/`:id`/`:emoji`
    // são placeholders de match — o path real é repassado intacto ao upstream.
    {
      id: 'hub-spaces',
      methods: ['GET'],
      pathPattern: '/hub/spaces',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-space-get',
      methods: ['GET'],
      pathPattern: '/hub/spaces/:slug',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-space-channels',
      methods: ['GET'],
      pathPattern: '/hub/spaces/:slug/channels',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-channel-threads',
      methods: ['GET'],
      pathPattern: '/hub/channels/:id/threads',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-thread-create',
      methods: ['POST'],
      pathPattern: '/hub/channels/:id/threads',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-thread-get',
      methods: ['GET'],
      pathPattern: '/hub/threads/:id',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-thread-comments',
      methods: ['GET'],
      pathPattern: '/hub/threads/:id/comments',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-comment-create',
      methods: ['POST'],
      pathPattern: '/hub/threads/:id/comments',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-thread-edit',
      methods: ['PATCH'],
      pathPattern: '/hub/threads/:id',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    // Auto-publicação de projeto no Mural (BFF → hub, em nome da criança). O hub trata
    // como criação de sistema (bypass staff_only, idempotente); JWT da criança + token
    // interno injetado. Corpo pequeno (título/resumo/capa-URL/chave). 4 segmentos —
    // `/hub/internal/...` não colide com as rotas do aluno nem com `/hub/admin/*`.
    {
      id: 'hub-showcase-create',
      methods: ['POST'],
      pathPattern: '/hub/internal/showcase-thread',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    // Variação KID-DRIVEN do "Compartilhar" do Estúdio: descrição da criança +
    // link público de jogar (playId). 4 segmentos — não colide com showcase-thread
    // nem com /hub/admin/*. O hub re-valida elegibilidade (S2S members) e autoria.
    {
      id: 'hub-showcase-create-studio-prepare',
      methods: ['POST'],
      pathPattern: '/hub/internal/showcase-thread-studio/prepare',
      service: 'hub',
      auth: {
        required: true,
        mode: 'all',
        strategies: ['jwt', 'hmac'],
        allowedConsumers: ['member-shell'],
      },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-showcase-create-studio',
      methods: ['POST'],
      pathPattern: '/hub/internal/showcase-thread-studio',
      service: 'hub',
      auth: {
        required: true,
        mode: 'all',
        strategies: ['jwt', 'hmac'],
        allowedConsumers: ['member-shell'],
      },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    // "Compartilhar" do ESTÚDIO COMPLETO (produto vendável, SEM aula): título +
    // descrição da criança + playId. O hub re-valida a POSSE do produto (S2S members).
    // `showcase-thread-studio-standalone` é segmento literal distinto de
    // `showcase-thread-studio` (sem colisão de prefixo no matcher).
    {
      id: 'hub-showcase-create-studio-standalone-prepare',
      methods: ['POST'],
      pathPattern: '/hub/internal/showcase-thread-studio-standalone/prepare',
      service: 'hub',
      auth: {
        required: true,
        mode: 'all',
        strategies: ['jwt', 'hmac'],
        allowedConsumers: ['member-shell'],
      },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    // Republicar o MESMO projeto ATUALIZA o post do Mural (mesmo link /jogar). O hub
    // revalida as guardas da criação e só altera post do próprio autor. `showcase-source`
    // diz se o projeto já tem post (botão "Atualizar no Mural"); `touch` carimba a
    // atualização ao restaurar uma versão antiga do jogo.
    {
      id: 'hub-showcase-update-studio',
      methods: ['POST'],
      pathPattern: '/hub/internal/showcase-thread-studio/update',
      service: 'hub',
      auth: {
        required: true,
        mode: 'all',
        strategies: ['jwt', 'hmac'],
        allowedConsumers: ['member-shell'],
      },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-showcase-update-studio-standalone',
      methods: ['POST'],
      pathPattern: '/hub/internal/showcase-thread-studio-standalone/update',
      service: 'hub',
      auth: {
        required: true,
        mode: 'all',
        strategies: ['jwt', 'hmac'],
        allowedConsumers: ['member-shell'],
      },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-showcase-touch-studio',
      methods: ['POST'],
      pathPattern: '/hub/internal/showcase-thread-studio/touch',
      service: 'hub',
      auth: {
        required: true,
        mode: 'all',
        strategies: ['jwt', 'hmac'],
        allowedConsumers: ['member-shell'],
      },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-showcase-source',
      methods: ['POST'],
      pathPattern: '/hub/internal/showcase-source',
      service: 'hub',
      auth: {
        required: true,
        mode: 'all',
        strategies: ['jwt', 'hmac'],
        allowedConsumers: ['member-shell'],
      },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    // O Meu acervo do Construtor (11/12/2026): quais criações do Estúdio livre do próprio autor
    // estão no Mural, numa leitura só (até 50 projetos). Só o BFF assina; o hub devolve só o que é
    // do ator do JWT.
    {
      id: 'hub-showcase-sources',
      methods: ['POST'],
      pathPattern: '/hub/internal/showcase-sources',
      service: 'hub',
      auth: {
        required: true,
        mode: 'all',
        strategies: ['jwt', 'hmac'],
        allowedConsumers: ['member-shell'],
      },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    // Lote 17: trocar o jogo de mural (o MESMO post muda de canal). A régua das rotas de
    // publicação: o BFF assina e a criança vai no JWT; o hub confere o destino pelo vínculo.
    {
      id: 'hub-showcase-move',
      methods: ['POST'],
      pathPattern: '/hub/internal/showcase-move',
      service: 'hub',
      auth: {
        required: true,
        mode: 'all',
        strategies: ['jwt', 'hmac'],
        allowedConsumers: ['member-shell'],
      },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-showcase-create-studio-standalone',
      methods: ['POST'],
      pathPattern: '/hub/internal/showcase-thread-studio-standalone',
      service: 'hub',
      auth: {
        required: true,
        mode: 'all',
        strategies: ['jwt', 'hmac'],
        allowedConsumers: ['member-shell'],
      },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    // Player público do Estúdio (BFF sem Bearer) valida que o playId ainda pertence
    // a um post visível no Mural antes de servir o JSON privado do R2.
    // `?count=1` (BFF, deduplicado por ip:playId lá) funde o contador de jogadas.
    {
      id: 'hub-studio-play-visible',
      methods: ['GET'],
      pathPattern: '/hub/internal/studio-play/:playId',
      service: 'hub',
      auth: 'public',
      transforms: hubInternalTransforms,
      rateLimit: { max: 600, windowMs: 60_000, by: 'ip' },
    },
    // Reconciliation needs hidden/deleted cover references, so this route is
    // restricted to the member-shell's signed maintenance call.
    {
      id: 'hub-studio-cover-reference',
      methods: ['GET'],
      pathPattern: '/hub/internal/studio-cover/:playId',
      service: 'hub',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: hubInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    // Drive the Hub's durable moderation outbox from the existing Studio cron.
    {
      id: 'hub-studio-artifact-cleanups-drain',
      methods: ['POST'],
      pathPattern: '/hub/internal/studio-artifact-cleanups/drain',
      service: 'hub',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: hubInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-studio-reservation-cleanups-drain',
      methods: ['POST'],
      pathPattern: '/hub/internal/studio-reservation-cleanups/drain',
      service: 'hub',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: hubInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    // Exclusão do perfil da criança: os anexos de outras pessoas nos jogos dela (chave exata).
    {
      id: 'hub-attachment-object-cleanups-claim',
      methods: ['POST'],
      pathPattern: '/hub/internal/attachment-object-cleanups/claim',
      service: 'hub',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Exclusão do perfil da criança: os anexos de outras pessoas nos jogos dela (chave exata).
    {
      id: 'hub-attachment-object-cleanups-complete',
      methods: ['POST'],
      pathPattern: '/hub/internal/attachment-object-cleanups/complete',
      service: 'hub',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Exclusão do perfil da criança: os anexos de outras pessoas nos jogos dela (chave exata).
    {
      id: 'hub-attachment-object-cleanups-fail',
      methods: ['POST'],
      pathPattern: '/hub/internal/attachment-object-cleanups/fail',
      service: 'hub',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Exclusão do perfil da criança: a fila dos anexos dela no R2 (só o trabalhador do member-shell).
    {
      id: 'hub-learner-attachment-cleanups-claim',
      methods: ['POST'],
      pathPattern: '/hub/internal/learner-attachment-cleanups/claim',
      service: 'hub',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Exclusão do perfil da criança: a fila dos anexos dela no R2 (só o trabalhador do member-shell).
    {
      id: 'hub-learner-attachment-cleanups-complete',
      methods: ['POST'],
      pathPattern: '/hub/internal/learner-attachment-cleanups/complete',
      service: 'hub',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Exclusão do perfil da criança: a fila dos anexos dela no R2 (só o trabalhador do member-shell).
    {
      id: 'hub-learner-attachment-cleanups-fail',
      methods: ['POST'],
      pathPattern: '/hub/internal/learner-attachment-cleanups/fail',
      service: 'hub',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['member-shell'],
      },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Jornada do aluno: agregado dos próprios jogos no Mural (publicados + jogadas).
    {
      id: 'hub-my-playable-showcase',
      methods: ['GET'],
      pathPattern: '/hub/my-playable-showcase',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    // Mural "Da minha família" (proposta Família): só a sessão regular do adulto; o Hub pede ao
    // Auth quem é da família agora e lê os jogos já publicados por referência.
    {
      id: 'hub-showcase-family',
      methods: ['GET'],
      pathPattern: '/hub/showcase/family',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-my-showcase-stats',
      methods: ['GET'],
      pathPattern: '/hub/my-showcase-stats',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-my-showcase-delivery',
      methods: ['GET'],
      pathPattern: '/hub/my-showcase-delivery/:courseId',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Sino "novas respostas": tópicos do PRÓPRIO aluno (só os dele → sem vazamento).
    // Literal `/hub/my-threads` (2 seg) não colide com `/hub/threads/:id`.
    {
      id: 'hub-my-threads',
      methods: ['GET'],
      pathPattern: '/hub/my-threads',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Lote 17 (Famílias e Escolas): os murais da criança (o Mural dos Criadores e o de cada
    // instituição em que ela tem vínculo de aluno, lido do `x-auth-institutions` do token). O
    // layout do Kids lê uma vez por página. Literal de 2 segmentos, como `/hub/my-threads`.
    {
      id: 'hub-my-walls',
      methods: ['GET'],
      pathPattern: '/hub/my-walls',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-comment-edit',
      methods: ['PATCH'],
      pathPattern: '/hub/comments/:id',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    // Mesa da família, lote 5 (16/12/2026): o AUTOR apaga a própria resposta (apagamento lógico;
    // o Hub confere que é o autor e devolve a marca "Resposta apagada"). Sem corpo.
    {
      id: 'hub-comment-delete',
      methods: ['DELETE'],
      pathPattern: '/hub/comments/:id',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    ...communityAgreementsGatewayRoutes(hubInternalTransforms),
    {
      id: 'hub-thread-react-add',
      methods: ['POST'],
      pathPattern: '/hub/threads/:id/reactions',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-thread-react-remove',
      methods: ['DELETE'],
      pathPattern: '/hub/threads/:id/reactions/:emoji',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-comment-react-add',
      methods: ['POST'],
      pathPattern: '/hub/comments/:id/reactions',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-comment-react-remove',
      methods: ['DELETE'],
      pathPattern: '/hub/comments/:id/reactions/:emoji',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-channel-seen',
      methods: ['POST'],
      pathPattern: '/hub/channels/:id/seen',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-protected-report-target',
      telemetry: 'protected',
      methods: ['POST'],
      pathPattern: '/hub/internal/protected-report-target',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['hmac'], allowedConsumers: ['helpdesk'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-thread-report',
      methods: ['POST'],
      pathPattern: '/hub/threads/:id/report',
      service: 'helpdesk',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: helpdeskInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-comment-report',
      methods: ['POST'],
      pathPattern: '/hub/comments/:id/report',
      service: 'helpdesk',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: helpdeskInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Retorno da moderação e pedido de revisão (Famílias e Escolas, lote 7; ECA Digital): só o que
    // é do próprio ator (as denúncias dele com o desfecho e as publicações dele tiradas do ar).
    {
      id: 'hub-my-moderation',
      telemetry: 'protected',
      methods: ['GET'],
      pathPattern: '/hub/my-moderation',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-my-moderation-seen',
      telemetry: 'protected',
      methods: ['POST'],
      pathPattern: '/hub/my-moderation/seen',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-thread-appeal',
      methods: ['POST'],
      pathPattern: '/hub/threads/:id/appeal',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 20, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-comment-appeal',
      methods: ['POST'],
      pathPattern: '/hub/comments/:id/appeal',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 20, windowMs: 60_000, by: 'principal' },
    },
    // Registro de metadado de anexo (o BFF mint o presigned PUT e chama esta rota).
    {
      id: 'hub-attachments-register',
      methods: ['POST'],
      pathPattern: '/hub/attachments',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    // Resolução do anexo (devolve o storageRef ao BFF, que mint o presigned GET).
    {
      id: 'hub-attachment-resolve',
      methods: ['GET'],
      pathPattern: '/hub/attachments/:id/resolve',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: hubInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Admin (painel): JWT + RBAC. `/hub/admin/*` distinto das rotas do aluno.
    // LEITURA (GET) → superadmin/admin/staff; ESCRITA → superadmin/admin. Wildcard
    // `/*` casa todos os subpaths (spaces/channels/reorder/pending/reports/...).
    // Relatos históricos: metadados privados sem alterar o bucket administrativo existente.
    {
      id: 'hub-legacy-reports-read',
      methods: ['GET'],
      pathPattern: '/hub/admin/reports',
      service: 'hub',
      telemetry: 'protected',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: hubInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal', bucketId: 'hub-admin-read' },
    },
    {
      id: 'hub-legacy-report-resolve',
      methods: ['POST'],
      pathPattern: '/hub/admin/reports/:id/resolve',
      service: 'hub',
      telemetry: 'protected',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal', bucketId: 'hub-admin-write' },
    },
    // MP-48 (28/12): a fila das publicações do Multiplayer no Admin. Ler o estado de revisão das
    // publicações do Mural pelo `playId` é da equipe; aprovar e retirar (as ações que o Hub já
    // tinha) são da moderação e vão para a Auditoria do Admin (alvo = o post). Rotas explícitas
    // vencem os curingas `hub-admin-read`/`hub-admin-write` por especificidade.
    {
      id: 'hub-admin-showcase-plays',
      methods: ['GET'],
      pathPattern: '/hub/admin/showcase-plays',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: hubInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal', bucketId: 'hub-admin-read' },
    },
    {
      id: 'hub-admin-thread-approve',
      methods: ['POST'],
      pathPattern: '/hub/admin/threads/:id/approve',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal', bucketId: 'hub-admin-write' },
      audit: {},
    },
    {
      id: 'hub-admin-thread-hide',
      methods: ['POST'],
      pathPattern: '/hub/admin/threads/:id/hide',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal', bucketId: 'hub-admin-write' },
      audit: {},
    },
    {
      id: 'hub-admin-read',
      methods: ['GET'],
      pathPattern: '/hub/admin/*',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: hubInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'hub-admin-write',
      methods: ['POST', 'PATCH', 'DELETE'],
      pathPattern: '/hub/admin/*',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: hubInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    // PURGA dos dados de comunidade do usuário (exclusão pelo painel). DESTRUTIVA —
    // SÓ superadmin (rota EXPLÍCITA vence o wildcard `hub-admin-write` por
    // especificidade, fixando superadmin-only; espelha o delete do auth).
    {
      id: 'hub-admin-user-purge',
      methods: ['DELETE'],
      pathPattern: '/hub/admin/users/:id/data',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...SUPERADMIN_ONLY], statuses: ['active'] },
      transforms: hubInternalTransforms,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    // Concessão/revogação (funil/members → gateway → hub): invalida o cache de
    // acesso. HMAC de borda + o gateway re-assina como consumer `gateway`.
    {
      id: 'hub-webhook-grant',
      methods: ['POST'],
      pathPattern: '/hub/webhooks/grant',
      service: 'hub',
      auth: { required: true, mode: 'any', strategies: ['hmac'] },
      upstreamAuth: 'resign',
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
    },

    // ── Marketing (@sistemazero/marketing) — ferramenta INTERNA da equipe ────
    // Todo o dia a dia (pipeline/composer/agendar/marcar publicado) é staff+;
    // a APROVAÇÃO é etapa do pipeline (processo), não role. Contas sociais e
    // OAuth são admin+ (rotas explícitas vencem os wildcards por especificidade,
    // padrão hub-admin-user-purge).
    {
      id: 'marketing-read',
      methods: ['GET'],
      pathPattern: '/marketing/*',
      service: 'marketing',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: marketingInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'marketing-write',
      // PUT: lista ordenada de assets do carrossel (PUT /publications/:id/assets).
      methods: ['POST', 'PUT', 'PATCH', 'DELETE'],
      pathPattern: '/marketing/*',
      service: 'marketing',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: marketingInternalTransforms,
      // Roteiros/legendas em markdown são maiores que um login — 512KB.
      maxBodyBytes: 512 * 1024,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // IA da copy (F5): geração/melhoria de legenda e roteiro. Chamada de LLM
    // custa dinheiro e é lenta — rate limit menor e corpo pequeno (a rota
    // explícita vence o wildcard `marketing-write`). Compute-only (não escreve
    // no banco). O GET /marketing/ai/status cai no `marketing-read`.
    {
      id: 'marketing-ai',
      methods: ['POST'],
      pathPattern: '/marketing/ai/*',
      service: 'marketing',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: marketingInternalTransforms,
      maxBodyBytes: 64 * 1024,
      rateLimit: { max: 20, windowMs: 60_000, by: 'principal' },
    },
    // Conectar/desconectar CONTAS SOCIAIS é admin+ e auditado (a rota explícita
    // vence o wildcard `marketing-write`). Cobre o disable/delete de contas.
    {
      id: 'marketing-accounts-write',
      methods: ['POST', 'PATCH', 'DELETE'],
      pathPattern: '/marketing/accounts/*',
      service: 'marketing',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: marketingInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    // Início do fluxo OAuth (gera a URL de autorização) — admin+ e auditado.
    {
      id: 'marketing-oauth-start',
      methods: ['POST'],
      pathPattern: '/marketing/oauth/:network/start',
      service: 'marketing',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: marketingInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    // Callback do OAuth (redirect do provedor — Meta/Google/TikTok): PÚBLICA
    // (o browser chega sem Bearer); o serviço valida o `state` single-use.
    // Mais específica que o wildcard `marketing-read` → vence por especificidade.
    {
      id: 'marketing-oauth-callback',
      methods: ['GET'],
      pathPattern: '/marketing/oauth/:network/callback',
      service: 'marketing',
      auth: 'public',
      transforms: marketingInternalTransforms,
      rateLimit: { max: 20, windowMs: 60_000, by: 'ip' },
    },
    // Meta validates the GET token and POST signature in marketing using the original bytes.
    {
      id: 'marketing-instagram-webhook',
      methods: ['GET', 'POST'],
      pathPattern: '/marketing/webhooks/instagram',
      service: 'marketing',
      auth: 'public',
      transforms: marketingInternalTransforms,
      maxBodyBytes: 512 * 1024,
      rateLimit: { max: 600, windowMs: 60_000, by: 'ip' },
    },

    // ── Helpdesk (@sistemazero/helpdesk) ─────────────────────────────────────
    // O portal do responsável tem rotas explícitas: JWT de qualquer conta ativa,
    // token interno e ownership rechecado pelo serviço. Sessão de perfil kids é
    // bloqueada novamente no upstream por `x-auth-account-id`; o gateway injeta
    // esse header só a partir da claim verificada e remove qualquer spoof do cliente.
    {
      id: 'helpdesk-portal-read',
      methods: ['GET'],
      pathPattern: '/helpdesk/portal/*',
      service: 'helpdesk',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: helpdeskInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    ...supportChannelsHelpdeskRoutes(helpdeskInternalTransforms),
    ...teamOperationsGatewayRoutes(helpdeskInternalTransforms),
    ...teamAuthorityGatewayRoutes(authInternalTransforms, helpdeskInternalTransforms),
    {
      id: 'helpdesk-portal-write',
      methods: ['POST'],
      pathPattern: '/helpdesk/portal/*',
      service: 'helpdesk',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: helpdeskInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },
    // Tickets/base de conhecimento de operação são staff+; configurações,
    // conexão da caixa Gmail e OAuth são admin+ (as rotas explícitas vencem os
    // wildcards por especificidade, padrão marketing).
    {
      id: 'helpdesk-read',
      methods: ['GET'],
      pathPattern: '/helpdesk/*',
      service: 'helpdesk',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: helpdeskInternalTransforms,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'helpdesk-write',
      // PUT: salvar edição do rascunho de resposta (PUT /tickets/:id/draft).
      methods: ['POST', 'PUT', 'PATCH', 'DELETE'],
      pathPattern: '/helpdesk/*',
      service: 'helpdesk',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: helpdeskInternalTransforms,
      // Corpos de e-mail/artigos de conhecimento em markdown — 512KB.
      maxBodyBytes: 512 * 1024,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Configuração da assinatura das respostas enviadas pela equipe é admin+ e
    // auditado — a rota explícita vence o wildcard `helpdesk-write`.
    {
      id: 'helpdesk-settings-write',
      methods: ['PATCH'],
      pathPattern: '/helpdesk/settings',
      service: 'helpdesk',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: helpdeskInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    ...['publish', 'unpublish', 'archive'].map<GatewayConfigInput['routes'][number]>((action) => ({
      id: `helpdesk-kb-${action}`,
      methods: ['POST'],
      pathPattern: `/helpdesk/kb/:id/${action}`,
      service: 'helpdesk',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: helpdeskInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: {},
    })),
    ...['/helpdesk/settings/automation', '/helpdesk/settings/automation/*'].map<
      GatewayConfigInput['routes'][number]
    >((pathPattern, index) => ({
      id: `helpdesk-automation-policy-${index}`,
      methods: ['PATCH', 'POST'],
      pathPattern,
      service: 'helpdesk',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: helpdeskInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60000, by: 'principal' },
      audit: {},
    })),
    ...['/helpdesk/settings/automation', '/helpdesk/settings/automation/*'].map<
      GatewayConfigInput['routes'][number]
    >((pathPattern, index) => ({
      id: `helpdesk-automation-policy-read-${index}`,
      methods: ['GET'],
      pathPattern,
      service: 'helpdesk',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: helpdeskInternalTransforms,
      rateLimit: { max: 60, windowMs: 60000, by: 'principal' },
    })),
    {
      id: 'helpdesk-test-answer',
      methods: ['POST'],
      pathPattern: '/helpdesk/kb/test-answer',
      service: 'helpdesk',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: helpdeskInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 10, windowMs: 60000, by: 'principal' },
    },
    // Conectar/desconectar a caixa do Gmail é admin+ e auditado.
    {
      id: 'helpdesk-connection-write',
      methods: ['POST', 'PATCH', 'DELETE'],
      pathPattern: '/helpdesk/connection',
      service: 'helpdesk',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: helpdeskInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    // Início do fluxo OAuth (gera a URL de autorização) — admin+ e auditado.
    {
      id: 'helpdesk-oauth-start',
      methods: ['POST'],
      pathPattern: '/helpdesk/oauth/:provider/start',
      service: 'helpdesk',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: helpdeskInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    // Callback do OAuth (redirect do Google): PÚBLICA (o browser chega sem
    // Bearer); o serviço valida o `state` single-use. Mais específica que o
    // wildcard `helpdesk-read` → vence por especificidade.
    {
      id: 'helpdesk-oauth-callback',
      methods: ['GET'],
      pathPattern: '/helpdesk/oauth/:provider/callback',
      service: 'helpdesk',
      auth: 'public',
      transforms: helpdeskInternalTransforms,
      rateLimit: { max: 20, windowMs: 60_000, by: 'ip' },
    },

    // ── Indicações e bolsas (@sistemazero/referrals) ─────────────────────────
    // Admin (painel): LEITURA staff+ / ESCRITA admin+, wildcards no molde do
    // hub-admin. COM `referralsInternalTransforms` (o serviço exige o
    // x-internal-token — X-Auth-User-* só são confiáveis vindos do gateway).
    // ⚠️ Literal ANTES do wildcard: a listagem de BÔNUS carrega a CHAVE PIX do
    // embaixador (instrumento financeiro pessoal) e o e-mail da família
    // bolsista na mesma linha. Leitura disso é admin+, não staff+ — quem paga
    // é a dona. (O matcher dá precedência ao literal sobre o `*`.)
    {
      id: 'referrals-admin-conversions-read',
      methods: ['GET'],
      pathPattern: '/referrals/admin/conversions',
      service: 'referrals',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: referralsInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Origem das vendas (25/11/2026): as leituras trazem o e-mail de cada pessoa e o
    // faturamento por origem. Mesma régua da listagem de bônus: admin+, rotas literais
    // (vencem o wildcard staff+ por especificidade).
    {
      id: 'referrals-admin-origins-read',
      methods: ['GET'],
      pathPattern: '/referrals/admin/origins',
      service: 'referrals',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: referralsInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'referrals-admin-course-benefits-read',
      methods: ['GET'],
      pathPattern: '/referrals/admin/course-benefits',
      service: 'referrals',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: referralsInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'referrals-admin-course-benefits-results-read',
      methods: ['GET'],
      pathPattern: '/referrals/admin/course-benefits/:id/results',
      service: 'referrals',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: referralsInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'referrals-admin-acquisitions-read',
      methods: ['GET'],
      pathPattern: '/referrals/admin/acquisitions',
      service: 'referrals',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: referralsInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'referrals-admin-campaign-results-read',
      methods: ['GET'],
      pathPattern: '/referrals/admin/campaigns/:id/results',
      service: 'referrals',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: referralsInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'referrals-admin-ambassador-results-read',
      methods: ['GET'],
      pathPattern: '/referrals/admin/ambassadors/:id/results',
      service: 'referrals',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: referralsInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    // Listas de ofertas dos embaixadores: PUT (troca a lista inteira) não cai no
    // wildcard de escrita (só POST/PATCH).
    {
      id: 'referrals-admin-ambassador-offers-write',
      methods: ['PUT'],
      pathPattern: '/referrals/admin/ambassador-offers',
      service: 'referrals',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: referralsInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    {
      id: 'referrals-admin-read',
      methods: ['GET'],
      pathPattern: '/referrals/admin/*',
      service: 'referrals',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
      transforms: referralsInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'referrals-admin-write',
      methods: ['POST', 'PATCH'],
      pathPattern: '/referrals/admin/*',
      service: 'referrals',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
      transforms: referralsInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      audit: {},
    },
    // Internas consumidas pelo FUNIL (landings /bolsa e /embaixador): HMAC de
    // borda (o consumer `funnel` já existe; rotas hmac não têm allowlist por
    // consumer). Sem resign — o referrals confere só o x-internal-token injetado.
    {
      id: 'referrals-internal-code',
      methods: ['GET'],
      pathPattern: '/referrals/internal/codes/:code',
      service: 'referrals',
      // ⚠️ O balde `by: 'principal'` destas 4 rotas é AGREGADO: o consumer é
      // sempre `funnel` (1 principal = todo o tráfego das landings). A proteção
      // por VISITANTE é o rate limit por IP do middleware do funil; aqui o teto
      // é o disjuntor do agregado — dimensionado p/ um pico de campanha, não p/
      // um usuário (300/min derrubava a landing inteira com ~5 acessos/s).
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['funnel'],
      },
      transforms: referralsInternalTransforms,
      rateLimit: { max: 3000, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'referrals-internal-ambassador',
      methods: ['GET'],
      pathPattern: '/referrals/internal/ambassadors/by-token/:token',
      service: 'referrals',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['funnel'],
      },
      transforms: referralsInternalTransforms,
      rateLimit: { max: 600, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'referrals-internal-invite',
      methods: ['POST'],
      pathPattern: '/referrals/internal/ambassadors/by-token/:token/invites',
      service: 'referrals',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['funnel'],
      },
      transforms: referralsInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'referrals-internal-redeem',
      methods: ['POST'],
      pathPattern: '/referrals/internal/redemptions',
      service: 'referrals',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['funnel'],
      },
      transforms: referralsInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      // O resgate encadeia 3 S2S (conta → grant → e-mail) — o default de 10s
      // cortava o fluxo no meio em upstream frio (o funil espera até 45s).
      timeoutMs: 45_000,
      rateLimit: { max: 300, windowMs: 60_000, by: 'principal' },
    },
    // Links de indicação `/i/<código>[/<oferta>][/pagamento]` e endereço antigo de campanha
    // (25/11/2026): leituras do funil, no balde agregado das landings (ver codes/:code).
    {
      id: 'referrals-internal-link',
      methods: ['GET'],
      pathPattern: '/referrals/internal/links/:code',
      service: 'referrals',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['funnel'],
      },
      transforms: referralsInternalTransforms,
      rateLimit: { max: 3000, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'referrals-internal-link-offer',
      methods: ['GET'],
      pathPattern: '/referrals/internal/links/:code/:offer',
      service: 'referrals',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['funnel'],
      },
      transforms: referralsInternalTransforms,
      rateLimit: { max: 3000, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'referrals-internal-link-target',
      methods: ['GET'],
      pathPattern: '/referrals/internal/links/:code/:offer/:target',
      service: 'referrals',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['funnel'],
      },
      transforms: referralsInternalTransforms,
      rateLimit: { max: 3000, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'referrals-internal-redirects',
      methods: ['GET'],
      pathPattern: '/referrals/internal/redirects',
      service: 'referrals',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['funnel'],
      },
      transforms: referralsInternalTransforms,
      rateLimit: { max: 3000, windowMs: 60_000, by: 'principal' },
    },
    {
      // Chave Pix do bônus, cadastrada pelo PRÓPRIO embaixador na página
      // capability (a autorização é o token da URL; o funil repassa).
      id: 'referrals-internal-pix',
      methods: ['PATCH'],
      pathPattern: '/referrals/internal/ambassadors/by-token/:token/pix',
      service: 'referrals',
      auth: {
        required: true,
        mode: 'any',
        strategies: ['hmac'],
        allowedConsumers: ['funnel'],
      },
      transforms: referralsInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    // ── Embaixador "me" (auto-cadastro do pai/responsável na área dos pais) ──
    // JWT de conta ATIVA sem roles (molde payments-my): o gateway injeta os
    // x-auth-user-* e o referrals resolve o embaixador pela CONTA.
    {
      id: 'referrals-me-family-origin',
      methods: ['GET', 'POST'],
      pathPattern: '/referrals/me/family-origin',
      service: 'referrals',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: referralsInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'referrals-me-ambassador-get',
      methods: ['GET'],
      pathPattern: '/referrals/me/ambassador',
      service: 'referrals',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: referralsInternalTransforms,
      rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
    },
    {
      id: 'referrals-me-ambassador-post',
      methods: ['POST'],
      pathPattern: '/referrals/me/ambassador',
      service: 'referrals',
      auth: { required: true, mode: 'any', strategies: ['jwt'] },
      authorize: { statuses: ['active'] },
      transforms: referralsInternalTransforms,
      maxBodyBytes: SMALL_JSON_BODY_BYTES,
      rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
    },

    // ── Exemplo: rota de negócio protegida por JWT + RBAC ────────────────────
    // O gateway VERIFICA o token do auth (configure JWT_HS256_SECRET — mesmo segredo
    // do auth — ou JWT_JWKS_URL=<auth>/auth/.well-known/jwks.json + JWT_ISSUER/AUDIENCE),
    // resolve o usuário das claims, aplica o RBAC e injeta X-Auth-* ao upstream.
    // {
    //   id: 'admin-area',
    //   methods: ['GET', 'POST'],
    //   pathPattern: '/admin/*',
    //   service: '<algum-serviço>',
    //   auth: { required: true, mode: 'any', strategies: ['jwt'] },
    //   authorize: { roles: ['admin', 'staff'], statuses: ['active'] },
    // },
  ],
}

// Adult Pensa uses the same explicit commands and limits, with separate audience endpoints.
config.routes.push(
  ...config.routes
    .filter(
      (route) =>
        route.pathPattern.startsWith('/members/pensa/') ||
        route.pathPattern.startsWith('/members/internal/pensa/'),
    )
    .map((route) => ({
      ...route,
      id: `${route.id}-adult`,
      pathPattern: route.pathPattern
        .replace('/members/pensa/', '/members/adult/pensa/')
        .replace('/members/internal/pensa/', '/members/internal/adult/pensa/'),
    })),
)

// Tutorial contracts remain separate at the service boundary, including Admin authorization.
config.routes.push(
  ...config.routes
    .filter(
      (route) =>
        route.pathPattern.startsWith('/members/help/') ||
        route.pathPattern.startsWith('/members/admin/help/'),
    )
    .map((route) => ({
      ...route,
      id: `${route.id}-adult`,
      pathPattern: route.pathPattern
        .replace('/members/help/', '/members/adult/help/')
        .replace('/members/admin/help/', '/members/admin/adult/help/'),
    })),
)
if (ARQUIPELAGO_URL) {
  const arquipelago = arquipelagoGateway({
    url: ARQUIPELAGO_URL,
    transforms: arquipelagoInternalTransforms,
    resilience: sharedResilience,
  })
  config.services.arquipelago = arquipelago.service
  config.routes.push(...arquipelago.routes)
}
// Instituições (@sistemazero/institutions), só no staging por enquanto. SEM default de propósito:
// sem INSTITUTIONS_URL o serviço e as rotas não existem e a config segue idêntica (a produção não
// tem a variável). O token interno DEVE bater com o INTERNAL_API_TOKEN do serviço. Lote 11: o
// consumidor HMAC `institutions` (INSTITUTIONS_HMAC_SECRET, o MESMO do serviço; opcional, fora do
// PROD_REQUIRED_SECRETS) e as rotas internas de vínculo do auth, com o token interno do auth.
// Lote 16: a rota interna do members que contava as famílias pagantes pelo código saiu no E1
// (04/12/2026), com o plano de cortesia.
// Lote 17: a sincronização do mural (`PUT /hub/internal/institution-walls/:id`) e a moderação
// da instituição (`/hub/institution/:id/...`) também moram no módulo, com o token interno do hub.
// Lote 18: as leituras internas do members para a tarefa (os conjuntos usáveis e as evidências
// de vários perfis) moram no módulo, com o token interno do members.
const institutions = institutionsGatewayFromEnv(process.env, sharedResilience, console.warn, {
  authTransforms: authInternalTransforms,
  membersTransforms: membersInternalTransforms,
  hubTransforms: hubInternalTransforms,
})
if (institutions) {
  config.services.institutions = institutions.service
  config.routes.push(...institutions.routes)
  if (institutions.consumer) config.consumers?.push(institutions.consumer)
}

// Serviço de IA (@sistemazero/ai): o único que chama OpenAI, Anthropic e OpenRouter. SEM default:
// sem AI_URL o serviço e as rotas não existem e a config segue idêntica (rollout à parte). O token
// interno DEVE bater com o INTERNAL_API_TOKEN do serviço. Consumidores: helpdesk, marketing e
// member-shell (HMAC); a página IA do Admin lê com JWT da equipe e grava só com admin.
const ai = aiGatewayFromEnv(process.env, sharedResilience, console.warn)
if (ai) {
  config.services.ai = ai.service
  config.routes.push(...ai.routes)
}

// Multiplayer (@sistemazero/multiplayer), lote 6.3 (MP-20). SEM default: sem MULTIPLAYER_URL o
// serviço, as rotas e o socket não existem (o portão RAILWAY_MULTIPLAYER_SERVICE_ID fecha o
// serviço; a produção não tem a variável). Durante a construção, só a equipe alcança. O token
// interno DEVE bater com o INTERNAL_API_TOKEN do serviço; MULTIPLAYER_SOCKET_ORIGINS são as
// origens https exatas que podem abrir o socket.
const multiplayer = multiplayerGatewayFromEnv(process.env, sharedResilience, console.warn)
if (multiplayer) {
  config.services.multiplayer = multiplayer.service
  config.routes.push(...multiplayer.routes, ...multiplayer.supervision)
  config.sockets = [...(config.sockets ?? []), multiplayer.socket]
}

// O Helpdesk compartilha suporte e casos de privacidade/segurança nas mesmas rotas.
// Protege a rota inteira, sem inspecionar um purpose escolhido pelo navegador.
for (const route of config.routes) {
  if (route.service === 'helpdesk') route.telemetry = 'protected'
}

export default config
