import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]
type Consumer = NonNullable<GatewayConfigInput['consumers']>[number]

const MIN_TOKEN_LENGTH = 16

/** localhost, 127.0.0.1 ou ::1: em produção apontaria o proxy para o próprio gateway. */
function isLoopbackHost(url: URL): boolean {
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '')
  return (
    host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.localhost')
  )
}
type Service = GatewayConfigInput['services'][string]

/**
 * O que o consumidor HMAC `institutions` alcança, e nada mais (`allowedRouteIds`): as três rotas
 * internas de vínculo do auth e o envio de e-mail do Messaging. Sem a lista, uma assinatura válida
 * dele alcançaria qualquer rota HMAC sem `allowedConsumers` (ensure-buyer, password-tokens…).
 */
export const INSTITUTIONS_CONSUMER_ROUTE_IDS = [
  'auth-internal-institution-links-save',
  'auth-internal-institution-links-end',
  'auth-internal-institution-links-check',
  'messaging-send',
] as const

/**
 * Instituições (@sistemazero/institutions): escolas, clínicas e projetos parceiros. Só entra na
 * config quando `INSTITUTIONS_URL` existe: o serviço nasce só no staging, então o gateway de
 * produção (sem a variável) segue idêntico ao de hoje. Quem é a pessoa vem do JWT (x-auth-*
 * injetados); o serviço exige o token interno (`x-internal-token`).
 *
 * - Equipe do Sistema Zero (`/institutions/admin/...`): o escopo do Kids nega o segmento `admin`.
 * - Quem foi convidado (lote 11): a consulta pública do convite (POST com o token no corpo, sem
 *   auth, limite baixo por IP: o log de acesso grava o caminho, então o token nunca vai na URL) e
 *   o aceite (JWT de conta ativa, qualquer papel, com trilha de auditoria). O Kids também não alcança: o `kidsMayAccess`
 *   não libera `/institutions/*` nem ao responsável nem ao aluno, e o serviço recusa a sessão de
 *   perfil, a do Kids e a de suporte pelos cabeçalhos de identidade.
 * - As rotas internas de vínculo do auth (`/auth/internal/institution-links*`), por HMAC só do
 *   consumidor `institutions`, com o token interno do auth (`authTransforms`).
 */
export function institutionsGateway(opts: {
  url: string
  transforms: Route['transforms']
  resilience: Omit<Service, 'name' | 'upstreamGroups'>
  /** O mesmo transform das outras rotas internas do auth (`authInternalTransforms`). */
  authTransforms?: Route['transforms']
}): { service: Service; routes: Route[] } {
  const leituraDaEquipe = {
    service: 'institutions',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
    transforms: opts.transforms,
    rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
  } satisfies Partial<Route>
  // A equipe registra que entrou no espaço de uma instituição (com o motivo): toda a equipe,
  // com trilha de auditoria.
  const registroDaEquipe = {
    ...leituraDaEquipe,
    // Cadastro, código ou motivo de entrada: JSON pequeno.
    maxBodyBytes: 16 * 1024,
    audit: {},
    rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
  } satisfies Partial<Route>
  const escritaDaEquipe = {
    ...registroDaEquipe,
    authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
  } satisfies Partial<Route>
  // Rotas internas de vínculo no auth: só o consumidor `institutions`, corpo pequeno.
  const vinculoNoAuth = {
    service: 'auth',
    auth: {
      required: true,
      mode: 'any',
      strategies: ['hmac'],
      allowedConsumers: ['institutions'],
    },
    transforms: opts.authTransforms ?? [],
    maxBodyBytes: 4 * 1024,
    rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
  } satisfies Partial<Route>
  const base = '/institutions/admin/institutions'
  const convites = '/institutions/invitations'
  const vinculos = '/auth/internal/institution-links'
  return {
    service: {
      name: 'institutions',
      upstreamGroups: { default: [{ url: opts.url, healthCheckPath: '/readyz' }] },
      ...opts.resilience,
    },
    routes: [
      { ...leituraDaEquipe, id: 'institutions-admin-list', methods: ['GET'], pathPattern: base },
      {
        ...leituraDaEquipe,
        id: 'institutions-admin-get',
        methods: ['GET'],
        pathPattern: `${base}/:id`,
      },
      { ...escritaDaEquipe, id: 'institutions-admin-create', methods: ['POST'], pathPattern: base },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-update',
        methods: ['PATCH'],
        pathPattern: `${base}/:id`,
      },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-codes-create',
        methods: ['POST'],
        pathPattern: `${base}/:id/codes`,
      },
      {
        ...registroDaEquipe,
        id: 'institutions-admin-entries-create',
        methods: ['POST'],
        pathPattern: `${base}/:id/entries`,
      },
      // ── Pessoas (lote 11): a lista é da equipe; convidar, reenviar e cancelar, do admin ──
      {
        ...leituraDaEquipe,
        id: 'institutions-admin-people-list',
        methods: ['GET'],
        pathPattern: `${base}/:id/people`,
      },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-invitations-create',
        methods: ['POST'],
        pathPattern: `${base}/:id/invitations`,
      },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-invitations-resend',
        methods: ['POST'],
        pathPattern: `${base}/:id/invitations/:invitationId/resend`,
      },
      {
        ...escritaDaEquipe,
        id: 'institutions-admin-invitations-revoke',
        methods: ['POST'],
        pathPattern: `${base}/:id/invitations/:invitationId/revoke`,
      },
      // ── Quem foi convidado (lote 11) ─────────────────────────────────────────────────────
      // A página pública do convite: o token é o segredo e vai no CORPO (o log de acesso grava o
      // caminho). Limite por IP baixo: quem abre o link lê poucas vezes, e adivinhar um token de 32
      // bytes não tem chance.
      {
        id: 'institutions-invitation-lookup',
        methods: ['POST'],
        pathPattern: `${convites}/lookup`,
        service: 'institutions',
        auth: 'public',
        transforms: opts.transforms,
        maxBodyBytes: 4 * 1024,
        rateLimit: { max: 20, windowMs: 60_000, by: 'ip' },
      },
      // O aceite: qualquer conta ativa (o serviço confere o e-mail do convite e recusa as sessões
      // de perfil, Kids e suporte), poucas tentativas por pessoa e trilha de auditoria (dá
      // acesso ao espaço de uma instituição).
      {
        id: 'institutions-invitation-accept',
        methods: ['POST'],
        pathPattern: `${convites}/accept`,
        service: 'institutions',
        auth: { required: true, mode: 'any', strategies: ['jwt'] },
        authorize: { statuses: ['active'] },
        transforms: opts.transforms,
        maxBodyBytes: 4 * 1024,
        audit: {},
        rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      },
      // ── Vínculos no auth (lote 10 no auth, borda no lote 11) ─────────────────────────────
      {
        ...vinculoNoAuth,
        id: 'auth-internal-institution-links-save',
        methods: ['POST'],
        pathPattern: vinculos,
      },
      {
        ...vinculoNoAuth,
        id: 'auth-internal-institution-links-end',
        methods: ['POST'],
        pathPattern: `${vinculos}/:id/end`,
      },
      {
        ...vinculoNoAuth,
        id: 'auth-internal-institution-links-check',
        methods: ['GET'],
        pathPattern: `${vinculos}/check`,
      },
    ],
  }
}

