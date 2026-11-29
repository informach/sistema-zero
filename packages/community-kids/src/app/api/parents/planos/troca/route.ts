import { requireParentGateAccountOnly } from '@/server/parent-gate'
import { shell } from '@/server/shell'

// O pedido guardado (guardar, mudar a escolha, desistir), repassado ao funil `plan-change`.
export const POST = requireParentGateAccountOnly(shell.routes.familyPlanChange.POST)
