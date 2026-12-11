import { handleAdminStepUp } from '@/server/session-step-up-routes'

export const dynamic = 'force-dynamic'
/** Lote V7b-admin: confirmar a identidade (senha ou código) antes dos passos sensíveis. */
export async function POST(request: Request) {
  return handleAdminStepUp(request, 'confirm')
}
