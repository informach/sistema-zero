import { createContext, useContext } from 'react'
import type { StudioPlayerOriginAdapter } from '../components/preview/playerOriginAdapter'
import type { PrivateRegionalProjectReadOptions } from '../core/pintaRegionalReference'

export interface StudioExecutionPolicy extends PrivateRegionalProjectReadOptions {
  editingAccess: 'author' | 'observer'
  autoRun: boolean
  originAdapter?: StudioPlayerOriginAdapter
  /** Casca canônica da prévia do Clássico; ver `StudioCommonProps.previewShellUrl`. */
  shellUrl?: string
  requireIsolatedPreview: boolean
  muted: boolean
  /** O host não fixou o som (`projectMuted` ausente): a barra da Faísca pode ter o botão de som. */
  soundControl?: boolean
  /** Host-confirmed live-room writer generation. Never supplied by learner source. */
  writerEpoch?: number | null
}

const executionContext = createContext<StudioExecutionPolicy>({
  editingAccess: 'author',
  autoRun: true,
  requireIsolatedPreview: false,
  muted: false,
})
export const StudioExecutionProvider = executionContext.Provider
export function useStudioExecution(): StudioExecutionPolicy {
  return useContext(executionContext)
}
