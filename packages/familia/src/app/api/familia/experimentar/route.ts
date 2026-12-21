import { isSameOriginRequest } from '@sistemazero/member-shell/lib/csrf'
import { NextResponse } from 'next/server'
import { requireParentGateAccountOnly } from '@/server/parent-gate'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'

const headers = { 'cache-control': 'private, no-store' }
async function trial(request: Request) {
  if (
    request.method === 'POST' &&
    (!isSameOriginRequest({
      secFetchSite: request.headers.get('sec-fetch-site'),
      origin: request.headers.get('origin'),
      host:
        request.headers.get('x-forwarded-host') ??
        request.headers.get('host') ??
        new URL(request.url).host,
    }) ||
      request.headers.get('x-sz-viewer') !== (await getSession())?.id)
  )
    return new Response(null, { status: 403, headers })
  const action =
    request.method === 'POST' ? (await request.json().catch(() => null))?.action : undefined
  if (
    request.method === 'POST' &&
    (!request.headers.get('content-type')?.startsWith('application/json') ||
      (action !== 'show' && action !== 'activate'))
  )
    return new Response(null, { status: 400, headers })
  const result = await shell.gateway.gatewayFetch('/members/parents/family-trial', {
    method: action ? 'POST' : 'GET',
    ...(action ? { body: { action } } : {}),
    signal: request.signal,
  })
  return result.status === 200
    ? NextResponse.json(result.body, { headers })
    : new Response(null, { status: 503, headers })
}
export const GET = requireParentGateAccountOnly(trial)
export const POST = requireParentGateAccountOnly(trial)
