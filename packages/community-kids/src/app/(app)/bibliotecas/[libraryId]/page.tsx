import { ActivityAssessmentList } from '@sistemazero/member-shell/components/activity-library/activity-assessment-list'
import { notFound, redirect } from 'next/navigation'
import { jogoPedido } from '@/components/kids/construtor/matematica/tela'
import { getSession } from '@/server/session'
import { LibraryActivities } from './library-activities'

export const dynamic = 'force-dynamic'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export default async function BibliotecaPage({
  params,
  searchParams,
}: {
  params: Promise<{ libraryId: string }>
  searchParams?: Promise<{ jogo?: string | string[] }>
}) {
  const session = await getSession()
  if (!session) redirect('/login')
  const { libraryId } = await params
  // O "Treinar: jogo NN" do simulado do Construtor e do Inventor abre o mapa do Básico direto no jogo.
  const jogo = jogoPedido((await searchParams)?.jogo)
  if (!UUID.test(libraryId)) notFound()
  // A biblioteca dos jogos da Faísca abre no mapa (com a barra dela); as outras, na lista.
  return (
    <LibraryActivities
      key={`${session.id}:${libraryId}`}
      subjectKey={session.id}
      libraryId={libraryId}
      jogo={jogo}
      avaliacoes={<ActivityAssessmentList libraryId={libraryId} subjectKey={session.id} />}
    />
  )
}
