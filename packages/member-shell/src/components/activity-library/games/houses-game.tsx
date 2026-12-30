'use client'

import {
  type FAISCA_HOUSE_ITEMS,
  type FaiscaGameConfigOf,
  faiscaHouseClueHolds,
  faiscaHouseClueSpeech,
} from '@sistemazero/core/activity-games'
import { ArrowRight, Check, X } from 'lucide-react'
import { useState } from 'react'
import { cn } from '../../../lib/cn'
import { ROSTO_DA_FAMILIA } from '../rostos-da-familia'
import { CachorroArte, CoelhoArte, GatoArte } from './faisca-arte'
import { FAISCA_PERSON_STYLE, type FaiscaGameProps, useFaiscaDrag } from './faisca-game-kit'

// ── Quem mora em cada casa? (casas) e a fila das crianças (fila) ─────────────────────────

type CasasConfig = FaiscaGameConfigOf<'casas'>
type HouseItem = (typeof FAISCA_HOUSE_ITEMS)[number]
type HouseClue = CasasConfig['clues'][number]

/** Casas da esquerda para a direita: a cor é o nome que a criança ouve. */
const HOUSES = [
  { name: 'azul', color: '#3b82f6', roof: '#1d4ed8' },
  { name: 'amarela', color: '#facc15', roof: '#ca8a04' },
  { name: 'verde', color: '#22c55e', roof: '#15803d' },
] as const

/** Lugares da fila: do mais alto (esquerda) para o mais baixo. */
const QUEUE_SPOTS = ['mais alto', 'meio', 'mais baixo'] as const
const QUEUE_HEIGHT = [1, 0.82, 0.64] as const

const ANIMAL_ICON = { gato: GatoArte, cachorro: CachorroArte, coelho: CoelhoArte } as const

function isAnimal(item: HouseItem): item is keyof typeof ANIMAL_ICON {
  return item in ANIMAL_ICON
}

/** Nome falado: “o gato”, “Debinha”. */
function spoken(item: HouseItem, capital = false): string {
  const { name } = FAISCA_PERSON_STYLE[item]
  return isAnimal(item) ? `${capital ? 'O' : 'o'} ${name}` : name
}

/** A família de corpo inteiro: na fila, a altura é o assunto. */
const INTEIRO: Partial<Record<HouseItem, string>> = {
  debinha: '/ilustra/debinha-flat.webp',
  dede: '/ilustra/dede-flat.webp',
  zappy: ROSTO_DA_FAMILIA.Zappy,
}
/** O jeito de cada criança das publicações antigas (a inicial é o crachá dela). */
type Jeito = { pele: string; cabelo: string; comprido?: boolean }
const JEITO: Record<string, Jeito> & { A: Jeito } = {
  A: { pele: '#f6c79d', cabelo: '#5b3420', comprido: true },
  B: { pele: '#a5673f', cabelo: '#2b2230', comprido: true },
  C: { pele: '#e3a678', cabelo: '#2b2230' },
  L: { pele: '#7c4a2d', cabelo: '#2b2230', comprido: true },
  T: { pele: '#f6c79d', cabelo: '#c9782e' },
}

