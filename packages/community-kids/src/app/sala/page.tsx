import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ConviteDaSala } from '@/components/kids/multiplayer/convite-da-sala'
import { PlatformFrame } from '@/components/kids/platform-frame'
import { SessionBoundary } from '@/components/kids/session-boundary'
import { familiaBaseUrl } from '@/server/familia-url'
import { hasGuestCookie } from '@/server/guest-play-routes'
import { multiplayerOpenForFamilies } from '@/server/multiplayer-kids'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  title: 'Convite para jogar · Sistema Zero',
  robots: { index: false, follow: false },
}

/**
 * MP-45: a página do convite da sala de jogo. O código vem no `#` do link (o servidor nunca o vê).
 * Abre sem login (`publicExactPaths` do proxy): a criança entra com a conta dela; o convidado usa a
 * sessão própria dele. Nada aparece enquanto o Multiplayer não estiver aberto para as famílias.
 * MP-45/MP-46 (28/12/2026): o adulto que recebeu o link segue para o convite do Família (o mesmo
 * código depois do `#`), onde entra com a conta dele; sem o endereço do Família, o caminho não
 * aparece (nunca um link quebrado).
 */
export default async function SalaConvitePage() {
  if (!multiplayerOpenForFamilies()) notFound()
  const session = await getSession().catch(() => null)
  const child = session?.kids?.kind === 'student' ? session.kids : null
  const guest = !child && (await hasGuestCookie())
  const convite = (
    <ConviteDaSala
      convidado={guest}
      familiaOrigem={child || guest ? null : (familiaBaseUrl()?.origin ?? null)}
    />
  )
  if (!child) return convite
  return (
    <>
      <meta name="sz-session" content={child.sessionId} />
      <SessionBoundary />
      <PlatformFrame salaDeJogo>{convite}</PlatformFrame>
    </>
  )
}
