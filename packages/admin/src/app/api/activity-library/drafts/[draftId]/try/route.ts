import { getActivityDraft } from '@/server/activity-library'
import { createActivityTryHandlers } from '@/server/activity-try-handlers'

export const dynamic = 'force-dynamic'
type Context = { params: Promise<{ draftId: string }> }
const handlers = createActivityTryHandlers(getActivityDraft)
export async function GET(_: Request, context: Context) {
  return handlers.GET((await context.params).draftId)
}
export async function POST(request: Request, context: Context) {
  return handlers.POST((await context.params).draftId, request)
}
