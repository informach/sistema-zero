import { shell } from '@/server/shell'

// Apagar um convidado gratuito: o código e a sessão dele param na hora (Etapa 5.4).
export const { DELETE } = shell.routes.multiplayer.guest
