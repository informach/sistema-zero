import { guardianPairs } from '@/server/activity-player'

export function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return guardianPairs.list.GET(request, {
    params: params.then(({ id }) => ({ profileId: id })),
  })
}
