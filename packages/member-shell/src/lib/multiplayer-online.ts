import type { StudioMultiplayerOnline } from '@sistemazero/studio'
import { sessionFetch } from './session-fetch'

/**
 * O adaptador da sala online do laboratório (Etapa 6.4) para o Estúdio: as rotas do BFF deste app
 * (`/api/multiplayer/salas…`). Só a página que liga o laboratório (a equipe) o cria. O bilhete de
 * upgrade vai direto para o host do navegador (`multiplayer-client`), nunca para o jogo.
 */
export class MultiplayerOnlineError extends Error {
  constructor(readonly code: string) {
    super(code)
    this.name = 'MultiplayerOnlineError'
  }
}

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const text = (value: unknown): value is string => typeof value === 'string' && value.length > 0

const BASE = '/api/multiplayer/salas'

/**
 * MP-45: o link do convite da criança, no app em que ela está (`/sala#<código>`). O código vai
 * depois do `#`: o navegador não o manda ao servidor nem aos registros de acesso.
 */
export function kidsInvitationLink(code: string): string {
  return `${window.location.origin}/sala#${encodeURIComponent(code)}`
}

export function createMultiplayerOnlineAdapter(
  request: (input: string, init: RequestInit) => Promise<Response> = sessionFetch,
  options: {
    /** O link do convite da criança (MP-45); sem ele, a tela mostra o código. */
    readonly invitationLink?: (code: string) => string
    /** A base das rotas da sala: a do app (padrão) ou a do convidado (`/api/convidado/salas`). */
    readonly base?: string
  } = {},
): StudioMultiplayerOnline {
  const { invitationLink } = options
  const base = options.base ?? BASE
  async function call(path: string, init: RequestInit, signal: AbortSignal): Promise<unknown> {
    const response = await request(path, { ...init, signal, cache: 'no-store' })
    const body: unknown = await response.json().catch(() => null)
    if (!response.ok) {
      const code =
        record(body) && record(body.error) && text(body.error.code)
          ? body.error.code
          : `HTTP_${response.status}`
      throw new MultiplayerOnlineError(code)
    }
    return body
  }
  const json = (body: unknown): RequestInit => ({
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
  const room = (roomId: string, action: string) => `${base}/${encodeURIComponent(roomId)}/${action}`

  return {
    ...(invitationLink ? { invitationLink } : {}),
    async createRoom({ projectId, idempotencyKey, signal }) {
      const body = await call(
        base,
        {
          ...json({ origin: { kind: 'saved-project', projectId } }),
          // A chave é do PEDIDO (o Estúdio repete a mesma depois de um 504): o servidor devolve a
          // sala que já criou em vez de prender outra vaga.
          headers: { 'content-type': 'application/json', 'idempotency-key': idempotencyKey },
        },
        signal,
      )
      const created = record(body) && record(body.room) ? body.room : null
      if (!created || !text(created.roomId) || typeof created.generation !== 'number')
        throw new MultiplayerOnlineError('UPSTREAM_INCOMPATIBLE')
      return { roomId: created.roomId, generation: created.generation }
    },
    async admit({ roomId, generation, signal }) {
      const body = await call(room(roomId, 'entrada'), json({ generation }), signal)
      const seat = record(body) && record(body.seat) ? body.seat : null
      if (
        !record(body) ||
        !seat ||
        !text(seat.name) ||
        !text(seat.sessionId) ||
        !text(seat.roomId) ||
        !text(body.upgradeTicket) ||
        !text(body.socketUrl)
      )
        throw new MultiplayerOnlineError('UPSTREAM_INCOMPATIBLE')
      return {
        seat: {
          name: seat.name,
          sessionId: seat.sessionId,
          roomId: seat.roomId,
          ...(text(seat.processId) ? { processId: seat.processId } : {}),
          ...(text(seat.publicAddress) ? { publicAddress: seat.publicAddress } : {}),
          ...(text(seat.reconnectionToken) ? { reconnectionToken: seat.reconnectionToken } : {}),
        },
        upgradeTicket: body.upgradeTicket,
        socketUrl: body.socketUrl,
      }
    },
    async artifact({ roomId, signal }) {
      const body = await call(room(roomId, 'jogo'), { method: 'GET' }, signal)
      if (!record(body)) throw new MultiplayerOnlineError('UPSTREAM_INCOMPATIBLE')
      return { project: body.project, rules: body.rules, declarationRules: body.declarationRules }
    },
    async close({ roomId, generation, signal }) {
      await call(room(roomId, 'fim'), json({ generation }), signal)
    },
    async issueInvitation({ roomId, signal }) {
      const body = await call(room(roomId, 'convite'), json({}), signal)
      const invitation = record(body) && record(body.invitation) ? body.invitation : null
      if (!invitation || !text(invitation.code) || !text(invitation.expiresAt))
        throw new MultiplayerOnlineError('UPSTREAM_INCOMPATIBLE')
      return { code: invitation.code, expiresAt: invitation.expiresAt }
    },
    async pendingRequests({ roomId, signal }) {
      const body = await call(room(roomId, 'pedidos'), { method: 'GET' }, signal)
      const requests = record(body) && Array.isArray(body.requests) ? body.requests : null
      if (!requests) throw new MultiplayerOnlineError('UPSTREAM_INCOMPATIBLE')
      return requests.flatMap((item: unknown) =>
        record(item) && text(item.id) && text(item.label) && text(item.createdAt)
          ? [
              {
                id: item.id,
                label: item.label,
                createdAt: item.createdAt,
                otherFamily: item.otherFamily === true,
              },
            ]
          : [],
      )
    },
    async participants({ roomId, signal }) {
      const body = await call(room(roomId, 'participantes'), { method: 'GET' }, signal)
      const list = record(body) && Array.isArray(body.participants) ? body.participants : null
      if (!list) throw new MultiplayerOnlineError('UPSTREAM_INCOMPATIBLE')
      return list.flatMap((item: unknown) =>
        record(item) &&
        typeof item.slot === 'number' &&
        text(item.profileId) &&
        (item.label === null || text(item.label)) &&
        typeof item.host === 'boolean' &&
        typeof item.you === 'boolean'
          ? [
              {
                slot: item.slot,
                profileId: item.profileId,
                label: item.label,
                host: item.host,
                you: item.you,
              },
            ]
          : [],
      )
    },
    async removeParticipant({ roomId, profileId, signal }) {
      await call(
        `${room(roomId, 'participantes')}/${encodeURIComponent(profileId)}/expulsar`,
        json({}),
        signal,
      )
    },
    async decideRequest({ roomId, requestId, approve, signal }) {
      await call(
        `${room(roomId, 'pedidos')}/${encodeURIComponent(requestId)}/${approve ? 'aprovar' : 'recusar'}`,
        json({}),
        signal,
      )
    },
  }
}