/** O consumidor HMAC `institutions`, ou `undefined` (sem o segredo, ou segredo curto). */
function institutionsConsumer(
  env: Record<string, string | undefined>,
  warn: (message: string) => void,
): Consumer | undefined {
  const secret = env.INSTITUTIONS_HMAC_SECRET?.trim() ?? ''
  if (!secret) {
    if (env.NODE_ENV === 'production') {
      warn(
        '[gateway] INSTITUTIONS_HMAC_SECRET ausente: o aceite do convite, o retirar e o e-mail do convite ficam sem a borda',
      )
    }
    return undefined
  }
  if (secret.length < MIN_TOKEN_LENGTH) {
    warn(
      '[gateway] INSTITUTIONS_HMAC_SECRET curto demais: o consumidor institutions fica desligado',
    )
    return undefined
  }
  return {
    id: 'institutions',
    hmacSecret: secret,
    allowedCidrs: (env.INSTITUTIONS_ALLOWED_CIDRS ?? '0.0.0.0/0,::/0')
      .split(',')
      .map((cidr) => cidr.trim())
      .filter(Boolean),
    allowedRouteIds: [...INSTITUTIONS_CONSUMER_ROUTE_IDS],
  }
}

/**
 * Lê `INSTITUTIONS_URL`, `INSTITUTIONS_INTERNAL_TOKEN` e `INSTITUTIONS_HMAC_SECRET` e monta o
 * serviço, as rotas e o consumidor, ou devolve `undefined` (o gateway fica como hoje). Uma variável
 * do serviço novo nunca derruba a borda: URL ausente ou inválida, loopback em produção, token com
 * menos de 16 caracteres, ou produção sem o token interno desligam só estas rotas, com aviso no
 * boot (o serviço recusaria tudo sem o token). Segredo HMAC ausente ou curto desliga só o
 * consumidor (as rotas continuam). O token tem o MESMO valor do `INTERNAL_API_TOKEN` do serviço, e
 * o segredo o MESMO `INSTITUTIONS_HMAC_SECRET` do serviço; os dois lados aparam.
 */
export function institutionsGatewayFromEnv(
  env: Record<string, string | undefined>,
  resilience: Omit<Service, 'name' | 'upstreamGroups'>,
  warn: (message: string) => void = console.warn,
  extra: { authTransforms?: Route['transforms'] } = {},
): { service: Service; routes: Route[]; consumer?: Consumer } | undefined {
  const url = env.INSTITUTIONS_URL?.trim() ?? ''
  if (!url) return undefined
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    warn('[gateway] INSTITUTIONS_URL inválida: as rotas /institutions/* ficam desligadas')
    return undefined
  }
  const production = env.NODE_ENV === 'production'
  if (production && isLoopbackHost(parsed)) {
    warn(
      '[gateway] INSTITUTIONS_URL aponta para localhost: as rotas /institutions/* ficam desligadas',
    )
    return undefined
  }
  const token = env.INSTITUTIONS_INTERNAL_TOKEN?.trim() ?? ''
  if (token && token.length < MIN_TOKEN_LENGTH) {
    warn(
      '[gateway] INSTITUTIONS_INTERNAL_TOKEN curto demais: as rotas /institutions/* ficam desligadas',
    )
    return undefined
  }
  if (!token && production) {
    warn('[gateway] INSTITUTIONS_INTERNAL_TOKEN ausente: as rotas /institutions/* ficam desligadas')
    return undefined
  }
  const montado = institutionsGateway({
    url,
    transforms: token
      ? [{ type: 'header-inject', options: { headers: { 'x-internal-token': token } } }]
      : [],
    resilience,
    authTransforms: extra.authTransforms,
  })
  const consumer = institutionsConsumer(env, warn)
  return consumer ? { ...montado, consumer } : montado
}
