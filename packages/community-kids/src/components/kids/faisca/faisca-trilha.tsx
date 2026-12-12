'use client'

import {
  bandTrackLibraryProgress,
  bandTrackUnitLine,
  type LearnerTrackItemView,
  type LearnerTrackUnitView,
  type LearnerTrackView,
} from '@sistemazero/core/band-tracks'
import { Check, Gift, LibraryBig, List, Map as MapIcon, Play, Route, Users } from 'lucide-react'
import Link from 'next/link'
import { type CSSProperties, type ReactNode, useState } from 'react'
import { itemHref, itemStatus, nextItem } from '@/lib/band-tracks'
import { fromTrack } from '@/lib/course-return'
import { estrelasDoCurso } from '@/lib/faisca-stars'
import { savePlatformPreference } from '@/lib/save-platform-preference'
import { TrackChest } from '../band-tracks/track-chest'
import { UnitAnimationThumb } from '../band-tracks/unit-animation'
import type { TrailArtSide } from '../trail-layout'
import { TrailUnitBody } from '../trail-unit-body'
import { corDa, FaiscaEstrelas } from './faisca-parts'

/** Medidas do caminho: cada etapa numa linha, deslocada para os lados como numa trilha. */
const LARGURA = 640
const LINHA = 270
/** No Explorador as etapas são um passo menores e o nome fica ao lado do nó. */
const LINHA_EX = 190
const PASSO = 110
const DESVIO = [0, -1, -1.6, -1, 0, 1, 1.6, 1] as const

/** O centro horizontal de cada etapa (o caminho em curva, que se repete a cada 8 etapas). */
export function desvioDaEtapa(index: number): number {
  return DESVIO[index % DESVIO.length] ?? 0
}

/**
 * A trilha da Faísca (proposta visual de 11/12/2026, prancha P3): o banner verde com as estrelas,
 * o caminho em curva com o nome de cada etapa (a de agora maior, com o balão "Começar") e, ao
 * lado, a escolha entre Caminho e Lista e o recado para o adulto.
 *
 * O Inventor (prancha P3 da proposta dele) usa a trilha compacta no roxo da faixa: a etapa de agora
 * com um cartão ao lado (o nome e o botão) e o baú no fim do caminho, que abre quando a trilha acaba.
 *
 * Fiel aos dados: as etapas de uma trilha nunca são trancadas (dá para abrir qualquer uma), então
 * as que faltam aparecem "a fazer", com o número, e não com cadeado.
 *
 * O Explorador (proposta visual de 11/12/2026, prancha P3) usa a mesma trilha `compacta`: o banner
 * com a barra de feitos no lugar das estrelas e a troca Caminho/Lista nele, os nós um passo menores
 * com o nome ao lado, e a coluna da direita trocada pelo `lado` (liga, missões, desafios).
 */
