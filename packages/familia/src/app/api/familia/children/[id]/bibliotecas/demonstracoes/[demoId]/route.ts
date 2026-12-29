import { guardianLibraries } from '@/server/activity-player'

type Context = { params: Promise<{ id: string; demoId: string }> }

export function GET(request: Request, { params }: Context) {
  return guardianLibraries.demo.GET(request, {
    params: params.then(({ id, demoId }) => ({ profileId: id, demoId })),
  })
}
