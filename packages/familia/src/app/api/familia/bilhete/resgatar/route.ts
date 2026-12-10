import { schoolTicketRoutes } from '@/server/school-routes'

// O primeiro acesso com o bilhete (lote F, F2): liga um perfil da família ou assume o da escola. O
// Auth pede login de até 15 minutos (`PARENT_REAUTH_REQUIRED`); depois de ligar, a matrícula é
// corrigida no serviço das escolas.
export const { POST } = schoolTicketRoutes.redeem
