import { shell } from '@/server/shell'

// Denunciar a sala com um motivo pronto, sem texto livre (Etapa 5.3c).
export const { POST } = shell.routes.multiplayer.reportRoom
