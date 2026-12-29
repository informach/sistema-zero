import { shell } from '@/server/shell'

// Multiplayer na escola: quem abriu a sala aprova ou recusa o pedido do colega.
export const { POST } = shell.routes.schoolMultiplayer.decideAdmission
