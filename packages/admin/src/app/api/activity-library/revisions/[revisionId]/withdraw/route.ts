import { privateResponse, withdrawActivityRevision } from '@/server/activity-library'

export const dynamic = 'force-dynamic'
type Context = { params: Promise<{ revisionId: string }> }
export async function POST(request: Request, context: Context) {
  const { revisionId } = await context.params
  const body = await request.json().catch(() => null)
  return privateResponse(await withdrawActivityRevision(revisionId, body))
}
