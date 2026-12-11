'use client'

import type { LearnerTrackItemView, LearnerTrackView } from '@sistemazero/core/band-tracks'
import { Check, List, Map as MapIcon, Play, Route, Users } from 'lucide-react'
import Link from 'next/link'
import { useState } from 'react'
import { itemHref, itemStatus, nextItem } from '@/lib/band-tracks'
import { fromTrack } from '@/lib/course-return'
import { estrelasDoCurso } from '@/lib/faisca-stars'
import { savePlatformPreference } from '@/lib/save-platform-preference'
import { KidsMascot } from '../mascot'
import { figura } from './cena-art'
import { corDa, FaiscaEstrelas } from './faisca-parts'

/** Medidas do caminho: cada etapa numa linha, deslocada para os lados como numa trilha. */
const LARGURA = 640
const LINHA = 270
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
 * Fiel aos dados: as etapas de uma trilha nunca são trancadas (dá para abrir qualquer uma), então
 * as que faltam aparecem "a fazer", com o número, e não com cadeado.
 */
export function FaiscaTrilha({
  track,
  viewerId,
  initialView,
  readOnly = false,
}: {
  track: LearnerTrackView
  viewerId: string
  initialView?: 'path' | 'list'
  readOnly?: boolean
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
        style={corDa('aprender')}
      >
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-white/20 px-4 py-1.5 font-black text-sm uppercase tracking-[0.06em]">
            <Route className="size-4" aria-hidden />
            Sua trilha
          </span>
          <h2 className="sz-display fx-sombra text-4xl md:text-5xl">{track.name}</h2>
          {track.objective ? (
            <p className="max-w-2xl font-bold text-lg opacity-95">{track.objective}</p>
          ) : null}
        </div>
        <div className="flex flex-col items-end gap-2">
          <FaiscaEstrelas acesas={estrelasDoCurso(track.done, track.total)} className="size-10" />
          <span className="font-black text-lg">
            {track.done} de {track.total} feitos
          </span>
        </div>
      </section>
      <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          {!track.items.length ? (
            <p className="kids-carta p-6 font-bold text-lg">
              Ainda não há etapas nesta trilha. Peça ajuda a um adulto.
            </p>
          ) : view === 'path' ? (
            <Caminho track={track} atual={atual} />
          ) : (
            <Lista track={track} atual={atual} />
          )}
        </div>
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
              A ordem é uma sugestão: dá para abrir qualquer etapa e voltar às que já foram feitas.
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}

function Caminho({
  track,
  atual,
}: {
  track: LearnerTrackView
  atual: LearnerTrackItemView | null
}) {
  const pontos = track.items.map((_, index) => ({
    x: LARGURA / 2 + desvioDaEtapa(index) * PASSO,
    y: LINHA / 2 + index * LINHA,
  }))
  const altura = track.items.length * LINHA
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
      {indiceAtual >= 0 ? (
        <div
          aria-hidden
          className="pointer-events-none absolute hidden sm:block"
          style={{
            left: `${(((pontos[indiceAtual]?.x ?? 0) + (desvioDaEtapa(indiceAtual) > 0 ? -210 : 150)) / LARGURA) * 100}%`,
            top: (pontos[indiceAtual]?.y ?? 0) - 70,
          }}
        >
          <KidsMascot expression="happy" className="size-32" />
        </div>
      ) : null}
      {track.items.length > 2 ? (
        <div
          aria-hidden
          className="pointer-events-none absolute hidden opacity-90 sm:block"
          style={{
            left: `${(((pontos[2]?.x ?? 0) + 120) / LARGURA) * 100}%`,
            top: (pontos[2]?.y ?? 0) - 60,
          }}
        >
          <img src={figura('gato')} alt="" width={110} height={110} />
        </div>
      ) : null}
      <ol aria-label="Etapas da trilha" className="absolute inset-0 m-0 list-none p-0">
        {track.items.map((item, index) => {
          const ponto = pontos[index] ?? { x: LARGURA / 2, y: 0 }
          return (
            <li
              key={`${item.kind}:${item.id}`}
              className="absolute"
              style={{
                left: `${(ponto.x / LARGURA) * 100}%`,
                top: ponto.y,
                transform: 'translate(-50%, -50%)',
              }}
            >
              <Etapa
                item={item}
                href={itemHref(item, fromTrack(track.id))}
                agora={index === indiceAtual}
                numero={index + 1}
              />
            </li>
          )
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
}: {
  item: LearnerTrackItemView
  href: string | null
  agora: boolean
  numero: number
}) {
  const status = itemStatus(item)
  const no = item.done ? (
    <span className="grid size-28 place-items-center rounded-full bg-(--sz-yellow) text-[#7a4a00] shadow-[0_9px_0_#b98100]">
      <Check className="size-14" strokeWidth={3.5} aria-hidden />
    </span>
  ) : agora ? (
    <span className="relative grid size-36 place-items-center rounded-full bg-(--sz-action) text-white shadow-[0_9px_0_var(--sz-action-step),0_0_0_12px_rgb(27_92_243/0.18)]">
      <Play className="size-16" fill="currentColor" aria-hidden />
      <span className="absolute bottom-[calc(100%+1.25rem)] left-1/2 -translate-x-1/2 whitespace-nowrap rounded-[1.1rem] bg-white px-6 py-3 font-black text-(--sz-action) text-2xl shadow-[0_0_0_2px_var(--sz-line),0_5px_0_2px_var(--sz-card-step)]">
        {status.action}
      </span>
    </span>
  ) : (
    <span className="grid size-28 place-items-center rounded-full bg-[#d7dfeb] font-black text-4xl text-[#5f6d89] shadow-[0_9px_0_#aebbd0]">
      {numero}
    </span>
  )
  const nome = (
    <span
      className={`mt-4 block max-w-56 rounded-full px-4 py-1.5 text-center font-black text-lg leading-tight ${item.done || agora ? 'bg-white text-(--sz-ink)' : 'text-[#5f6d89]'}`}
    >
      {item.title}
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

function Lista({ track, atual }: { track: LearnerTrackView; atual: LearnerTrackItemView | null }) {
  return (
    <ol aria-label="Etapas da trilha" className="m-0 flex list-none flex-col gap-4 p-0">
      {track.items.map((item, index) => {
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
            <span className="sz-display min-w-0 flex-1 text-2xl">{item.title}</span>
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
      })}
    </ol>
  )
}
