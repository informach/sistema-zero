import { IdentityUuidSchema } from '@sistemazero/core/identity'
import { notFound, redirect } from 'next/navigation'
import { ListaDeAvaliacoes } from '@/components/kids/bibliotecas/lista-de-avaliacoes'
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
  const frase = 'Responda no seu ritmo. Você vê o resultado depois de encerrar.'
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <AltoDaPagina
        titulo="Diagnósticos e simulados"
        frase={frase}
        fala={['Diagnósticos e simulados.', frase]}
        voltar={{ href: `/bibliotecas/${libraryId}`, label: 'Voltar para a biblioteca' }}
      />
      <ListaDeAvaliacoes
        key={`${session.id}:${libraryId}`}
        subjectKey={session.id}
        libraryId={libraryId}
      />
    </KidsBand>
  )
}