export function FaiscaTrilha({
  track,
  viewerId,
  initialView,
  readOnly = false,
  compacta = false,
  rotulo = 'Sua trilha',
  lado,
  passos,
  inventor = false,
}: {
  track: LearnerTrackView
  viewerId: string
  initialView?: 'path' | 'list'
  readOnly?: boolean
  compacta?: boolean
  /** O sobretítulo do banner ("Sua trilha"; no Explorador, a área e a faixa). */
  rotulo?: string
  /** A coluna da direita do Explorador; sem ela fica a da Faísca. */
  lado?: ReactNode
  /** Os passos de aprender da faixa, no banner (Construtor: "Organize uma pequena criação"). */
  passos?: readonly string[]
  /** O Inventor: o banner roxo, o cartão da etapa de agora e o baú no fim. */
  inventor?: boolean
}) {
  const [view, setView] = useState<'path' | 'list'>(initialView ?? 'path')
  const [aviso, setAviso] = useState('')
  const atual = nextItem(track)
  async function escolher(value: 'path' | 'list') {
    setView(value)
    if (readOnly) return
    setAviso('')
    try {
      await savePlatformPreference(viewerId, { trackView: value })
    } catch {
      setAviso('A tela mudou, mas não deu para guardar a escolha agora.')
    }
  }
  return (
    <div className="flex flex-col gap-8">
      <section
        aria-label={`Trilha ${track.name}`}
        className="fx-hero flex flex-wrap items-center gap-6 px-7 py-7 md:px-9"
        style={inventor ? ROXO : corDa('aprender')}
      >
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white/20 px-4 py-1.5 font-black text-sm uppercase tracking-[0.06em]">
            <Route className="size-4" aria-hidden />
            {rotulo}
          </span>
          <h2
            className={`sz-display fx-sombra ${compacta ? 'text-3xl md:text-4xl' : 'text-4xl md:text-5xl'}`}
          >
            {track.name}
          </h2>
          {track.objective ? (
            <p className="max-w-2xl font-bold text-lg opacity-95">{track.objective}</p>
          ) : null}
          {passos?.length ? (
            <ol
              aria-label="Como aprender nesta trilha"
              className="m-0 max-w-2xl list-none p-0 font-bold opacity-90"
            >
              {passos.map((passo, index) => (
                <li key={passo} className="inline">
                  {index ? <span aria-hidden> · </span> : null}
                  {passo}
                </li>
              ))}
            </ol>
          ) : null}
        </div>
        {compacta ? (
          <div className="flex w-full flex-col gap-3 sm:w-64">
            <span className="font-black text-lg">
              {track.done} de {track.total} feitos
            </span>
            <span
              className="fx-barra h-4 bg-white/25"
              role="img"
              aria-label={`${track.done} de ${track.total} feitos`}
            >
              <i
                style={{
                  width: `${Math.max(4, Math.round((track.done / Math.max(1, track.total)) * 100))}%`,
                  ['--fx-cor' as string]: '#ffc02e',
                }}
              />
            </span>
            <VerComo view={view} escolher={escolher} />
          </div>
        ) : (
          <div className="flex flex-col items-end gap-2">
            <FaiscaEstrelas acesas={estrelasDoCurso(track.done, track.total)} className="size-10" />
            <span className="font-black text-lg">
              {track.done} de {track.total} feitos
            </span>
          </div>
        )}
      </section>
      {aviso && compacta ? <p role="status">{aviso}</p> : null}
      <div
        className={`grid items-start gap-8 ${compacta ? 'xl:grid-cols-[minmax(0,1fr)_21.25rem]' : 'lg:grid-cols-[minmax(0,1fr)_20rem]'}`}
      >
        <div className="min-w-0">
          {!track.items.length ? (
            <p className="kids-carta p-6 font-bold text-lg">
              Ainda não há etapas nesta trilha. Peça ajuda a um adulto.
            </p>
          ) : view === 'path' ? (
            <Caminho
              track={track}
              atual={atual}
              compacta={compacta}
              inventor={inventor}
              readOnly={readOnly}
            />
          ) : (
            <Lista track={track} atual={atual} readOnly={readOnly} />
          )}
        </div>
        {lado ? (
          <aside aria-label="Seu dia" className="flex flex-col gap-5">
            {lado}
          </aside>
        ) : compacta ? null : (
          <aside className="flex flex-col gap-6 lg:sticky lg:top-6">
            <div className="kids-carta flex flex-col gap-3 p-5">
              <p className="sz-display text-2xl">Ver como</p>
              <div role="group" aria-label="Visualização da trilha" className="grid gap-3">
                {(
                  [
                    ['path', 'Caminho', MapIcon],
                    ['list', 'Lista', List],
                  ] as const
                ).map(([value, nome, Icone]) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={view === value}
                    onClick={() => void escolher(value)}
                    className={`fx-botao min-h-16 justify-start px-5 text-xl ${view === value ? '' : 'fx-botao--branco text-(--sz-ink)'}`}
                    style={view === value ? corDa('inicio') : undefined}
                  >
                    <Icone className="size-7" aria-hidden />
                    {nome}
                  </button>
                ))}
              </div>
              {aviso ? <p role="status">{aviso}</p> : null}
            </div>
            <div className="kids-carta flex flex-col gap-3 bg-(--sz-yellow-surface) p-6">
              <span
                className="grid size-16 place-items-center rounded-[1.1rem] text-(--sz-ink)"
                style={{ background: 'var(--sz-yellow)' }}
              >
                <Users className="size-9" aria-hidden />
              </span>
              <p className="sz-display text-2xl">Para o adulto</p>
              <p className="font-bold text-[#5c4400]">
                A ordem é uma sugestão: dá para abrir qualquer etapa e voltar às que já foram
                feitas.
              </p>
            </div>
          </aside>
        )}
      </div>
    </div>
  )
}

