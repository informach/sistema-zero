import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { SchoolEntry } from '@/components/escola/school-entry'
import { readSchoolDevice, readSchoolSession } from '@/server/school-tablet'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Tablet da escola · Sistema Zero Kids' }

/**
 * Lote K (K1): a entrada do tablet da escola, separada do `/login/aluno` (a entrega do aparelho da
 * família, com `?perfil=`). Com a sessão do crachá já aberta, vai para o Início do tablet.
 */
export default async function SchoolEntryPage({
  searchParams,
}: {
  searchParams: Promise<{ saiu?: string }>
}) {
  if (await readSchoolSession()) redirect('/escola')
  const [device, { saiu }] = await Promise.all([readSchoolDevice(), searchParams])
  return (
    <SchoolEntry
      device={device === 'unavailable' ? null : device}
      unavailable={device === 'unavailable'}
      left={saiu === 'parado' || saiu === 'fim' ? saiu : null}
    />
  )
}
