'use client'

import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from 'react'
import { dismissRenovation, isRenovationDismissed } from '@/lib/platform-renovation-visit'
import { useFaixa } from './moldura/faixa'
import { Novidades } from './moldura/novidades'

const OverlayContext = createContext({
  noticePending: false,
  guideOpen: false,
  setGuideOpen: (_open: boolean) => {},
})

export const useChildOverlayState = () => useContext(OverlayContext)

export function PlatformRenovationNotice({
  enabled,
  profileId,
  children,
}: {
  enabled: boolean
  profileId: string | null
  children: ReactNode
}) {
  const [decision, setDecision] = useState<{ profileId: string; dismissed: boolean } | null>(null)
  const [guideOpen, setGuideOpen] = useState(false)
  const noticePending =
    enabled && profileId !== null && (decision?.profileId !== profileId || !decision.dismissed)

  useEffect(() => {
    if (enabled && profileId)
      setDecision({ profileId, dismissed: isRenovationDismissed(profileId) })
  }, [enabled, profileId])

  const overlays = useMemo(
    () => ({ noticePending, guideOpen, setGuideOpen }),
    [noticePending, guideOpen],
  )
  function close() {
    if (!profileId) return
    dismissRenovation(profileId)
    setDecision({ profileId, dismissed: true })
  }

  const faixa = useFaixa()

  return (
    <OverlayContext.Provider value={overlays}>
      {children}
      {noticePending && decision?.profileId === profileId ? (
        <Novidades faixa={faixa} onFechar={close} />
      ) : null}
    </OverlayContext.Provider>
  )
}
