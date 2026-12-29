import { forwardUpstream } from '@/server/forward'
import { bonusReconciliation } from '@/server/referrals'
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; action: string }> },
) {
  const { id, action } = await params
  if (action !== 'refresh' && action !== 'review' && action !== 'settle')
    return Response.json(
      { error: { code: 'NOT_FOUND', message: 'Ação não encontrada' } },
      { status: 404 },
    )
  const body: unknown = await request.json().catch(() => null)
  if (body === null)
    return Response.json(
      { error: { code: 'VALIDATION_ERROR', message: 'Requisição inválida' } },
      { status: 400 },
    )
  return forwardUpstream(await bonusReconciliation(id, action, body))
}
