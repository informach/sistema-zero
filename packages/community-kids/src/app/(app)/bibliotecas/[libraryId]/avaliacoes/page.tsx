import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { ActivityAssessmentList } from '@sistemazero/member-shell/components/activity-library/activity-assessment-list'
import { notFound, redirect } from 'next/navigation'
import { KidsBand } from '@/components/kids/kids-band'
import { AltoDaPagina } from '@/components/kids/moldura/alto-da-pagina'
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
        <AltoDaPagina
          titulo="Diagnósticos e simulados"
          frase="Responda no seu ritmo. Você vê a devolutiva depois de encerrar."
          fala={[
            'Diagnósticos e simulados',
            'Responda no seu ritmo. Você vê a devolutiva depois de encerrar.',
          ]}
          voltar={{ href: `/bibliotecas/${libraryId}`, label: 'Voltar para a biblioteca' }}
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
