import { parentDirectoryProfileId } from '@sistemazero/core/family-identity/parent-directory'
import { requestedStudyDestination } from '@sistemazero/member-shell/lib/study-access'
import { redirect } from 'next/navigation'
import { ProfilesUnavailable } from '@/components/familia/parents/profiles-unavailable'
import { canViewParentArea } from '@/lib/parent-view-session'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'
import { getSession } from '@/server/session'
import FamilyPage from './criancas/page'
import { childHref } from './parent-routes'

export const dynamic = 'force-dynamic'

export default async function ParentsPage({
  searchParams,
}: {
  searchParams: Promise<{ child?: string; aluno?: string }>
}) {
  const session = await getSession()
  if (!session || !canViewParentArea(session)) redirect('/login')
  const params = await searchParams
  const profilesRes = await readParentLearnerDirectory()
  if (profilesRes.kind === 'unauthorized') redirect('/login')
  if (profilesRes.kind !== 'ok') return <ProfilesUnavailable />
  // O atalho antigo de reautenticação (`?child=`) abre a página da criança, onde mora o acesso.
  const studentDestination = requestedStudyDestination(params.aluno) ?? undefined
  if (
    params.child &&
    profilesRes.value.some((entry) => parentDirectoryProfileId(entry) === params.child)
  )
    redirect(childHref(params.child, 'aparelhos', studentDestination))
  // Redesenho do Realizador (12/12/2026): Resumo e Crianças viram uma tela só. O endereço da área
  // mostra as crianças, com o que precisa da atenção no alto (`criancas/page.tsx`).
  return FamilyPage({ searchParams: Promise.resolve({ aluno: params.aluno }) })
}
