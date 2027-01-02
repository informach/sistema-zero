import { getEnv } from '@/lib/env'
import { clientForwardHeaders } from '@/server/gateway'
export async function POST(request: Request) {
  const reply = (ok: boolean, status: number) =>
    Response.json({ ok }, { status, headers: { 'Cache-Control': 'private, no-store' } })
  if (
    !request.headers.get('content-type')?.startsWith('application/json') ||
    Number(request.headers.get('content-length')) > 1024
  )
    return reply(false, 400)
  const body: unknown = await request.json().catch(() => null)
  if (
    !body ||
    typeof body !== 'object' ||
    !('token' in body) ||
    typeof body.token !== 'string' ||
    !/^[\w-]{1,360}\.[\w-]{43}$/.test(body.token)
  )
    return reply(false, 404)
  try {
    const response = await fetch(
      new URL('/members/public/plan-reminders/stop', getEnv().GATEWAY_URL),
      {
        method: 'POST',
        cache: 'no-store',
        redirect: 'error',
        signal: AbortSignal.timeout(8000),
        headers: { 'content-type': 'application/json', ...(await clientForwardHeaders()) },
        body: JSON.stringify({ token: body.token }),
      },
    )
    const payload: unknown = await response.json()
    const ok =
      response.ok &&
      !!payload &&
      typeof payload === 'object' &&
      'ok' in payload &&
      payload.ok === true
    return reply(ok, ok ? 200 : response.status === 404 ? 404 : 503)
  } catch {
    return reply(false, 503)
  }
}
