import { guardianLibraries } from '@/server/activity-player'

type Context = { params: Promise<{ id: string; demoId: string; materialId: string }> }

export function GET(request: Request, { params }: Context) {
  return guardianLibraries.demoMaterial.GET(request, {
    params: params.then(({ id, demoId, materialId }) => ({ profileId: id, demoId, materialId })),
  })
}
