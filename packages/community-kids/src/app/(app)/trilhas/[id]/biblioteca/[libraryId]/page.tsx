import { notFound, redirect } from 'next/navigation'
import { LibraryActivities } from '@/app/(app)/bibliotecas/[libraryId]/library-activities'
import { LibraryStep } from '@/components/kids/band-tracks/library-step'
import { mapaDeComputacao } from '@/components/kids/computacao/catalogo'
import { temMapaDoConstrutorEmDiante } from '@/components/kids/construtor/mapa-da-etapa'
import { temMapaDoExplorador } from '@/components/kids/explorador/mapa-da-etapa'
import { KidsBand } from '@/components/kids/kids-band'
import { libraryActivityHref } from '@/lib/band-tracks'
import { bandTheme, bandVisual } from '@/lib/band-visual'
import { bandTrackReadonly } from '@/server/members'
import { getKidsPlatformContext } from '@/server/platform-context'
import { getSession } from '@/server/session'

export const dynamic = 'force-dynamic'
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/**
 * A etapa biblioteca inteira de uma trilha (Marco B, 12/12/2026): as atividades da biblioteca em
 * ordem, cada uma com o estado. Só existe dentro da trilha que a criança vê (a mesma leitura da
 * página da trilha); a biblioteca que não é etapa dela é 404. A volta é para a trilha.
 * A biblioteca de uma atividade só abre direto nela, em todas as faixas (25/12/2026). Biblioteca com
 * mapa abre o mapa em toda faixa (24/12/2026), o mesmo da página Bibliotecas: a criança joga em vez de
 * responder num formulário, e o voltar do mapa leva à trilha.
 */
export default async function EtapaBibliotecaPage({
  params,
}: {
  params: Promise<{ id: string; libraryId: string }>
}) {
  const session = await getSession()
  if (!session) redirect('/login')
  const { id, libraryId } = await params
  if (!UUID.test(id) || !UUID.test(libraryId)) notFound()
  const [track, platform] = await Promise.all([bandTrackReadonly(id), getKidsPlatformContext()])
  if (track === 'not-found') notFound()
  if (!track) throw new Error('Não foi possível abrir a trilha agora. Tente de novo.')
  const item = track.items.find(
    (entry) => entry.kind === 'library' && entry.id === libraryId.toLowerCase(),
  )
  if (!item?.library) notFound()
  if (mapaDeComputacao(item.library.activities)) {
    return (
      <LibraryActivities
        subjectKey={session.id}
        libraryId={libraryId}
        voltar={`/trilhas/${track.id}`}
      />
    )
  }
  const { activities } = item.library
  const [unica] = activities
  // A biblioteca de uma atividade só (o desafio final) abre direto nela, sem lista no meio.
  if (unica && activities.length === 1)
    redirect(libraryActivityHref(track.id, item.library.libraryId, unica))
  // No Explorador, Matemática e Educação financeira abrem o mesmo mapa da página Bibliotecas.
  if (platform.presentationBand === 'explorador' && temMapaDoExplorador(activities))
    return <LibraryActivities subjectKey={session.id} libraryId={libraryId} trilhaId={track.id} />
  const mapaMaior = temMapaDoConstrutorEmDiante(activities)
  const look =
    bandTheme(platform.presentationBand) === 'arquiteto'
      ? 'arquiteto'
      : bandVisual(platform.presentationBand)
        ? 'faixa'
        : 'kids'
  const lista = (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-6">
      <LibraryStep trackId={track.id} trackName={track.name} item={item} look={look} />
    </KidsBand>
  )
  // Se o acervo mudar entre a trilha e o mapa, a criança vê a lista da etapa, nunca uma página vazia.
  return mapaMaior ? (
    <LibraryActivities
      subjectKey={session.id}
      libraryId={libraryId}
      trilhaId={track.id}
      semMapa={lista}
    />
  ) : (
    lista
  )
}
