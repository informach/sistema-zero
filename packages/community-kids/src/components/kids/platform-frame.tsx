import { saoPauloDayKey } from '@sistemazero/core/time'
import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import type { ProfileView } from '@sistemazero/member-shell/lib/types'
import type { ReactNode } from 'react'
import { ownContinuationNoticeDue } from '@/lib/continuation-notice'
import { areaAdultaContinuarUrl } from '@/lib/links'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getPlatformPreferences } from '@/server/platform-preferences'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'
import { AgeContinuationNotice } from './age-continuation-notice'
import { SemInternetDoExplorador } from './explorador/estados'
import { PlatformSupports } from './platform-supports'

export async function OwnContinuationNotice() {
  try {
    const session = await getSession()
    if (!session?.activeProfile) return null
    const viewerId = session.id
    const result = await shell.gateway.gatewayFetchReadonly<{ profile?: ProfileView }>('/auth/me', {
      timeoutMs: 1500,
    })
    const profile = result.status === 200 ? result.body?.profile : null
    return ownContinuationNoticeDue(profile, viewerId, saoPauloDayKey(new Date())) ? (
      <AgeContinuationNotice adultHref={areaAdultaContinuarUrl('kids-perfil-25')} />
    ) : null
  } catch {
    return null
  }
}

export async function PlatformFrame({ children }: { children: ReactNode }) {
  const [platform, preferences, session] = await Promise.all([
    getKidsPlatformContext(),
    getPlatformPreferences(),
    getSession(),
  ])
  if (!session) return null
  return (
    <PlatformSupports
      key={session.id}
      viewerId={session.id}
      band={platform.presentationBand}
      initial={preferences}
      readOnly={isReadonlyImpersonation(session)}
    >
      <SemInternetDoExplorador />
      {children}
    </PlatformSupports>
  )
}
