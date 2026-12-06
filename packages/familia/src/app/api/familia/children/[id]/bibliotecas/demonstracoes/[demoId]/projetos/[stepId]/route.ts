import { guardianLibraries } from '@/server/activity-player'

type Context = { params: Promise<{ id: string; demoId: string; stepId: string }> }

const forDemo = ({ params }: Context) => ({
  params: params.then(({ id, demoId, stepId }) => ({ profileId: id, demoId, stepId })),
})

export function GET(request: Request, context: Context) {
  return guardianLibraries.demoProject.GET(request, forDemo(context))
}

export function POST(request: Request, context: Context) {
  return guardianLibraries.demoProject.POST(request, forDemo(context))
}