/** A troca Caminho/Lista do banner do Explorador (branca sobre o verde). */
function VerComo({
  view,
  escolher,
}: {
  view: 'path' | 'list'
  escolher: (value: 'path' | 'list') => Promise<void>
}) {
  return (
    <div role="group" aria-label="Visualização da trilha" className="flex gap-2">
      {(
        [
          ['path', 'Caminho', MapIcon],
          ['list', 'Lista', List],
        ] as const
      ).map(([value, nome, Icone]) => (
        <button
          key={value}
          type="button"
          aria-pressed={view === value}
          onClick={() => void escolher(value)}
          className={`inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-2xl px-3 font-black ${view === value ? 'bg-white text-(--sz-ink)' : 'text-white shadow-[inset_0_0_0_3px_rgb(255_255_255/0.5)]'}`}
        >
          <Icone className="size-5" aria-hidden />
          {nome}
        </button>
      ))}
    </div>
  )
}

/** O roxo da faixa Inventor (`AGE_BANDS.inventor.defaultColor`) no banner da trilha. */
const ROXO = { '--fx-cor': '#6b3fd1', '--fx-degrau': '#4a2a9c' } as CSSProperties

/**
 * As paradas do caminho (Marco B, B5): em cada unidade, o título ("Unidade 2 de 4"), as etapas e o
 * baú no fim; o da última unidade é o baú grande da trilha. Sem unidades na leitura (o adulto, o
 * members de antes), só as etapas e, no Inventor, o desenho do baú de antes.
 */
type Parada =
  | { readonly tipo: 'etapa'; readonly item: LearnerTrackItemView; readonly indice: number }
  | { readonly tipo: 'unidade'; readonly unidade: LearnerTrackUnitView; readonly ordem: number }
  | { readonly tipo: 'bau-unidade'; readonly unidade: LearnerTrackUnitView; readonly ordem: number }
  | { readonly tipo: 'bau-desenho' }

export function paradasDoCaminho(track: LearnerTrackView, inventor: boolean): Parada[] {
  const unidades = track.units ?? []
  if (unidades.length === 0) {
    const etapas = track.items.map((item, indice): Parada => ({ tipo: 'etapa', item, indice }))
    return inventor ? [...etapas, { tipo: 'bau-desenho' }] : etapas
  }
  return unidades.flatMap((unidade, ordem): Parada[] => [
    { tipo: 'unidade', unidade, ordem },
    ...track.items
      .slice(unidade.start, unidade.start + unidade.count)
      .map((item, k): Parada => ({ tipo: 'etapa', item, indice: unidade.start + k })),
    { tipo: 'bau-unidade', unidade, ordem },
  ])
}

/**
 * O começo da unidade no caminho (Marco B, B5 e B6): "Unidade 2 de 4 · 1 de 3", o título e o
 * resumo, como a faixa do módulo na página do curso.
 */
function TituloDaUnidade({
  unidade,
  ordem,
  total,
}: {
  unidade: LearnerTrackUnitView
  ordem: number
  total: number
}) {
  return (
    <header className="kids-carta flex flex-col gap-1 px-5 py-4">
      <span className="font-black text-(--sz-ink-muted) text-xs uppercase tracking-[0.06em]">
        {bandTrackUnitLine(ordem, total)} · {unidade.done} de {unidade.count}
      </span>
      <h3 id={`unidade-${unidade.id}`} className="sz-display text-xl leading-tight">
        {unidade.title}
      </h3>
      {unidade.summary ? (
        <p className="m-0 font-bold text-(--sz-ink-muted)">{unidade.summary}</p>
      ) : null}
    </header>
  )
}

