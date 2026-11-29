import { requireParentGateAccountOnly } from '@/server/parent-gate'
import { shell } from '@/server/shell'

// "Tenho um código" (Conta, lote 15): o código normalizado vira o endereço da inscrição.
export const POST = requireParentGateAccountOnly(shell.routes.parentCodeSubmit.POST)
