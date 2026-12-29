import { createContext, useContext } from 'react'

export interface StudioSonoraItem {
  id: string
  name: string
  project: string
  role: 'sound' | 'music'
  /** A síntese só roda ao ouvir ou trazer, sem embutir o editor no Estúdio. */
  audio: () => Blob
}
export interface StudioSonoraLibraryAdapter {
  list: (options?: {
    signal?: AbortSignal
    onIncomplete?: () => void
  }) => Promise<StudioSonoraItem[]>
  open: () => void
}
const SonoraContext = createContext<StudioSonoraLibraryAdapter | null>(null)
export const StudioSonoraLibraryProvider = SonoraContext.Provider
export function useStudioSonoraLibrary() {
  return useContext(SonoraContext)
}
