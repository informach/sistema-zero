import { shell } from '@/server/shell'

// O responsável aprova (e pode confiar em quem convidou) ou recusa o pedido da criança (Etapa 5.3b).
export const { POST } = shell.routes.multiplayer.guardianDecideAdmission
