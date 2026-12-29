import { shell } from '@/server/shell'

// MP-47: o responsável tira a criança da sala de outra pessoa (só ela sai).
export const { POST } = shell.routes.multiplayerGuardianRooms.remove
