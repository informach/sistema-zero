import { UnauthorizedError } from '@sistemazero/core/http'
import type { TokenIssuer } from '../../domain/ports/token-issuer.port'
import { extractBearer } from './auth'
import { requireInternalToken } from './internal-auth'

/** Duas provas independentes: origem interna configurada e Bearer verificado pelo próprio IdP. */
export async function readInternalBearerClaims(
  headers: Record<string, string | undefined>,
  tokenIssuer: TokenIssuer,
  internalToken: string | undefined,
) {
  if (!internalToken) throw new UnauthorizedError('Origem interna inválida.')
  requireInternalToken(headers, internalToken)
  const token = extractBearer(headers.authorization)
  const claims = token ? await tokenIssuer.verifyAccessToken(token) : null
  if (!claims) throw new UnauthorizedError('Entre novamente para continuar.')
  return claims
}
