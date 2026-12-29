import { lessonStudioProjectId } from '@sistemazero/core/studio/lesson-project-id'
import type { StudioMultiplayerOnline } from '@sistemazero/studio'
import { sessionFetch } from './session-fetch'

/**
 * O adaptador da sala online do laboratório (Etapa 6.4) para o Estúdio: as rotas do BFF deste app
 * (`/api/multiplayer/salas…`). Só a página que liga o laboratório (a equipe) o cria. O bilhete de
 * upgrade vai direto para o host do navegador (`multiplayer-client`), nunca para o jogo.
 */
export class MultiplayerOnlineError extends Error {
  /** O servidor ainda prepara o mapa do Mundo 3D (202): o Estúdio repete a MESMA criação depois. */
  readonly retryAfterMs?: number
  /** Por que o mundo do Mundo 3D foi recusado (a tela escolhe a frase). */
  readonly hint?: string
  constructor(
    readonly code: string,
    extra: { readonly retryAfterMs?: number; readonly hint?: string } = {},
  ) {
    super(code)
    this.name = 'MultiplayerOnlineError'
    if (extra.retryAfterMs !== undefined) this.retryAfterMs = extra.retryAfterMs
    if (extra.hint !== undefined) this.hint = extra.hint
  }
}

/** O prazo de repetir (no 202 da preparação) e a dica do mundo, só nas formas do serviço de salas. */
export function refusalExtra(error: Record<string, unknown>): {
  retryAfterMs?: number
  hint?: string
} {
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

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const text = (value: unknown): value is string => typeof value === 'string' && value.length > 0

const BASE = '/api/multiplayer/salas'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * Multiplayer na escola: o bloco do Estúdio da aula pelo projeto aberto. O editor da aula guarda o
 * rascunho com o id `lessonStudioProjectId(bloco, quem vê)` (no tablet, quem vê é a sessão do
 * crachá), nunca com o id do bloco. Outro projeto (outro bloco, outra sessão) não abre a sala.
 */
export function lessonStudioBlockOf(projectId: string, viewerId: string): string | null {
  const blockId = projectId.slice(-36)
  return UUID.test(blockId) && projectId === lessonStudioProjectId(blockId, viewerId)
    ? blockId.toLowerCase()
    : null
}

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
    /**
     * Multiplayer na escola: a sala da turma abre com o rascunho do bloco do Estúdio da aula (o
     * projeto aberto é o bloco). A turma vai para a tela ("para os colegas do 5º A").
     */
    readonly school?: {
      readonly lessonId: string
      readonly className: string
      /** Quem vê a aula (no tablet, a sessão do crachá): o id do projeto do bloco leva ela. */
      readonly viewerId: string
    }
    /**
     * MP-45: a sala do jogo publicado no Mural (a página `/jogar/<id>/sala`). A sala abre pela origem
     * `publication` só com ESTA publicação: outro "projeto" não sai da página.
     */
    readonly publication?: { readonly playId: string }
  } = {},
): StudioMultiplayerOnline {
  const { invitationLink, school, publication } = options
  const base = options.base ?? BASE
  async function call(path: string, init: RequestInit, signal: AbortSignal): Promise<unknown> {
    const response = await request(path, { ...init, signal, cache: 'no-store' })
    const body: unknown = await response.json().catch(() => null)
    if (!response.ok) {
      const error = record(body) && record(body.error) ? body.error : null
      const code = error && text(error.code) ? error.code : `HTTP_${response.status}`
      // Na recusa só vale a dica do mundo; o prazo para repetir vem só no 202 da preparação.
      const hint = error ? refusalExtra(error).hint : undefined
      throw new MultiplayerOnlineError(code, hint ? { hint } : {})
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
    ...(school ? { classroom: { className: school.className } } : {}),
    async createRoom({ projectId, idempotencyKey, signal }) {
      const blockId = school ? lessonStudioBlockOf(projectId, school.viewerId) : null
      if (school && !blockId) throw new MultiplayerOnlineError('INVALID_PROJECT')
      if (publication && projectId !== publication.playId)
        throw new MultiplayerOnlineError('INVALID_PROJECT')
      const body = await call(
        base,
        {
          ...json(
            school
              ? { lessonId: school.lessonId, blockId }
              : publication
                ? { origin: { kind: 'publication', playId: publication.playId } }
                : { origin: { kind: 'saved-project', projectId } },
          ),
          // A chave é do PEDIDO (o Estúdio repete a mesma depois de um 504): o servidor devolve a
          // sala que já criou em vez de prender outra vaga.
          headers: { 'content-type': 'application/json', 'idempotency-key': idempotencyKey },
        },
        signal,
      )
      // Mundo 3D: o servidor ainda prepara o mapa do mundo (202); o Estúdio repete a MESMA criação.
      const preparing = record(body) && record(body.preparing) ? refusalExtra(body.preparing) : null
      if (preparing?.retryAfterMs !== undefined)
        throw new MultiplayerOnlineError('preparing', { retryAfterMs: preparing.retryAfterMs })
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
      const admitted = body.generation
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
        // Depois de uma retomada, quem tem lugar segue na geração nova da sala (a rota a devolve).
        ...(typeof admitted === 'number' && Number.isSafeInteger(admitted) && admitted >= 1
          ? { generation: admitted }
          : {}),
      }
    },
    async artifact({ roomId, signal }) {
      const body = await call(room(roomId, 'jogo'), { method: 'GET' }, signal)
      if (!record(body)) throw new MultiplayerOnlineError('UPSTREAM_INCOMPATIBLE')
      return {
        project: body.project,
        rules: body.rules,
        declarationRules: body.declarationRules,
        // Mundo 3D: o mapa publicado da sala (a tela confere o próprio mundo contra ele).
        ...(body.engineData === undefined ? {} : { engineData: body.engineData }),
      }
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
