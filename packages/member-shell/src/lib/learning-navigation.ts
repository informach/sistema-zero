import type { UrlObject } from 'node:url'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { isLearningProfilePath } from './learning-profile-path'
import { LEARNING_PROFILE_QUERY, withLearningProfileHref } from './learning-profile-selection'

export { isLearningProfilePath } from './learning-profile-path'

function explicitProfile(values: readonly unknown[]): string | undefined {
  if (!values.length) return undefined
  if (values.length !== 1) throw new TypeError('Seleção de histórico duplicada.')
  return IdentityUuidSchema.parse(values[0])
}

/** Per-link navigation intent. Switching physical subjects needs a new document and new queues. */
export function learningNavigationTarget(
  href: string | UrlObject,
  currentProfileId: string | null,
  currentPath = '/',
): { href: string | UrlObject; profileId: string | null; documentNavigation: boolean } {
  if (typeof href === 'string') {
    // Absolute HTTP links may point back into this app. A full document avoids retaining a
    // different profile's layout without adding private selection to an external destination.
    if (/^https?:/i.test(href) || href.startsWith('//'))
      return { href, profileId: null, documentNavigation: true }
    if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('//') || href.startsWith('#'))
      return { href, profileId: currentProfileId, documentNavigation: false }
    const url = new URL(href, `https://document.invalid${currentPath}`),
      explicit = explicitProfile(url.searchParams.getAll(LEARNING_PROFILE_QUERY)),
      selected = isLearningProfilePath(url.pathname) ? (explicit ?? currentProfileId) : null
    return {
      href: withLearningProfileHref(href, selected),
      profileId: selected,
      documentNavigation: selected !== currentProfileId,
    }
  }
  if (href.protocol || href.host || href.hostname || href.auth || href.slashes) {
    const network = !href.protocol || /^https?:$/i.test(href.protocol)
    return { href, profileId: network ? null : currentProfileId, documentNavigation: network }
  }
  if (!href.pathname && href.query == null && href.search == null && href.hash)
    return { href, profileId: currentProfileId, documentNavigation: false }
  const pathname = new URL(href.pathname ?? currentPath, `https://document.invalid${currentPath}`)
      .pathname,
    query = href.query,
    textQuery = href.search ?? (typeof query === 'string' ? query : null),
    params = textQuery === null ? null : new URLSearchParams(textQuery),
    value = query && typeof query === 'object' ? query[LEARNING_PROFILE_QUERY] : undefined,
    values =
      params?.getAll(LEARNING_PROFILE_QUERY) ??
      (value === undefined ? [] : Array.isArray(value) ? value : [value]),
    explicit = explicitProfile(values),
    selected = isLearningProfilePath(pathname) ? (explicit ?? currentProfileId) : null
  if (params) {
    params.delete(LEARNING_PROFILE_QUERY)
    if (selected !== null) params.set(LEARNING_PROFILE_QUERY, selected)
    const search = params.toString()
    return {
      href: { ...href, query: undefined, search: search ? `?${search}` : '' },
      profileId: selected,
      documentNavigation: selected !== currentProfileId,
    }
  }
  const nextQuery = { ...(query && typeof query === 'object' ? query : {}) }
  delete nextQuery[LEARNING_PROFILE_QUERY]
  if (selected !== null) nextQuery[LEARNING_PROFILE_QUERY] = selected
  return {
    href: { ...href, query: nextQuery },
    profileId: selected,
    documentNavigation: selected !== currentProfileId,
  }
}
