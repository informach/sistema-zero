'use client'

import {
  bandTrackUnitLine,
  type LearnerTrackItemView,
  type LearnerTrackView,
} from '@sistemazero/core/band-tracks'
import { Check, Play } from 'lucide-react'
import Link from 'next/link'
import { Fragment, type ReactNode, useState } from 'react'
import { itemHref, itemStatus, nextItem, unitStartingAt } from '@/lib/band-tracks'
import { cn } from '@/lib/cn'
import { fromTrack } from '@/lib/course-return'
import { savePlatformPreference } from '@/lib/save-platform-preference'
import { TrackChestList } from '../band-tracks/track-chest'
import { UnitAnimationThumb } from '../band-tracks/unit-animation'

type Vista = 'path' | 'list'

/**
 * A trilha no Arquiteto (proposta visual de 11/12/2026, pranchas P4 e P4b): começa na LISTA
 * (o guia: a faixa vê o percurso inteiro), com o MAPA a um clique. A escolha vai para as
 * preferências da plataforma (`trackView`), a mesma das outras faixas. A coluna da direita vem de
 * quem chama; no mapa, ela ganha a "Próxima sugestão" no alto.
 */
export function ArquitetoTrilha({
  track,
  viewerId,
  initialView,
  readOnly,
  cabecalho,
  progresso,
  lado,
}: {
  track: LearnerTrackView
  viewerId: string
  initialView: Vista | undefined
  readOnly: boolean
  /** O título e a frase da trilha (o seletor Mapa/Lista vai ao lado no mapa). */
  cabecalho: ReactNode
  /** O cartão "3 de 9 cursos · +100 XP" (só na lista). */
  progresso: ReactNode
  lado: ReactNode
}) {
  const [vista, setVista] = useState<Vista>(initialView ?? 'list')
  const [aviso, setAviso] = useState('')
  const agora = nextItem(track)
  async function escolher(valor: Vista) {
    setVista(valor)
    if (readOnly) return
    setAviso('')
    try {
      await savePlatformPreference(viewerId, { trackView: valor })
    } catch {
      setAviso('A vista mudou nesta página. Não conseguimos guardar a escolha agora.')
    }
  }
  const seletor = <Seletor vista={vista} onEscolher={(valor) => void escolher(valor)} />
  return (
    <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_21.25rem]">
      <div className="flex min-w-0 flex-col gap-5">
        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-0 flex-1">{cabecalho}</div>
          {vista === 'path' ? seletor : null}
        </div>
        {aviso ? <p role="status">{aviso}</p> : null}
        {vista === 'list' ? progresso : null}
        {!track.items.length ? (
          <p className="aq-carta p-5 font-bold">
            Ainda não há etapas publicadas nesta trilha. Volte a Aprender ou peça orientação.
          </p>
        ) : vista === 'list' ? (
          <section aria-labelledby="aq-etapas" className="aq-carta flex flex-col gap-2 p-5">
            <div className="mb-1 flex items-center gap-3">
              <h2 id="aq-etapas" className="sz-display text-[1.3125rem]">
                Etapas do percurso
              </h2>
              <span className="ml-auto">{seletor}</span>
            </div>
            <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
              {track.items.map((item, index) => {
                // Marco B (B5): o título da unidade antes do primeiro item dela.
                const comeca = unitStartingAt(track, index)
                return (
                  <Fragment key={`${item.kind}:${item.id}`}>
                    {comeca ? (
                      <li className="flex items-center gap-3 pt-2">
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="font-extrabold text-(--sz-ink-muted) text-xs uppercase tracking-[0.06em]">
                            {bandTrackUnitLine(comeca.order, comeca.total)} · {comeca.unit.done} de{' '}
                            {comeca.unit.count}
                          </span>
                          <span className="font-black">{comeca.unit.title}</span>
                          {comeca.unit.summary ? (
                            <span className="font-bold text-(--sz-ink-muted) text-sm">
                              {comeca.unit.summary}
                            </span>
                          ) : null}
                        </span>
                        <UnitAnimationThumb animation={comeca.unit.animation} className="size-16" />
                      </li>
                    ) : null}
                    <LinhaDaEtapa
                      item={item}
                      numero={index + 1}
                      agora={agora?.id === item.id && agora.kind === item.kind}
                      href={itemHref(item, fromTrack(track.id))}
                    />
                  </Fragment>
                )
              })}
            </ol>
          </section>
        ) : (
          <Mapa track={track} agora={agora} />
        )}
        {/* Marco B (B5): as unidades e o baú de cada uma, depois do mapa ou da lista. */}
        <TrackChestList track={track} readOnly={readOnly} className="aq-carta p-5" />
      </div>
      <aside aria-label="Sobre a trilha" className="flex flex-col gap-5">
        {vista === 'path' && agora ? (
          <ProximaSugestao item={agora} href={itemHref(agora, fromTrack(track.id))} />
        ) : null}
        {lado}
      </aside>
    </div>
  )
}

