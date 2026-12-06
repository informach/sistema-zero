import { parentDirectoryProfileId } from '@sistemazero/core/family-identity/parent-directory'
import { redirect } from 'next/navigation'
import { canViewParentArea } from '@/lib/parent-view-session'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'
import { getSession } from '@/server/session'
import { ParentShell } from '../_components/parent-shell'
import { ParentPageTitle } from '../_components/parent-ui'
import { type PairChild, PairsClient } from './pairs-client'

export const dynamic = 'force-dynamic'

/** Atividade em dupla de irmãos (P1-11), montada pelo responsável. */
export default async function DuplasPage() {
  const session = await getSession()
  if (!session || !canViewParentArea(session)) redirect('/login')
  const directory = await readParentLearnerDirectory().catch(() => null)
  const kids: PairChild[] =
    directory?.kind === 'ok'
      ? directory.value.map((entry) => ({
          id: parentDirectoryProfileId(entry),
          name: entry.kind === 'legacy_profile' ? entry.profile.name : entry.profile.label,
        }))
      : []
  return (
    <ParentShell active="familia" parentName={session.firstName}>
      <ParentPageTitle
        title="Atividade em dupla"
        text="Escolha duas crianças e uma atividade de biblioteca. Cada uma entra pelo próprio perfil e faz a sua parte."
      />
      {directory?.kind === 'ok' ? (
        <PairsClient kids={kids} viewerId={session.id} />
      ) : (
        <p role="alert">Não deu para carregar as crianças da família agora. Tente de novo.</p>
      )}
    </ParentShell>
  )
}
