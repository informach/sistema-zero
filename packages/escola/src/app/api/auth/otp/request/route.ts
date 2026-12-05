// Atalho: a lógica vive no @sistemazero/member-shell (createShellRoutes). Pede o código de entrar por e-mail.
import { shell } from '@/server/shell'

export const { POST } = shell.routes.authOtpRequest
