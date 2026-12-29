import { createContext, useContext } from 'react'
import type { StudioAuthoringHandlers } from '../blockly/authoring'

/**
 * ATIVIDADE GUIADA (recursos gerais do Estúdio, valem para qualquer bloco):
 * - `authoring`: o menu de autoria no botão direito dos blocos (travar, virar lacuna, oferecer na
 *   paleta, criar objetivo, montador). `true` liga só o que não precisa do host; um objeto liga
 *   também os itens dos callbacks que ele trouxer.
 * - `assembler`: o montador por cartões ao lado da paleta.
 *
 * Por instância (contexto), latchado na montagem como os outros adapters; default desligado, que é
 * o certo para o Estúdio Completo e para a aula da criança sem montador.
 */
export type StudioAuthoringConfig = StudioAuthoringHandlers

export interface StudioGuidedActivity {
  authoring: StudioAuthoringConfig | null
  assembler: boolean
}

const DEFAULT_GUIDED: StudioGuidedActivity = { authoring: null, assembler: false }

const StudioGuidedContext = createContext<StudioGuidedActivity>(DEFAULT_GUIDED)

export const StudioGuidedProvider = StudioGuidedContext.Provider

export function useStudioGuided(): StudioGuidedActivity {
  return useContext(StudioGuidedContext)
}

/** A prop pública vira o valor do contexto (`false`/ausente desliga). */
export function resolveAuthoring(
  prop: boolean | StudioAuthoringConfig | undefined,
): StudioAuthoringConfig | null {
  if (!prop) return null
  return prop === true ? {} : prop
}
