import { forwardUpstream } from '@/server/forward'
import { confirmAdminStepUp } from '@/server/session-step-up'

export const dynamic = 'force-dynamic'
/** Lote V7b-admin: confirmar a identidade (senha ou código) antes dos passos sensíveis. */
export async function POST(request: Request) {
  const result = forwardUpstream(await confirmAdminStepUp(await request.json().catch(() => null)))
  result.headers.set('cache-control', 'private, no-store')
  return result
}
