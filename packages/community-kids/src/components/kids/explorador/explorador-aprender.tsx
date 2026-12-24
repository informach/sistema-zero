import type { AgeBandsCatalog } from '@sistemazero/core/band-authoring'
import type { LearnerTracksView, LearnerTrackView } from '@sistemazero/core/band-tracks'
import { ChevronRight, History, Map as MapaIcone, Play, Route, Swords } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import {
  aprenderDesafios,
  bandName,
  etapasFalada,
  etapasLine,
  itemHref,
  nomeCurtoDaTrilha,
  trackAction,
} from '@/lib/band-tracks'
import { fromTrack } from '@/lib/course-return'
import { cenaComposta } from '../faisca/cena-art'
import { outrasTrilhas, trilhaDoHeroi } from '../faisca/faisca-aprender'
import { FaiscaBotao } from '../faisca/faisca-parts'
import { areaIcone } from '../faixa/aprender-faixa'
import { KidsMascot } from '../mascot'
import {
  BarraSobreCor,
  ExploradorHeroi,
  ExploradorRecado,
  ExploradorSecao,
  Ladrilho,
  OuvirRedondo,
  tom,
} from './pagina'

/**
 * O Aprender do Explorador (proposta de 24/12/2026, prancha Aprender): a trilha da criança no alto,
 * com a cena do curso em que ela parou e UM botão amarelo; os pedidos da escola e da família; as
 * outras trilhas em blocos de cor com capa; um convite só para os desafios; e, numa linha, as
 * trilhas das faixas de antes. O nome da trilha perde o "· Explorador": a faixa é a dela.
 */
