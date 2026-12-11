import type { AgeBandsCatalog } from '@sistemazero/core/band-authoring'
import type { LearnerTracksView, LearnerTrackView } from '@sistemazero/core/band-tracks'
import {
  BookOpen,
  ChevronRight,
  Cpu,
  FlaskConical,
  Gamepad2,
  HeartHandshake,
  type LucideIcon,
  Palette,
  Play,
  Sigma,
  Sparkles,
  SpellCheck,
  Trophy,
} from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { areaColor } from '@/components/kids/band-tracks/track-parts'
import { areaName, challengeGroups, itemHref, trackAction } from '@/lib/band-tracks'
import { fromTrack } from '@/lib/course-return'
import { cenaComposta } from '../faisca/cena-art'
import { Orientacao } from './arquiteto-home'
import { ArqFaixa, ArqStats } from './arquiteto-parts'

const AREA_ICONE: Readonly<Record<string, LucideIcon>> = {
  'criacao-de-jogos': Gamepad2,
  computacao: Cpu,
  matematica: Sigma,
  'lingua-portuguesa': SpellCheck,
  ciencias: FlaskConical,
  arte: Palette,
  'emocoes-e-convivencia': HeartHandshake,
}

export function areaIcone(slug: string | null): LucideIcon {
  return (slug && AREA_ICONE[slug]) || Sparkles
}

/** "3 de 9 cursos" ou "2 de 5 itens", conforme a trilha. */
export function contagem(track: LearnerTrackView): string {
  const cursos = track.items.every((item) => item.kind === 'course')
  return `${track.done} de ${track.total} ${cursos ? (track.total === 1 ? 'curso' : 'cursos') : track.total === 1 ? 'item' : 'itens'}`
}

/**
 * Aprender no Arquiteto (proposta visual de 11/12/2026, prancha P3): a orientação da faixa, a trilha
 * principal com a arte e o botão, as outras trilhas em cartões com ícone, e lado a lado os desafios
 * e as atividades. O resto da página (para todas as idades, para relembrar, outros cursos) segue
 * abaixo, como nas outras faixas.
 */
