import { NextResponse } from 'next/server'
import { isAdminRole } from '@/lib/types'
import { forwardUpstream } from '@/server/forward'
import { getSession } from '@/server/session'
import { getWeeklySignalsPage } from '@/server/weekly-review'

export const dynamic = 'force-dynamic'

const HEADERS = { 'cache-control': 'private, no-store' }

async function teamSession() {
  const session = await getSession()
  return session && isAdminRole(session.role) && session.status === 'active' ? session : null
}

const forbidden = () =>
  NextResponse.json(
    { error: { code: 'FORBIDDEN', message: 'Sem acesso.' } },
    { status: 403, headers: HEADERS },
  )

/** Os sinais da semana (lidos agora se aberta) e os da semana anterior fechada. */
export async function GET(_request: Request, context: { params: Promise<{ week: string }> }) {
  const session = await teamSession()
  if (!session) return forbidden()
  const { week } = await context.params
  const result = forwardUpstream(await getWeeklySignalsPage(week))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
