import { shell } from '@/server/shell'

// Quem hospeda aprova ou recusa um pedido (`aprovar` ou `recusar`), Etapa 5.3a.
export const { POST } = shell.routes.multiplayer.decideAdmission
