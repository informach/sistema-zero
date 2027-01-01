import { Voltar } from '@sistemazero/member-shell/components/kids'
import { MeuComputador } from '@sistemazero/member-shell/components/simulador/meu-computador'
import { isReadonlyImpersonation } from '@sistemazero/member-shell/lib/act'
import { learnerToolsForSession } from '@sistemazero/member-shell/lib/learner-tools'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ApoiosDaPagina } from '@/components/kids/moldura/apoios-da-pagina'
import { MeuComputadorNaoAbriu } from '@/components/kids/moldura/nao-abriu'
import { ToolRouteRecado } from '@/components/kids/tool-route-recado'
import { getGamificationReadonly } from '@/server/members'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/** O computador de treino. A faixa vem do perfil, nunca da URL. */
export default async function MeuComputadorPage() {
  const session = await getSession()
  if (!session) redirect('/login/aluno')
  if (!session.activeProfile || isReadonlyImpersonation(session)) redirect('/perfis')
  const gam = await getGamificationReadonly({ purpose: 'required' }).catch(() => null)
  const faixa = gam?.status === 200 ? learnerToolsForSession(gam.body, session)?.band : null
  if (!faixa) return <ToolRouteRecado screen={<MeuComputadorNaoAbriu />} />
  return (
    <MeuComputador
      faixa={faixa}
      perfil={session.id}
      voltar={<Voltar como={Link} href="/criar" para="Criar" prefetch={false} />}
      apoios={<ApoiosDaPagina />}
    />
  )
}
