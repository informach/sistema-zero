import { weekStartOf } from '@sistemazero/core/team-operations'
import { redirect } from 'next/navigation'
import { canAccessSection } from '@/components/admin/nav'
import { getSession } from '@/server/session'
import { RevisaoClient } from './revisao-client'

export const dynamic = 'force-dynamic'

/** Revisão da semana: sinais, o que mudou, combinados e aprendizados (melhoria do admin, Lote 14). */
export default async function RevisaoPage() {
  const session = await getSession()
  if (!session) redirect('/login')
  if (!canAccessSection(session.role, '/admin/revisao')) redirect('/login')
  return <RevisaoClient currentWeek={weekStartOf(new Date())} />
}
