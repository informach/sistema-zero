'use client'
import { createContext } from 'react'

// O layout só repassa a conta. As telas com pedidos carregam a consulta e as ações de vagas.
export const Viewer = createContext<string | null>(null)
export function ContaComKids({
  viewer,
  children,
}: {
  viewer: string | null
  children: React.ReactNode
}) {
  return <Viewer.Provider value={viewer}>{children}</Viewer.Provider>
}
