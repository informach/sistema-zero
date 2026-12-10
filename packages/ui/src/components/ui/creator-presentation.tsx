'use client'

import type {
  CreatorPedagogicalPresentation,
  CreatorPresentationSupports,
} from '@sistemazero/core/creator-tools'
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
}
const ControlsContext = createContext<CreatorPresentationController | null>(null)
export const CreatorPresentationActionsProvider = ControlsContext.Provider
export function useCreatorPresentationController() {
  return useContext(ControlsContext)
}
