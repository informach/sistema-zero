import { NextResponse } from 'next/server'
import { isAdminRole } from '@/lib/types'
import { forwardUpstream } from '@/server/forward'
import { getSession } from '@/server/session'
import { getWeeklyReview } from '@/server/weekly-review'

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

/** A Revisão da semana (Lote 14): a semana, com os combinados e os aprendizados. */
export async function GET(_request: Request, context: { params: Promise<{ week: string }> }) {
  const session = await teamSession()
  if (!session) return forbidden()
  const { week } = await context.params
  const result = forwardUpstream(await getWeeklyReview(week))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
