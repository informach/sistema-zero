import 'server-only'
import { GUEST_SESSION_EXCHANGE_PATH } from '@sistemazero/core/family-identity/sponsored-play'
import { getEnv } from '@sistemazero/member-shell/lib/env'
import { bearerGatewayFetch, publicAuthPost } from '@sistemazero/member-shell/server/gateway'
import { cookies } from 'next/headers'
import { expireCookieOptions, prefixedCookieName } from '@/lib/cookies'
import { createGuestPlayRoutes } from './guest-play'
import { shell } from './shell-context'

/**
 * O cookie PRÓPRIO da sessão do convidado (MP-46), separado dos cookies da sessão do app: o proxy
 * e o `getSession` nunca o leem. `httpOnly`, `SameSite=Lax` e, em produção, `__Host-`.
 */
const PROD = process.env.NODE_ENV === 'production'
export const GUEST_COOKIE = prefixedCookieName('sz_kids_convidado', PROD)

export const guestPlay = createGuestPlayRoutes({
  async readToken() {
    return (await cookies()).get(GUEST_COOKIE)?.value ?? null
  },
  async writeToken(token, expiresAt) {
    const seconds = Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000)
    ;(await cookies()).set(GUEST_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: PROD,
      path: '/',
      maxAge: Math.max(0, Math.min(seconds, 24 * 60 * 60)),
    })
  },
  async clearToken() {
    ;(await cookies()).set(GUEST_COOKIE, '', expireCookieOptions(PROD))
  },
  exchange: (code) => publicAuthPost(GUEST_SESSION_EXCHANGE_PATH, { code }),
  gateway: (path, opts, bearer) =>
    bearerGatewayFetch(
      path,
      { method: opts.method ?? 'GET', ...(opts.body === undefined ? {} : { body: opts.body }) },
      bearer,
    ),
  socketUrl: () => getEnv().MULTIPLAYER_SOCKET_URL,
  members: shell.members,
})

/** Há uma sessão de convidado neste aparelho? (só a presença do cookie; a borda confere). */
export async function hasGuestCookie(): Promise<boolean> {
  return Boolean((await cookies()).get(GUEST_COOKIE)?.value)
}
