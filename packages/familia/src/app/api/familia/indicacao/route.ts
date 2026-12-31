import { sanitizeReferralCode } from '@sistemazero/core/referrals'
import { isSameOriginRequest } from '@sistemazero/member-shell/lib/csrf'
import { isOwnCheckoutSession } from '@/server/own-checkout'
import { requireParentGateAccountOnly } from '@/server/parent-gate'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

export const POST = requireParentGateAccountOnly(async (request: Request) => {
  const session = await getSession()
  if (
    !isOwnCheckoutSession(session) ||
    session.id !== request.headers.get('x-sz-viewer') ||
    !isSameOriginRequest({
      secFetchSite: request.headers.get('sec-fetch-site'),
      origin: request.headers.get('origin'),
      host:
        request.headers.get('x-forwarded-host') ??
        request.headers.get('host') ??
        new URL(request.url).host,
    })
  )
    return new Response(null, { status: 403 })
  const code =
    request.headers.get('content-type')?.startsWith('application/json') &&
    sanitizeReferralCode((await request.json().catch(() => null))?.code)
  if (!code) return new Response(null, { status: 400 })
  const result = await shell.gateway
    .gatewayFetch('/referrals/me/family-origin', { method: 'POST', body: { code } })
    .catch(() => null)
  return new Response(null, { status: result?.status === 200 ? 204 : 503 })
})
