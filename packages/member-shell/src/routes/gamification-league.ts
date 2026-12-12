import { awaitWithSignal } from '@sistemazero/core/http'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { LeaguePositionReplySchema } from '../lib/league-position'
import type { CallOpts, GatewayModule, GatewayResponse } from '../server/gateway'
import { readLearningDeliveryRequest } from '../server/learning-delivery-session'
import type { SessionModule } from '../server/session'

const source = z.object({
  tier: z.string().min(1).max(40),
  myPosition: z.number().int().nonnegative(),
})
const headers = { 'Cache-Control': 'private, no-store' }
const error = (code: string, status: number) =>
  NextResponse.json({ error: { code } }, { status, headers })

/** Leitura privada da celebração, vinculada à sessão que abriu o documento. */
export function createGamificationLeagueRoutes(deps: {
  session: Pick<SessionModule, 'getSession' | 'verifyAccessToken'>
  gateway: {
    refreshSession: GatewayModule['refreshSession']
    gatewayFetchReadonly: (path: string, opts?: CallOpts) => Promise<GatewayResponse>
  }
}) {
  return {
    GET: async (req: Request) => {
      try {
        const current = await awaitWithSignal(
          () => readLearningDeliveryRequest(deps.session, deps.gateway, req, 'learner_profile'),
          req.signal,
        )
        if (current.state === 'denied') return error(current.code, current.status)
        if (current.actor.kind !== 'learner_profile' || current.user.kids?.kind !== 'student')
          return error('FORBIDDEN', 403)
        if (req.headers.get('x-sz-session') !== current.actor.actor.sessionId)
          return error('SESSION_CHANGED', 409)
        const result = await deps.gateway.gatewayFetchReadonly('/members/gamification/league/me', {
          query: { audience: 'kids' },
          signal: req.signal,
        })
        if (req.signal.aborted) return error('REQUEST_CANCELLED', 499)
        if (result.status === 401 || result.status === 403)
          return error(result.status === 401 ? 'UNAUTHORIZED' : 'FORBIDDEN', result.status)
        const board = source.safeParse(result.status === 200 ? result.body : null)
        const reply = LeaguePositionReplySchema.parse({
          league:
            board.success && board.data.myPosition > 0
              ? { tier: board.data.tier, position: board.data.myPosition }
              : null,
        })
        return NextResponse.json(reply, { headers })
      } catch {
        return req.signal.aborted
          ? error('REQUEST_CANCELLED', 499)
          : error('LEAGUE_UNAVAILABLE', 503)
      }
    },
  }
}
