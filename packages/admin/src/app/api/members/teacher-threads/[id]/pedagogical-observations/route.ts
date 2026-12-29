import { readJsonBodyWithLimit } from '@sistemazero/core/http'
import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { PedagogicalObservationSaveSchema } from '@sistemazero/core/pedagogical-observations'
import { forwardUpstream } from '@/server/forward'
import { gatewayFetch } from '@/server/gateway'

type Context = { params: Promise<{ id: string }> }
export async function GET(request: Request, { params }: Context) {
  const { id } = await params
  if (!IdentityUuidSchema.safeParse(id).success)
    return Response.json({ error: { code: 'INVALID_INPUT' } }, { status: 400 })
  return forwardUpstream(
    await gatewayFetch(`/members/admin/teacher-threads/${id}/pedagogical-observations`, {
      signal: request.signal,
    }),
  )
}
export async function POST(request: Request, { params }: Context) {
  const { id } = await params
  if (!IdentityUuidSchema.safeParse(id).success)
    return Response.json({ error: { code: 'INVALID_INPUT' } }, { status: 400 })
  let raw: unknown
  try {
    raw = await readJsonBodyWithLimit(request, 64 * 1024, request.signal)
  } catch {
    return Response.json({ error: { code: 'INVALID_INPUT' } }, { status: 400 })
  }
  const command = PedagogicalObservationSaveSchema.safeParse(raw)
  if (!command.success)
    return Response.json(
      { error: { code: 'INVALID_INPUT', message: command.error.issues[0]?.message } },
      { status: 400 },
    )
  return forwardUpstream(
    await gatewayFetch(`/members/admin/teacher-threads/${id}/pedagogical-observations`, {
      method: 'POST',
      body: command.data,
      signal: request.signal,
    }),
  )
}
