import { forwardUpstream } from '@/server/forward'
import { gatewayFetch } from '@/server/gateway'

/** E6 (Sistema Zero Escola): as referências da BNCC da aula (ler e trocar a lista inteira). */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return forwardUpstream(
    await gatewayFetch(`/members/admin/lessons/${encodeURIComponent(id)}/curriculum-refs`),
  )
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body: unknown = await request.json().catch(() => null)
  return forwardUpstream(
    await gatewayFetch(`/members/admin/lessons/${encodeURIComponent(id)}/curriculum-refs`, {
      method: 'PUT',
      body,
    }),
  )
}
