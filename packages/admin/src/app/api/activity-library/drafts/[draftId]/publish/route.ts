import { privateResponse, publishActivityDraft } from '@/server/activity-library'

export const dynamic = 'force-dynamic'
type Context = { params: Promise<{ draftId: string }> }
export async function POST(request: Request, context: Context) {
  const { draftId } = await context.params
  const body = await request.json().catch(() => null)
  return privateResponse(await publishActivityDraft(draftId, body))
}
