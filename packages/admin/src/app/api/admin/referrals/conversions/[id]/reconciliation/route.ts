import { forwardUpstream } from '@/server/forward'
import { bonusReconciliation } from '@/server/referrals'
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  return forwardUpstream(await bonusReconciliation((await params).id))
}
