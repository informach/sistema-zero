import { NextResponse } from 'next/server'
import { cursoDeRetorno } from '@/lib/entrada-curso'
import { getEnv } from '@/lib/env'
import { loginHref } from '@/lib/login-next'
import { shell } from '@/server/shell'

// Somente uma solicitação de código. O acesso continua exigindo a sessão do Auth
// e a autorização do Members. Nenhum e-mail ou código de acesso vai na URL.
export async function POST(req: Request) {
  const environment = process.env.RAILWAY_ENVIRONMENT_NAME
  if (environment !== 'production' && environment !== 'staging')
    return new Response(null, { status: 404 })
  const origin = req.headers.get('origin')
  const trusted = getEnv().FUNNEL_URL
  if (
    !origin ||
    ((environment !== 'staging' || origin !== 'https://funnel-staging-c4a5.up.railway.app') &&
      (!trusted || origin !== new URL(trusted).origin))
  )
    return new Response(null, { status: 403 })
  const form = await req.formData()
  const next = String(form.get('next'))
  if (!cursoDeRetorno(next)) return new Response(null, { status: 400 })
  const email = String(form.get('email') ?? '').trim()
  const target = new URL(loginHref(next), getEnv().APP_PUBLIC_URL ?? req.url)
  const sent = await shell.routes.authOtpRequest.POST(
    new Request(req.url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, purpose: 'sign_in' }),
    }),
  )
  if (!sent.ok) {
    target.searchParams.set('erro', sent.status === 429 ? 'limite' : 'codigo')
    return NextResponse.redirect(target, 303)
  }
  const id = crypto.randomUUID()
  target.searchParams.set('pedido', id)
  const res = NextResponse.redirect(target, 303)
  res.cookies.set('entrada-curso', JSON.stringify({ email, id, next }), {
    httpOnly: true,
    sameSite: 'lax',
    secure: target.protocol === 'https:',
    maxAge: 300,
    path: '/login',
  })
  res.headers.set('Cache-Control', 'private, no-store')
  return res
}
