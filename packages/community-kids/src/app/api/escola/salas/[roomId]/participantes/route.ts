import { shell } from '@/server/shell'

// Multiplayer na escola: quem está na sala, para quem a abriu.
export const { GET } = shell.routes.schoolMultiplayer.roomParticipants
