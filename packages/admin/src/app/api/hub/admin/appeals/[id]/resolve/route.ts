import { forwardUpstream } from '@/server/forward'
import { resolveAppeal } from '@/server/hub'

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const json = await req.json().catch(() => null)
  return forwardUpstream(await resolveAppeal((await ctx.params).id, json))
}
