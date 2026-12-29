import { shell } from '@/server/shell'

// Multiplayer na escola: quem pediu cancela o próprio pedido que ainda espera.
export const { POST } = shell.routes.schoolMultiplayer.cancelAdmission
