import { notFound } from 'next/navigation'
import { isSchoolTab } from '@/lib/schools'
import { getSession } from '@/server/session'
import { SchoolDetailClient } from './school-detail-client'

export const dynamic = 'force-dynamic'

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** A página de uma escola (Sistema Zero Escola, lote G), com a aba pedida em `?aba=`. */
export default async function SchoolPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ aba?: string | string[] }>
}) {
  const [{ id }, query, session] = await Promise.all([params, searchParams, getSession()])
  // O BFF só aceita uuid; sem isto, um endereço torto ficava no "carregando".
  if (!UUID.test(id)) notFound()
  const aba = Array.isArray(query.aba) ? query.aba[0] : query.aba
  return (
    <SchoolDetailClient
      schoolId={id}
      currentRole={session?.role ?? ''}
      initialTab={isSchoolTab(aba) ? aba : 'contrato'}
    />
  )
}
