import { parentDirectoryProfileId } from '@sistemazero/core/family-identity/parent-directory'
import { redirect } from 'next/navigation'
import { ProfilesUnavailable } from '@/components/familia/parents/profiles-unavailable'
import { canViewParentArea } from '@/lib/parent-view-session'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'
import { getSession } from '@/server/session'
import { childHref } from '../parent-routes'

export const dynamic = 'force-dynamic'

/**
 * O Acompanhamento virou a aba Progresso da página de cada filho (redesenho de 14/11/2026). O
 * endereço continua vivo só para os e-mails enviados antes do redesenho (resumo da semana e
 * lembrete de renovação, que hoje apontam para a Família) e os links salvos: leva ao Progresso do
 * filho pedido (`?crianca=`) ou do primeiro; sem filhos, à Família. Pode sair quando esses
 * e-mails antigos ficarem para trás (alguns meses depois do redesenho).
 */
export default async function AcompanhamentoPage({
  searchParams,
}: {
  searchParams: Promise<{ crianca?: string }>
}) {
  const session = await getSession()
  if (!session || !canViewParentArea(session)) redirect('/login')
  const profilesRes = await readParentLearnerDirectory()
  if (profilesRes.kind === 'unauthorized') redirect('/login')
  if (profilesRes.kind !== 'ok') return <ProfilesUnavailable />
  const profiles = profilesRes.value
  const pedido = (await searchParams).crianca
  const alvo = profiles.find((entry) => parentDirectoryProfileId(entry) === pedido) ?? profiles[0]
  redirect(
    alvo ? childHref(parentDirectoryProfileId(alvo), 'progresso') : '/minha-familia/criancas',
  )
}
