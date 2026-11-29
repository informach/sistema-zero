import { NextResponse } from 'next/server'
import type { GatewayModule } from '../server/gateway'
import type { AuthTokens, SessionModule } from '../server/session'

/**
 * Grava a sessão nova de um login. No Kids, a sessão que já estava neste navegador é revogada
 * ANTES (um aparelho, uma sessão adulta); se a revogação falha, a nova também é revogada e nada é
 * gravado (503). Compartilhada pelo `authLogin`, pelo OTP e pelo cadastro com o código da
 * instituição (lote 14, `routes/institution-enrollment.ts`).
 */
export async function replaceSessionLogin(
  session: Pick<SessionModule, 'audience' | 'getRefreshToken' | 'setSessionCookies'>,
  gateway: Pick<GatewayModule, 'logoutRequest'>,
  tokens: AuthTokens,
): Promise<NextResponse | null> {
  if (session.audience === 'kids') {
    const previous = await session.getRefreshToken()
    if (previous && !(await gateway.logoutRequest(previous))) {
      await gateway.logoutRequest(tokens.refreshToken)
      return NextResponse.json({ error: { code: 'SERVICE_UNAVAILABLE' } }, { status: 503 })
    }
  }
  await session.setSessionCookies(tokens)
  return null
}
