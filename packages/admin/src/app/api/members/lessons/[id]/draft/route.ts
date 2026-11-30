import { preparePintaLessonModelCommand } from '@sistemazero/member-shell/routes/pinta-lesson-model-upload'
import { NextResponse } from 'next/server'
import { forwardUpstream } from '@/server/forward'
import { gatewayFetch } from '@/server/gateway'
import { requireMediaSession } from '@/server/media'
import { r2PresignTeachingModelGet } from '@/server/r2'

type Context = { params: Promise<{ id: string }> }
export async function GET(_request: Request, { params }: Context) {
  const { id } = await params
  return forwardUpstream(
    await gatewayFetch(`/members/admin/lessons/${encodeURIComponent(id)}/draft`),
  )
}
export async function PATCH(request: Request, { params }: Context) {
  const { id } = await params
  let body: unknown = await request.json().catch(() => null)
  if (
    body &&
    typeof body === 'object' &&
    'change' in body &&
    body.change &&
    typeof body.change === 'object' &&
    'type' in body.change &&
    body.change.type === 'pinta-model'
  ) {
    const user = await requireMediaSession()
    if (user instanceof NextResponse) return user
    const authorized = await gatewayFetch(
      '/members/admin/lessons/' + encodeURIComponent(id) + '/draft',
      { signal: request.signal },
    )
    if (authorized.status !== 200) return forwardUpstream(authorized)
    try {
      body = await preparePintaLessonModelCommand(body, r2PresignTeachingModelGet, request.signal)
    } catch {
      return NextResponse.json(
        {
          error: {
            code: request.signal.aborted ? 'REQUEST_ABORTED' : 'PINTA_MODEL_UNAVAILABLE',
            message: 'Não foi possível confirmar o modelo completo. A edição foi mantida.',
          },
        },
        {
          status: request.signal.aborted ? 499 : 503,
          headers: { 'cache-control': 'private, no-store' },
        },
      )
    }
  }
  return forwardUpstream(
    await gatewayFetch(`/members/admin/lessons/${encodeURIComponent(id)}/draft`, {
      method: 'PATCH',
      signal: request.signal,
      body,
    }),
  )
}
