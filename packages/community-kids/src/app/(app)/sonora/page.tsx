import { SonoraLivre } from '@sistemazero/member-shell/components/sonora/livre'
import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import { learnerToolsForSession } from '@sistemazero/member-shell/lib/learner-tools'
import { redirect } from 'next/navigation'
import { FerramentaNaoAbriu } from '@/components/kids/moldura/nao-abriu'
import { ToolRouteRecado } from '@/components/kids/tool-route-recado'
import { checkCreativeToolsAccessReadonly, getGamificationReadonly } from '@/server/members'
import { getSession } from '@/server/session'
import { vozDoNome } from '@/server/voz-do-nome'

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
  const [gam, acesso, { musica }] = await Promise.all([
    getGamificationReadonly({ purpose: 'required' }).catch(() => null),
    checkCreativeToolsAccessReadonly().catch(() => null),
    searchParams,
  ])
  const faixa = gam?.status === 200 ? learnerToolsForSession(gam.body, session)?.band : null
  if (!faixa) return <ToolRouteRecado screen={<FerramentaNaoAbriu ferramenta="sonora" />} />
  return (
    <SonoraLivre
      key={`${session.id}:${faixa}`}
      faixa={faixa}
      musica={typeof musica === 'string' ? musica : undefined}
      conta={{ viewerId: session.id, audience: 'kids', source: acesso?.body?.creationSource }}
      voz={await vozDoNome(faixa, session)}
    />
  )
}