/** A criança da fila, com o crachá na roupa; `height` de 0 a 1 diz o tamanho. */
function PersonArt({ item, height }: Readonly<{ item: HouseItem; height: number }>) {
  const person = FAISCA_PERSON_STYLE[item]
  const oficial = INTEIRO[item]
  if (oficial)
    return (
      <img
        src={oficial}
        alt=""
        aria-hidden="true"
        draggable={false}
        className="shrink-0 object-contain object-bottom"
        style={{ width: Math.round(62 * height), height: Math.round(110 * height) }}
      />
    )
  const { pele, cabelo, comprido } = JEITO[person.initial] ?? JEITO.A
  return (
    <svg
      viewBox="0 0 48 96"
      width={Math.round(50 * height)}
      height={Math.round(100 * height)}
      className="shrink-0"
      aria-hidden="true"
    >
      {comprido ? <path d="M7 20 q-4 20 2 26 h30 q6 -6 2 -26 z" fill={cabelo} /> : null}
      <rect x="14" y="66" width="8" height="24" rx="4" fill={pele} />
      <rect x="26" y="66" width="8" height="24" rx="4" fill={pele} />
      <ellipse cx="17" cy="91" rx="7" ry="4" fill="#33405c" />
      <ellipse cx="31" cy="91" rx="7" ry="4" fill="#33405c" />
      <path d="M8 58 q0 -20 16 -20 t16 20 l2 14 h-36 z" fill={person.color} />
      <path d="M28 38.4 q12 2.6 12 19.6 l2 14 h-12 q4 -20 -2 -33.6 z" fill="#000" opacity="0.13" />
      <circle cx="24" cy="22" r="17" fill={pele} />
      <path d="M7 21 q-1 -18 17 -18 t17 18 q-8 -1 -13 -8 q-7 8 -21 8 z" fill={cabelo} />
      <circle cx="17.5" cy="24" r="2.3" fill="#16213f" />
      <circle cx="30.5" cy="24" r="2.3" fill="#16213f" />
      <path
        d="M19 30 q5 4.5 10 0"
        stroke="#16213f"
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="24" cy="55" r="8" fill="#fff" />
      <text
        x="24"
        y="59.2"
        textAnchor="middle"
        fontSize="12"
        fontWeight="900"
        fill={person.color}
        fontFamily="inherit"
      >
        {person.initial}
      </text>
    </svg>
  )
}

/** O bicho (ou a criança da fila) do tamanho pedido. */
function AnimalArt({ item, size = 'lg' }: Readonly<{ item: HouseItem; size?: 'sm' | 'lg' }>) {
  if (!isAnimal(item)) return <PersonArt item={item} height={size === 'sm' ? 0.55 : 0.8} />
  const Arte = ANIMAL_ICON[item]
  return <Arte className={size === 'sm' ? 'size-12' : 'size-[4.5rem]'} />
}

/** Casinha pequena das pistas: telhado e parede na cor. */
function HouseArt({
  slot,
  className,
  faded,
}: Readonly<{ slot: number; className?: string; faded?: boolean }>) {
  const house = HOUSES[slot] ?? HOUSES[0]
  return (
    <svg
      viewBox="0 0 40 36"
      className={cn('h-8 w-9', faded && 'opacity-30 grayscale', className)}
      aria-hidden="true"
    >
      <rect x="6" y="15" width="28" height="20" rx="2.4" fill={house.color} />
      <path
        d="M26 15 h5.6 a2.4 2.4 0 0 1 2.4 2.4 v15.2 a2.4 2.4 0 0 1 -2.4 2.4 h-5.6 z"
        fill={house.roof}
        opacity="0.4"
      />
      <rect x="27" y="3" width="4.6" height="9" rx="1" fill={house.roof} />
      <path
        d="M20 2 q1.6 0 2.8 1 l15 12.4 q1.6 2.6 -1.4 2.8 h-32.8 q-3 -0.2 -1.4 -2.8 l15 -12.4 q1.2 -1 2.8 -1 z"
        fill={house.roof}
      />
      <path d="M15.6 35 v-9 a4.4 4.4 0 0 1 8.8 0 v9 z" fill="#fff6e4" />
      <circle cx="22.2" cy="28.6" r="0.9" fill={house.roof} />
    </svg>
  )
}

function ClueBadge({ yes }: Readonly<{ yes: boolean }>) {
  return (
    <span
      className={cn(
        'flex size-7 shrink-0 items-center justify-center rounded-full text-white',
        yes ? 'bg-emerald-500' : 'bg-rose-500',
      )}
    >
      {yes ? (
        <Check className="size-5" aria-hidden="true" />
      ) : (
        <X className="size-5" aria-hidden="true" />
      )}
    </span>
  )
}

/**
 * A pista desenhada, sem leitura: quem, onde (a casa; ou as três casinhas com as pontas acesas)
 * e o sinal de sim (verde) ou de NÃO (X vermelho). Na fila: o mais alto ao lado do mais baixo.
 */
