import { shell } from '@/server/shell'

// Pedidos de entrada esperando, só para quem hospeda (Etapa 5.3a).
export const { GET } = shell.routes.multiplayer.pendingAdmissions
