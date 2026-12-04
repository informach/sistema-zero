import { forwardUpstream } from '@/server/forward'
import { addWeeklyAgreement } from '@/server/weekly-review'

export const dynamic = 'force-dynamic'

export async function POST(request: Request, context: { params: Promise<{ week: string }> }) {
  const { week } = await context.params
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await addWeeklyAgreement(week, body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