function Seletor({ vista, onEscolher }: { vista: Vista; onEscolher: (valor: Vista) => void }) {
  return (
    <div role="group" aria-label="Vista da trilha" className="flex rounded-xl bg-(--chao-alt) p-1">
      {(['path', 'list'] as const).map((valor) => (
        <button
          key={valor}
          type="button"
          aria-pressed={vista === valor}
          onClick={() => onEscolher(valor)}
          className={cn(
            'min-h-10 rounded-[0.625rem] px-4 font-extrabold text-[0.9375rem]',
            vista === valor
              ? 'bg-(--card) text-(--sz-ink) shadow-[0_2px_0_var(--pen-degrau-cartao)]'
              : 'text-(--sz-ink-muted)',
          )}
        >
          {valor === 'path' ? 'Mapa' : 'Lista'}
        </button>
      ))}
    </div>
  )
}

function LinhaDaEtapa({
  item,
  numero,
  agora,
  href,
}: {
  item: LearnerTrackItemView
  numero: number
  agora: boolean
  href: string | null
}) {
  const status = itemStatus(item)
  const lado = item.done ? (
    <span className="rounded-lg bg-[#ddf0e5] px-2.5 py-1 font-extrabold text-[#0b7a3e] text-sm">
      Concluído
    </span>
  ) : agora && href ? (
    <Link
      href={href}
      prefetch={false}
      aria-label={`${status.action}: ${item.title}`}
      className="aq-botao aq-botao--verde min-h-11 px-4 text-base"
    >
      <Play className="size-4" fill="currentColor" aria-hidden />
      {status.action}
    </Link>
  ) : item.lessons ? (
    <span className="aq-etq">
      {item.lessons.total} {item.lessons.total === 1 ? 'aula' : 'aulas'}
    </span>
  ) : (
    <span className="aq-etq">Atividade</span>
  )
  const corpo = (
    <>
      <span
        aria-hidden
        className={cn(
          'grid size-9 shrink-0 place-items-center rounded-full font-black',
          item.done
            ? 'bg-[#2fbf71] text-white shadow-[0_3px_0_#0b7a54]'
            : agora
              ? 'bg-(--sz-action) text-white shadow-[0_3px_0_var(--sz-action-step)]'
              : 'bg-(--card) text-(--sz-ink) shadow-[inset_0_0_0_2px_var(--pen-linha)]',
        )}
      >
        {item.done ? <Check className="size-4" strokeWidth={3} /> : numero}
      </span>
      <span className="min-w-0 flex-1">
        <b className="block font-extrabold">{item.title}</b>
        <span className="font-bold text-(--sz-ink-muted) text-sm">
          {item.subtitle ?? status.line}
        </span>
      </span>
    </>
  )
  return (
    <li
      aria-current={agora ? 'step' : undefined}
      className={cn(
        'flex items-center gap-3.5 rounded-[0.875rem] px-3 py-2.5',
        agora
          ? 'bg-(--sz-over-action) shadow-[inset_0_0_0_2px_var(--sz-action)]'
          : 'shadow-[0_1.5px_0_var(--pen-linha)]',
      )}
    >
      {href && !agora ? (
        <Link
          href={href}
          prefetch={false}
          aria-label={`${status.action}: ${item.title}`}
          className="flex min-w-0 flex-1 items-center gap-3.5"
        >
          {corpo}
        </Link>
      ) : (
        <span className="flex min-w-0 flex-1 items-center gap-3.5">{corpo}</span>
      )}
      {lado}
    </li>
  )
}

