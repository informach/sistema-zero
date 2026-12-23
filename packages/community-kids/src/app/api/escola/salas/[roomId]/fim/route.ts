import { shell } from '@/server/shell'

// Multiplayer na escola: quem abriu a sala encerra.
export const { POST } = shell.routes.schoolMultiplayer.close
