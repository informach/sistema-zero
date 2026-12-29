import { shell } from '@/server/shell'

// MP-47: as salas abertas pela criança e as salas em que ela joga (o serviço confere a guarda).
export const { GET } = shell.routes.multiplayerGuardianRooms.rooms
