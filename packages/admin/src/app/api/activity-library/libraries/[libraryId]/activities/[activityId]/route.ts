import { getLibraryActivity, privateResponse } from '@/server/activity-library'
export const dynamic = 'force-dynamic'
export async function GET(
  _: Request,
  { params }: { params: Promise<{ libraryId: string; activityId: string }> },
) {
  const { libraryId, activityId } = await params
  return privateResponse(await getLibraryActivity(libraryId, activityId))
}
