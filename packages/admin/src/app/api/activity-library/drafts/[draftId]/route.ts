import { getActivityDraft, privateResponse, saveActivityDraft } from '@/server/activity-library'

export const dynamic = 'force-dynamic'
type Context = { params: Promise<{ draftId: string }> }
export async function GET(_: Request, context: Context) {
  const { draftId } = await context.params
  return privateResponse(await getActivityDraft(draftId))
}
export async function PUT(request: Request, context: Context) {
  const { draftId } = await context.params
  const body = await request.json().catch(() => null)
  return privateResponse(await saveActivityDraft(draftId, body))
}
