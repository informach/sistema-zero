import { requireParentGateAccountOnly } from '@/server/parent-gate'
import { shell } from '@/server/shell'

// "Cancelar o plano": o pedido guardado, a assinatura do plano e, marcados, os perfis extras.
export const POST = requireParentGateAccountOnly(shell.routes.familyPlanCancel.POST)
