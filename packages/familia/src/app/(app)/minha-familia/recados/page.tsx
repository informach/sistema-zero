import { parentDirectoryProfileId } from '@sistemazero/core/family-identity/parent-directory'
import { redirect } from 'next/navigation'
import { ProfilesUnavailable } from '@/components/familia/parents/profiles-unavailable'
import { canViewParentArea } from '@/lib/parent-view-session'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'
import { getSession } from '@/server/session'
import { ParentShell } from '../_components/parent-shell'
import { ParentPageTitle } from '../_components/parent-ui'
import { ChildrenHelp, type HelpChild } from './children-help'

export const dynamic = 'force-dynamic'

export const metadata = { title: 'Recados das crianças' }

/**
 * As conversas de cada filho com a equipe (dúvidas de aula, pedidos de ajuda, projetos enviados),
 * só para ler, e os pedidos de ajuda que ainda esperam. Veio da Ajuda dos pais do Kids (proposta
 * Família, 1.6): o Kids manda `/pais/recados` para cá. As rotas são as `/api/familia/children/:id/*`,
 * e quem confere a guarda de cada criança é o Auth.
 */
export default async function RecadosDasCriancasPage() {
  const session = await getSession()
  if (!session || !canViewParentArea(session)) redirect('/login')
  const directory = await readParentLearnerDirectory()
  if (directory.kind === 'unauthorized') redirect('/login')
  if (directory.kind !== 'ok') return <ProfilesUnavailable />
  const items: HelpChild[] = directory.value.map((entry) => ({
    id: parentDirectoryProfileId(entry),
    name: entry.kind === 'legacy_profile' ? entry.profile.name : entry.profile.label,
  }))
  return (
    <ParentShell active="recados" semAreaDaCrianca={items.length === 0}>
      <ParentPageTitle
        title="Recados das crianças"
        text="As conversas dos seus filhos com a equipe e os pedidos de ajuda que ainda esperam."
      />
      {items.length > 0 ? (
        <ChildrenHelp items={items} />
      ) : (
        <p className="sz-card p-5 text-muted-foreground text-sm sm:p-6">
          Ainda não há nenhuma criança na sua família.
        </p>
      )}
    </ParentShell>
  )
}
