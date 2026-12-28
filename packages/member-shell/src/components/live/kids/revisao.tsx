'use client'

import { createContext, useContext } from 'react'

type Revisao = {
  resumo?: 'fim' | 'gravacao'
  abrirProjeto(): void
}

export const RevisaoDaOficina = createContext<Revisao | null>(null)

export function useRevisaoDaOficina() {
  return useContext(RevisaoDaOficina)
}
