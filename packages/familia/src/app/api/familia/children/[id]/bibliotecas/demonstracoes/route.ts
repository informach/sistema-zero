import { guardianLibraries } from '@/server/activity-player'

type Context = { params: Promise<{ id: string }> }

/** "Experimentar como adulto": abre (ou reabre) a demonstração do responsável. */
export function POST(request: Request, { params }: Context) {
  return guardianLibraries.demoOpen.POST(request, {
    params: params.then(({ id }) => ({ profileId: id })),
  })
}

/** Own works remain discoverable during continuity, independently of new-library starts. */
export function GET(request: Request, { params }: Context) {
  return guardianLibraries.demoList.GET(request, {
    params: params.then(({ id }) => ({ profileId: id })),
  })
}
