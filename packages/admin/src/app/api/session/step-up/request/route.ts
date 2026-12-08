import { forwardUpstream } from '@/server/forward'
import { requestAdminStepUpCode } from '@/server/session-step-up'

export const dynamic = 'force-dynamic'
/** Lote V7b-admin: pede o código de confirmação ao e-mail da própria conta. */
export async function POST() {
  const result = forwardUpstream(await requestAdminStepUpCode())
  result.headers.set('cache-control', 'private, no-store')
  return result
}
