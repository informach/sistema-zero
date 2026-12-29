import { requireParentGateAccountOnly } from '@/server/parent-gate'
import { shell } from '@/server/shell'

// Chaves dos pais de UM filho (aba Limites; Famílias e Escolas, lote 2). EXCLUSIVO dos pais:
// própria sessão, sem suporte; Members/Auth confere a guarda atual com manage_consents.
export const GET = requireParentGateAccountOnly(shell.routes.parentChildControls.GET)
export const PUT = requireParentGateAccountOnly(shell.routes.parentChildControls.PUT)
