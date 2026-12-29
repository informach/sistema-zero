import type { StudioMultiplayerOnline } from '@sistemazero/studio'

/**
 * A recusa com o código que veio (a tela lê o `code`). Local de propósito: importar um VALOR do
 * índice do Estúdio puxaria o editor para a lista inicial do playground (`js-session-python-payload`
 * e a conferência da lista inicial medem isso).
 */
class PlaygroundOnlineRefusal extends Error {
  /** O servidor ainda prepara o mapa do Mundo 3D (202): o Estúdio repete a MESMA criação depois. */
  readonly retryAfterMs?: number
  /** Por que o mundo do Mundo 3D foi recusado (a tela escolhe a frase). */
  readonly hint?: string
  constructor(
    readonly code: string,
    extra: { readonly retryAfterMs?: number; readonly hint?: string } = {},
  ) {
    super(code)
    this.name = 'OnlineRoomRefusal'
    if (extra.retryAfterMs !== undefined) this.retryAfterMs = extra.retryAfterMs
    if (extra.hint !== undefined) this.hint = extra.hint
  }
}

/** A mesma leitura do adaptador dos apps (`member-shell/src/lib/multiplayer-online.ts`). */
function refusalExtra(error: Record<string, unknown>): { retryAfterMs?: number; hint?: string } {
  const retry = error.retryAfterMs
  const hint = error.hint
  return {
    ...(typeof retry === 'number' && Number.isInteger(retry) && retry > 0 && retry <= 60_000
      ? { retryAfterMs: retry }
      : {}),
    ...(hint === 'world-pending' ||
    hint === 'world' ||
    hint === 'page' ||
    hint === 'world-budget' ||
    hint === 'pro-host'
      ? { hint }
      : {}),
  }
}

/**
 * O adaptador da sala online do ensaio no navegador: o mesmo contrato e as mesmas rotas do BFF dos
 * apps (`member-shell/src/lib/multiplayer-online.ts`), apontados para o BFF de teste e com a pessoa
 * do ensaio no lugar da sessão do app. O bilhete de upgrade vai direto para o host do navegador.
 */
export function createPlaygroundMultiplayerOnline(options: {
  readonly base: string
  readonly person: string
  /**
   * O ensaio do Multiplayer na escola: as rotas do BFF do tablet (`/api/escola/salas`) e a sala
   * aberta com o rascunho do bloco da aula (o bloco do ensaio, no lugar do id que o editor deu).
   */
  readonly school?: { readonly lessonId: string; readonly blockId: string } | null
}): StudioMultiplayerOnline {
  const school = options.school ?? null
  const prefix = school ? '/api/escola/salas' : '/api/multiplayer/salas'
  const record = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value)
  const text = (value: unknown): value is string => typeof value === 'string' && value.length > 0

  async function call(path: string, init: RequestInit, signal: AbortSignal): Promise<unknown> {
    const response = await fetch(`${options.base}${prefix}${path}`, {
      ...init,
      headers: {
        ...(init.headers as Record<string, string>),
        'x-pessoa-do-ensaio': options.person,
      },
      signal,
      cache: 'no-store',
    })
    const body: unknown = await response.json().catch(() => null)
    if (!response.ok) {
      const error = record(body) && record(body.error) ? body.error : null
      // Na recusa só vale a dica do mundo; o prazo para repetir vem só no 202 da preparação.
      const hint = error ? refusalExtra(error).hint : undefined
      throw new PlaygroundOnlineRefusal(
        error && text(error.code) ? error.code : `HTTP_${response.status}`,
        hint ? { hint } : {},
      )
    }
    return body
  }
  const post = (body: unknown, headers: Record<string, string> = {}): RequestInit => ({
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  })
  const room = (roomId: string, action: string) => `/${encodeURIComponent(roomId)}/${action}`

  return {
    ...(school ? { classroom: { className: '5º A' } } : {}),
    async createRoom({ projectId, idempotencyKey, signal }) {
      const body = await call(
        '',
        post(
          school
            ? { lessonId: school.lessonId, blockId: school.blockId }
            : { origin: { kind: 'saved-project', projectId } },
          { 'idempotency-key': idempotencyKey },
        ),
        signal,
      )
      // Mundo 3D: o servidor ainda prepara o mapa do mundo (202); o Estúdio repete a MESMA criação.
      const preparing = record(body) && record(body.preparing) ? refusalExtra(body.preparing) : null
      if (preparing?.retryAfterMs !== undefined)
        throw new PlaygroundOnlineRefusal('preparing', { retryAfterMs: preparing.retryAfterMs })
      const created = record(body) && record(body.room) ? body.room : null
      if (!created || !text(created.roomId) || typeof created.generation !== 'number')
        throw new PlaygroundOnlineRefusal('UPSTREAM_INCOMPATIBLE')
      return { roomId: created.roomId, generation: created.generation }
    },
    async admit({ roomId, generation, signal }) {
      const body = await call(room(roomId, 'entrada'), post({ generation }), signal)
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
        throw new PlaygroundOnlineRefusal('UPSTREAM_INCOMPATIBLE')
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
      if (!record(body)) throw new PlaygroundOnlineRefusal('UPSTREAM_INCOMPATIBLE')
      return {
        project: body.project,
        rules: body.rules,
        declarationRules: body.declarationRules,
        // Mundo 3D: o mapa publicado da sala (a tela confere o próprio mundo contra ele).
        ...(body.engineData === undefined ? {} : { engineData: body.engineData }),
      }
    },
    async close({ roomId, generation, signal }) {
      await call(room(roomId, 'fim'), post({ generation }), signal)
    },
    async issueInvitation({ roomId, signal }) {
      const body = await call(room(roomId, 'convite'), post({}), signal)
      const invitation = record(body) && record(body.invitation) ? body.invitation : null
      if (!invitation || !text(invitation.code) || !text(invitation.expiresAt))
        throw new PlaygroundOnlineRefusal('UPSTREAM_INCOMPATIBLE')
      return { code: invitation.code, expiresAt: invitation.expiresAt }
    },
    async pendingRequests({ roomId, signal }) {
      const body = await call(room(roomId, 'pedidos'), { method: 'GET' }, signal)
      const requests = record(body) && Array.isArray(body.requests) ? body.requests : []
      return requests.flatMap((item: unknown) =>
        record(item) && text(item.id) && text(item.label) && text(item.createdAt)
          ? [{ id: item.id, label: item.label, createdAt: item.createdAt }]
          : [],
      )
    },
    async participants({ roomId, signal }) {
      const body = await call(room(roomId, 'participantes'), { method: 'GET' }, signal)
      const list = record(body) && Array.isArray(body.participants) ? body.participants : null
      if (!list) throw new PlaygroundOnlineRefusal('UPSTREAM_INCOMPATIBLE')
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
        post({}),
        signal,
      )
    },
    async decideRequest({ roomId, requestId, approve, signal }) {
      await call(
        `${room(roomId, 'pedidos')}/${encodeURIComponent(requestId)}/${approve ? 'aprovar' : 'recusar'}`,
        post({}),
        signal,
      )
    },
  }
}
