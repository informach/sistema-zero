import { shell } from '@/server/shell'

// Multiplayer na escola: quem abriu a sala tira um colega dela.
export const { POST } = shell.routes.schoolMultiplayer.kickParticipant