/**
 * O caminho da trilha (Marco B, B5 e B6). Com unidades, cada unidade é um trecho como o módulo da
 * página do curso: no começo, o título, "Unidade 2 de 4" e o resumo; ao lado do caminho, a
 * animação da unidade (`TrailUnitBody`, o mesmo do curso, com o lado alternado); no fim, o baú.
 * Sem unidades na leitura (o adulto, o members de antes), um trecho só. As figuras fixas de antes
 * (o Zappy e o gatinho) saíram: quem enfeita o caminho é a animação de cada unidade.
 * Com o "Menos movimento" dos Apoios, a animação fica parada (`TrailUnitBody`).
 */
function Caminho({
  track,
  atual,
  compacta = false,
  inventor = false,
  readOnly = false,
}: {
  track: LearnerTrackView
  atual: LearnerTrackItemView | null
  compacta?: boolean
  inventor?: boolean
  readOnly?: boolean
}) {
  const paradas = paradasDoCaminho(track, inventor)
  const unidades = track.units ?? []
  const trecho = (lista: readonly Parada[]) => (
    <Trecho
      track={track}
      paradas={lista}
      atual={atual}
      compacta={compacta}
      inventor={inventor}
      readOnly={readOnly}
    />
  )
  if (unidades.length === 0) return trecho(paradas)
  const trechos: { unidade: LearnerTrackUnitView; ordem: number; paradas: Parada[] }[] = []
  for (const parada of paradas) {
    if (parada.tipo === 'unidade')
      trechos.push({ unidade: parada.unidade, ordem: parada.ordem, paradas: [] })
    else trechos.at(-1)?.paradas.push(parada)
  }
  return (
    <div className="flex flex-col gap-12">
      {trechos.map(({ unidade, ordem, paradas: lista }) => {
        const lado: TrailArtSide = ordem % 2 === 0 ? 'left' : 'right'
        return (
          <section
            key={unidade.id}
            aria-labelledby={`unidade-${unidade.id}`}
            className="flex flex-col"
          >
            <TituloDaUnidade unidade={unidade} ordem={ordem} total={unidades.length} />
            <TrailUnitBody src={unidade.animation ?? null} preferredSide={lado}>
              {trecho(lista)}
            </TrailUnitBody>
          </section>
        )
      })}
    </div>
  )
}

