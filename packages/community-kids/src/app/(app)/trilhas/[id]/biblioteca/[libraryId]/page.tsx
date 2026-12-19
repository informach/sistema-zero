import { notFound, redirect } from 'next/navigation'
import { LibraryActivities } from '@/app/(app)/bibliotecas/[libraryId]/library-activities'
import { LibraryStep } from '@/components/kids/band-tracks/library-step'
import { titulos } from '@/components/kids/faisca/computacao/catalogo'
import { KidsBand } from '@/components/kids/kids-band'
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
  const activities = item.library.activities
  if (
    activities.length === titulos.length &&
    titulos.every((title) => activities.some((a) => a.title === title))
  ) {
    return (
      <LibraryActivities
        subjectKey={session.id}
        libraryId={libraryId}
        voltar={`/trilhas/${track.id}`}
      />
    )
  }
  const look =
    bandTheme(platform.presentationBand) === 'arquiteto'
      ? 'arquiteto'
      : bandVisual(platform.presentationBand)
        ? 'faixa'
        : 'kids'
  return (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-6">
      <LibraryStep trackId={track.id} trackName={track.name} item={item} look={look} />
    </KidsBand>
  )
}
