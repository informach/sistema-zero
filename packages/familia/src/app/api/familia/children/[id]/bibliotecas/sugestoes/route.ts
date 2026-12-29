import { guardianLibraries } from '@/server/activity-player'

type Context = { params: Promise<{ id: string }> }

const forChild = ({ params }: Context) => ({
  params: params.then(({ id }) => ({ profileId: id })),
})

export function GET(request: Request, context: Context) {
  return guardianLibraries.suggestions.GET(request, forChild(context))
}

export function POST(request: Request, context: Context) {
  return guardianLibraries.suggestions.POST(request, forChild(context))
}
