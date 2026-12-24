'use client'
import { createContext, useContext } from 'react'

const Piloto = createContext(false)
export function PilotoDaFamilia({
  value,
  children,
}: {
  value: boolean
  children: React.ReactNode
}) {
  return <Piloto.Provider value={value}>{children}</Piloto.Provider>
}
export const usePilotoDaFamilia = () => useContext(Piloto)