/** Um trecho do caminho: as etapas e o baú da unidade, em curva. */
function Trecho({
  track,
  paradas,
  atual,
  compacta = false,
  inventor = false,
  readOnly = false,
}: {
  track: LearnerTrackView
  paradas: readonly Parada[]
  atual: LearnerTrackItemView | null
  compacta?: boolean
  inventor?: boolean
  readOnly?: boolean
}) {
  const linha = compacta ? LINHA_EX : LINHA
  // O baú da unidade ocupa menos que uma etapa.
  const alturas = paradas.map((parada) => (parada.tipo === 'bau-unidade' ? linha * 0.6 : linha))
  const unidades = track.units ?? []
  const pontos = paradas.map((_, index) => {
    const antes = alturas.slice(0, index).reduce((soma, altura) => soma + altura, 0)
    return {
      x: LARGURA / 2 + desvioDaEtapa(index) * PASSO,
      y: antes + (alturas[index] ?? linha) / 2,
    }
  })
  const altura = alturas.reduce((soma, valor) => soma + valor, 0)
  const curva = pontos
    .map((p, index) => {
      if (index === 0) return `M${p.x} ${p.y}`
      const antes = pontos[index - 1] ?? p
      const meio = (antes.y + p.y) / 2
      return `C${antes.x} ${meio}, ${p.x} ${meio}, ${p.x} ${p.y}`
    })
    .join(' ')
  const indiceAtual = atual ? track.items.indexOf(atual) : -1
  return (
    <div className="relative mx-auto" style={{ width: '100%', maxWidth: LARGURA, height: altura }}>
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0 size-full"
        viewBox={`0 0 ${LARGURA} ${altura}`}
        preserveAspectRatio="none"
      >
        <path d={curva} stroke="#c9d5e6" strokeWidth={22} fill="none" strokeLinecap="round" />
        <path
          d={curva}
          stroke="#fff"
          strokeWidth={6}
          strokeDasharray="2 20"
          fill="none"
          strokeLinecap="round"
        />
      </svg>
      <ol aria-label="Etapas da trilha" className="absolute inset-0 m-0 list-none p-0">
        {paradas.map((parada, index) => {
          const ponto = pontos[index] ?? { x: LARGURA / 2, y: 0 }
          const lugar = {
            left: `${(ponto.x / LARGURA) * 100}%`,
            top: ponto.y,
            transform: 'translate(-50%, -50%)',
          }
          if (parada.tipo === 'etapa')
            return (
              <li
                key={`${parada.item.kind}:${parada.item.id}`}
                data-trail-obstacle
                className="absolute"
                style={lugar}
              >
                <Etapa
                  item={parada.item}
                  href={itemHref(parada.item, fromTrack(track.id))}
                  agora={parada.indice === indiceAtual}
                  numero={parada.indice + 1}
                  compacta={compacta}
                  inventor={inventor}
                  nomeAEsquerda={desvioDaEtapa(index) > 0}
                />
              </li>
            )
          if (parada.tipo === 'bau-unidade') {
            const ultima = parada.ordem === unidades.length - 1
            return (
              <li
                key={`bau:${parada.unidade.id}`}
                data-trail-obstacle
                className="absolute w-max"
                style={lugar}
              >
                <TrackChest
                  target={{
                    trackId: track.id,
                    trackName: track.name,
                    unitId: parada.unidade.id,
                    unitTitle: parada.unidade.title,
                    last: ultima,
                  }}
                  chest={parada.unidade.chest}
                  big={ultima}
                  readOnly={readOnly}
                />
              </li>
            )
          }
          if (parada.tipo === 'bau-desenho')
            return (
              <li key="bau-da-trilha" data-trail-obstacle className="absolute" style={lugar}>
                <BauDaTrilha aberto={track.total > 0 && track.done >= track.total} />
              </li>
            )
          return null
        })}
      </ol>
    </div>
  )
}

function Etapa({
  item,
  href,
  agora,
  numero,
  compacta = false,
  inventor = false,
  nomeAEsquerda = false,
}: {
  item: LearnerTrackItemView
  href: string | null
  agora: boolean
  numero: number
  compacta?: boolean
  inventor?: boolean
  nomeAEsquerda?: boolean
}) {
  const status = itemStatus(item)
  if (compacta)
    return <EtapaCompacta {...{ item, href, agora, numero, nomeAEsquerda, status, inventor }} />
  const no = item.done ? (
    <span className="grid size-28 place-items-center rounded-full bg-(--sz-yellow) text-[#7a4a00] shadow-[0_9px_0_#b98100]">
      <Check className="size-14" strokeWidth={3.5} aria-hidden />
    </span>
  ) : agora ? (
    <span className="relative grid">
      <AnelDoAtual degrau={9} folga={12} />
      <span className="relative grid size-36 place-items-center rounded-full bg-(--sz-action) text-white shadow-[0_9px_0_var(--sz-action-step)]">
        <Play className="size-16" fill="currentColor" aria-hidden />
        <span className="absolute bottom-[calc(100%+1.25rem)] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[1.1rem] bg-white px-6 py-3 font-black text-(--sz-action) text-2xl shadow-[0_0_0_2px_var(--sz-line),0_5px_0_2px_var(--sz-card-step)]">
          {status.action}
        </span>
      </span>
    </span>
  ) : (
    <span className="grid size-28 place-items-center rounded-full bg-[#d7dfeb] font-black text-4xl text-[#5f6d89] shadow-[0_9px_0_#aebbd0]">
      {numero}
    </span>
  )
  const nome = (
    <span
      // Abaixo do anel da etapa atual, o nome não encosta nele (o anel desce 21px abaixo do círculo).
      className={`${agora ? 'mt-10' : 'mt-4'} block max-w-56 rounded-full px-4 py-1.5 text-center font-black text-lg leading-tight ${item.done || agora ? 'bg-white text-(--sz-ink)' : 'text-[#5f6d89]'}`}
    >
      {item.title}
      <LinhaDaBiblioteca item={item} />
    </span>
  )
  const conteudo = (
    <span className="flex flex-col items-center">
      {no}
      {nome}
    </span>
  )
  return href ? (
    <Link
      href={href}
      prefetch={false}
      aria-label={`${status.action}: ${item.title}`}
      aria-current={agora ? 'step' : undefined}
      className="block rounded-[2rem] focus-visible:outline-4 focus-visible:outline-(--sz-ink) focus-visible:outline-offset-4"
    >
      {conteudo}
    </Link>
  ) : (
    <span className="flex flex-col items-center">
      {conteudo}
      <span className="sr-only">Em preparação</span>
    </span>
  )
}

