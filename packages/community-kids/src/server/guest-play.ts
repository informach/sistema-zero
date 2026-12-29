import { SponsoredGuestSessionSchema } from '@sistemazero/core/family-identity/sponsored-play'
import { RoomReportSchema } from '@sistemazero/core/multiplayer/invitation'
import {
  buildMultiplayerRoomProGame,
  configuredRoomProGame,
  MultiplayerRoomProError,
  type RoomProGameBuilder,
} from '@sistemazero/member-shell/server/multiplayer-room-pro'
import {
  authorizeMultiplayerRoomPython,
  MultiplayerRoomPythonError,
} from '@sistemazero/member-shell/server/multiplayer-room-python'
import { opaqueStudioRuntimeExecutionId } from '@sistemazero/member-shell/server/studio-pro-runtime'
import { z } from 'zod'

/**
 * O convidado gratuito do Multiplayer no app Kids (MP-46, pranchas "Convidado: entrar com o código"
 * e "Convidado: pedir para entrar na sala"). É um caminho PRÓPRIO, separado da sessão do app:
 *
 * - o código de entrada que o responsável gerou no Família vira, pelo Auth, a sessão de convidado,
 *   guardada num cookie só dela (`httpOnly`); o token nunca volta ao navegador;
 * - o BFF chama a borda com esse Bearer só nas rotas da sala que o convidado alcança (as mesmas do
 *   `guestMayAccess` da borda): o convite, o pedido, a entrada na sala, o jogo da sala, os lugares,
 *   como a sala acabou e a denúncia. Abrir, fechar ou mandar na sala, curso, Estúdio e criações nunca;
 * - a sessão de app continua recusando o token `guest` (`claimsToUser`): nenhuma página ou rota do
 *   app vê o convidado como usuário.
 *
 * "Sair" apaga a sessão do convidado neste aparelho.
 */

type GatewayReply = { status: number; body: unknown }
type CallOpts = { method?: 'GET' | 'POST'; body?: unknown }

