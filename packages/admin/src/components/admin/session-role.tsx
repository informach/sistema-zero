'use client'

import { createContext, type ReactNode, useContext } from 'react'

const SessionRoleContext = createContext<string | null>(null)

/**
 * O papel de quem está no painel, para as peças do navegador que mostram ou escondem uma aba
 * (as abas restritas de um item aberto). É só apresentação: a autorização de verdade continua
 * no proxy (`canAccessSection`) e no gateway.
 */
export function SessionRoleProvider({ role, children }: { role: string; children: ReactNode }) {
  return <SessionRoleContext.Provider value={role}>{children}</SessionRoleContext.Provider>
}

/** Fora do provider (um teste solto) devolve `null`: as abas restritas ficam escondidas. */
export function useSessionRole(): string | null {
  return useContext(SessionRoleContext)
}
