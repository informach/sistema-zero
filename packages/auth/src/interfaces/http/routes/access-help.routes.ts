import { askAccessSchema, replyAccessSchema } from '@sistemazero/core/family-identity/access-help'
import { UnauthorizedError } from '@sistemazero/core/http'
import { Elysia } from 'elysia'
import type { TokenIssuer } from '../../../domain/ports/token-issuer.port'
import type { AccessHelp } from '../../../infrastructure/persistence/drizzle/access-help'
import { extractBearer } from '../auth'
import { requireInternalToken } from '../internal-auth'

export function accessHelpRoutes(
  service: Pick<AccessHelp, 'student' | 'parent'>,
  issuer: TokenIssuer,
  secret?: string,
) {
  async function actor(headers: Record<string, string | undefined>) {
    if (!secret) throw new UnauthorizedError('Sessão necessária.')
    requireInternalToken(headers, secret)
    const bearer = extractBearer(headers.authorization)
    const claims = bearer && (await issuer.verifyAccessToken(bearer))
    if (!claims) throw new UnauthorizedError('Entre de novo para continuar.')
    return claims
  }
  return new Elysia()
    .onBeforeHandle(({ set }) => {
      set.headers['cache-control'] = 'private, no-store'
    })
    .get('/auth/kids/access-help', async ({ headers }) => service.student(await actor(headers)))
    .post(
      '/auth/kids/access-help',
      async ({ headers, body }) => service.student(await actor(headers), body),
      { body: askAccessSchema },
    )
    .get('/auth/family/access-help', async ({ headers }) => service.parent(await actor(headers)))
    .post(
      '/auth/family/access-help',
      async ({ headers, body }) => service.parent(await actor(headers), body),
      { body: replyAccessSchema },
    )
}
