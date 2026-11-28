import { requireParentGateAccountOnly } from '@/server/parent-gate'
import { shell } from '@/server/shell'

// Chaves dos pais de UM filho (aba Limites; Famílias e Escolas, lote 2). EXCLUSIVO dos pais:
// sessão da CONTA, sem suporte; o BFF confere que o perfil é da conta e o members confere de novo.
export const GET = requireParentGateAccountOnly(shell.routes.parentChildControls.GET)
export const PUT = requireParentGateAccountOnly(shell.routes.parentChildControls.PUT)