const PASSO = 90

/** O mapa: as etapas em zigue-zague, ligadas por pontinhos. */
function Mapa({ track, agora }: { track: LearnerTrackView; agora: LearnerTrackItemView | null }) {
  const pontos = track.items.map((_, index) => ({
    x: index % 2 ? 62 : 22,
    y: 60 + index * PASSO,
  }))
  const altura = 60 + track.items.length * PASSO
  return (
    <section aria-label="Mapa da trilha" className="aq-carta relative overflow-hidden px-4">
      <div className="relative mx-auto w-full max-w-[40rem]" style={{ height: altura }}>
        <svg
          aria-hidden
          className="absolute inset-0 size-full"
          viewBox={`0 0 100 ${altura}`}
          preserveAspectRatio="none"
        >
          {pontos.slice(1).map((ponto, index) => {
            const antes = pontos[index]
            return antes ? (
              <line
                // biome-ignore lint/suspicious/noArrayIndexKey: a ordem das etapas é fixa
                key={index}
                x1={antes.x}
                y1={antes.y}
                x2={ponto.x}
                y2={ponto.y}
                stroke="#cbd5e4"
                strokeWidth={9}
                strokeLinecap="round"
                strokeDasharray="0.1 22"
                vectorEffect="non-scaling-stroke"
              />
            ) : null
          })}
        </svg>
        <ol className="m-0 list-none p-0">
          {track.items.map((item, index) => {
            const ponto = pontos[index] ?? { x: 22, y: 60 }
            const atual = agora?.id === item.id && agora.kind === item.kind
            const href = itemHref(item, fromTrack(track.id))
            const conteudo = (
              <>
                <span
                  aria-hidden
                  className={cn(
                    'grid size-16 shrink-0 place-items-center rounded-full font-black text-xl',
                    item.done
                      ? 'bg-[#2fbf71] text-white shadow-[0_5px_0_#0b7a54]'
                      : atual
                        ? 'bg-(--sz-action) text-white shadow-[0_5px_0_var(--sz-action-step),0_0_0_8px_color-mix(in_oklab,var(--sz-action)_18%,transparent)]'
                        : 'bg-(--card) text-(--sz-ink) shadow-[inset_0_0_0_2px_var(--pen-linha),0_5px_0_var(--pen-degrau-cartao)]',
                  )}
                >
                  {item.done ? <Check className="size-6" strokeWidth={3} /> : index + 1}
                </span>
                <span className="rounded-xl bg-(--card) px-3 py-2 font-extrabold text-[0.9375rem] shadow-[inset_0_0_0_2px_var(--pen-linha)]">
                  {item.title}
                  <span className="sr-only">
                    {item.done ? ' (concluído)' : atual ? ' (próxima sugestão)' : ''}
                  </span>
                </span>
              </>
            )
            return (
              <li
                key={`${item.kind}:${item.id}`}
                aria-current={atual ? 'step' : undefined}
                className="absolute flex -translate-x-8 -translate-y-1/2 items-center gap-3"
                style={{ left: `${ponto.x}%`, top: ponto.y }}
              >
                {href ? (
                  <Link href={href} prefetch={false} className="flex items-center gap-3">
                    {conteudo}
                  </Link>
                ) : (
                  conteudo
                )}
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}

function ProximaSugestao({ item, href }: { item: LearnerTrackItemView; href: string | null }) {
  const status = itemStatus(item)
  return (
    <section aria-labelledby="aq-proxima" className="aq-carta flex flex-col gap-3 p-5">
      <h2 id="aq-proxima" className="sz-display text-[1.3125rem]">
        Próxima sugestão
      </h2>
      <p className="font-bold text-[0.9375rem]">
        {item.title}
        {item.lessons && item.lessons.done > 0
          ? ` · aula ${item.lessons.done + 1} de ${item.lessons.total}`
          : ''}
      </p>
      {href ? (
        <Link href={href} prefetch={false} className="aq-botao aq-botao--verde">
          <Play className="size-5" fill="currentColor" aria-hidden />
          {status.action}
        </Link>
      ) : null}
    </section>
  )
}
