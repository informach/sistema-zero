'use client'

import type { AgeBandsCatalog } from '@sistemazero/core/band-authoring'
import { type BandNames, bandNamesFrom, DEFAULT_BAND_NAMES } from '@sistemazero/core/band-authoring'
import { createContext, useContext, useMemo } from 'react'

const BandNamesContext = createContext<BandNames>(DEFAULT_BAND_NAMES)

/**
 * O catálogo das faixas para as telas do cliente (o layout lê no servidor, uma vez por página).
 * Fora do provedor, os padrões do core.
 */
export function BandNamesProvider({
  catalog,
  children,
}: {
  catalog: AgeBandsCatalog | null
  children: React.ReactNode
}) {
  const names = useMemo(() => bandNamesFrom(catalog), [catalog])
  return <BandNamesContext.Provider value={names}>{children}</BandNamesContext.Provider>
}

export function useBandNames(): BandNames {
  return useContext(BandNamesContext)
}
