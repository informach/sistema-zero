import { redirect } from 'next/navigation'
import { canViewParentArea } from '@/lib/parent-view-session'
import { listTeacherThreadsReadonly } from '@/server/members'
import { getSession } from '@/server/session'
import { isParentHelpContext } from '../parent-routes'
import { HelpContent } from './help-content'

export const dynamic = 'force-dynamic'

export default async function AjudaPage() {
  const session = await getSession()
  if (!session || !canViewParentArea(session)) redirect('/login/responsavel')
  // As dúvidas mandadas pelo "Preciso de ajuda" dos cursos para pais (14/11/2026): best-effort.
  // Os recados de cada filho com a equipe mudaram para o Sistema Zero Família (1.6).
  const threads = await listTeacherThreadsReadonly().catch(() => null)
  const doubts =
    threads?.status === 200
      ? (threads.body?.threads ?? []).filter((thread) => isParentHelpContext(thread.contextType))
      : []
  return <HelpContent parentName={session.firstName} doubts={doubts} />
}
