import { shell } from '@/server/shell'

// MP-47: o responsável encerra a sala aberta com um jogo da criança.
export const { POST } = shell.routes.multiplayerGuardianRooms.close
