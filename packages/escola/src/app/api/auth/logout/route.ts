// Atalho: a lógica vive no @sistemazero/member-shell (createShellRoutes). Sair: encerra a sessão no Auth e apaga os cookies sz_escola.
import { shell } from '@/server/shell'

export const { POST } = shell.routes.authLogout