/**
 * Marco C (C2c): o anel azul-claro da etapa atual ENVOLVE O BOTÃO INTEIRO, o círculo e o degrau de
 * baixo, centrado no conjunto (antes era a sombra do círculo, e o botão parecia "caído" dentro
 * dele). É um círculo: a mesma folga em cima e embaixo do conjunto (círculo + degrau) e a folga mais
 * meio degrau dos lados. Fica atrás do botão (vem antes, os dois posicionados).
 */
export function anelDoAtual(degrau: number, folga: number) {
  return {
    top: -folga,
    bottom: -(folga + degrau),
    left: -(folga + degrau / 2),
    right: -(folga + degrau / 2),
  }
}

function AnelDoAtual({
  degrau,
  folga,
  cor = 'rgb(27 92 243 / 0.18)',
}: {
  degrau: number
  folga: number
  cor?: string
}) {
  return (
    <span
      aria-hidden
      data-anel-atual
      className="pointer-events-none absolute rounded-full"
      style={{ ...anelDoAtual(degrau, folga), background: cor }}
    />
  )
}

/** A etapa do Explorador: o nó menor e o nome ao lado (do lado de fora da curva). */
function EtapaCompacta({
  item,
  href,
  agora,
  numero,
  nomeAEsquerda,
  status,
  inventor = false,
}: {
  item: LearnerTrackItemView
  href: string | null
  agora: boolean
  numero: number
  nomeAEsquerda: boolean
  status: ReturnType<typeof itemStatus>
  inventor?: boolean
}) {
  if (inventor && agora)
    return <EtapaAgoraDoInventor {...{ item, href, numero, nomeAEsquerda, status }} />
  const no = item.done ? (
    <span className="grid size-24 place-items-center rounded-full bg-(--sz-yellow) text-[#7a4a00] shadow-[0_8px_0_#b98100]">
      <Check className="size-11" strokeWidth={3.5} aria-hidden />
    </span>
  ) : agora ? (
    <span className="relative grid">
      <AnelDoAtual degrau={8} folga={10} />
      <span className="relative grid size-28 place-items-center rounded-full bg-(--sz-action) text-white shadow-[0_8px_0_var(--sz-action-step)]">
        <Play className="size-12" fill="currentColor" aria-hidden />
        <span className="absolute bottom-[calc(100%+1.25rem)] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-2xl bg-white px-5 py-2 font-black text-(--sz-action) text-xl shadow-[0_0_0_2px_var(--sz-line),0_5px_0_2px_var(--sz-card-step)]">
          {status.action}
        </span>
      </span>
    </span>
  ) : (
    <span className="grid size-24 place-items-center rounded-full bg-[#d7dfeb] font-black text-3xl text-[#5f6d89] shadow-[0_8px_0_#aebbd0]">
      {numero}
    </span>
  )
  const nome = (
    <span
      className={`absolute top-1/2 w-max max-w-52 -translate-y-1/2 font-black text-lg leading-tight ${
        agora
          ? nomeAEsquerda
            ? 'right-[calc(100%+2rem)] text-right'
            : 'left-[calc(100%+2rem)]'
          : nomeAEsquerda
            ? 'right-[calc(100%+1rem)] text-right'
            : 'left-[calc(100%+1rem)]'
      } ${item.done || agora ? 'text-(--sz-ink)' : 'text-[#5f6d89]'}`}
    >
      {numero}. {item.title}
      <LinhaDaBiblioteca item={item} />
    </span>
  )
  const conteudo = (
    <span className="relative flex items-center">
      {no}
      {nome}
    </span>
  )
  return href ? (
    <Link
      href={href}
      prefetch={false}
      aria-label={`${status.action}: ${item.title}`}
      aria-current={agora ? 'step' : undefined}
      className="block rounded-full focus-visible:outline-4 focus-visible:outline-(--sz-ink) focus-visible:outline-offset-4"
    >
      {conteudo}
    </Link>
  ) : (
    <span className="block">
      {conteudo}
      <span className="sr-only">Em preparação</span>
    </span>
  )
}

