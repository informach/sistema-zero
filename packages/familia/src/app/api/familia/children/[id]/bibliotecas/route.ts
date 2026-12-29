import { guardianLibraries } from '@/server/activity-player'

export function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return guardianLibraries.catalogue.GET(request, {
    params: params.then(({ id }) => ({ profileId: id })),
  })
}
