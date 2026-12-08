import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { ActivityAssessmentList } from '@sistemazero/member-shell/components/activity-library/activity-assessment-list'
import { Library } from 'lucide-react'
import { notFound, redirect } from 'next/navigation'
import { KidsBand } from '@/components/kids/kids-band'
import { KidsPageHeader } from '@/components/kids/kids-page-header'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'
export default async function AssessmentsPage({
  params,
}: {
  params: Promise<{ libraryId: string }>
}) {
  const session = await getSession()
  if (!session) redirect('/login')
  const { libraryId } = await params
  if (!IdentityUuidSchema.safeParse(libraryId).success) notFound()
  return (
    <>
      <KidsBand tone="creme">
        <KidsPageHeader
          back={{ href: `/bibliotecas/${libraryId}`, label: 'Biblioteca' }}
          eyebrow="Bibliotecas"
          eyebrowIcon={Library}
          title="Diagnósticos e simulados"
          subtitle="Responda no seu ritmo. Você vê a devolutiva depois de encerrar."
        />
      </KidsBand>
      <KidsBand tone="ceu">
        <ActivityAssessmentList
          key={`${session.id}:${libraryId}`}
          subjectKey={session.id}
          libraryId={libraryId}
          dedicated
        />
      </KidsBand>
    </>
  )
}
