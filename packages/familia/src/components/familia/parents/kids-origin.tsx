'use client'
import { createContext, type ReactNode, useContext } from 'react'

const KidsOriginContext = createContext<string | null>(null)

/**
 * A origem pública do Sistema Zero Kids (`KIDS_COMMUNITY_URL`), lida no servidor pelo layout de
 * "Minha família". O que é da criança ainda mora lá: o jogo publicado (o `/jogar` do Família só
 * toca jogo adulto) e a entrada do convite de responsável (até o 1.7). `null` sem o endereço: quem
 * lê não monta link quebrado.
 */
export function KidsOriginProvider({
  origin,
  children,
}: {
  origin: string | null
  children: ReactNode
}) {
  return <KidsOriginContext.Provider value={origin}>{children}</KidsOriginContext.Provider>
}

export function useKidsOrigin(): string | null {
  return useContext(KidsOriginContext)
}

/** Somente a origem pública HTTP(S), sem caminho, credenciais ou segredo. */
export function publicKidsOrigin(origin: string | null): string | null {
  if (!origin) return null
  try {
    const url = new URL(origin)
    return (url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password
      ? url.origin
      : null
  } catch {
    return null
  }
}

/** O endereço absoluto do jogo publicado da criança no Kids, ou `null` sem a origem. */
export function kidsPlayUrl(origin: string | null, playId: string): string | null {
  return origin ? new URL(`/jogar/${encodeURIComponent(playId)}`, origin).toString() : null
}
