import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { OWNED_LEARNING_PROFILE_HEADER } from '@sistemazero/core/learning-identity'
import { isLearningProfilePath } from './learning-profile-path'

export const LEARNING_PROFILE_QUERY = 'perfilDeEstudo'

export type LearningProfileSelection =
  | { state: 'valid'; profileId: string | null; documentSessionId: string | null }
  | { state: 'invalid' }

/** Intent only. Pages select through their URL; APIs may carry the document's header. */
export function learningProfileSelectionFromRequest(
  request: Pick<Request, 'url' | 'headers'>,
): LearningProfileSelection {
  const url = new URL(request.url),
    api = url.pathname.startsWith('/api/'),
    values = url.searchParams.getAll(LEARNING_PROFILE_QUERY),
    header = api ? request.headers.get(OWNED_LEARNING_PROFILE_HEADER) : null
  if (values.length > 1) return { state: 'invalid' }
  const query = values[0]
  if (header !== null && query !== undefined && header !== query) return { state: 'invalid' }
  const raw = header ?? query ?? null,
    profile = raw === null ? null : IdentityUuidSchema.safeParse(raw)
  if (profile && !profile.success) return { state: 'invalid' }
  return {
    state: 'valid',
    profileId:
      (api || isLearningProfilePath(url.pathname)) && profile?.success ? profile.data : null,
    documentSessionId: request.headers.get('x-sz-session'),
  }
}

/** Preserve relative URLs, repeated query parameters and anchors without sharing state across tabs. */
export function withLearningProfileHref(href: string, profileId: string | null): string {
  if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('//') || href.startsWith('#'))
    return href
  const hashAt = href.indexOf('#'),
    hash = hashAt < 0 ? '' : href.slice(hashAt),
    location = hashAt < 0 ? href : href.slice(0, hashAt),
    queryAt = location.indexOf('?'),
    path = queryAt < 0 ? location : location.slice(0, queryAt),
    query = new URLSearchParams(queryAt < 0 ? '' : location.slice(queryAt + 1))
  if (profileId === null) query.delete(LEARNING_PROFILE_QUERY)
  else query.set(LEARNING_PROFILE_QUERY, IdentityUuidSchema.parse(profileId))
  const search = query.toString()
  return `${path}${search ? `?${search}` : ''}${hash}`
}

/** Browser correlation key; it grants no ownership or access to a stored learning subject. */
export function learningDocumentScopeKey(input: {
  accountId: string
  sessionId: string
  profileId: string | null
}) {
  return JSON.stringify([
    IdentityUuidSchema.parse(input.accountId),
    IdentityUuidSchema.parse(input.sessionId),
    input.profileId === null ? null : IdentityUuidSchema.parse(input.profileId),
  ])
}
