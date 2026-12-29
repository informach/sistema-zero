import { getAiSpend } from '@/server/ai-providers'
import { forwardUpstream } from '@/server/forward'

export async function GET() {
  return forwardUpstream(await getAiSpend())
}
