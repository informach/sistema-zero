import { NextResponse } from 'next/server'
import { documentMatchesParentSession, readParentSession } from '../lib/parent-session'
import { SessionUnavailableError } from '../lib/session-errors'
import type { SessionUser } from '../lib/types'
import type { SessionModule } from '../server/session'

export function privateParentResponse(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'cache-control': 'private, no-store' } })
}
export function parentRequestError(code: string, message: string, status: number) {
  return privateParentResponse({ error: { code, message } }, status)
}

/**
 * Match the current cookie session to the document, without a financial-owner lookup. Aceita os
 * dois portadores do responsável (Kids `parent` ou a sessão regular do Família): `lib/parent-session`.
 */
export async function readParentDocumentSession(
  session: Pick<SessionModule, 'getSession'>,
  request: Request,
) {
  request.signal.throwIfAborted()
  let user: SessionUser | null
  try {
    user = await session.getSession()
  } catch (cause) {
    request.signal.throwIfAborted()
    if (cause instanceof SessionUnavailableError)
      return parentRequestError(
        'FAMILY_AUTHORITY_UNAVAILABLE',
        'Não conseguimos conferir a sessão dos responsáveis agora. Tente novamente.',
        503,
      )
    throw cause
  }
  request.signal.throwIfAborted()
  if (!user)
    return parentRequestError('UNAUTHORIZED', 'Entre novamente na área dos responsáveis.', 401)
  const verdict = readParentSession(user)
  if (!verdict.ok)
    return verdict.reason === 'unauthorized'
      ? parentRequestError('UNAUTHORIZED', 'Entre novamente na área dos responsáveis.', 401)
      : parentRequestError('PARENT_SESSION_REQUIRED', 'Use a própria sessão do responsável.', 403)
  if (!documentMatchesParentSession(request, verdict.parent))
    return parentRequestError('SESSION_CHANGED', 'A sessão mudou. Abra esta página novamente.', 409)
  return { userId: verdict.parent.userId, sessionId: verdict.parent.sessionId }
}
