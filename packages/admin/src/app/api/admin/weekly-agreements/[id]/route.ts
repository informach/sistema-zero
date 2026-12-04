import { forwardUpstream } from '@/server/forward'
import { setWeeklyAgreementState } from '@/server/weekly-review'

export const dynamic = 'force-dynamic'

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await setWeeklyAgreementState(id, body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
