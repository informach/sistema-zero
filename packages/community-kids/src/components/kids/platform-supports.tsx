'use client'

import type { AgeBand } from '@sistemazero/core/age-bands'
import type { KidsPlatformPreferences } from '@sistemazero/core/kids-platform'
import { createContext, type ReactNode, useContext, useEffect, useState } from 'react'
import { savePlatformPreference } from '@/lib/save-platform-preference'

interface Supports {
  band: AgeBand | null
  preferences: KidsPlatformPreferences | undefined
  readOnly: boolean
  save: (patch: Omit<KidsPlatformPreferences, 'version'>) => Promise<void>
}
const Context = createContext<Supports | null>(null)

export function PlatformSupports({
  band,
  initial,
  viewerId,
  readOnly,
  children,
}: {
  band: AgeBand | null
  initial?: KidsPlatformPreferences
  viewerId: string
  readOnly: boolean
  children: ReactNode
}) {
  const [preferences, setPreferences] = useState(initial)
  const large = preferences?.largeControls === true
  const reduced = preferences?.reducedMotion === true
  // A faixa na raiz do documento: as celebrações e as janelas abertas por cima da página ficam fora
  // do envoltório abaixo e também precisam do estilo da faixa (`[data-band="arquiteto"]`).
  useEffect(() => {
    if (!band) return
    const root = document.documentElement
    root.dataset.band = band
    return () => {
      delete root.dataset.band
    }
  }, [band])
  useEffect(() => {
    const root = document.documentElement
    root.dataset.szLargeControls = String(large)
    root.dataset.szReducedMotion = String(reduced)
    window.dispatchEvent(new Event('sz-platform-supports'))
    return () => {
      delete root.dataset.szLargeControls
      delete root.dataset.szReducedMotion
      window.dispatchEvent(new Event('sz-platform-supports'))
    }
  }, [large, reduced])
  async function save(patch: Omit<KidsPlatformPreferences, 'version'>) {
    if (readOnly) throw new Error('Esta sessão permite apenas consulta.')
    await savePlatformPreference(viewerId, patch)
    setPreferences((previous) => ({ ...previous, ...patch, version: 1 }))
  }
  return (
    <Context.Provider value={{ band, preferences, readOnly, save }}>
      <div
        className="contents"
        data-band={band ?? undefined}
        data-sz-large-controls={String(large)}
        data-sz-reduced-motion={String(reduced)}
      >
        {children}
      </div>
    </Context.Provider>
  )
}

export function usePlatformSupports() {
  const value = useContext(Context)
  if (!value) throw new Error('Preferências precisam do contexto de apresentação.')
  return value
}

/** A faixa da apresentação, ou `null` fora do contexto (testes e telas sem o envoltório). */
export function usePlatformBand(): AgeBand | null {
  return useContext(Context)?.band ?? null
}