export function ArquitetoAprender({
  view,
  catalog,
  bandName,
  gamification,
  children,
}: {
  view: LearnerTracksView
  catalog: AgeBandsCatalog | null
  bandName: string
  gamification: Parameters<typeof ArqStats>[0]['gamification']
  /** As seções comuns que continuam abaixo. */
  children?: ReactNode
}) {
  const main =
    view.official.find((track) => track.areaSlug === 'criacao-de-jogos') ?? view.official[0] ?? null
  const outras = [...view.official.filter((track) => track.id !== main?.id), ...view.free]
  const desafios = challengeGroups(view)
    .flatMap((group) => group.items)
    .filter((item) => !item.done)
    .slice(0, 3)
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <h1 className="sz-display text-[2.375rem] leading-tight">Aprender</h1>
          <p className="font-bold text-(--sz-ink-muted) text-[1.0625rem]">
            Trilhas da faixa {bandName}, com cursos e atividades no seu ritmo.
          </p>
        </div>
        <div className="flex flex-col items-end gap-2">
          <ArqFaixa band="arquiteto" nome={bandName} />
          <ArqStats gamification={gamification} />
        </div>
      </header>
      <Orientacao />
      {main ? <TrilhaPrincipal trilha={main} /> : null}
      {outras.length ? (
        <section aria-labelledby="aq-mais-trilhas" className="flex flex-col gap-3.5">
          <h2 id="aq-mais-trilhas" className="sz-display text-[1.3125rem]">
            {main ? 'Mais trilhas da sua faixa' : 'Trilhas'}
          </h2>
          <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-3">
            {outras.map((track) => {
              const Icone = areaIcone(track.areaSlug)
              return (
                <li key={track.id}>
                  <Link
                    href={`/trilhas/${track.id}`}
                    prefetch={false}
                    className="aq-carta flex h-full flex-col gap-2 p-5"
                  >
                    <span
                      aria-hidden
                      className="mb-1 grid size-11 place-items-center rounded-xl text-white"
                      style={{ background: areaColor(track.areaSlug) }}
                    >
                      <Icone className="size-6" />
                    </span>
                    <b className="font-black text-[1.1875rem]">
                      {areaName(track.areaSlug, catalog) ?? track.name}
                    </b>
                    {track.objective ? (
                      <span className="font-bold text-(--sz-ink-muted) text-sm">
                        {track.objective}
                      </span>
                    ) : null}
                    <span className="aq-etq mt-auto w-fit">{contagem(track)}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
      ) : null}
      <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
        {desafios.length ? (
          <section aria-labelledby="aq-desafios" className="aq-carta flex flex-col gap-2.5 p-5">
            <h2 id="aq-desafios" className="sz-display text-[1.3125rem]">
              Desafios para quem quer ir além
            </h2>
            {desafios.map((item) => (
              <Link
                key={item.id}
                href={`/trilhas/desafio?trilha=${item.trackId}`}
                prefetch={false}
                className="aq-lin shadow-[inset_0_0_0_2px_var(--pen-linha)]"
              >
                <Trophy className="size-5 shrink-0 text-[#b98100]" aria-hidden />
                <span className="min-w-0 flex-1">
                  <b className="block font-extrabold">{item.title}</b>
                  {item.subtitle ? (
                    <span className="font-bold text-(--sz-ink-muted) text-sm">{item.subtitle}</span>
                  ) : null}
                </span>
                <span className="aq-etq shrink-0">XP em dobro</span>
              </Link>
            ))}
          </section>
        ) : null}
        <section aria-labelledby="aq-atividades" className="aq-carta flex flex-col gap-2.5 p-5">
          <h2 id="aq-atividades" className="sz-display text-[1.3125rem]">
            Explorar atividades
          </h2>
          <Link href="/bibliotecas" prefetch={false} className="aq-lin bg-(--chao-alt)">
            <FlaskConical className="size-5 shrink-0 text-[#0e7c86]" aria-hidden />
            <span className="min-w-0 flex-1">
              <b className="block font-extrabold">Minhas bibliotecas</b>
              <span className="font-bold text-(--sz-ink-muted) text-sm">
                Escolha uma atividade para fazer
              </span>
            </span>
            <ChevronRight className="size-5 shrink-0" aria-hidden />
          </Link>
          <Link href="/atividades" prefetch={false} className="aq-lin bg-(--chao-alt)">
            <BookOpen className="size-5 shrink-0 text-[#b55a00]" aria-hidden />
            <span className="min-w-0 flex-1">
              <b className="block font-extrabold">Para fazer e continuar</b>
              <span className="font-bold text-(--sz-ink-muted) text-sm">O que você já começou</span>
            </span>
            <ChevronRight className="size-5 shrink-0" aria-hidden />
          </Link>
        </section>
      </div>
      {children}
    </div>
  )
}

function TrilhaPrincipal({ trilha }: { trilha: LearnerTrackView }) {
  const proximo = trilha.items.find((item) => !item.done) ?? null
  const href =
    (trackAction(trilha) === 'Continuar' && proximo
      ? itemHref(proximo, fromTrack(trilha.id))
      : null) ?? `/trilhas/${trilha.id}`
  return (
    <section
      aria-labelledby="aq-trilha-principal"
      className="aq-carta flex flex-col-reverse overflow-hidden lg:flex-row"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-3 p-6">
        <span className="aq-rotulo text-[#0b7a54]">Sua trilha principal</span>
        <h2 id="aq-trilha-principal" className="sz-display text-[1.875rem] leading-tight">
          <Link href={`/trilhas/${trilha.id}`} prefetch={false}>
            {trilha.name}
          </Link>
        </h2>
        {trilha.objective ? (
          <p className="font-bold text-(--sz-ink-muted)">{trilha.objective}</p>
        ) : null}
        <div className="flex items-center gap-3">
          <span className="aq-barra" aria-hidden>
            <i
              style={{ width: `${Math.max(3, (trilha.done / Math.max(1, trilha.total)) * 100)}%` }}
            />
          </span>
          <b className="whitespace-nowrap text-(--sz-ink-muted) text-sm">
            {trilha.done} de {trilha.total}
          </b>
        </div>
        <Link href={href} prefetch={false} className="aq-botao aq-botao--verde mt-1 w-fit">
          <Play className="size-5" fill="currentColor" aria-hidden />
          {trackAction(trilha)} a trilha
        </Link>
      </div>
      <div className="h-48 shrink-0 lg:h-auto lg:w-[22.5rem]">
        <img
          src={cenaComposta({
            fundo: 'floresta',
            pecas: [
              { id: 'gato', x: 470, y: 430, escala: 2.2 },
              { id: 'estrela', x: 820, y: 330, escala: 1.5 },
            ],
          })}
          alt=""
          className="size-full object-cover object-[50%_70%]"
        />
      </div>
    </section>
  )
}
