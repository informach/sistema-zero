import { ActivityAssessmentList } from '@sistemazero/member-shell/components/activity-library/activity-assessment-list'
import { Library } from 'lucide-react'
import { notFound, redirect } from 'next/navigation'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsPageHeader } from '@/components/kids/kids-page-header'
import { getSession } from '@/server/session'
import { LibraryActivities } from './library-activities'

export const dynamic = 'force-dynamic'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function BibliotecaPage({
  params,
}: {
  params: Promise<{ libraryId: string }>
}) {
  const session = await getSession()
  if (!session) redirect('/login')
  const { libraryId } = await params
  if (!UUID.test(libraryId)) notFound()
  return (
    <>
      <KidsBand tone="creme">
        <KidsPageHeader
          back={{ href: '/bibliotecas', label: 'Bibliotecas' }}
          eyebrow="Bibliotecas"
          eyebrowIcon={Library}
          title="Atividades"
          subtitle="Cada atividade tem construir, testar, jogar e contar como foi."
        />
      </KidsBand>
      <KidsBand tone="ceu">
        <ActivityAssessmentList libraryId={libraryId} subjectKey={session.id} />
        <LibraryActivities
          key={`${session.id}:${libraryId}`}
          subjectKey={session.id}
          libraryId={libraryId}
        />
      </KidsBand>
    </>
  )
}