function HouseClueArt({ clue }: Readonly<{ clue: HouseClue }>) {
  if (clue.rule === 'antes')
    return (
      <span className="flex items-end gap-1" aria-hidden="true">
        <PersonArt item={clue.item} height={0.8} />
        <span className="pb-6 text-2xl font-black text-slate-500">&gt;</span>
        {clue.other ? <PersonArt item={clue.other} height={0.6} /> : null}
      </span>
    )
  if (clue.rule === 'direita')
    return (
      <span className="flex items-center gap-1" aria-hidden="true">
        {clue.other ? <AnimalArt item={clue.other} size="sm" /> : null}
        <ArrowRight className="size-8 text-emerald-600" strokeWidth={4} />
        <AnimalArt item={clue.item} size="sm" />
      </span>
    )
  const places =
    clue.rule === 'em' || clue.rule === 'nao_em' ? (
      <HouseArt slot={clue.slot ?? 0} className="h-10 w-11" />
    ) : (
      <span className="flex items-end gap-0.5 rounded-xl bg-white/70 px-1 py-0.5">
        {HOUSES.map((house, slot) => (
          <HouseArt key={house.name} slot={slot} className="h-6 w-7" faded={slot === 1} />
        ))}
      </span>
    )
  return (
    <span className="flex items-center gap-2" aria-hidden="true">
      <AnimalArt item={clue.item} size="sm" />
      {places}
      <ClueBadge yes={clue.rule === 'em' || clue.rule === 'pontas'} />
    </span>
  )
}

const clueKey = (clue: HouseClue) => `${clue.item}-${clue.rule}-${clue.slot ?? clue.other ?? ''}`

