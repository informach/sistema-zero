import { shell } from '@/server/shell'

// Desfaz um vínculo de confiança: vale na hora, e quem entrou por ele sai da sala (Etapa 5.3b).
export const { POST } = shell.routes.multiplayer.guardianRevokeTrustedLink
