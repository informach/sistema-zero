import { requireParentGateAccountOnly } from '@/server/parent-gate'
import { shell } from '@/server/shell'

// Os planos da conta (tela Planos, lote 15): o funil `plan-options` pelo BFF. Só o responsável.
export const GET = requireParentGateAccountOnly(shell.routes.familyPlanOptions.GET)
