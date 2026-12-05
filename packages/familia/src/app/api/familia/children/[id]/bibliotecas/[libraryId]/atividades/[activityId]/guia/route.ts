import { guardianLibraries } from '@/server/activity-player'

export function GET(
  request: Request,
  { params }: { params: Promise<{ id: string; libraryId: string; activityId: string }> },
) {
  return guardianLibraries.guide.GET(request, {
    params: params.then(({ id, libraryId, activityId }) => ({
      profileId: id,
      libraryId,
      activityId,
    })),
  })
}
