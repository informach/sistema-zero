import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { z } from 'zod'
import { isSameOriginRequest } from '../lib/csrf'
import { GUARDIAN_REVIEW_DOCUMENT_HEADER } from '../lib/guardian-review-document'
import type { SessionUser } from '../lib/types'

const ActorSchema = z.strictObject({ userId: IdentityUuidSchema, sessionId: IdentityUuidSchema })
type Verdict =
  | { ok: true; actor: z.output<typeof ActorSchema> }
  | { ok: false; reason: 'forbidden' | 'regular_required' | 'session_changed' | 'origin' }

/** O documento identifica a sessão verificada do BFF; a autoridade continua na fonte SQL. */
export function adminDocumentAuthority(
  request: Request,
  current: SessionUser,
  roles: readonly string[],
): Verdict {
  if (current.status !== 'active' || !roles.includes(current.role))
    return { ok: false, reason: 'forbidden' }
  const parsed = ActorSchema.safeParse({ userId: current.id, sessionId: current.regularSessionId })
  if (!parsed.success) return { ok: false, reason: 'regular_required' }
  if (request.headers.get(GUARDIAN_REVIEW_DOCUMENT_HEADER) !== parsed.data.sessionId)
    return { ok: false, reason: 'session_changed' }
  if (
    request.method !== 'GET' &&
    !isSameOriginRequest({
      secFetchSite: request.headers.get('sec-fetch-site'),
      origin: request.headers.get('origin'),
      host:
        request.headers.get('x-forwarded-host') ??
        request.headers.get('host') ??
        new URL(request.url).host,
    })
  )
    return { ok: false, reason: 'origin' }
  return { ok: true, actor: parsed.data }
}
