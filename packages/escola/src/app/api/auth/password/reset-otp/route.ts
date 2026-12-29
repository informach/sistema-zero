// Atalho: a lógica vive no @sistemazero/member-shell (createShellRoutes), a mesma do Família.
// Consome o código de `purpose: 'password_reset'` e grava a senha nova (`/senha`).
import { shell } from '@/server/shell'

export const { POST } = shell.routes.authPasswordResetOtp