export function CasasGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
}: FaiscaGameProps<'casas'>) {
  const [picked, setPicked] = useState<number | null>(null)
  const fila = config.mode === 'fila'
  /** Leva `item` para `slot` (ou de volta, com null); quem morava lá volta para a bandeja. */
  const place = (item: number, slot: number | null) => {
    const slotOf = play.slotOf.map((value, index) => {
      if (index === item) return slot
      return slot !== null && value === slot ? null : value
    })
    onPlay({ ...play, slotOf })
    setPicked(null)
  }
  const drag = useFaiscaDrag((item, target) => {
    const index = Number(item.slice(4))
    if (target === 'bandeja') place(index, null)
    else if (target.startsWith('casa')) place(index, Number(target.slice(4)))
  })

  // A figura do cartão: só as pistas, grandes, lado a lado.
  if (mode === 'still')
    return (
      <ul className="flex flex-wrap items-end justify-center gap-4" aria-label="Pistas">
        {config.clues.map((clue) => (
          <li
            key={clueKey(clue)}
            className="flex min-h-20 items-center rounded-3xl border-4 border-white bg-slate-100 px-4 py-2 shadow"
            role="img"
            aria-label={faiscaHouseClueSpeech(clue)}
          >
            <HouseClueArt clue={clue} />
          </li>
        ))}
      </ul>
    )

  const itemOf = (index: number) => config.items[index] as HouseItem
  const itemName = (index: number) => {
    const name = FAISCA_PERSON_STYLE[itemOf(index)].name
    return name.charAt(0).toUpperCase() + name.slice(1)
  }
  const itemArt = (index: number, slot: number | null) =>
    fila ? (
      <PersonArt item={itemOf(index)} height={slot === null ? 0.7 : (QUEUE_HEIGHT[slot] ?? 1)} />
    ) : (
      <AnimalArt item={itemOf(index)} />
    )
  const tray = config.items.map((_, index) => index).filter((index) => play.slotOf[index] === null)
  const occupant = (slot: number) => play.slotOf.indexOf(slot)

  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Pistas">
        {config.clues.map((clue, index) => {
          const holds = faiscaHouseClueHolds(config, clue, play.slotOf)
          const state = holds === true ? ' Cumprida.' : holds === false ? ' Não cumprida.' : ''
          return (
            <button
              key={clueKey(clue)}
              type="button"
              disabled={disabled}
              aria-label={`Pista ${index + 1}: ${faiscaHouseClueSpeech(clue)}${state}`}
              onClick={() => onSay(faiscaHouseClueSpeech(clue))}
              className={cn(
                'flex min-h-16 items-center rounded-2xl border-4 px-3 py-1 shadow transition-colors',
                holds === true && 'border-emerald-400 bg-emerald-50',
                holds === false && 'border-rose-400 bg-rose-50',
                holds === null && 'border-white bg-slate-100',
                marks.has(`pista-${index}`) && 'fg-wrong',
              )}
            >
              <HouseClueArt clue={clue} />
            </button>
          )
        })}
      </div>

      <ol
        className="flex flex-wrap items-end justify-center gap-3"
        aria-label={fila ? 'Fila, do mais alto para o mais baixo' : 'Casas'}
      >
        {HOUSES.map((house, slot) => {
          const who = occupant(slot)
          const label = fila ? `Lugar do ${QUEUE_SPOTS[slot]}` : `Casa ${house.name}`
          const resident =
            who >= 0 ? (
              <span {...drag.bind(`item${who}`, disabled)} className="fg-pop touch-none">
                {itemArt(who, slot)}
              </span>
            ) : null
          return (
            <li key={house.name} data-fg-drop={`casa${slot}`}>
              <button
                type="button"
                disabled={disabled}
                aria-label={`${label}, ${who >= 0 ? `com ${spoken(itemOf(who))}` : 'vazia'}`}
                onClick={drag.tap(() => {
                  if (picked !== null) place(picked, slot)
                  else if (who >= 0) place(who, null)
                })}
                className={cn(
                  'relative flex w-28 flex-col items-center justify-end rounded-3xl pb-2 transition',
                  fila ? 'h-40 bg-violet-50' : 'h-36',
                  picked !== null && 'ring-4 ring-sky-300',
                )}
              >
                {fila ? (
                  <>
                    <span
                      className="absolute bottom-2 left-2 w-2 rounded-full bg-violet-200"
                      style={{ height: `${Math.round(120 * (QUEUE_HEIGHT[slot] ?? 1))}px` }}
                      aria-hidden="true"
                    />
                    {resident ?? (
                      <span className="mb-3 text-3xl font-black text-violet-300" aria-hidden="true">
                        {slot + 1}
                      </span>
                    )}
                    <span className="mt-1 h-2 w-20 rounded-full bg-violet-300" aria-hidden="true" />
                  </>
                ) : (
                  <>
                    <svg
                      viewBox="0 0 112 120"
                      className="absolute inset-0 size-full"
                      aria-hidden="true"
                    >
                      <rect x="78" y="10" width="13" height="28" rx="3" fill="#b9653a" />
                      <rect x="14" y="44" width="84" height="72" rx="8" fill={house.color} />
                      <path d="M72 44 h26 v64 a8 8 0 0 1 -8 8 h-18 z" fill="#000" opacity="0.12" />
                      <path
                        d="M56 5 L109 48 q-4 8 -12 4 L56 22 L15 52 q-8 4 -12 -4 Z"
                        fill={house.roof}
                      />
                      <path d="M56 20 L98 51 H14 Z" fill={house.roof} opacity="0.75" />
                      <circle cx="56" cy="38" r="6" fill="#e2f4ff" />
                    </svg>
                    <span className="relative flex size-16 items-center justify-center rounded-2xl bg-white/80">
                      {resident}
                    </span>
                  </>
                )}
              </button>
            </li>
          )
        })}
      </ol>

      <div
        data-fg-drop="bandeja"
        className="flex min-h-24 flex-wrap items-end justify-center gap-3 rounded-3xl bg-amber-50 p-3"
        role="group"
        aria-label={fila ? 'Crianças para pôr na fila' : 'Bichos para levar às casas'}
      >
        {tray.map((index) => (
          <button
            key={config.items[index]}
            type="button"
            disabled={disabled}
            aria-label={`${itemName(index)}${picked === index ? ', escolhido' : ''}`}
            aria-pressed={picked === index}
            {...drag.bind(`item${index}`, disabled)}
            onClick={drag.tap(() => setPicked(picked === index ? null : index))}
            className={cn(
              'fg-pop flex min-h-20 min-w-20 touch-none flex-col items-center justify-end gap-1 rounded-2xl border-4 border-white bg-white p-2 shadow-[0_5px_0_var(--sz-card-step)]',
              picked === index && 'ring-4 ring-sky-400',
            )}
          >
            {itemArt(index, null)}
            {fila ? (
              <span className="text-sm font-bold text-slate-600" aria-hidden="true">
                {itemName(index)}
              </span>
            ) : null}
          </button>
        ))}
      </div>
    </div>
  )
}
