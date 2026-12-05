import { TEAM_ADMIN_ROLES, TEAM_ROLES } from '@sistemazero/core/identity'
import type { GatewayConfigInput } from './gateway-config.schema'

type Route = NonNullable<GatewayConfigInput['routes']>[number]
type Service = GatewayConfigInput['services'][string]

const MIN_TOKEN_LENGTH = 16

/** Quem pode pedir IA pelo HMAC de consumidor (o serviço confere de novo o `x-consumer-id`). */
export const AI_GATEWAY_CONSUMERS = ['helpdesk', 'marketing', 'member-shell'] as const

/**
 * Áudio da voz em base64 + JSON. O BFF aceita até 2 MiB de áudio (≈ 2,8 MB em base64); 4 MiB
 * dá folga e fica ABAIXO do teto global da borda (`MAX_REQUEST_BODY_BYTES`, 9 MiB), senão o
 * boot do gateway recusa a config inteira.
 */
const TRANSCRIBE_BODY_BYTES = 4 * 1024 * 1024
const COMPLETE_BODY_BYTES = 1024 * 1024
/** O Pensa espera até 110 s pelo corpo; o pedido inteiro pode chegar a 180 s (com a fila). */
const COMPLETE_TIMEOUT_MS = 190_000

function isLoopbackHost(url: URL): boolean {
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '')
  return (
    host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.localhost')
  )
}

/**
 * Serviço de IA (@sistemazero/ai): o ÚNICO que chama OpenAI, Anthropic e OpenRouter. Só entra na
 * config quando `AI_URL` existe (o serviço é um rollout à parte), então a borda de quem ainda não
 * tem o serviço segue idêntica. Rotas internas: só os consumidores HMAC da lista. Admin: leitura
 * da equipe, escrita só admin (com auditoria). Sem nova tentativa no gateway: repetir um pedido de
 * IA cobraria duas vezes.
 */
export function aiGatewayFromEnv(
  env: Record<string, string | undefined>,
  resilience: Omit<Service, 'name' | 'upstreamGroups'>,
  warn: (message: string) => void,
): { service: Service; routes: Route[] } | null {
  const rawUrl = env.AI_URL?.trim() ?? ''
  if (!rawUrl) return null
  let url: URL
  try {
    url = new URL(rawUrl)
  } catch {
    warn('[gateway] AI_URL inválida: as rotas /ai/* ficam desligadas')
    return null
  }
  if (env.NODE_ENV === 'production' && isLoopbackHost(url)) {
    warn('[gateway] AI_URL aponta para o próprio host em produção: as rotas /ai/* ficam desligadas')
    return null
  }
  const token = env.AI_INTERNAL_TOKEN?.trim() ?? ''
  if (token.length < MIN_TOKEN_LENGTH) {
    warn('[gateway] AI_INTERNAL_TOKEN ausente ou curto: as rotas /ai/* ficam desligadas')
    return null
  }
  const transforms: Route['transforms'] = [
    { type: 'header-inject', options: { headers: { 'x-internal-token': token } } },
  ]
  const internal = {
    service: 'ai',
    auth: {
      required: true,
      mode: 'any',
      strategies: ['hmac'],
      allowedConsumers: [...AI_GATEWAY_CONSUMERS],
    },
    transforms,
    telemetry: 'protected',
  } satisfies Partial<Route>
  const staffRead = {
    service: 'ai',
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { roles: [...TEAM_ROLES], statuses: ['active'] },
    transforms,
    rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
  } satisfies Partial<Route>

  return {
    service: {
      name: 'ai',
      upstreamGroups: {
        default: [{ url: url.toString().replace(/\/$/, ''), healthCheckPath: '/health' }],
      },
      ...resilience,
      timeoutMs: COMPLETE_TIMEOUT_MS,
      retry: { maxRetries: 0, baseDelayMs: 50, maxDelayMs: 1_000 },
    },
    routes: [
      {
        ...internal,
        id: 'ai-internal-complete',
        methods: ['POST'],
        pathPattern: '/ai/internal/complete',
        maxBodyBytes: COMPLETE_BODY_BYTES,
        timeoutMs: COMPLETE_TIMEOUT_MS,
        // Por consumidor: o member-shell é UM principal para todas as crianças (Zappy, Pensa,
        // montador e descrição juntos). Antes não havia teto na borda; este só barra abuso.
        rateLimit: { max: 6_000, windowMs: 60_000, by: 'principal' },
      },
      {
        ...internal,
        id: 'ai-internal-transcribe',
        methods: ['POST'],
        pathPattern: '/ai/internal/transcribe',
        maxBodyBytes: TRANSCRIBE_BODY_BYTES,
        timeoutMs: 70_000,
        rateLimit: { max: 2_000, windowMs: 60_000, by: 'principal' },
      },
      {
        ...internal,
        id: 'ai-internal-generation-lookup',
        methods: ['POST'],
        pathPattern: '/ai/internal/generations/lookup',
        maxBodyBytes: 4 * 1024,
        rateLimit: { max: 1_200, windowMs: 60_000, by: 'principal' },
      },
      {
        ...internal,
        id: 'ai-internal-status',
        methods: ['GET'],
        pathPattern: '/ai/internal/status',
        rateLimit: { max: 120, windowMs: 60_000, by: 'principal' },
      },
      {
        ...staffRead,
        id: 'ai-admin-read',
        methods: ['GET'],
        pathPattern: '/ai/admin/:view',
      },
      {
        ...staffRead,
        id: 'ai-admin-settings-write',
        methods: ['PUT'],
        pathPattern: '/ai/admin/settings',
        authorize: { roles: [...TEAM_ADMIN_ROLES], statuses: ['active'] },
        maxBodyBytes: 256 * 1024,
        audit: { action: 'ai.settings.update' },
        rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      },
    ],
  }
}
