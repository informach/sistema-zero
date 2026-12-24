import { shell } from '@/server/shell'

// MP-45: quem está na sala, só para quem hospeda ("Na sala", com "Tirar da sala"). No Família, a
// sala do jogo publicado aberta pelo adulto autor (`/jogar/<id>/sala`).
export const { GET } = shell.routes.multiplayer.roomParticipants