export function AprenderExplorador({
  view,
  catalog,
  pedidos,
}: {
  view: LearnerTracksView
  catalog: AgeBandsCatalog | null
  /** "Pedidos para você" (`PedidosDoExplorador`), ou nada. */
  pedidos?: ReactNode
}) {
  const heroi = trilhaDoHeroi(view)
  const outras = outrasTrilhas(view, heroi)
  const cores = coresDasTrilhas(outras)
  const desafios = aprenderDesafios(view, 'explorador')
  const faixaDoDesafio = desafios[0] ? bandName(desafios[0].band, catalog) : null
  const frasesDoDesafio = faixaDoDesafio
    ? ['Quer um desafio?', `São da faixa ${faixaDoDesafio}. Tente e veja até onde você vai!`]
    : []
  return (
    <div className="flex flex-col gap-8">
      {heroi ? (
        <SuaTrilha track={heroi} />
      ) : (
        <ExploradorRecado
          id="explorador-sem-trilhas"
          pose="sleeping"
          titulo="Logo chegam trilhas novas."
          texto="Enquanto isso, vamos criar?"
        >
          <FaiscaBotao href="/criar" amarelo className="fx-botao--ex">
            Vamos criar
          </FaiscaBotao>
        </ExploradorRecado>
      )}
      {pedidos}
      {outras.length ? (
        <ExploradorSecao
          id="explorador-outras-trilhas"
          titulo="Outras trilhas"
          aoLado={
            <OuvirRedondo
              rotulo="Ouvir as trilhas"
              textos={['Outras trilhas.', ...outras.map((track) => nomeCurtoDaTrilha(track.name))]}
            />
          }
        >
          <ul className="m-0 grid list-none gap-6 p-0 sm:grid-cols-2 md:grid-cols-3">
            {outras.map((track, i) => (
              <OutraTrilha key={track.id} track={track} cor={cores[i] ?? '#1b5cf3'} />
            ))}
          </ul>
        </ExploradorSecao>
      ) : null}
      {frasesDoDesafio.length ? (
        <section
          aria-labelledby="explorador-desafio"
          className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-[1.875rem] bg-[#fff3c4] px-6 py-5 text-(--sz-ink) shadow-[0_7px_0_#e0bf62]"
        >
          <KidsMascot expression="celebrating" className="size-24 shrink-0 md:size-28" />
          <div className="min-w-0 flex-[1_1_16rem]">
            <h2 id="explorador-desafio" className="sz-display m-0 text-3xl">
              {frasesDoDesafio[0]}
            </h2>
            <p className="m-0 mt-1 font-extrabold text-lg leading-snug">{frasesDoDesafio[1]}</p>
          </div>
          <OuvirRedondo textos={frasesDoDesafio} rotulo="Ouvir o desafio" />
          <FaiscaBotao
            href="/trilhas/desafio"
            branco
            className="fx-botao--ex text-(--sz-ink)! max-sm:w-full"
            icone={<Swords className="size-6" strokeWidth={2.4} aria-hidden />}
          >
            Ver os desafios
          </FaiscaBotao>
        </section>
      ) : null}
      <ParaRelembrar tracks={view.review} />
    </div>
  )
}

/** A cena da trilha: a capa da próxima etapa, a primeira capa que houver ou a cena pronta. */
function cenaDaTrilha(track: LearnerTrackView): string {
  const proximo = track.items.find((item) => !item.done)
  return (
    proximo?.coverImageUrl ??
    track.items.find((item) => item.coverImageUrl)?.coverImageUrl ??
    cenaComposta({
      fundo: 'floresta',
      pecas: [
        { id: 'gato', x: 470, y: 430, escala: 2 },
        { id: 'estrela', x: 820, y: 330, escala: 1.5 },
      ],
    })
  )
}

/** O que falta na trilha, na conta de quem está fazendo ("Faltam 5 cursos!"). */
export function faltaNaTrilha(track: Pick<LearnerTrackView, 'done' | 'total' | 'items'>): string {
  const falta = track.total - track.done
  if (falta <= 0) return 'Você terminou a trilha!'
  if (track.done === 0) return 'Vamos começar?'
  const cursos = track.items.filter((item) => !item.done).every((item) => item.kind === 'course')
  if (falta === 1) return cursos ? 'Falta 1 curso!' : 'Falta 1 etapa!'
  return cursos ? `Faltam ${falta} cursos!` : `Faltam ${falta} etapas!`
}

function SuaTrilha({ track }: { track: LearnerTrackView }) {
  const acao = trackAction(track)
  const proximo = track.items.find((item) => !item.done) ?? null
  const nome = nomeCurtoDaTrilha(track.name)
  const sub = proximo ? `Agora: ${proximo.title}` : 'Todas as etapas estão abertas para rever.'
  const fala = faltaNaTrilha(track)
  const caminho = `/trilhas/${track.id}`
  const continuar =
    (acao !== 'Rever' && proximo ? itemHref(proximo, fromTrack(track.id)) : null) ?? caminho
  return (
    <ExploradorHeroi
      id="explorador-sua-trilha"
      parte="aprender"
      selo={{ icone: Route, texto: 'Sua trilha' }}
      titulo={nome}
      sub={sub}
      arte={cenaDaTrilha(track)}
      fala={fala}
      pose={acao === 'Rever' ? 'celebrating' : 'happy'}
      ouvir={['Sua trilha.', nome, sub, etapasFalada(track.done, track.total)]}
      acoes={
        <>
          <FaiscaBotao
            href={continuar}
            amarelo
            grande
            className="fx-botao--ex px-6! max-sm:w-full"
            icone={<Play className="size-7" fill="currentColor" aria-hidden />}
          >
            {acao}
          </FaiscaBotao>
          {continuar === caminho ? null : (
            <FaiscaBotao
              href={caminho}
              branco
              className="fx-botao--ex px-4! text-(--sz-ink)! max-sm:w-full"
              icone={<MapaIcone className="size-6" strokeWidth={2.4} aria-hidden />}
            >
              Ver o caminho
            </FaiscaBotao>
          )}
        </>
      }
    >
      {track.total > 0 ? (
        <BarraSobreCor
          feitos={track.done}
          total={track.total}
          texto={etapasLine(track.done, track.total)}
        />
      ) : null}
    </ExploradorHeroi>
  )
}

/** A cor de cada área no Aprender; o verde é da trilha da criança, no alto. */
const COR_DA_AREA: Readonly<Record<string, `#${string}`>> = {
  'criacao-de-jogos': '#0b7a54',
  matematica: '#1b5cf3',
  computacao: '#6d3bf5',
  'educacao-financeira': '#b55a00',
  'lingua-portuguesa': '#c8246f',
  ciencias: '#0e7c86',
}
const CORES_LIVRES = ['#1b5cf3', '#6d3bf5', '#b55a00', '#0e7c86', '#c8246f'] as const

/** Uma cor por trilha, sem repetir enquanto houver cor: duas da mesma área não ficam iguais. */
export function coresDasTrilhas(
  tracks: readonly Pick<LearnerTrackView, 'areaSlug'>[],
): `#${string}`[] {
  const usadas = new Set<string>()
  return tracks.map(({ areaSlug }, i) => {
    const daArea = areaSlug ? COR_DA_AREA[areaSlug] : undefined
    const cor =
      daArea && !usadas.has(daArea)
        ? daArea
        : (CORES_LIVRES.find((livre) => !usadas.has(livre)) ??
          CORES_LIVRES[i % CORES_LIVRES.length] ??
          '#1b5cf3')
    usadas.add(cor)
    return cor
  })
}

/** Uma das outras trilhas: o bloco de cor inteiro abre o caminho dela. */
function OutraTrilha({ track, cor }: { track: LearnerTrackView; cor: `#${string}` }) {
  const Icone = areaIcone(track.areaSlug)
  const capa = track.items.find((item) => item.coverImageUrl)?.coverImageUrl ?? null
  return (
    <li className="flex">
      <Link
        href={`/trilhas/${track.id}`}
        prefetch={false}
        className="fx-bloco w-full"
        style={tom(cor)}
      >
        {capa ? (
          <img src={capa} alt="" className="block h-44 w-full bg-white object-cover" />
        ) : (
          <span
            aria-hidden
            className="grid h-44 w-full place-items-center bg-white text-(--fx-cor)"
          >
            <Icone className="size-20" strokeWidth={2} />
          </span>
        )}
        <span className="flex flex-1 flex-col gap-3 px-5 pt-[1.125rem] pb-5">
          <span className="sz-display text-[1.6875rem] leading-tight [overflow-wrap:anywhere]">
            {nomeCurtoDaTrilha(track.name)}
          </span>
          {track.objective ? (
            <span className="line-clamp-2 font-extrabold text-lg leading-snug">
              {track.objective}
            </span>
          ) : null}
          <span className="mt-auto pt-1">
            <BarraSobreCor
              feitos={track.done}
              total={track.total}
              texto={etapasLine(track.done, track.total)}
            />
          </span>
        </span>
      </Link>
    </li>
  )
}

/** As trilhas das faixas de antes numa linha só; a lista abre no lugar. */
function ParaRelembrar({ tracks }: { tracks: readonly LearnerTrackView[] }) {
  if (!tracks.length) return null
  return (
    <details className="group">
      <summary className="flex min-h-14 cursor-pointer list-none flex-wrap items-center gap-x-[1.125rem] gap-y-2 rounded-2xl p-1 [&::-webkit-details-marker]:hidden">
        <Ladrilho icone={History} cor="#46536e" />
        <span className="min-w-0 flex-[1_1_14rem]">
          <span className="sz-display block text-2xl">Para relembrar</span>
          <span className="block font-bold text-(--sz-ink-muted) text-lg">
            As trilhas de antes, abertas para rever quando quiser
          </span>
        </span>
        <span className="inline-flex min-h-11 items-center gap-1 font-black text-(--sz-action-step) text-lg">
          <span className="group-open:hidden">
            {tracks.length === 1 ? 'Ver a trilha' : `Ver as ${tracks.length} trilhas`}
          </span>
          <span className="hidden group-open:inline">Fechar</span>
          <ChevronRight
            className="size-5 transition-transform group-open:rotate-90 motion-reduce:transition-none"
            strokeWidth={3}
            aria-hidden
          />
        </span>
      </summary>
      <ul className="m-0 mt-4 grid list-none gap-4 p-0 sm:grid-cols-2">
        {tracks.map((track) => (
          <li key={track.id}>
            <Link
              href={`/trilhas/${track.id}`}
              prefetch={false}
              className="fx-carta flex min-h-16 items-center gap-4 px-5 py-3"
            >
              <span className="min-w-0 flex-1 font-black text-lg [overflow-wrap:anywhere]">
                {track.name}
              </span>
              <span className="whitespace-nowrap font-bold text-(--sz-ink-muted)">
                {track.done} de {track.total}
              </span>
              <ChevronRight className="size-5 shrink-0" strokeWidth={3} aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </details>
  )
}
