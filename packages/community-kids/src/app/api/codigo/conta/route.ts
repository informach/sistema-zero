import { shell } from '@/server/shell'

// Lote 14: criar a conta pelo código da instituição (pública; o anti-CSRF de mesma origem é do proxy).
export const { POST } = shell.routes.institutionCodeSignup
