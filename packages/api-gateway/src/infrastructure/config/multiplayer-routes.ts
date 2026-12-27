import { isValidKeyRing } from '@sistemazero/core/multiplayer/key-ring'
import type { GatewayConfigInput } from './gateway-config.schema'
import { multiplayerSupervisionRoutes } from './multiplayer-supervision-routes'

type Route = NonNullable<GatewayConfigInput['routes']>[number]
type Service = GatewayConfigInput['services'][string]
type Socket = NonNullable<GatewayConfigInput['sockets']>[number]

const MIN_TOKEN_LENGTH = 16
/** O serviço lê no máximo 4 KiB de corpo (`packages/multiplayer/src/interfaces/http/api.ts`). */
const BODY_BYTES = 4 * 1024
/**
 * A criação leva a cópia assinada do projeto salvo (recibo, chaves e até 128 endereços de partes),
 * montada pelo BFF; nunca regras. O serviço lê até o mesmo teto.
 */
const CREATE_BODY_BYTES = 256 * 1024

/** O caminho público do socket: `<prefixo>/:nodeBinding/:roomId?ticket=…`. */
export const MULTIPLAYER_SOCKET_PATH_PREFIX = '/multiplayer/v1/socket'

/*
 * A trava da construção (só a equipe, de 07/12/2026) saiu em 22/12/2026 (Etapa 5.5, depois da
 * outra família e dos convidados): quem pode abrir sala ou jogar é só a `HostingPolicy` do serviço
 * (`MP_HOSTING_POLICY=members`: a regra do editor, as chaves dos pais e o convite). A borda só
 * exige conta ativa. A produção continua sem `MULTIPLAYER_URL` (sem rotas do Multiplayer).
 */

function isLoopbackHost(url: URL): boolean {
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '')
  return (
    host === 'localhost' || host === '127.0.0.1' || host === '::1' || host.endsWith('.localhost')
  )
}

