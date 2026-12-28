import { familyApprovalScope, registerFamilyPriceApproval } from '@/server/family-catalog'
import { forwardUpstream } from '@/server/forward'

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  if (!body || body.scope !== familyApprovalScope()) {
    return Response.json(
      {
        error: {
          code: 'APPROVAL_SCOPE_MISMATCH',
          message: 'O aceite não corresponde ao ambiente. Recarregue o catálogo.',
        },
      },
      { status: 400, headers: { 'cache-control': 'private, no-store' } },
    )
  }
  const result = forwardUpstream(await registerFamilyPriceApproval(body))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
