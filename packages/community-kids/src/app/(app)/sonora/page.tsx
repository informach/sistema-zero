import { SonoraLivre } from '@sistemazero/member-shell/components/sonora'
import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import { learnerToolsForSession } from '@sistemazero/member-shell/lib/learner-tools'
import { redirect } from 'next/navigation'
import { checkCreativeToolsAccessReadonly, getGamificationReadonly } from '@/server/members'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

// A faixa vem do perfil, nunca da URL. `?musica=` abre a música escolhida em Criar.
export default async function SonoraPage({
  searchParams,
}: {
  searchParams: Promise<{ musica?: string | string[] }>
}) {
  const session = await getSession()
  if (!session) redirect('/login/aluno')
  if (!session.activeProfile || isReadonlyImpersonation(session)) redirect('/perfis')
  const [gam, acesso] = await Promise.all([
    getGamificationReadonly().catch(() => null),
    checkCreativeToolsAccessReadonly().catch(() => null),
  ])
  const faixa = gam?.status === 200 ? learnerToolsForSession(gam.body, session)?.band : null
  const { musica } = await searchParams
  if (!faixa) return <p role="status">Não foi possível carregar sua faixa. Tente novamente.</p>
  return (
    <SonoraLivre
      key={`${session.id}:${faixa}`}
      faixa={faixa}
      perfil={session.id}
      musica={typeof musica === 'string' ? musica : undefined}
      conta={{ viewerId: session.id, audience: 'kids', source: acesso?.body?.creationSource }}
    />
  )
}
