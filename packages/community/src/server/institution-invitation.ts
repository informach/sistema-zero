import 'server-only'
import { publicAuthPost } from '@sistemazero/member-shell/server/gateway'
import { gatewayFetch, tryRefresh } from '@/server/gateway'
import { requireOwnAdultAccount } from '@/server/own-account'
import { getSession, setSessionCookies } from '@/server/session'
import { createInvitationBff } from './institution-invitation-bff'

/**
 * O BFF do convite para trabalhar numa instituição (Famílias e Escolas, lote 11), ligado à sessão
 * e ao gateway deste app. A lógica está em `institution-invitation-bff.ts`.
 */
export const { readInvitation, acceptInvitation, createInvitedAccount } = createInvitationBff({
  getSession,
  setSessionCookies,
  gatewayFetch,
  publicAuthPost,
  requireOwnAdultAccount,
  refreshSession: tryRefresh,
})
