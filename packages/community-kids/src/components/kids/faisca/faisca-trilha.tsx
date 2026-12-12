'use client'

import {
  bandTrackLibraryProgress,
  bandTrackUnitLine,
  type LearnerTrackItemView,
  type LearnerTrackUnitView,
  type LearnerTrackView,
} from '@sistemazero/core/band-tracks'
import { Check, LibraryBig, List, Map as MapIcon, Play, Route, Users } from 'lucide-react'
import Link from 'next/link'
import { type CSSProperties, type ReactNode, useLayoutEffect, useRef, useState } from 'react'
import { itemHref, itemStatus, nextItem } from '@/lib/band-tracks'
import { fromTrack } from '@/lib/course-return'
import { estrelasDoCurso } from '@/lib/faisca-stars'
import { savePlatformPreference } from '@/lib/save-platform-preference'
import { TrackChest } from '../band-tracks/track-chest'
import { UnitAnimationThumb } from '../band-tracks/unit-animation'
import type { TrailArtSide } from '../trail-layout'
import { TrailUnitBody } from '../trail-unit-body'
import { corDa, FaiscaEstrelas } from './faisca-parts'

/**
 * Medidas do caminho (referência aprovada em 12/12/2026): um "S" largo, cada etapa numa linha e o
 * nome ao lado do nó. O caminho é desenhado em pixels de verdade (a largura medida no navegador),
 * sem esticar o SVG: a faixa tem largura constante e os pontinhos ficam redondos.
 */
const LARGURA = 640
const LINHA = 260
/** No Explorador, no Construtor e no Inventor as etapas são um passo menores. */
const LINHA_EX = 228
/** Espaço a mais em cima quando a primeira parada é a etapa de agora (o balão "Começar"). */
const BALAO = 48
/** Direita, esquerda, esquerda, direita… (entre dois nós do mesmo lado, uma barriga para fora). */
const LADOS = [1, -1, -1, 1] as const
/** O afastamento dos nós do centro: proporcional à largura, sem passar da borda no celular. */
const AMPLITUDE = { fracao: 0.22, minimo: 64, maximo: 150 } as const
const AMPLITUDE_CSS = `clamp(${AMPLITUDE.minimo}px, ${AMPLITUDE.fracao * 100}%, ${AMPLITUDE.maximo}px)`

/** O lado de cada parada no caminho: 1 à direita do centro, -1 à esquerda. */
export function ladoDaEtapa(index: number): 1 | -1 {
  return LADOS[index % LADOS.length] ?? 1
}

/** Quanto o nó se afasta do centro, em pixels, numa largura (a mesma conta do `AMPLITUDE_CSS`). */
export function amplitudeDoCaminho(largura: number): number {
  return Math.min(AMPLITUDE.maximo, Math.max(AMPLITUDE.minimo, largura * AMPLITUDE.fracao))
}

/**
 * O traçado do caminho entre os nós: de um lado para o outro, um "S" suave; entre dois nós do mesmo
 * lado, uma barriga para fora (como na referência). A faixa passa pelo centro de cada nó e sai dele
 * na vertical (um trecho reto do raio do nó, mais um pouco, embaixo e em cima): assim ela aparece
 * saindo do meio do nó, e não de um lado dele, mesmo onde a curva vira forte.
 */
