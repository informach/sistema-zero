import { shell } from '@/server/shell'

// Os pedidos da criança para salas de outra família que esperam o responsável (Etapa 5.3b).
export const { GET } = shell.routes.multiplayer.guardianAdmissions
