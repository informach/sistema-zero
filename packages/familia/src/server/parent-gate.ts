import 'server-only'
import { createParentGates } from '@sistemazero/member-shell/server/parent-gate'
import { getSession } from '@/server/session'

/**
 * Portão das rotas finas de `/api/familia/*`: a sessão própria do responsável (o `sid` regular do
 * Família), sem perfil de criança e sem suporte. Mesma régua do Kids (`readParentSession`).
 */
const gates = createParentGates({ getSession })
export const requireParentGateAccountOnly = gates.requireParentAccount
