import { activityLearnerTitle } from '@sistemazero/core/activity-library/activity-title'
import { bandTrackLibraryProgress, type LearnerTrackItemView } from '@sistemazero/core/band-tracks'
import { ArrowLeft, Check, LibraryBig, Play } from 'lucide-react'
import Link from 'next/link'
import { FaiscaEtapaBiblioteca } from '@/components/kids/faisca/faisca-jogos'
import { libraryActivityHref, libraryActivityStates } from '@/lib/band-tracks'
import { faiscaTrilhaDaBiblioteca } from '@/lib/faisca-biblioteca'

/** O jeito da faixa: as peças `fx-*` (Faísca a Inventor), `aq-*` (Arquiteto) ou as do Kids. */
export type LibraryStepLook = 'faixa' | 'arquiteto' | 'kids'

/**
 * A etapa biblioteca inteira aberta (Marco B, prancha XX-3): o nome da biblioteca, o andamento
 * ("12 atividades · 3 feitas") e as atividades em ordem, cada uma com o estado (Feita, Começar na
 * de agora, Ainda não). Toda atividade abre (a trilha não tranca etapa) e volta para a trilha.
 */
export function LibraryStep({
  trackId,
  trackName,
  item,
  look,
}: {
  trackId: string
  trackName: string
  item: LearnerTrackItemView
  look: LibraryStepLook
}) {
  const library = item.library
  if (!library) return null
  const paradas = faiscaTrilhaDaBiblioteca(
    library.activities.map(({ id, title, revisionId, done }) => ({
      activityId: id,
      title,
      revisionId,
      done,
    })),
  )
  const states = libraryActivityStates(library)
  const carta = look === 'arquiteto' ? 'aq-carta' : 'kids-carta'
  const botao =
    look === 'arquiteto'
      ? 'aq-botao'
      : look === 'faixa'
        ? 'fx-botao min-h-12 px-5 text-base'
        : 'kids-3d inline-flex min-h-12 items-center rounded-full bg-(--sz-action) px-5 font-extrabold text-white'
  return (
    <div className="flex flex-col gap-6">
      <Link
        href={`/trilhas/${trackId}`}
        prefetch={false}
        className="inline-flex min-h-11 w-fit items-center gap-2 font-extrabold text-(--sz-action)"
      >
        <ArrowLeft className="size-5" aria-hidden />
        Voltar à trilha {trackName}
      </Link>
      <section
        aria-labelledby="etapa-biblioteca"
        className={`${carta} flex flex-col gap-5 border-[#b9a3f0]! p-5 md:p-7`}
      >
        <header className="flex flex-wrap items-center gap-4">
          <span
            aria-hidden
            className="grid size-14 shrink-0 place-items-center rounded-2xl bg-[#6b3fd1] text-white"
          >
            <LibraryBig className="size-8" />
          </span>
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="font-black text-[#6b3fd1] text-xs uppercase tracking-[0.08em]">
              Biblioteca inteira
            </span>
            <h1 id="etapa-biblioteca" className="sz-display text-3xl leading-tight">
              {item.title}
            </h1>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#e3f6ea] px-3 py-1 font-extrabold text-[#0b7a3e] text-sm">
            <Check className="size-4" strokeWidth={3} aria-hidden />
            {bandTrackLibraryProgress(library.done, library.total)}
          </span>
        </header>
        {paradas ? (
          <FaiscaEtapaBiblioteca
            trackId={trackId}
            libraryId={library.libraryId}
            paradas={paradas}
          />
        ) : (
          <ol
            aria-label="Atividades da biblioteca"
            className="m-0 grid list-none gap-3 p-0 md:grid-cols-2"
          >
            {library.activities.map((activity, index) => {
              const state = states[index] ?? 'ainda-nao'
              const href = libraryActivityHref(trackId, library.libraryId, activity)
              return (
                <li
                  key={activity.id}
                  className={`flex items-center gap-3 rounded-2xl px-3 py-2.5 ${state === 'agora' ? 'bg-[#eef3ff] shadow-[0_0_0_2px_var(--sz-action)]' : 'bg-white shadow-[0_0_0_1px_var(--sz-line)]'}`}
                >
                  <span
                    aria-hidden
                    className={`grid size-9 shrink-0 place-items-center rounded-full font-black ${state === 'feita' ? 'bg-[#2fbf71] text-white' : state === 'agora' ? 'bg-(--sz-action) text-white' : 'bg-white text-[#5f6d89] shadow-[0_0_0_2px_#d7dfeb]'}`}
                  >
                    {state === 'feita' ? <Check className="size-5" strokeWidth={3} /> : index + 1}
                  </span>
                  <Link
                    href={href}
                    prefetch={false}
                    className="min-w-0 flex-1 font-extrabold leading-tight"
                  >
                    {activityLearnerTitle(activity.title)}
                  </Link>
                  {state === 'feita' ? (
                    <span className="rounded-full bg-[#e3f6ea] px-3 py-1 font-extrabold text-[#0b7a3e] text-sm">
                      Feita
                    </span>
                  ) : state === 'agora' ? (
                    <Link
                      href={href}
                      prefetch={false}
                      className={botao}
                      aria-label={`Começar: ${activityLearnerTitle(activity.title)}`}
                    >
                      <Play className="size-4" fill="currentColor" aria-hidden />
                      Começar
                    </Link>
                  ) : (
                    <span className="font-bold text-[#5f6d89] text-sm">Ainda não</span>
                  )}
                </li>
              )
            })}
          </ol>
        )}
        <Link
          href={`/trilhas/${trackId}`}
          prefetch={false}
          className="w-fit font-black text-(--sz-action) text-sm uppercase tracking-[0.06em]"
        >
          Fechar e voltar à trilha
        </Link>
      </section>
    </div>
  )
}
