import { readRefundRequest } from '@/lib/refund-request'
import { forwardUpstream } from '@/server/forward'
import { refundPayment } from '@/server/payments'

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const request = readRefundRequest(await req.text().catch(() => ''))
  if (request.kind === 'invalid')
    return Response.json(
      { error: { code: 'VALIDATION_ERROR', message: 'Conferência do estorno inválida.' } },
      { status: 400 },
    )
  return forwardUpstream(
    await refundPayment(id, request.kind === 'acknowledged' ? request.body : undefined),
  )
}