/**
 * A etapa de agora do Inventor (prancha P3): o nó roxo com o anel e, ao lado, um cartão com o
 * número, o nome e o botão verde, como o cartão de lição do Duolingo.
 */
function EtapaAgoraDoInventor({
  item,
  href,
  numero,
  nomeAEsquerda,
  status,
}: {
  item: LearnerTrackItemView
  href: string | null
  numero: number
  nomeAEsquerda: boolean
  status: ReturnType<typeof itemStatus>
}) {
  const conteudo = (
    <span className="relative flex items-center">
      <span className="relative grid">
        <AnelDoAtual degrau={8} folga={10} cor="rgb(107 63 209 / 0.18)" />
        <span className="relative grid size-24 place-items-center rounded-full bg-[#6b3fd1] text-white shadow-[0_8px_0_#4a2a9c]">
          <Play className="size-11" fill="currentColor" aria-hidden />
        </span>
      </span>
      <span
        className={`absolute top-1/2 flex w-max max-w-72 -translate-y-1/2 items-center gap-4 rounded-3xl bg-white px-5 py-3.5 shadow-[0_0_0_2px_var(--sz-line),0_5px_0_2px_var(--sz-card-step)] ${nomeAEsquerda ? 'right-[calc(100%+2rem)]' : 'left-[calc(100%+2rem)]'}`}
      >
        <span className="flex min-w-0 flex-col">
          <span className="font-black text-[#4b2a9a] text-xs uppercase tracking-[0.06em]">
            Etapa {numero} · agora
          </span>
          <span className="font-black text-lg leading-tight">{item.title}</span>
        </span>
        {href ? (
          <span
            className="fx-botao fx-botao--in min-h-11 shrink-0 px-4 text-base"
            style={corDa('aprender')}
          >
            {status.action}
          </span>
        ) : null}
      </span>
    </span>
  )
  return href ? (
    <Link
      href={href}
      prefetch={false}
      aria-label={`${status.action}: ${item.title}`}
      aria-current="step"
      className="block rounded-full focus-visible:outline-4 focus-visible:outline-(--sz-ink) focus-visible:outline-offset-4"
    >
      {conteudo}
    </Link>
  ) : (
    <span className="block" aria-current="step">
      {conteudo}
      <span className="sr-only">Em preparação</span>
    </span>
  )
}

/**
 * A etapa biblioteca inteira (Marco B): o selo roxo "12 atividades · 3 feitas" embaixo do nome. Ao
 * abrir, a etapa mostra as atividades dela em ordem (`/trilhas/:id/biblioteca/:libraryId`).
 */
function LinhaDaBiblioteca({ item }: { item: LearnerTrackItemView }) {
  if (item.kind !== 'library' || !item.library) return null
  return (
    <span className="mt-1 flex w-fit items-center gap-1.5 rounded-full bg-[#6b3fd1] px-3 py-0.5 font-extrabold text-sm text-white">
      <LibraryBig className="size-4" aria-hidden />
      {bandTrackLibraryProgress(item.library.done, item.library.total)}
    </span>
  )
}

