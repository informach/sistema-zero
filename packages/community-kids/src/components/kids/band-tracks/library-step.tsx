import { bandTrackLibraryProgress, type LearnerTrackItemView } from '@sistemazero/core/band-tracks'
import { Progresso } from '@sistemazero/member-shell/components/kids'
import { libraryActivityHref } from '@/lib/band-tracks'
import { ListaDeAtividades } from '../bibliotecas/lista-de-atividades'
import { AltoDaPagina } from '../moldura/alto-da-pagina'

/**
 * A biblioteca que é uma etapa da trilha: o andamento e as atividades em ordem, na mesma lista da
 * biblioteca sem mapa. A primeira que falta tem o botão amarelo, e todas abrem (a trilha não tranca
 * etapa). A biblioteca com mapa abre o mapa, e não esta lista.
 */
export function LibraryStep({
  trackId,
  trackName,
  item,
  area = null,
}: {
  trackId: string
  trackName: string
  item: Pick<LearnerTrackItemView, 'title' | 'library'>
  /** A matéria da trilha: o desenho e a cor dos cartões. */
  area?: string | null
}) {
  const library = item.library
  if (!library) return null
  const conta = bandTrackLibraryProgress(library.done, library.total)
  return (
    <>
      <AltoDaPagina
        titulo={item.title}
        fala={[item.title]}
        voltar={{ label: `Voltar para a trilha ${trackName}`, href: `/trilhas/${trackId}` }}
      />
      <section aria-label="Atividades da biblioteca" className="flex flex-col gap-(--fx-vao)">
        <Progresso feito={library.done} total={library.total} rotulo={conta} conta={conta} />
        <ListaDeAtividades
          libraryId={library.libraryId}
          agora={library.activities.find(({ done }) => !done)?.id}
          atividades={library.activities.map((activity) => ({
            activityId: activity.id,
            title: activity.title,
            done: activity.done,
            area,
            href: libraryActivityHref(trackId, library.libraryId, activity),
          }))}
        />
      </section>
    </>
  )
}
