import { guardianLibraries } from '@/server/activity-player'

export function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; suggestionId: string }> },
) {
  return guardianLibraries.withdraw.POST(request, {
    params: params.then(({ id, suggestionId }) => ({ profileId: id, suggestionId })),
  })
}
