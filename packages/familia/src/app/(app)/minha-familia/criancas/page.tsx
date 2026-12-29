import { requestedStudyDestination } from '@sistemazero/member-shell/lib/study-access'
import { redirect } from 'next/navigation'
import { VisaoGeralFamilia } from '@/components/familia/minha-familia/visao-geral'
import { ProfilesUnavailable } from '@/components/familia/parents/profiles-unavailable'
import { canViewParentArea } from '@/lib/parent-view-session'
import { homeRequest } from '@/server/home-request'
import { readFamilyOverview } from '@/server/minha-familia'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'

/**
 * A visão geral de Minha família (Mesa da família, lote 3, 16/12/2026). `/minha-familia` e
 * `/minha-familia/criancas` mostram a mesma tela; a leitura mora em `server/minha-familia.ts` e a
 * página só monta.
 */
export default async function FamilyPage({
  searchParams,
}: {
  searchParams: Promise<{ aluno?: string }>
}) {
  const session = await getSession()
  if (!session || !canViewParentArea(session)) redirect('/login')
  const params = await searchParams
  const aluno = requestedStudyDestination(params.aluno) ?? undefined
  const lida = await readFamilyOverview(await homeRequest(session), session, aluno)
  if (lida.kind === 'login') redirect('/login')
  if (lida.kind === 'indisponivel') return <ProfilesUnavailable reason={lida.reason} />
  return <VisaoGeralFamilia visao={lida.visao} />
}
