import { notFound } from 'next/navigation'
import { TeacherLiveRoom } from '@/app/admin/professor/ao-vivo/[id]/teacher-live-room'
import { canAccessSection } from '@/components/admin/nav'
import { getSession } from '@/server/session'

/**
 * A sala de quem conduz (cursos ao vivo, 14/10/2026). ⚠️ Abre-se SÓ por navegação completa
 * (`<a href>`): o `frame-src` com o R2 é desta rota (ver o CLAUDE.md do admin).
 */
export default async function TeacherLiveLessonPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  // A sala não exige acesso às entregas. O layout do Admin verifica a sessão e cada
  // chamada a /api/live exige, no members, a atribuição e o escopo na turma deste encontro.
  const [user, { id }] = await Promise.all([getSession(), params])
  if (user?.status !== 'active' || !canAccessSection(user.role, `/admin/professor/ao-vivo/${id}`))
    notFound()
  return <TeacherLiveRoom sessionId={id} />
}
