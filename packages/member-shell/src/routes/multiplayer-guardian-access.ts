import 'server-only'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { documentMatchesParentSession, readParentSession } from '../lib/parent-session'
import type { GatewayResponse } from '../server/gateway'
import type { MultiplayerRoutesDeps } from './multiplayer'

export const RoomId = z.uuid()
type ChildContext = { params: Promise<{ id: string }> }
export const json = (body: unknown, status: number, headers: Record<string, string> = {}) =>
  NextResponse.json(body, {
    status,
    headers: { 'Cache-Control': 'private, no-store', ...headers },
  })
export const invalid = () => json({ error: { code: 'INVALID_INPUT' } }, 400)
export const conflict = (code: string, message: string) => json({ error: { code, message } }, 409)

export const passthrough = (response: GatewayResponse<unknown>) =>
  json(response.body ?? { error: { code: 'SERVICE_UNAVAILABLE' } }, response.status)

/** Ver os pedidos da família não precisa carregar o compilador nem montar o editor. */
export function createGuardianAccess(deps: {
  session: Pick<MultiplayerRoutesDeps['session'], 'getSession'>
  gateway: Pick<MultiplayerRoutesDeps['gateway'], 'gatewayFetch'>
}) {
  /**
   * O responsável da criança de outra família (5.3b): só a conta adulta na própria sessão regular
   * do Família (a régua única `readParentSession`: perfil, criança, suporte e crachá nunca). As
   * escritas exigem que o documento prove a mesma sessão (`x-sz-session`). A guarda de cada
   * criança quem confere é o serviço (pelo Members e o Auth).
   */
  async function guardianSession(write?: Request): Promise<true | Response> {
    const user = await deps.session.getSession()
    if (!user) return json({ error: { code: 'UNAUTHORIZED' } }, 401)
    const verdict = readParentSession(user)
    if (!verdict.ok)
      return verdict.reason === 'unauthorized'
        ? json({ error: { code: 'UNAUTHORIZED' } }, 401)
        : json({ error: { code: 'FORBIDDEN' } }, 403)
    if (write && !documentMatchesParentSession(write, verdict.parent))
      return conflict('SESSION_CHANGED', 'A sessão mudou. Abra a página novamente.')
    return true
  }
  return {
    guardianSession,
    /** Os pedidos da criança que esperam o responsável (5.3b). */
    guardianAdmissions: {
      async GET(_request: Request, context: ChildContext) {
        const session = await guardianSession()
        if (session !== true) return session
        const child = RoomId.safeParse((await context.params).id)
        if (!child.success) return invalid()
        return passthrough(
          await deps.gateway.gatewayFetch(
            `/multiplayer/v1/guardian/children/${child.data.toLowerCase()}/admissions`,
            { method: 'GET' },
          ),
        )
      },
    },
    /** Os vínculos de confiança da criança (5.3b): só o apelido da criança amiga. */
    guardianTrustedLinks: {
      async GET(_request: Request, context: ChildContext) {
        const session = await guardianSession()
        if (session !== true) return session
        const child = RoomId.safeParse((await context.params).id)
        if (!child.success) return invalid()
        return passthrough(
          await deps.gateway.gatewayFetch(
            `/multiplayer/v1/guardian/children/${child.data.toLowerCase()}/trusted-links`,
            { method: 'GET' },
          ),
        )
      },
    },
  }
}
