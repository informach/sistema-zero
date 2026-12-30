import { saoPauloDayKey } from '@sistemazero/core/time'
import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import type { ReactNode } from 'react'
import { bandVisual } from '@/lib/band-visual'
import { ownContinuationNoticeDue } from '@/lib/continuation-notice'
import { areaAdultaContinuarUrl } from '@/lib/links'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getPlatformPreferences } from '@/server/platform-preferences'
import { getSession } from '@/server/session'
import { shell } from '@/server/shell-context'
import { AgeContinuationNotice } from './age-continuation-notice'
import { FaixaNaRaiz } from './faixa/faixa-na-raiz'
import { SemInternet } from './moldura/estados-do-app'
import { PlatformSupports } from './platform-supports'

export async function OwnContinuationNotice() {
  try {
    const session = await getSession()
    if (!session?.activeProfile) return null
    const viewerId = session.id
    // Reutiliza o /auth/me do menu e do Meu espaço apenas neste render.
    const result = await shell.auth.getMyProfileReadonly()
    const profile = result.status === 200 ? result.body?.profile : null
    return ownContinuationNoticeDue(profile, viewerId, saoPauloDayKey(new Date())) ? (
      <AgeContinuationNotice adultHref={areaAdultaContinuarUrl('kids-perfil-25')} />
    ) : null
  } catch {
    return null
  }
}

export async function PlatformFrame({
  children,
  salaDeJogo = false,
}: {
  children: ReactNode
  /** A sala não tem menu e já avisa a queda da conexão no próprio jogo. */
  salaDeJogo?: boolean
}) {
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
      {salaDeJogo ? (
        <>
          <FaixaNaRaiz visual={bandVisual(platform.presentationBand)} />
          {children}
        </>
      ) : (
        <SemInternet>{children}</SemInternet>
      )}
    </PlatformSupports>
  )
}
