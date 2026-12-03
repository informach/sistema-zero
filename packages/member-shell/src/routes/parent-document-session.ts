import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { NextResponse } from 'next/server'
import { SessionUnavailableError } from '../lib/session-errors'
import type { SessionUser } from '../lib/types'
import type { SessionModule } from '../server/session'

export function privateParentResponse(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { 'cache-control': 'private, no-store' } })
}
export function parentRequestError(code: string, message: string, status: number) {
  return privateParentResponse({ error: { code, message } }, status)
}

/** Match the current cookie session to the document, without a financial-owner lookup. */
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
  if (user.status !== 'active' || user.kids?.kind !== 'parent' || user.act || user.activeProfile)
    return parentRequestError(
      'PARENT_SESSION_REQUIRED',
      'Use a própria sessão do responsável.',
      403,
    )
  const userId = IdentityUuidSchema.safeParse(user.id),
    sessionId = IdentityUuidSchema.safeParse(user.kids.sessionId),
    documentSession = IdentityUuidSchema.safeParse(request.headers.get('x-sz-session'))
  if (!userId.success || !sessionId.success)
    return parentRequestError('UNAUTHORIZED', 'Entre novamente na área dos responsáveis.', 401)
  if (!documentSession.success || documentSession.data !== sessionId.data)
    return parentRequestError('SESSION_CHANGED', 'A sessão mudou. Abra esta página novamente.', 409)
  return { userId: userId.data, sessionId: sessionId.data }
}
