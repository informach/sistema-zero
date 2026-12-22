import { shell } from '@/server/shell'

// Quem está na sala, só para quem hospeda ("Na sala", com "Tirar da sala").
export const { GET } = shell.routes.multiplayer.roomParticipants
