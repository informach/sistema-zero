import { redirect } from 'next/navigation'
import { canAccessSection } from '@/components/admin/nav'
import { indicatorTab } from '@/lib/indicators'
import { getSession } from '@/server/session'
import { IndicadoresClient } from './indicadores-client'

export const dynamic = 'force-dynamic'

/** Indicadores: Negócio, Aprendizagem e Operação (proposta de melhoria do admin, Lote 13). */
export default async function IndicadoresPage({
  searchParams,
}: {
  searchParams: Promise<{ aba?: string }>
}) {
  const session = await getSession()
  if (!session) redirect('/login')
  if (!canAccessSection(session.role, '/admin/indicadores')) redirect('/login')
  const { aba } = await searchParams
  // O professor (Lote 16) vê só a Aprendizagem dos cursos dele.
  if (session.role === 'professor')
    return <IndicadoresClient initialTab="aprendizagem" tabs={['aprendizagem']} />
  return <IndicadoresClient initialTab={indicatorTab(aba)} />
}
