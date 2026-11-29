import { shell } from '@/server/shell'

// Batimento do tempo de uso da área da criança (Famílias e Escolas, lote 4): a cada 15 s com a área
// visível. Quem conta e quem fecha é o members (o limite dos pais).
export const { POST } = shell.routes.usageHeartbeat
