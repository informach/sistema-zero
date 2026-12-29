import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { notFound, redirect } from 'next/navigation'
import {
  CabecalhoDeAvaliacoes,
  ListaDeAvaliacoes,
} from '@/components/kids/bibliotecas/lista-de-avaliacoes'
import { KidsBand } from '@/components/kids/kids-band'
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
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <CabecalhoDeAvaliacoes libraryId={libraryId} />
      <ListaDeAvaliacoes
        key={`${session.id}:${libraryId}`}
        subjectKey={session.id}
        libraryId={libraryId}
      />
    </KidsBand>
  )
}
