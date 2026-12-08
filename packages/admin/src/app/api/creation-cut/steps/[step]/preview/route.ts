import { previewCreationCutStep } from '@/server/creation-cut'
import { forwardUpstream } from '@/server/forward'

export const dynamic = 'force-dynamic'
export const maxDuration = 130
export async function POST(request: Request, context: { params: Promise<{ step: string }> }) {
  const { step } = await context.params
  const body = await request.json().catch(() => null)
  const result = forwardUpstream(await previewCreationCutStep(step, body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
