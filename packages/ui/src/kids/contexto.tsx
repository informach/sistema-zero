'use client'

import { createContext, type ReactNode, useContext } from 'react'

const PecasDoKidsContexto = createContext(false)

/**
 * O community-kids liga as peças do design system para os componentes que ele divide com o Família e
 * a Escola (os blocos da aula, o Ouvir). Fora dele, esses componentes seguem o desenho da casa.
 */
export function PecasDoKids({ children }: { children: ReactNode }) {
  return <PecasDoKidsContexto.Provider value={true}>{children}</PecasDoKidsContexto.Provider>
}

export function usePecasDoKids(): boolean {
  return useContext(PecasDoKidsContexto)
}
