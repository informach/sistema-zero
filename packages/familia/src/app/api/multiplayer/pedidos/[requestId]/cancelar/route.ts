import { shell } from '@/server/shell'

// MP-45/MP-46: o adulto cancela o próprio pedido que ainda espera ("Cancelar o pedido").
export const { POST } = shell.routes.multiplayer.cancelAdmission
