import { NextResponse } from 'next/server'
import { z } from 'zod'
import { documentMatchesParentSession, parentSessionOf } from '../lib/parent-session'
import type { GatewayModule } from '../server/gateway'
import type { AuthSessionAccessToken, SessionModule } from '../server/session'

const NO_STORE = { 'cache-control': 'private, no-store' }

/** Exatamente uma prova: a senha da conta ou o código que o Auth mandou ao e-mail do dono. */
const StepUpBody = z.union([
  z.object({ password: z.string().min(1).max(200) }).strict(),
  z
    .object({
      code: z
        .string()
        .trim()
        .regex(/^[0-9A-Za-z]{4,12}$/),
    })
    .strict(),
])

/**
 * O Auth devolve só o access novo da MESMA família (`AuthSessionAccessToken`): o refresh não é
 * consumido nem trocado. Exigir um `refreshToken` aqui fazia toda confirmação bem-sucedida virar
 * 503 (08/12/2026).
 */
function isAccessToken(value: unknown): value is AuthSessionAccessToken {
  if (!value || typeof value !== 'object') return false
  const tokens = value as Record<string, unknown>
  return (
    typeof tokens.accessToken === 'string' &&
    tokens.tokenType === 'Bearer' &&
    typeof tokens.expiresIn === 'number' &&
    typeof tokens.refreshExpiresIn === 'number'
  )
}

function json(body: unknown, status: number) {
  return NextResponse.json(body, { status, headers: NO_STORE })
}

/**
 * Confirmar a identidade na sessão regular do Família (proposta Família 1.6). As ações sensíveis da
 * área dos pais (remover perfil, consentir, gerar código de aparelho...) recebem do Auth
 * `PARENT_REAUTH_REQUIRED` quando o login não é recente; esta rota renova o `auth_time` da MESMA
 * família de sessão (`POST /auth/session/step-up`) e regrava só o access. Só a própria conta
 * adulta: perfil, Kids e sessão de suporte são recusados aqui e de novo no Auth.
 */
export function createSessionStepUpRoutes(deps: {
  session: Pick<SessionModule, 'getSession' | 'setAccessCookie'>
  gateway: Pick<GatewayModule, 'gatewayFetch' | 'gatewayFetchOnce'>
}) {
  async function guard(req: Request): Promise<NextResponse | null> {
    const user = await deps.session.getSession()
    if (!user) return json({ error: { code: 'UNAUTHENTICATED' } }, 401)
    if (user.act)
      return json(
        {
          error: {
            code: 'IMPERSONATION_FORBIDDEN',
            message: 'A confirmação é da própria conta do responsável, sem sessão de suporte.',
          },
        },
        403,
      )
    if (!user.regularSessionId || user.activeProfile || user.kids)
      return json({ error: { code: 'OWN_ACCOUNT_REQUIRED' } }, 403)
    const carrier = parentSessionOf(user)
    if (!carrier) return json({ error: { code: 'OWN_ACCOUNT_REQUIRED' } }, 403)
    if (!documentMatchesParentSession(req, carrier))
      return json({ error: { code: 'SESSION_CHANGED' } }, 409)
    return null
  }

  function upstreamFailure(status: number, body: unknown) {
    if (status === 401 || status === 403 || status === 422 || status === 400 || status === 429)
      return json(body ?? { error: { code: 'STEP_UP_FAILED' } }, status)
    return json({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
  }

  const confirm = {
    POST: async (req: Request) => {
      const refused = await guard(req)
      if (refused) return refused
      const parsed = StepUpBody.safeParse(await req.json().catch(() => null))
      if (!parsed.success)
        return json(
          {
            error: {
              code: 'VALIDATION_ERROR',
              message: 'Informe a senha ou o código, nunca os dois.',
            },
          },
          400,
        )
      let res: Awaited<ReturnType<typeof deps.gateway.gatewayFetch>>
      try {
        // A prova vai uma vez só: senha ou código errado (401) não gira o refresh nem repete.
        res = await deps.gateway.gatewayFetchOnce('/auth/session/step-up', {
          method: 'POST',
          body: parsed.data,
        })
      } catch {
        return json({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
      }
      if (res.status !== 200 && res.status !== 201) return upstreamFailure(res.status, res.body)
      const tokens = (res.body as { tokens?: unknown } | null)?.tokens
      if (!isAccessToken(tokens)) return json({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
      // Regrava só o access: o refresh vigente continua sendo a credencial da família.
      await deps.session.setAccessCookie(tokens)
      return json({ ok: true }, 200)
    },
  }

  const requestCode = {
    POST: async (req: Request) => {
      const refused = await guard(req)
      if (refused) return refused
      let res: Awaited<ReturnType<typeof deps.gateway.gatewayFetch>>
      try {
        res = await deps.gateway.gatewayFetch('/auth/session/step-up/request', { method: 'POST' })
      } catch {
        return json({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
      }
      if (res.status !== 200 && res.status !== 201) return upstreamFailure(res.status, res.body)
      const receipt = SessionStepUpCodeReceiptSchema.safeParse(res.body)
      if (!receipt.success) return json({ error: { code: 'SERVICE_UNAVAILABLE' } }, 503)
      return json(receipt.data, 200)
    },
  }

  return { sessionStepUp: confirm, sessionStepUpRequest: requestCode }
}

import { SessionStepUpCodeReceiptSchema } from '@sistemazero/core/account-session'
