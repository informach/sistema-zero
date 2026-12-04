import { NextResponse } from 'next/server'
import { isAdminRole } from '@/lib/types'
import { forwardUpstream } from '@/server/forward'
import { getSession } from '@/server/session'
import { closeWeeklyReview } from '@/server/weekly-review'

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

/** Fecha a semana com os sinais lidos agora pelo BFF; a tela não manda números. */
export async function POST(_request: Request, context: { params: Promise<{ week: string }> }) {
  const session = await teamSession()
  if (!session) return forbidden()
  const { week } = await context.params
  const result = forwardUpstream(await closeWeeklyReview(week))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
