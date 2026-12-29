import { useMemo } from 'react'
import { useStudioConfig } from '../../studio/config'
import { full3DOffer } from './has3DConsumer'

export function useImport3DGate(has3D: boolean, raylib: boolean) {
  const { extensions, learning } = useStudioConfig()
  const fullOffer = extensions && full3DOffer(learning)
  return useMemo(() => ({ has3D, raylib, full3DOffer: fullOffer }), [has3D, raylib, fullOffer])
}
