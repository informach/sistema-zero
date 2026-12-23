import 'server-only'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { documentMatchesParentSession, readParentSession } from '../lib/parent-session'
import type { SessionUser } from '../lib/types'
import type { CallOpts, GatewayResponse } from '../server/gateway'

/**
 * MP-47: as salas de jogo de uma criança no app Família ("Salas de jogo de <nome>"). O BFF só
 * confere a sessão adulta própria do Família (a régua única `readParentSession`: perfil, criança,
 * suporte e crachá nunca) e, nas escritas, que o documento prova a mesma sessão (`x-sz-session`).
 * A guarda da criança quem confere é o serviço de salas, pelo Members, a cada pedido. O corpo
 * nunca leva identidade: encerrar e tirar seguem sem corpo.
 */

const Uuid = z.uuid()
/** Os verbos da tela em português viram os da borda; outro valor não faz nada. */
const ACTION = { encerrar: 'close', tirar: 'remove' } as const

type ChildContext = { params: Promise<{ id: string }> }
type RoomContext = { params: Promise<{ id: string; roomId: string }> }

export interface MultiplayerGuardianRoomsDeps {
  session: { getSession(): Promise<SessionUser | null> }
  gateway: { gatewayFetch(path: string, opts: CallOpts): Promise<GatewayResponse<unknown>> }
}

const json = (body: unknown, status: number) =>
  NextResponse.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
const invalid = () => json({ error: { code: 'INVALID_INPUT' } }, 400)

export function createMultiplayerGuardianRoomsRoutes(deps: MultiplayerGuardianRoomsDeps) {
  async function guardianSession(write?: Request): Promise<true | Response> {
    const user = await deps.session.getSession()
    if (!user) return json({ error: { code: 'UNAUTHORIZED' } }, 401)
    const verdict = readParentSession(user)
    if (!verdict.ok)
      return verdict.reason === 'unauthorized'
        ? json({ error: { code: 'UNAUTHORIZED' } }, 401)
        : json({ error: { code: 'FORBIDDEN' } }, 403)
    if (write && !documentMatchesParentSession(write, verdict.parent))
      return json(
        { error: { code: 'SESSION_CHANGED', message: 'A sessão mudou. Abra a página novamente.' } },
        409,
      )
    return true
  }
  const passthrough = (response: GatewayResponse<unknown>) =>
    json(response.body ?? { error: { code: 'SERVICE_UNAVAILABLE' } }, response.status)
  const roomsOf = (child: string) =>
    `/multiplayer/v1/guardian/children/${child.toLowerCase()}/rooms`

  function action(verb: keyof typeof ACTION) {
    return {
      async POST(request: Request, context: RoomContext) {
        const { id, roomId } = await context.params
        const child = Uuid.safeParse(id)
        const room = Uuid.safeParse(roomId)
        if (!child.success || !room.success) return invalid()
        const session = await guardianSession(request)
        if (session !== true) return session
        return passthrough(
          await deps.gateway.gatewayFetch(
            `${roomsOf(child.data)}/${room.data.toLowerCase()}/${ACTION[verb]}`,
            { method: 'POST', body: {} },
          ),
        )
      },
    }
  }

  return {
    /** As salas abertas pela criança e as salas em que ela joga agora. */
    rooms: {
      async GET(_request: Request, context: ChildContext) {
        const child = Uuid.safeParse((await context.params).id)
        if (!child.success) return invalid()
        const session = await guardianSession()
        if (session !== true) return session
        return passthrough(await deps.gateway.gatewayFetch(roomsOf(child.data), { method: 'GET' }))
      },
    },
    /** Encerra a sala aberta com um jogo da criança: todo mundo sai. */
    close: action('encerrar'),
    /** Tira a criança da sala de outra pessoa: só ela sai. */
    remove: action('tirar'),
  }
}
