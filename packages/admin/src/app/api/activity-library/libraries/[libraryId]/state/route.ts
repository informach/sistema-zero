import { changeActivityLibraryState, privateResponse } from '@/server/activity-library'

export const dynamic = 'force-dynamic'
type Context = { params: Promise<{ libraryId: string }> }
export async function POST(request: Request, context: Context) {
  const { libraryId } = await context.params
  const body = await request.json().catch(() => null)
  return privateResponse(await changeActivityLibraryState(libraryId, body))
}
