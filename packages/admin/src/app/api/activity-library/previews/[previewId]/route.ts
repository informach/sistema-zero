import { getActivityPreview, privateResponse } from '@/server/activity-library'

export const dynamic = 'force-dynamic'
type Context = { params: Promise<{ previewId: string }> }
export async function GET(_: Request, context: Context) {
  const { previewId } = await context.params
  return privateResponse(await getActivityPreview(previewId))
}