export function curvaDoCaminho(
  pontos: readonly { x: number; y: number; raio: number }[],
  centro: number,
  amplitude: number,
): string {
  const partes: string[] = []
  pontos.forEach((p, index) => {
    if (index === 0) {
      partes.push(`M${p.x} ${p.y}`)
      return
    }
    const antes = pontos[index - 1] ?? p
    const saida = antes.y + antes.raio + 4
    const chegada = p.y - p.raio - 4
    const meio = (chegada - saida) / 2
    partes.push(`L${antes.x} ${saida}`)
    if (Math.abs(antes.x - p.x) < 1) {
      // A barriga: sai e chega na vertical e passa pelo ponto mais de fora (0,4 da amplitude),
      // com alças longas para a volta ficar redonda.
      const fora = Math.sign(p.x - centro) || 1
      const bx = p.x + fora * amplitude * 0.4
      const by = saida + meio
      partes.push(
        `C${antes.x} ${saida + meio * 0.75}, ${bx} ${by - meio * 0.75}, ${bx} ${by}`,
        `C${bx} ${by + meio * 0.75}, ${p.x} ${chegada - meio * 0.75}, ${p.x} ${chegada}`,
      )
    } else {
      partes.push(`C${antes.x} ${saida + meio}, ${p.x} ${chegada - meio}, ${p.x} ${chegada}`)
    }
    partes.push(`L${p.x} ${p.y}`)
  })
  return partes.join(' ')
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
 * baú da unidade no fim (todos iguais, como os módulos dos cursos). Sem unidades na leitura (o
 * adulto, o members de antes), só as etapas, sem baú de enfeite.
 */
type Parada =
  | { readonly tipo: 'etapa'; readonly item: LearnerTrackItemView; readonly indice: number }
  | { readonly tipo: 'unidade'; readonly unidade: LearnerTrackUnitView; readonly ordem: number }
  | { readonly tipo: 'bau-unidade'; readonly unidade: LearnerTrackUnitView; readonly ordem: number }

export function paradasDoCaminho(track: LearnerTrackView): Parada[] {
  const unidades = track.units ?? []
  if (unidades.length === 0) {
    return track.items.map((item, indice): Parada => ({ tipo: 'etapa', item, indice }))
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
  const paradas = paradasDoCaminho(track)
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

/**
 * Um trecho do caminho: as etapas e o baú da unidade (o último nó dela), em curva. Do servidor, os
 * nós vêm no lugar pelo CSS (o `AMPLITUDE_CSS`, a mesma conta); medida a largura no navegador, os
 * nós, a curva e a largura dos nomes saem todos dos mesmos pontos em pixels.
 */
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
  const caixa = useRef<HTMLDivElement>(null)
  const [largura, setLargura] = useState(0)
  useLayoutEffect(() => {
    const elemento = caixa.current
    if (!elemento) return
    const medir = () => setLargura(Math.round(elemento.getBoundingClientRect().width))
    medir()
    if (typeof ResizeObserver === 'undefined') return
    const observador = new ResizeObserver(medir)
    observador.observe(elemento)
    return () => observador.disconnect()
  }, [])
  const linha = compacta ? LINHA_EX : LINHA
  const unidades = track.units ?? []
  const indiceAtual = atual ? track.items.indexOf(atual) : -1
  const primeira = paradas[0]
  const topo =
    linha / 2 + (primeira?.tipo === 'etapa' && primeira.indice === indiceAtual ? BALAO : 0)
  const altura = topo + Math.max(0, paradas.length - 1) * linha + linha / 2
  const amplitude = amplitudeDoCaminho(largura)
  const pontos = largura
    ? paradas.map((parada, index) => ({
        x: largura / 2 + ladoDaEtapa(index) * amplitude,
        y: topo + index * linha,
        raio: raioDoNo(parada, indiceAtual, compacta, inventor),
      }))
    : []
  const curva = curvaDoCaminho(pontos, largura / 2, amplitude)
  // Do centro do nó até a borda do lado do nome (o nome fica do lado do centro do caminho).
  const espaco = largura ? largura / 2 + amplitude : undefined
  return (
    <div
      ref={caixa}
      className="relative mx-auto"
      style={{ width: '100%', maxWidth: LARGURA, height: altura }}
    >
      {largura ? (
        <svg
          aria-hidden
          className="pointer-events-none absolute inset-0"
          width={largura}
          height={altura}
          viewBox={`0 0 ${largura} ${altura}`}
        >
          <path d={curva} stroke="#c9d5e6" strokeWidth={22} fill="none" strokeLinecap="round" />
          <path
            d={curva}
            stroke="#fff"
            strokeWidth={5}
            strokeDasharray="0 15"
            fill="none"
            strokeLinecap="round"
          />
        </svg>
      ) : null}
      <ol aria-label="Etapas da trilha" className="absolute inset-0 m-0 list-none p-0">
        {paradas.map((parada, index) => {
          const lado = ladoDaEtapa(index)
          // Medida a largura, o nó vai para o MESMO ponto (em pixels) por onde a curva passa: os dois
          // mudam juntos na mesma renderização, e o centro do círculo fica sempre sobre a faixa.
          // Antes da medida (no servidor), a mesma conta em CSS.
          const lugar = {
            left: pontos[index]?.x ?? `calc(50% + ${lado} * ${AMPLITUDE_CSS})`,
            top: topo + index * linha,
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
                  nomeAEsquerda={lado > 0}
                  espaco={espaco}
                />
              </li>
            )
          if (parada.tipo === 'bau-unidade') {
            const ultima = parada.ordem === unidades.length - 1
            const tamanho = compacta ? 96 : 112
            return (
              <li
                key={`bau:${parada.unidade.id}`}
                data-trail-obstacle
                className="absolute"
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
                  readOnly={readOnly}
                  no={{
                    tamanho,
                    nomeAEsquerda: lado > 0,
                    larguraDoNome: larguraDoNome(espaco, tamanho / 2 + 16, 208),
                  }}
                />
              </li>
            )
          }
          return null
        })}
      </ol>
    </div>
  )
}

/**
 * O raio do que se vê do nó (o círculo, ou o anel na etapa de agora), para a faixa sair dele na
 * vertical: na Faísca 56px (o de agora, 72px mais o anel de 16,5px); no compacto 48px (o de agora,
 * 56px mais 14px; no Inventor, 48px mais 14px). O baú tem o tamanho das etapas.
 */
function raioDoNo(parada: Parada, indiceAtual: number, compacta: boolean, inventor: boolean) {
  const agora = parada.tipo === 'etapa' && parada.indice === indiceAtual
  if (!agora) return compacta ? 48 : 56
  if (!compacta) return 72 + 16.5
  return inventor ? 48 + 14 : 56 + 14
}

/**
 * Quanto cabe para o nome ao lado do nó: do centro do nó até a borda do caminho, menos o raio do nó
 * (com o anel) e o vão até o nome, com uma folguinha da borda; nunca mais que o teto.
 */
function larguraDoNome(espaco: number | undefined, distancia: number, teto: number) {
  if (!espaco) return undefined
  return Math.max(96, Math.min(teto, Math.floor(espaco - distancia - 8)))
}

/** O nome ao lado do nó: centrado na altura dele, do lado do centro do caminho. */
function NomeDaEtapa({
  item,
  agora,
  nomeAEsquerda,
  perto,
  teto,
  espaco,
  distancia,
  children,
}: {
  item: LearnerTrackItemView
  agora: boolean
  nomeAEsquerda: boolean
  /** As classes do vão até o nó (`right-[calc(100%+…)]` e `left-[calc(100%+…)]`). */
  perto: readonly [string, string]
  teto: number
  espaco: number | undefined
  /** Do centro do nó até o nome, em pixels (o raio, o anel e o vão). */
  distancia: number
  children: ReactNode
}) {
  const maximo = larguraDoNome(espaco, distancia, teto)
  return (
    <span
      data-trail-obstacle
      className={`absolute top-1/2 w-max -translate-y-1/2 font-black text-base leading-tight sm:text-lg ${
        nomeAEsquerda ? `${perto[0]} text-right` : perto[1]
      } ${agora ? 'rounded-2xl bg-white px-5 py-2.5 text-(--sz-ink) shadow-[0_3px_0_rgb(15_23_42/0.06)]' : 'text-[#5f6d89]'}`}
      style={{ maxWidth: maximo ?? teto }}
    >
      {children}
      <LinhaDaBiblioteca item={item} aDireita={nomeAEsquerda} />
    </span>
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
  espaco,
}: {
  item: LearnerTrackItemView
  href: string | null
  agora: boolean
  numero: number
  compacta?: boolean
  inventor?: boolean
  nomeAEsquerda?: boolean
  espaco?: number
}) {
  const status = itemStatus(item)
  if (compacta)
    return (
      <EtapaCompacta {...{ item, href, agora, numero, nomeAEsquerda, status, inventor, espaco }} />
    )
  const no = item.done ? (
    <span
      data-centro-do-no
      className="grid size-28 place-items-center rounded-full bg-(--sz-yellow) text-[#7a4a00] shadow-[0_9px_0_#b98100]"
    >
      <Check className="size-14" strokeWidth={3.5} aria-hidden />
    </span>
  ) : agora ? (
    <span className="relative grid">
      <AnelDoAtual degrau={9} folga={12} />
      <span
        data-centro-do-no
        className="relative grid size-36 place-items-center rounded-full bg-(--sz-action) text-white shadow-[0_9px_0_var(--sz-action-step)]"
      >
        <Play className="size-16" fill="currentColor" aria-hidden />
        <span className="absolute bottom-[calc(100%+1.25rem)] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[1.1rem] bg-white px-6 py-3 font-black text-(--sz-action) text-2xl shadow-[0_0_0_2px_var(--sz-line),0_5px_0_2px_var(--sz-card-step)]">
          {status.action}
        </span>
      </span>
    </span>
  ) : (
    <span
      data-centro-do-no
      className="grid size-28 place-items-center rounded-full bg-[#d7dfeb] font-black text-4xl text-[#5f6d89] shadow-[0_9px_0_#aebbd0]"
    >
      {numero}
    </span>
  )
  // Ao lado do nó, sem encostar: o anel da etapa atual passa 16,5px do círculo de cada lado.
  const nome = agora ? (
    <NomeDaEtapa
      item={item}
      agora
      nomeAEsquerda={nomeAEsquerda}
      perto={['right-[calc(100%+2.25rem)]', 'left-[calc(100%+2.25rem)]']}
      teto={224}
      espaco={espaco}
      distancia={72 + 36}
    >
      {item.title}
    </NomeDaEtapa>
  ) : (
    <NomeDaEtapa
      item={item}
      agora={false}
      nomeAEsquerda={nomeAEsquerda}
      perto={['right-[calc(100%+1.25rem)]', 'left-[calc(100%+1.25rem)]']}
      teto={224}
      espaco={espaco}
      distancia={56 + 20}
    >
      {item.title}
    </NomeDaEtapa>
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

/** A etapa do Explorador: o nó menor e o nome ao lado (do lado do centro do caminho). */
function EtapaCompacta({
  item,
  href,
  agora,
  numero,
  nomeAEsquerda,
  status,
  inventor = false,
  espaco,
}: {
  item: LearnerTrackItemView
  href: string | null
  agora: boolean
  numero: number
  nomeAEsquerda: boolean
  status: ReturnType<typeof itemStatus>
  inventor?: boolean
  espaco?: number
}) {
  if (inventor && agora)
    return <EtapaAgoraDoInventor {...{ item, href, numero, nomeAEsquerda, status, espaco }} />
  const no = item.done ? (
    <span
      data-centro-do-no
      className="grid size-24 place-items-center rounded-full bg-(--sz-yellow) text-[#7a4a00] shadow-[0_8px_0_#b98100]"
    >
      <Check className="size-11" strokeWidth={3.5} aria-hidden />
    </span>
  ) : agora ? (
    <span className="relative grid">
      <AnelDoAtual degrau={8} folga={10} />
      <span
        data-centro-do-no
        className="relative grid size-28 place-items-center rounded-full bg-(--sz-action) text-white shadow-[0_8px_0_var(--sz-action-step)]"
      >
        <Play className="size-12" fill="currentColor" aria-hidden />
        <span className="absolute bottom-[calc(100%+1.25rem)] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-2xl bg-white px-5 py-2 font-black text-(--sz-action) text-xl shadow-[0_0_0_2px_var(--sz-line),0_5px_0_2px_var(--sz-card-step)]">
          {status.action}
        </span>
      </span>
    </span>
  ) : (
    <span
      data-centro-do-no
      className="grid size-24 place-items-center rounded-full bg-[#d7dfeb] font-black text-3xl text-[#5f6d89] shadow-[0_8px_0_#aebbd0]"
    >
      {numero}
    </span>
  )
  // O anel da etapa atual passa 14px do círculo de cada lado.
  const nome = agora ? (
    <NomeDaEtapa
      item={item}
      agora
      nomeAEsquerda={nomeAEsquerda}
      perto={['right-[calc(100%+2rem)]', 'left-[calc(100%+2rem)]']}
      teto={208}
      espaco={espaco}
      distancia={56 + 32}
    >
      {numero}. {item.title}
    </NomeDaEtapa>
  ) : (
    <NomeDaEtapa
      item={item}
      agora={false}
      nomeAEsquerda={nomeAEsquerda}
      perto={['right-[calc(100%+1.25rem)]', 'left-[calc(100%+1.25rem)]']}
      teto={208}
      espaco={espaco}
      distancia={48 + 20}
    >
      {numero}. {item.title}
    </NomeDaEtapa>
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
  espaco,
}: {
  item: LearnerTrackItemView
  href: string | null
  numero: number
  nomeAEsquerda: boolean
  status: ReturnType<typeof itemStatus>
  espaco?: number
}) {
  const conteudo = (
    <span className="relative flex items-center">
      <span className="relative grid">
        <AnelDoAtual degrau={8} folga={10} cor="rgb(107 63 209 / 0.18)" />
        <span
          data-centro-do-no
          className="relative grid size-24 place-items-center rounded-full bg-[#6b3fd1] text-white shadow-[0_8px_0_#4a2a9c]"
        >
          <Play className="size-11" fill="currentColor" aria-hidden />
        </span>
      </span>
      <span
        data-trail-obstacle
        className={`absolute top-1/2 flex w-max max-w-72 -translate-y-1/2 flex-wrap items-center gap-x-4 gap-y-2 rounded-3xl bg-white px-5 py-3.5 shadow-[0_0_0_2px_var(--sz-line),0_5px_0_2px_var(--sz-card-step)] ${nomeAEsquerda ? 'right-[calc(100%+2rem)]' : 'left-[calc(100%+2rem)]'}`}
        style={{ maxWidth: larguraDoNome(espaco, 48 + 32, 288) ?? 288 }}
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
function LinhaDaBiblioteca({
  item,
  aDireita = false,
}: {
  item: LearnerTrackItemView
  /** O nome está alinhado à direita (à esquerda do nó): o selo também. */
  aDireita?: boolean
}) {
  if (item.kind !== 'library' || !item.library) return null
  return (
    <span
      className={`mt-1 flex w-fit items-center gap-1.5 rounded-full bg-[#6b3fd1] px-3 py-0.5 font-extrabold text-sm text-white ${aDireita ? 'ml-auto' : ''}`}
    >
      <LibraryBig className="size-4" aria-hidden />
      {bandTrackLibraryProgress(item.library.done, item.library.total)}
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
                readOnly={readOnly}
              />
            </div>
          </section>
        )
      })}
    </div>
  )
}
