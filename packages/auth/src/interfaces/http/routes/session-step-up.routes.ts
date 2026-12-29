import { ValidationError } from '@sistemazero/core/errors'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { SessionStepUpService } from '../../../application/session/session-step-up.service'
import type { TokenIssuer } from '../../../domain/ports/token-issuer.port'
import { type AuthContext, extractBearer, resolveClientIp } from '../auth'
import { SessionStepUpBody } from '../dtos'

export interface SessionStepUpRoutesDeps {
  service: SessionStepUpService
  tokenIssuer: TokenIssuer
  trustProxy: boolean
  trustedProxyHops: number
}

/**
 * Confirmação de identidade da sessão regular própria. Como `/auth/me/password`, a identidade
 * vem do Bearer verificado AQUI (nunca de headers `x-auth-*` nem do corpo); o serviço relê a
 * família no banco e recusa perfil, suporte, Kids e desktop. Respostas `private, no-store`.
 */
export function sessionStepUpRoutes(deps: SessionStepUpRoutesDeps) {
  const clientIp = (ctx: AuthContext): string =>
    resolveClientIp(ctx, deps.trustProxy, deps.trustedProxyHops)

  async function claims(authorization: string | undefined) {
    const token = extractBearer(authorization)
    if (!token) throw new UnauthorizedError('Token de acesso ausente')
    const verified = await deps.tokenIssuer.verifyAccessToken(token)
    if (!verified) throw new UnauthorizedError('Token inválido ou expirado')
    return verified
  }

  return new Elysia({ prefix: '/auth/session' })
    .post('/step-up/request', async ({ headers, set }) => {
      set.headers['cache-control'] = 'private, no-store'
      // O código vai SEMPRE ao e-mail do dono da sessão: a rota não aceita endereço nenhum.
      const { sent } = await deps.service.requestCode(await claims(headers.authorization))
      return { ok: true, sent }
    })
    .post(
      '/step-up',
      async ({ body, headers, request, server, set }) => {
        set.headers['cache-control'] = 'private, no-store'
        const owner = await claims(headers.authorization)
        // Exatamente UMA prova: senha ou código. As duas (ou nenhuma) é pedido inválido.
        const proof =
          body.password !== undefined && body.code === undefined
            ? { password: body.password }
            : body.code !== undefined && body.password === undefined
              ? { code: body.code }
              : null
        if (!proof) throw new ValidationError('Informe a senha ou o código, nunca os dois.')
        return {
          tokens: await deps.service.confirm(owner, proof, {
            ip: clientIp({ request, server, headers }),
          }),
        }
      },
      { body: SessionStepUpBody },
    )
}
