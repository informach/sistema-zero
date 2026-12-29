import { requireParentGateAccountOnly } from '@/server/parent-gate'
import { shell } from '@/server/shell'

// Tempo de uso de UM filho (aba Limites; Famílias e Escolas, lote 4). EXCLUSIVO dos pais: sessão da
// própria conta, sem suporte; Members/Auth confere a guarda atual com read_progress.
export const GET = requireParentGateAccountOnly(shell.routes.parentChildUsage.GET)
