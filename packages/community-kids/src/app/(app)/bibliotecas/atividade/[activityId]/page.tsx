import { Puzzle } from 'lucide-react'
import { notFound, redirect } from 'next/navigation'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsPageHeader } from '@/components/kids/kids-page-header'
import { getSession } from '@/server/session'
import { ActivitySheet } from './activity-sheet'

export const dynamic = 'force-dynamic'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function AtividadePage({
  params,
  searchParams,
}: {
  params: Promise<{ activityId: string }>
  searchParams: Promise<{ revisao?: string; biblioteca?: string; variante?: string }>
}) {
  const session = await getSession()
  if (!session) redirect('/login')
  const { activityId } = await params
  const { revisao, biblioteca, variante } = await searchParams
  if (
    !UUID.test(activityId) ||
    !revisao ||
    !UUID.test(revisao) ||
    !biblioteca ||
    !UUID.test(biblioteca) ||
    (variante !== undefined && !UUID.test(variante))
  )
    notFound()
  return (
    <>
      <KidsBand tone="creme">
        <KidsPageHeader
          back={{ href: `/bibliotecas/${biblioteca}`, label: 'Atividades' }}
          eyebrow="Bibliotecas"
          eyebrowIcon={Puzzle}
          title="Atividade"
        />
      </KidsBand>
      <KidsBand tone="ceu">
        <ActivitySheet
          key={`${session.id}:${activityId}:${revisao}`}
          subjectKey={session.id}
          activityId={activityId}
          revisionId={revisao}
          libraryId={biblioteca}
          initialVariantId={variante ?? null}
        />
      </KidsBand>
    </>
  )
}
