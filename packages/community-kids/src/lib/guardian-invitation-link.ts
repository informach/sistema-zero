import { GuardianInvitationTokenSchema } from '@sistemazero/core/family-identity/guardian-management'
import { z } from 'zod'

export const GUARDIAN_INVITATION_DESTINATION = '/pais/responsaveis/convite'
export const GUARDIAN_INVITATION_LOGIN = `/login/responsavel?next=${encodeURIComponent(GUARDIAN_INVITATION_DESTINATION)}`
const KEY = 'sz:guardian-invitation:v1',
  MAX_AGE_MS = 60 * 60 * 1000,
  Stored = z.strictObject({
    token: GuardianInvitationTokenSchema,
    storedAt: z.number().int().nonnegative(),
  })
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** Fragment-only link: browsers do not send the invitation secret as a URL path/query. */
export function guardianInvitationLink(origin: string, token: string) {
  const url = new URL('/convite/responsavel', origin)
  url.hash = new URLSearchParams({ token: GuardianInvitationTokenSchema.parse(token) }).toString()
  return url.toString()
}
export function forgetGuardianInvitation(storage: Store) {
  storage.removeItem(KEY)
}
export function readGuardianInvitation(storage: Store, now = Date.now()) {
  const raw = storage.getItem(KEY)
  if (raw === null) return null
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch (cause) {
    if (!(cause instanceof SyntaxError)) throw cause
    storage.removeItem(KEY)
    return null
  }
  const value = Stored.safeParse(parsed)
  if (
    !value.success ||
    !Number.isFinite(now) ||
    now < value.data.storedAt ||
    now - value.data.storedAt >= MAX_AGE_MS
  ) {
    storage.removeItem(KEY)
    return null
  }
  return value.data.token
}
export function captureGuardianInvitation(storage: Store, hash: string, now = Date.now()) {
  if (!hash) return readGuardianInvitation(storage, now)
  storage.removeItem(KEY)
  if (!Number.isFinite(now) || now < 0 || hash.length > 128) return null
  const params = new URLSearchParams(hash.replace(/^#/, '')),
    keys = [...params.keys()],
    value = GuardianInvitationTokenSchema.safeParse(params.get('token'))
  if (keys.length !== 1 || keys[0] !== 'token' || !value.success) return null
  storage.setItem(KEY, JSON.stringify({ token: value.data, storedAt: now }))
  return value.data
}
