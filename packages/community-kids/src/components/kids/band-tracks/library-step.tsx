import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import type { AgeBand } from '@sistemazero/core/age-bands'
import { bandTrackLibraryProgress, type LearnerTrackItemView } from '@sistemazero/core/band-tracks'
import { Botao, desde, Numero, Progresso, Selo } from '@sistemazero/member-shell/components/kids'
import { ZappyOuvirButton } from '@sistemazero/member-shell/components/zappy-ouvir-button'
import { Check, Play, RotateCcw } from 'lucide-react'
import Link from 'next/link'
import { libraryActivityHref, libraryActivityStates } from '@/lib/band-tracks'
import { AltoDaPagina } from '../moldura/alto-da-pagina'

/**
 * A biblioteca que é uma etapa da trilha: o andamento e as atividades em ordem, com as linhas da
 * lista da trilha. A primeira que falta tem o botão amarelo, e todas abrem (a trilha não tranca
 * etapa). A biblioteca com mapa abre o mapa, e não esta lista.
 */
export function LibraryStep({
  trackId,
  trackName,
  item,
  faixa,
}: {
  trackId: string
  trackName: string
  item: LearnerTrackItemView
  faixa: AgeBand | null
}) {
  const library = item.library
  if (!library) return null
  const states = libraryActivityStates(library)
  const conta = bandTrackLibraryProgress(library.done, library.total)
  return (
    <>
      <AltoDaPagina
        titulo={item.title}
        fala={[item.title]}
        voltar={{ label: `Voltar para a trilha ${trackName}`, href: `/trilhas/${trackId}` }}
      />
      <section
        aria-label="Atividades da biblioteca"
        className="flex flex-col gap-[calc(var(--fx-vao)*0.55)]"
      >
        <Progresso feito={library.done} total={library.total} rotulo={conta} conta={conta} />
        <ol className="kz-etapas">
          {library.activities.map((activity, index) => {
            const feita = states[index] === 'feita'
            const agora = states[index] === 'agora'
            const titulo = activityLearnerTitle(activity.title)
            return (
              <li key={activity.id} className="kz-carta kz-carta--cheia kz-etapa-linha">
                <Numero numero={index + 1} suave={!agora} />
                <div className="kz-etapa-linha__texto">
                  <h2 className="kz-nome">{titulo}</h2>
                </div>
                {desde(faixa ?? 'construtor', 'construtor') ? null : (
                  <ZappyOuvirButton textos={[titulo]} compacto />
                )}
                {feita ? (
                  <Selo tipo="feito" icone={Check}>
                    Feita
                  </Selo>
                ) : null}
                <Botao
                  como={Link}
                  href={libraryActivityHref(trackId, library.libraryId, activity)}
                  prefetch={false}
                  papel={agora ? 'seguir' : 'outro'}
                  icone={feita ? RotateCcw : Play}
                  aria-label={`${feita ? 'Fazer de novo' : 'Começar'}: ${titulo}`}
                >
                  {feita ? 'Fazer de novo' : 'Começar'}
                </Botao>
              </li>
            )
          })}
        </ol>
      </section>
    </>
  )
}
