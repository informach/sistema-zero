import { notFound, redirect } from 'next/navigation'
import {
  LibraryActivities,
  ListaDaEtapa,
} from '@/app/(app)/bibliotecas/[libraryId]/library-activities'
import {
  mapaDaEtapa,
  niveisDaEtapa,
  provaDaEtapa,
} from '@/components/kids/bibliotecas/etapa-com-mapa'
import { ArteDoDocumento } from '@/components/kids/bibliotecas/mapas/arte-do-documento'
import { KidsBand } from '@/components/kids/kids-band'
import { libraryActivityHref } from '@/lib/band-tracks'
import { mapaInicial } from '@/server/mapa-inicial'
import { bandTrackReadonly } from '@/server/members'
import { roteiroDoMapa } from '@/server/roteiro-do-mapa'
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
  const track = await bandTrackReadonly(id)
  if (track === 'not-found') notFound()
  if (!track) throw new Error('Não foi possível abrir a trilha agora. Tente de novo.')
  const item = track.items.find(
    (entry) => entry.kind === 'library' && entry.id === libraryId.toLowerCase(),
  )
  if (!item?.library) notFound()
  const { activities } = item.library
  const [unica] = activities
  // A biblioteca de uma atividade só (o desafio final) abre direto nela, sem lista no meio.
  if (unica && activities.length === 1)
    redirect(libraryActivityHref(track.id, item.library.libraryId, unica))
  const lista = (
    <KidsBand tone="creme" innerClassName="flex flex-col gap-(--fx-vao)">
      <ListaDaEtapa
        trackId={track.id}
        trackName={track.name}
        item={{ title: item.title, library: item.library }}
        area={track.areaSlug}
      />
    </KidsBand>
  )
  // Se o acervo mudar entre a trilha e o mapa, a criança vê a lista da etapa, nunca uma página vazia.
  const mapa = mapaDaEtapa(activities)
  if (!mapa) return lista
  const primeiraLeitura = await mapaInicial(session, libraryId)
  const roteiro = primeiraLeitura ? await roteiroDoMapa(mapa.desenho) : undefined
  // Somente na primeira resposta privada, depois de conferir a sessão, a trilha e a etapa.
  return (
    <>
      {primeiraLeitura && <ArteDoDocumento desenho={mapa.desenho} comRoteiro={!!roteiro} />}
      <LibraryActivities
        roteiro={roteiro}
        primeiraLeitura={primeiraLeitura}
        subjectKey={session.id}
        desenho={mapa.desenho}
        libraryId={libraryId}
        trilhaId={track.id}
        niveisDaTrilha={niveisDaEtapa(track, mapa.desenho)}
        final={provaDaEtapa(track, item)}
        semMapa={lista}
      />
    </>
  )
}