export interface GuestPlayDeps {
  readToken(): Promise<string | null>
  writeToken(token: string, expiresAt: string): Promise<void>
  clearToken(): Promise<void>
  /** A troca pública do código pela sessão (`POST /auth/guest/session`, sem Bearer). */
  exchange(code: string): Promise<GatewayReply>
  /** A borda com o Bearer DADO (o do convidado), sem a sessão do app. */
  gateway(path: string, opts: CallOpts, bearer: string): Promise<GatewayReply>
  /** O endereço público do socket da borda (`MULTIPLAYER_SOCKET_URL`); vazio, a sala não abre. */
  socketUrl?(): string | undefined
  /**
   * MP-45: o Members, pelo HMAC do BFF, para o ambiente Python do jogo da sala (o contexto
   * `multiplayer-room`). Sem ele, o jogo Python não abre para o convidado.
   */
  members?: Parameters<typeof authorizeMultiplayerRoomPython>[0]['members']
  /** MP-50: o compilador do jogo Pro da sala (por padrão, o studio-runtime da configuração). */
  buildRoomProGame?: RoomProGameBuilder
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const CodeInput = z.strictObject({ code: z.string().regex(/^[A-Za-z0-9_-]{43}$/) })
const GenerationInput = z.strictObject({ generation: z.number().int().min(1).max(4294967295) })
const MAX_BODY_BYTES = 4096

/**
 * As rotas da sala do convidado: `[método, caminho com :id]`. A mesma superfície que a borda deixa o
 * token `guest` alcançar; o resto responde 404 sem chamar ninguém.
 */
export const GUEST_ROOM_PATHS = [
  ['POST', 'convites/consulta'],
  ['POST', 'convites/pedido'],
  ['GET', 'pedidos/:id'],
  ['POST', 'pedidos/:id/cancelar'],
  ['POST', 'salas/:id/entrada'],
  ['GET', 'salas/:id/jogo'],
  ['GET', 'salas/:id/lugares'],
  ['GET', 'salas/:id/como-acabou'],
  ['POST', 'salas/:id/denuncia'],
  ['POST', 'salas/:id/ambiente-python'],
  ['POST', 'salas/:id/jogo-pro'],
] as const

/** O caminho da borda de uma rota do convidado (`null` = fora da lista). */
export function guestRoomUpstream(method: string, parts: readonly string[]): string | null {
  const [a, b, c] = parts
  const id = b && UUID.test(b) ? b.toLowerCase() : null
  if (parts.length === 2 && a === 'convites' && method === 'POST') {
    if (b === 'consulta') return '/multiplayer/v1/invitations/resolve'
    if (b === 'pedido') return '/multiplayer/v1/invitations/request'
    return null
  }
  if (!id) return null
  if (a === 'pedidos') {
    if (parts.length === 2 && method === 'GET') return `/multiplayer/v1/admissions/${id}`
    if (parts.length === 3 && c === 'cancelar' && method === 'POST')
      return `/multiplayer/v1/admissions/${id}/cancel`
    return null
  }
  if (a === 'salas' && parts.length === 3) {
    if (c === 'entrada' && method === 'POST') return `/multiplayer/v1/rooms/${id}/seats`
    if (c === 'jogo' && method === 'GET') return `/multiplayer/v1/rooms/${id}/artifact`
    if (c === 'lugares' && method === 'GET') return `/multiplayer/v1/rooms/${id}/roster`
    // MP-63: como a sala acabou (a tela de fim).
    if (c === 'como-acabou' && method === 'GET') return `/multiplayer/v1/rooms/${id}/outcome`
    if (c === 'denuncia' && method === 'POST') return `/multiplayer/v1/rooms/${id}/reports`
    // O ambiente Python lê o jogo da sala (só quem tem lugar) e pergunta ao Members.
    if (c === 'ambiente-python' && method === 'POST') return `/multiplayer/v1/rooms/${id}/artifact`
    // MP-50: o jogo Pro da sala lê o jogo da sala (só quem tem lugar) e compila a projeção.
    if (c === 'jogo-pro' && method === 'POST') return `/multiplayer/v1/rooms/${id}/artifact`
  }
  return null
}

const json = (body: unknown, status: number) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
const notFound = () => json({ error: { code: 'NOT_FOUND' } }, 404)
const unauthorized = () => json({ error: { code: 'UNAUTHORIZED' } }, 401)
const invalid = () => json({ error: { code: 'INVALID_INPUT' } }, 400)
const passthrough = (reply: GatewayReply) =>
  json(reply.body ?? { error: { code: 'SERVICE_UNAVAILABLE' } }, reply.status)

async function readJson(request: Request): Promise<unknown> {
  if (!/^application\/json(?:;|$)/i.test(request.headers.get('content-type') ?? '')) return null
  if (Number(request.headers.get('content-length') ?? '0') > MAX_BODY_BYTES) return null
  const text = await request.text().catch(() => '')
  if (!text || text.length > MAX_BODY_BYTES) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

type PathContext = { params: Promise<{ path?: string[] }> }

export function createGuestPlayRoutes(deps: GuestPlayDeps) {
  async function bearer(): Promise<string | null> {
    const token = await deps.readToken()
    return token && token.length <= 8192 ? token : null
  }

  async function room(method: 'GET' | 'POST', request: Request, context: PathContext) {
    const parts = (await context.params).path ?? []
    const upstream = guestRoomUpstream(method, parts)
    if (!upstream) return notFound()
    const token = await bearer()
    if (!token) return unauthorized()
    if (method === 'GET') return passthrough(await deps.gateway(upstream, { method }, token))
    const raw = await readJson(request)
    const action = parts.length === 2 ? 'convite' : parts[2]
    if (action === 'convite') {
      const parsed = CodeInput.safeParse(raw)
      if (!parsed.success) return json({ error: { code: 'INVITE_INVALID' } }, 404)
      return passthrough(await deps.gateway(upstream, { method, body: parsed.data }, token))
    }
    if (action === 'denuncia') {
      const parsed = RoomReportSchema.safeParse(raw)
      if (!parsed.success) return invalid()
      return passthrough(await deps.gateway(upstream, { method, body: parsed.data }, token))
    }
    if (action === 'ambiente-python') {
      const parsed = GenerationInput.safeParse(raw)
      if (!parsed.success) return invalid()
      if (!deps.members) return json({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
      try {
        return json(
          await authorizeMultiplayerRoomPython({
            roomId: (parts[1] as string).toLowerCase(),
            generation: parsed.data.generation,
            readArtifact: () => deps.gateway(upstream, { method: 'GET' }, token),
            members: deps.members,
            signal: request.signal,
          }),
          200,
        )
      } catch (error) {
        if (error instanceof MultiplayerRoomPythonError)
          return json({ error: { code: error.code } }, error.status)
        return json({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
      }
    }
    if (action === 'jogo-pro') {
      const parsed = GenerationInput.safeParse(raw)
      if (!parsed.success) return invalid()
      const roomId = (parts[1] as string).toLowerCase()
      const build = deps.buildRoomProGame ?? configuredRoomProGame
      const signal = AbortSignal.any([request.signal, AbortSignal.timeout(55_000)])
      try {
        return json(
          await buildMultiplayerRoomProGame({
            roomId,
            generation: parsed.data.generation,
            readArtifact: () => deps.gateway(upstream, { method: 'GET' }, token),
            build: async (project, templateId) =>
              build({
                project,
                templateId,
                executionId: await opaqueStudioRuntimeExecutionId(
                  'publication',
                  'multiplayer-room-pro',
                  roomId,
                  String(parsed.data.generation),
                ),
                signal,
              }),
            signal,
          }),
          200,
        )
      } catch (error) {
        if (error instanceof MultiplayerRoomProError)
          return json({ error: { code: error.code } }, error.status)
        return json({ error: { code: 'PRO_BUILD_FAILED' } }, 502)
      }
    }
    if (action === 'entrada') {
      const parsed = GenerationInput.safeParse(raw)
      if (!parsed.success) return invalid()
      const socketUrl = deps.socketUrl?.()
      if (!socketUrl) return json({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
      // Lugar e bilhete numa ida só, como a entrada da criança (`shell.routes.multiplayer.admission`).
      const seat = await deps.gateway(upstream, { method, body: parsed.data }, token)
      if (seat.status !== 201) return passthrough(seat)
      const reserved = z
        .object({
          seat: z.object({
            reservationId: z.string(),
            generation: z.number().int().min(1).max(4294967295).optional(),
          }),
        })
        .safeParse(seat.body)
      if (!reserved.success) return json({ error: { code: 'UPSTREAM_INCOMPATIBLE' } }, 503)
      const generation = reserved.data.seat.generation ?? parsed.data.generation
      const connected = await deps.gateway(
        upstream.replace(/\/seats$/, '/connect'),
        {
          method,
          body: { generation, reservationId: reserved.data.seat.reservationId },
        },
        token,
      )
      if (connected.status !== 201) return passthrough(connected)
      const admission = z
        .object({ seat: z.record(z.string(), z.unknown()), upgradeTicket: z.string() })
        .safeParse(connected.body)
      if (!admission.success) return json({ error: { code: 'UPSTREAM_INCOMPATIBLE' } }, 503)
      return json({ ...admission.data, socketUrl, generation }, 201)
    }
    // Cancelar o próprio pedido: sem corpo (a identidade é a do token).
    return passthrough(await deps.gateway(upstream, { method, body: {} }, token))
  }

  return {
    /** Troca o código de entrada pela sessão do convidado (o cookie próprio). */
    session: {
      async POST(request: Request) {
        const parsed = CodeInput.safeParse(await readJson(request))
        if (!parsed.success) return invalid()
        const reply = await deps.exchange(parsed.data.code)
        if (reply.status !== 200) return passthrough(reply)
        const session = SponsoredGuestSessionSchema.safeParse(reply.body)
        if (!session.success) return json({ error: { code: 'UPSTREAM_INCOMPATIBLE' } }, 503)
        await deps.writeToken(session.data.accessToken, session.data.expiresAt)
        return json({ guest: { nickname: session.data.guest.nickname } }, 200)
      },
    },
    /** O próprio perfil ("Oi, {apelido}!"). */
    me: {
      async GET() {
        const token = await bearer()
        if (!token) return unauthorized()
        const reply = await deps.gateway('/auth/guest/me', { method: 'GET' }, token)
        if (reply.status === 401) await deps.clearToken()
        return passthrough(reply)
      },
    },
    /** "Sair": apaga a sessão do convidado neste aparelho. */
    leave: {
      async POST() {
        await deps.clearToken()
        return json({ ok: true }, 200)
      },
    },
    room: {
      GET: (request: Request, context: PathContext) => room('GET', request, context),
      POST: (request: Request, context: PathContext) => room('POST', request, context),
    },
  }
}