/** O baú no fim do caminho do Inventor: fechado até a trilha acabar. */
function BauDaTrilha({ aberto }: { aberto: boolean }) {
  return (
    <span className="relative flex items-center">
      <span
        className={
          aberto
            ? 'grid size-24 place-items-center rounded-[1.75rem] bg-(--sz-yellow) text-[#7a4a00] shadow-[0_8px_0_#b98100]'
            : 'grid size-24 place-items-center rounded-[1.75rem] bg-[#fff3c4] text-[#b98100] shadow-[0_8px_0_#e5c468]'
        }
      >
        <Gift className="size-11" aria-hidden />
      </span>
      <span className="absolute top-1/2 left-[calc(100%+1rem)] w-max max-w-52 -translate-y-1/2 font-black text-[#5f6d89] text-lg leading-tight">
        {aberto ? 'Baú da trilha aberto' : 'Baú da trilha: termine as etapas para abrir'}
      </span>
    </span>
  )
}

function Lista({
  track,
  atual,
  readOnly = false,
}: {
  track: LearnerTrackView
  atual: LearnerTrackItemView | null
  readOnly?: boolean
}) {
  const unidades = track.units ?? []
  const linhaDoItem = (item: LearnerTrackItemView, index: number) => {
    const status = itemStatus(item)
    const href = itemHref(item, fromTrack(track.id))
    const agora = atual === item
    return (
      <li key={`${item.kind}:${item.id}`} className="kids-carta flex items-center gap-5 p-4">
        <span
          aria-hidden
          className={`grid size-16 shrink-0 place-items-center rounded-full font-black text-2xl ${item.done ? 'bg-(--sz-yellow) text-[#7a4a00]' : agora ? 'bg-(--sz-action) text-white' : 'bg-[#d7dfeb] text-[#5f6d89]'}`}
        >
          {item.done ? (
            <Check className="size-8" strokeWidth={3.5} />
          ) : agora ? (
            <Play className="size-8" fill="currentColor" />
          ) : (
            index + 1
          )}
        </span>
        <span className="sz-display min-w-0 flex-1 text-2xl">
          {item.title}
          <LinhaDaBiblioteca item={item} />
        </span>
        {href ? (
          <Link
            href={href}
            prefetch={false}
            aria-label={`${status.action}: ${item.title}`}
            className="fx-botao min-h-14 px-6 text-lg"
            style={corDa(agora ? 'aprender' : 'inicio')}
          >
            {status.action}
          </Link>
        ) : null}
      </li>
    )
  }
  if (unidades.length === 0)
    return (
      <ol aria-label="Etapas da trilha" className="m-0 flex list-none flex-col gap-4 p-0">
        {track.items.map(linhaDoItem)}
      </ol>
    )
  // Marco B (B5): a lista por unidade, com o título, o andamento e o baú no fim de cada uma.
  return (
    <div className="flex flex-col gap-8">
      {unidades.map((unidade, ordem) => {
        const ultima = ordem === unidades.length - 1
        return (
          <section
            key={unidade.id}
            aria-labelledby={`unidade-${unidade.id}`}
            className="flex flex-col gap-4"
          >
            <div className="flex items-center gap-4">
              <h3 id={`unidade-${unidade.id}`} className="flex min-w-0 flex-1 flex-col">
                <span className="font-black text-(--sz-ink-muted) text-sm uppercase tracking-[0.06em]">
                  {bandTrackUnitLine(ordem, unidades.length)} · {unidade.done} de {unidade.count}{' '}
                  feitos
                </span>
                <span className="sz-display text-2xl">{unidade.title}</span>
                {unidade.summary ? (
                  <span className="font-bold text-(--sz-ink-muted) text-base">
                    {unidade.summary}
                  </span>
                ) : null}
              </h3>
              <UnitAnimationThumb animation={unidade.animation} />
            </div>
            <ol
              aria-label={`Etapas de ${unidade.title}`}
              className="m-0 flex list-none flex-col gap-4 p-0"
            >
              {track.items
                .slice(unidade.start, unidade.start + unidade.count)
                .map((item, k) => linhaDoItem(item, unidade.start + k))}
            </ol>
            <div className="kids-carta flex items-center gap-5 p-4">
              <TrackChest
                target={{
                  trackId: track.id,
                  trackName: track.name,
                  unitId: unidade.id,
                  unitTitle: unidade.title,
                  last: ultima,
                }}
                chest={unidade.chest}
                big={ultima}
                readOnly={readOnly}
              />
            </div>
          </section>
        )
      })}
    </div>
  )
}
