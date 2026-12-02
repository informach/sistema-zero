import { listLibraryActivities, privateResponse } from '@/server/activity-library'

export const dynamic = 'force-dynamic'
type Context = { params: Promise<{ libraryId: string }> }
export async function GET(_: Request, context: Context) {
  const { libraryId } = await context.params
  return privateResponse(await listLibraryActivities(libraryId))
}