/** Lista de origens exatas `https://host[:porta]` (http só em loopback). Inválida → `null`. */
function parseOrigins(raw: string | undefined): string[] | null {
  const origins = (raw ?? '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean)
  if (!origins.length) return null
  for (const origin of origins) {
    let url: URL
    try {
      url = new URL(origin)
    } catch {
      return null
    }
    const secure = url.protocol === 'https:' || (url.protocol === 'http:' && isLoopbackHost(url))
    if (!secure || url.origin !== origin) return null
  }
  return origins
}

/**
 * Serviço de salas (@sistemazero/multiplayer), lote 6.3 (MP-20). Só entra na config com
 * `MULTIPLAYER_URL` (portão `RAILWAY_MULTIPLAYER_SERVICE_ID`: vazio = fora da onda). Rotas HTTP
 * com JWT da equipe, token interno e sem nova tentativa (criar sala e pedir lugar não se repetem
 * por conta da borda). O socket é upgrade real com bilhete curto, origem permitida e prova interna.
 */
export function multiplayerGatewayFromEnv(
  env: Record<string, string | undefined>,
  resilience: Omit<Service, 'name' | 'upstreamGroups'>,
  warn: (message: string) => void,
): { service: Service; routes: Route[]; supervision: Route[]; socket: Socket } | null {
  const rawUrl = env.MULTIPLAYER_URL?.trim() ?? ''
  if (!rawUrl) return null
  let url: URL
  try {
    url = new URL(rawUrl)
  } catch {
    warn('[gateway] MULTIPLAYER_URL inválida: o Multiplayer fica desligado na borda')
    return null
  }
  if (env.NODE_ENV === 'production' && isLoopbackHost(url)) {
    warn('[gateway] MULTIPLAYER_URL aponta para o próprio host em produção: Multiplayer desligado')
    return null
  }
  const token = env.MULTIPLAYER_INTERNAL_TOKEN?.trim() ?? ''
  if (token.length < MIN_TOKEN_LENGTH) {
    warn('[gateway] MULTIPLAYER_INTERNAL_TOKEN ausente ou curto: Multiplayer desligado na borda')
    return null
  }
  const origins = parseOrigins(env.MULTIPLAYER_SOCKET_ORIGINS)
  if (!origins) {
    warn(
      '[gateway] MULTIPLAYER_SOCKET_ORIGINS ausente ou inválida (origens https exatas, separadas por vírgula): Multiplayer desligado na borda',
    )
    return null
  }
  // MP-59: o anel do bilhete do socket (o mesmo valor do `MP_SOCKET_TICKET_KEYS` do serviço).
  // Vazio ou `pendente` conta como ausente (só a chave de antes, do token interno).
  const rawTicketKeys = env.MULTIPLAYER_SOCKET_TICKET_KEYS?.trim() ?? ''
  const ticketKeys =
    rawTicketKeys && rawTicketKeys.toLowerCase() !== 'pendente' ? rawTicketKeys : undefined
  if (ticketKeys && !isValidKeyRing(ticketKeys, token)) {
    warn(
      '[gateway] MULTIPLAYER_SOCKET_TICKET_KEYS inválida (kid:base64 de 32 bytes ou mais, ou legado, separados por vírgula): Multiplayer desligado na borda',
    )
    return null
  }
  const room = {
    service: 'multiplayer',
    methods: ['POST'],
    auth: { required: true, mode: 'any', strategies: ['jwt'] },
    authorize: { statuses: ['active'] },
    transforms: [
      { type: 'header-inject', options: { headers: { 'x-internal-token': token } } },
      { type: 'path-rewrite', options: { stripPrefix: '/multiplayer' } },
    ],
    maxBodyBytes: BODY_BYTES,
    retries: 0,
    timeoutMs: 10_000,
  } satisfies Partial<Route>
  return {
    service: {
      name: 'multiplayer',
      upstreamGroups: {
        default: [{ url: url.toString().replace(/\/$/, ''), healthCheckPath: '/healthz' }],
      },
      ...resilience,
      retry: { maxRetries: 0, baseDelayMs: 50, maxDelayMs: 1_000 },
    },
    routes: [
      {
        ...room,
        id: 'multiplayer-room-create',
        pathPattern: '/multiplayer/v1/rooms',
        // Só o BFF cria (a prova HMAC do member-shell), falando pela pessoa (o JWT dela): é ele
        // que obtém do Members a cópia selada de quem pede e assina os endereços.
        auth: {
          required: true,
          mode: 'all',
          strategies: ['jwt', 'hmac'],
          allowedConsumers: ['member-shell'],
        },
        maxBodyBytes: CREATE_BODY_BYTES,
        rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      },
      {
        ...room,
        id: 'multiplayer-room-seat',
        pathPattern: '/multiplayer/v1/rooms/:roomId/seats',
        rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      },
      {
        ...room,
        id: 'multiplayer-room-connect',
        pathPattern: '/multiplayer/v1/rooms/:roomId/connect',
        rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      },
      {
        ...room,
        id: 'multiplayer-room-close',
        pathPattern: '/multiplayer/v1/rooms/:roomId/close',
        rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      },
      {
        // O jogo da sala (o projeto conferido e as regras do servidor), só para quem tem lugar.
        ...room,
        id: 'multiplayer-room-artifact',
        methods: ['GET'],
        pathPattern: '/multiplayer/v1/rooms/:roomId/artifact',
        rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      },
      // Convites fechados e pedidos de entrada (Etapa 5.3a). O código só deixa pedir; quem hospeda
      // aprova. Tentar códigos é limitado por pessoa (e a consulta não diz de quem é a sala).
      {
        ...room,
        id: 'multiplayer-invitation-issue',
        pathPattern: '/multiplayer/v1/rooms/:roomId/invitations',
        rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      },
      {
        ...room,
        id: 'multiplayer-admissions-pending',
        methods: ['GET'],
        pathPattern: '/multiplayer/v1/rooms/:roomId/admissions',
        rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      },
      {
        ...room,
        id: 'multiplayer-room-participants',
        methods: ['GET'],
        pathPattern: '/multiplayer/v1/rooms/:roomId/participants',
        rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      },
      {
        ...room,
        id: 'multiplayer-admission-decide',
        pathPattern: '/multiplayer/v1/rooms/:roomId/admissions/:requestId/:verdict',
        rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      },
      {
        ...room,
        id: 'multiplayer-invitation-resolve',
        pathPattern: '/multiplayer/v1/invitations/resolve',
        rateLimit: { max: 20, windowMs: 60_000, by: 'principal' },
      },
      {
        ...room,
        id: 'multiplayer-invitation-request',
        pathPattern: '/multiplayer/v1/invitations/request',
        rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      },
      {
        // Expulsar (5.3c): só quem hospeda tira e bloqueia uma pessoa nesta sala.
        ...room,
        id: 'multiplayer-participant-kick',
        pathPattern: '/multiplayer/v1/rooms/:roomId/participants/:profileId/kick',
        rateLimit: { max: 20, windowMs: 60_000, by: 'principal' },
      },
      {
        // Denunciar (5.3c): motivo pronto, limitado por pessoa no serviço e aqui.
        ...room,
        id: 'multiplayer-room-report',
        pathPattern: '/multiplayer/v1/rooms/:roomId/reports',
        rateLimit: { max: 5, windowMs: 60_000, by: 'principal' },
      },
      {
        ...room,
        id: 'multiplayer-admission-status',
        methods: ['GET'],
        pathPattern: '/multiplayer/v1/admissions/:requestId',
        rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      },
      {
        // MP-45: quem pediu cancela o próprio pedido que ainda espera (o serviço confere o dono).
        ...room,
        id: 'multiplayer-admission-cancel',
        pathPattern: '/multiplayer/v1/admissions/:requestId/cancel',
        rateLimit: { max: 20, windowMs: 60_000, by: 'principal' },
      },
      // Multiplayer na escola (23/12/2026): o aluno do crachá vê as salas da turma, pede para entrar
      // (sem convite) e, depois, se foi a escola que encerrou a sala ou o tirou. Quem é da turma
      // decide o serviço (pelo serviço das escolas); a escola vem da claim, nunca da URL.
      {
        ...room,
        id: 'multiplayer-school-class-rooms',
        methods: ['GET'],
        pathPattern: '/multiplayer/v1/school/class-rooms',
        rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      },
      {
        ...room,
        id: 'multiplayer-school-room-request',
        pathPattern: '/multiplayer/v1/school/rooms/:roomId/requests',
        rateLimit: { max: 10, windowMs: 60_000, by: 'principal' },
      },
      {
        ...room,
        id: 'multiplayer-school-room-outcome',
        methods: ['GET'],
        pathPattern: '/multiplayer/v1/school/rooms/:roomId/outcome',
        rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      },
      {
        // MP-45: os lugares da sala (número, rótulo, quem abriu, você), só para quem tem lugar.
        ...room,
        id: 'multiplayer-room-roster',
        methods: ['GET'],
        pathPattern: '/multiplayer/v1/rooms/:roomId/roster',
        rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      },
      {
        // MP-63: como a sala acabou (a tela de fim), só para quem teve lugar nela.
        ...room,
        id: 'multiplayer-room-outcome',
        methods: ['GET'],
        pathPattern: '/multiplayer/v1/rooms/:roomId/outcome',
        rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      },
      // O responsável da criança de outra família (Etapa 5.3b): os pedidos que esperam por ele e
      // os vínculos de confiança de uma criança, a decisão de um pedido e o desfazer de um
      // vínculo. Quem confere a guarda é o serviço (pelo Members).
      {
        ...room,
        id: 'multiplayer-guardian-admissions',
        methods: ['GET'],
        pathPattern: '/multiplayer/v1/guardian/children/:profileId/admissions',
        rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      },
      {
        ...room,
        id: 'multiplayer-guardian-trusted-links',
        methods: ['GET'],
        pathPattern: '/multiplayer/v1/guardian/children/:profileId/trusted-links',
        rateLimit: { max: 60, windowMs: 60_000, by: 'principal' },
      },
      {
        ...room,
        id: 'multiplayer-guardian-admission-decide',
        pathPattern: '/multiplayer/v1/guardian/admissions/:requestId/:verdict',
        rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      },
      {
        ...room,
        id: 'multiplayer-guardian-trusted-link-revoke',
        pathPattern: '/multiplayer/v1/guardian/trusted-links/:linkId/revoke',
        rateLimit: { max: 30, windowMs: 60_000, by: 'principal' },
      },
    ],
    // A supervisão (MP-47): fora das rotas de quem joga (`multiplayer-supervision-routes.ts`).
    supervision: multiplayerSupervisionRoutes(token),
    socket: {
      id: 'multiplayer-socket',
      kind: 'multiplayer',
      pathPrefix: MULTIPLAYER_SOCKET_PATH_PREFIX,
      service: 'multiplayer',
      origins,
      internalToken: token,
      ...(ticketKeys ? { ticketKeys } : {}),
    },
  }
}
