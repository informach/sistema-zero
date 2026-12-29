import {
  getActivityLibrary,
  privateResponse,
  updateActivityLibrary,
} from '@/server/activity-library'

export const dynamic = 'force-dynamic'
type Context = { params: Promise<{ libraryId: string }> }
export async function GET(_: Request, context: Context) {
  const { libraryId } = await context.params
  return privateResponse(await getActivityLibrary(libraryId))
}
export async function PATCH(request: Request, context: Context) {
  const { libraryId } = await context.params
  const body = await request.json().catch(() => null)
  return privateResponse(await updateActivityLibrary(libraryId, body))
}
