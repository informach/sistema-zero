import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]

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
 * Instituições (@sistemazero/institutions): escolas, clínicas e projetos parceiros. Só entra na
 * config quando `INSTITUTIONS_URL` existe: o serviço nasce só no staging, então o gateway de
 * produção (sem a variável) segue idêntico ao de hoje. Quem é a pessoa vem do JWT (x-auth-*
 * injetados); o serviço exige o token interno (`x-internal-token`). Por ora só a equipe alcança:
 * todos os caminhos têm o segmento `admin`, que o escopo do Kids (`kidsMayAccess`) nega.
 */
export function institutionsGateway(opts: {
  url: string
  transforms: Route['transforms']
  resilience: Omit<Service, 'name' | 'upstreamGroups'>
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
  const base = '/institutions/admin/institutions'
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
    ],
  }
}

/**
 * Lê `INSTITUTIONS_URL` e `INSTITUTIONS_INTERNAL_TOKEN` e monta o serviço, ou devolve `undefined`
 * (o gateway fica como hoje). Uma variável do serviço novo nunca derruba a borda: URL ausente ou
 * inválida, loopback em produção, token com menos de 16 caracteres, ou produção sem o token
 * interno desligam só estas rotas, com aviso no boot (o serviço recusaria tudo sem o token). O
 * token tem o MESMO valor do `INTERNAL_API_TOKEN` do serviço, e os dois lados o aparam.
 */
export function institutionsGatewayFromEnv(
  env: Record<string, string | undefined>,
  resilience: Omit<Service, 'name' | 'upstreamGroups'>,
  warn: (message: string) => void = console.warn,
): { service: Service; routes: Route[] } | undefined {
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
  return institutionsGateway({
    url,
    transforms: token
      ? [{ type: 'header-inject', options: { headers: { 'x-internal-token': token } } }]
      : [],
    resilience,
  })
}
