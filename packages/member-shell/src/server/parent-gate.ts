import { NextResponse } from 'next/server'
import { readParentSession } from '../lib/parent-session'
import type { SessionModule } from './session'

type RouteHandler<Ctx> = (req: Request, ctx: Ctx) => Promise<Response> | Response

const NO_STORE = { 'cache-control': 'private, no-store' }

/**
 * O portão das rotas finas da área dos pais, para os dois apps. A régua é a ÚNICA do BFF
 * (`readParentSession`): o responsável do Kids (`kids.parent`) ou a sessão regular do Família, nunca
 * os dois. Perfil de criança, conta inativa e sessão de suporte não passam: estas rotas leem e gravam
 * dados das crianças em nome da própria conta. A guarda de cada criança continua no Auth.
 */
export function createParentGates(session: Pick<SessionModule, 'getSession'>) {
  function requireParentAccount<Ctx>(handler: RouteHandler<Ctx>): RouteHandler<Ctx> {
    return async (req, ctx) => {
      const user = await session.getSession()
      if (!user)
        return NextResponse.json(
          { error: { code: 'UNAUTHENTICATED' } },
          { status: 401, headers: NO_STORE },
        )
      if (user.act)
        return NextResponse.json(
          {
            error: {
              code: 'IMPERSONATION_FORBIDDEN',
              message: 'Esta ação exige a própria conta do responsável, sem sessão de suporte.',
            },
          },
          { status: 403, headers: NO_STORE },
        )
      const verdict = readParentSession(user)
      if (!verdict.ok)
        return verdict.reason === 'unauthorized'
          ? NextResponse.json(
              { error: { code: 'UNAUTHENTICATED' } },
              { status: 401, headers: NO_STORE },
            )
          : NextResponse.json(
              { error: { code: 'PARENT_SESSION_REQUIRED' } },
              { status: 403, headers: NO_STORE },
            )
      return handler(req, ctx)
    }
  }
  return { requireParentAccount }
}
