import { ArquipelagoHost } from '@sistemazero/member-shell/components/arquipelago-host'
import { PintaAccountSession } from '@sistemazero/member-shell/components/creator/pinta-account-session'
import { getEnv } from '@sistemazero/member-shell/lib/env'
import { learnerToolsForSession } from '@sistemazero/member-shell/lib/learner-tools'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { PlatformFrame } from '@/components/kids/platform-frame'
import { SessionBoundary } from '@/components/kids/session-boundary'
import { getGamificationReadonly } from '@/server/members'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Arquipélago Vagalume' }

/**
 * Arquipélago Vagalume: a página só hospeda o jogo (publicado à parte e carregado pelo
 * manifesto). Quem pode jogar é decidido pelo serviço do jogo; sem o serviço, o recado diz que
 * ainda não abriu. O menu também consulta essa liberação.
 */
export default async function ArquipelagoPage() {
  const session = await getSession()
  if (!session?.activeProfile) redirect('/perfis')
  const gam = await getGamificationReadonly().catch(() => null)
  const faixa = gam?.status === 200 ? learnerToolsForSession(gam.body, session)?.band : undefined
  const primeiroNome = session.activeProfile.name?.trim() || 'Criador'
  return (
    <>
      {session.kids ? (
        <>
          <meta name="sz-session" content={session.kids.sessionId} />
          <SessionBoundary />
        </>
      ) : null}
      <PlatformFrame>
        <PintaAccountSession audience="kids" session={session}>
          <ArquipelagoHost
            publico="kids"
            perfil={{ id: session.id, primeiroNome, faixa: faixa ?? undefined }}
            voltarPara="/"
            narrationEnabled={Boolean(getEnv().ELEVENLABS_API_KEY)}
          />
        </PintaAccountSession>
      </PlatformFrame>
    </>
  )
}
