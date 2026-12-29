import {
  listEditorialReviews,
  privateResponse,
  recordEditorialReview,
} from '@/server/activity-library'

export const dynamic = 'force-dynamic'
type Context = { params: Promise<{ previewId: string }> }
export async function GET(_: Request, context: Context) {
  const { previewId } = await context.params
  return privateResponse(await listEditorialReviews(previewId))
}
export async function POST(request: Request, context: Context) {
  const { previewId } = await context.params
  const body = await request.json().catch(() => null)
  return privateResponse(await recordEditorialReview(previewId, body))
}
