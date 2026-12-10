import { NextResponse } from 'next/server'
import type { GatewayModule } from '../server/gateway'
import type { AuthTokens, SessionModule } from '../server/session'

const NO_STORE = { 'cache-control': 'private, no-store' }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function json(body: unknown, status: number) {
  return NextResponse.json(body, { status, headers: NO_STORE })
}

function isTokens(value: unknown): value is AuthTokens {
  if (!value || typeof value !== 'object') return false
  const tokens = value as Record<string, unknown>
  return (
    typeof tokens.accessToken === 'string' &&
    typeof tokens.refreshToken === 'string' &&
    typeof tokens.refreshExpiresIn === 'number'
  )
}

/**
 * Suporte na área da criança (08/12/2026), no Kids. Só a sessão de SUPORTE da conta de um
 * responsável (claim `act`, sem contexto Kids nem perfil) lista as crianças convertidas e entra,
 * só para olhar, na que tem a autorização da família. A entrada troca os cookies pela sessão da
 * criança (sempre em leitura, até 30 minutos) e encerra a sessão de suporte da conta, como a troca
 * de perfil do suporte: para voltar, o suporte entra de novo pelo Admin.
 */
export function createSupportChildViewRoutes(deps: {
  session: Pick<SessionModule, 'getSession' | 'getRefreshToken' | 'setSessionCookies'>
  gateway: Pick<GatewayModule, 'gatewayFetch' | 'logoutRequest'>
}) {
  async function supportSession() {
    const user = await deps.session.getSession()
    if (!user) return json({ error: { code: 'UNAUTHENTICATED' } }, 401)
    if (!user.act || user.kids || user.activeProfile)
      return json({ error: { code: 'SUPPORT_SESSION_REQUIRED' } }, 403)
    return null
  }

  const children = {
    GET: async () => {
      const refused = await supportSession()
      if (refused) return refused
      const res = await deps.gateway.gatewayFetch('/auth/support/children')
      return json(
        res.body ?? { error: { code: 'SERVICE_UNAVAILABLE' } },
        res.body ? res.status : 503,
      )
    },
  }

  const view = {
    POST: async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
      const refused = await supportSession()
      if (refused) return refused
      const { id } = await ctx.params
      if (!UUID.test(id)) return json({ error: { code: 'VALIDATION_ERROR' } }, 400)
      const previousRefresh = await deps.session.getRefreshToken()
      if (!previousRefresh) return json({ error: { code: 'UNAUTHENTICATED' } }, 401)
      const res = await deps.gateway.gatewayFetch(`/auth/support/children/${id}/view`, {
        method: 'POST',
        body: { refreshToken: previousRefresh },
      })
      const tokens = (res.body as { tokens?: unknown } | null)?.tokens
      if (res.status !== 200 || !isTokens(tokens))
        return json(
          res.body ?? { error: { code: 'SERVICE_UNAVAILABLE' } },
          res.status === 200 ? 502 : res.status,
        )
      // A sessão de suporte da conta não sobrevive órfã à entrada (a da criança é só leitura).
      if (!(await deps.gateway.logoutRequest(previousRefresh)))
        return json({ error: { code: 'SUPPORT_SESSION_REVOKE_FAILED' } }, 503)
      await deps.session.setSessionCookies(tokens)
      return json({ ok: true }, 200)
    },
  }

  return { supportChildren: children, supportChildView: view }
}
