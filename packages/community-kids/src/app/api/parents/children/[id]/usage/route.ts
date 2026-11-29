import { requireParentGateAccountOnly } from '@/server/parent-gate'
import { shell } from '@/server/shell'

// Tempo de uso de UM filho (aba Limites; Famílias e Escolas, lote 4). EXCLUSIVO dos pais: sessão da
// CONTA, sem suporte; o BFF confere que o perfil é da conta e o members confere de novo.
export const GET = requireParentGateAccountOnly(shell.routes.parentChildUsage.GET)
