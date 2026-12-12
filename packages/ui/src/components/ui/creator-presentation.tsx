'use client'

import type {
  CreatorPedagogicalPresentation,
  CreatorPresentationSupports,
} from '@sistemazero/core/creator-tools'
import type { ApoiosDeUso } from '@sistemazero/core/kids-platform'
import { createContext, useContext } from 'react'

/** Scoped to one editor; default null preserves embedded hosts that have not supplied a band. */
const CreatorPresentationContext = createContext<CreatorPedagogicalPresentation | null>(null)
export const CreatorPresentationProvider = CreatorPresentationContext.Provider
export function useCreatorPresentation() {
  return useContext(CreatorPresentationContext)
}
export interface CreatorPresentationController {
  readonly scopeKey: string
  readonly status: 'loading' | 'ready' | 'saving' | 'error'
  readonly canSave: boolean
  readonly readOnly: boolean
  readonly error: string | null
  save(supports: CreatorPresentationSupports): Promise<boolean>
  reset(): Promise<boolean>
  reload(): void
  /**
   * Os apoios do PERFIL (12/12/2026: um menu "Apoios" só para a plataforma e as quatro
   * ferramentas). Quando o host os dá, o menu das ferramentas lê e grava estes, na hora; sem eles,
   * o menu grava na preferência da própria ferramenta (`save`), também na hora.
   */
  readonly apoios?: ApoiosDeUso
  mudarApoios?(patch: Partial<ApoiosDeUso>): Promise<boolean>
}
const ControlsContext = createContext<CreatorPresentationController | null>(null)
export const CreatorPresentationActionsProvider = ControlsContext.Provider
export function useCreatorPresentationController() {
  return useContext(ControlsContext)
}
