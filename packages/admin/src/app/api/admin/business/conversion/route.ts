import { NextResponse } from 'next/server'
import { businessWindow } from '@/lib/business-window'
import { getCampaignConversion } from '@/server/business-metrics'
import { forwardUpstream } from '@/server/forward'
import { requireLocalAdminSession } from '@/server/local-admin-session'

export const dynamic = 'force-dynamic'

/**
 * Visitas e compras por origem (Lote 12). A chamada ao funil é assinada pelo próprio BFF e não
 * leva o login de quem está na tela: por isso esta rota revalida a sessão da equipe (token não
 * vencido, uma renovação, mesma origem) antes de chamar.
 */
export async function GET(request: Request) {
  const session = await requireLocalAdminSession('Acesso exclusivo da equipe.', {
    allowStaff: true,
    signal: request.signal,
  })
  if (session instanceof NextResponse) {
    session.headers.set('cache-control', 'private, no-store')
    return session
  }
  const window = businessWindow(new URL(request.url).searchParams, new Date(), 92)
  const result = forwardUpstream(await getCampaignConversion(window))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
