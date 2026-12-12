import { shell } from '@/server/shell'

// Quem hospeda expulsa uma pessoa da sala (Etapa 5.3c); ela fica bloqueada nesta sala.
export const { POST } = shell.routes.multiplayer.kickParticipant
