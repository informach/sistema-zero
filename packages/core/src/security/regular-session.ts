/** Original expiry of the verified access JWT; never a renewed current-authority proof. */
export const SESSION_EXPIRATION_HEADER = 'x-auth-session-expires-at'

/** Signed ID of the persisted regular refresh family; never a Kids or desktop session. */
export const REGULAR_SESSION_HEADER = 'x-auth-regular-session-id'
export function parseRegularSessionId(value: unknown): string | null {
  return typeof value === 'string' &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)
    ? value.toLowerCase()
    : null
}
