import { parentDirectoryProfileId } from '@sistemazero/core/family-identity/parent-directory'
import { redirect } from 'next/navigation'
import { canViewParentArea } from '@/lib/parent-view-session'
import { listTeacherThreadsReadonly } from '@/server/members'
import { readParentLearnerDirectory } from '@/server/parent-learner-directory'
import { getSession } from '@/server/session'
import { isParentHelpContext } from '../parent-routes'
import type { HelpChild } from './children-help'
import { HelpContent } from './help-content'

export const dynamic = 'force-dynamic'

export default async function AjudaPage() {
  const session = await getSession()
  if (!session || !canViewParentArea(session)) redirect('/login/responsavel')
  // As dúvidas mandadas pelo "Preciso de ajuda" dos cursos para pais (14/11/2026): best-effort.
  const [threads, directory] = await Promise.all([
    listTeacherThreadsReadonly().catch(() => null),
    // As crianças da família para os recados com a equipe (P1-14): best-effort.
    readParentLearnerDirectory().catch(() => null),
  ])
  const doubts =
    threads?.status === 200
      ? (threads.body?.threads ?? []).filter((thread) => isParentHelpContext(thread.contextType))
      : []
  const children: HelpChild[] | null =
    directory?.kind === 'ok'
      ? directory.value.map((entry) => ({
          id: parentDirectoryProfileId(entry),
          name: entry.kind === 'legacy_profile' ? entry.profile.name : entry.profile.label,
        }))
      : null
  return <HelpContent parentName={session.firstName} doubts={doubts} kids={children} />
}
