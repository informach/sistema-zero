import { shell } from '@/server/shell'

// Quem hospeda encerra a sala online.
export const { POST } = shell.routes.multiplayer.close
