import { shell } from '@/server/shell'

// Multiplayer na escola: os pedidos que esperam quem abriu a sala.
export const { GET } = shell.routes.schoolMultiplayer.pendingAdmissions
