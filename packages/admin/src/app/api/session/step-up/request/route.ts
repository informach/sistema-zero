import { handleAdminStepUp } from '@/server/session-step-up-routes'

export const dynamic = 'force-dynamic'
/** Lote V7b-admin: pede o código de confirmação ao e-mail da própria conta. */
export async function POST(request: Request) {
  return handleAdminStepUp(request, 'request')
}
