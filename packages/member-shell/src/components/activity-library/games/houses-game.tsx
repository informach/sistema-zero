'use client'

import {
  type FAISCA_HOUSE_ITEMS,
  type FaiscaGameConfigOf,
  faiscaHouseClueHolds,
} from '@sistemazero/core/activity-games'
import { Cat, Check, Dog, Rabbit, X } from 'lucide-react'
import { useState } from 'react'
import { cn } from '../../../lib/cn'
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

const ANIMAL_ICON = { gato: Cat, cachorro: Dog, coelho: Rabbit } as const

function isAnimal(item: HouseItem): item is keyof typeof ANIMAL_ICON {
  return item in ANIMAL_ICON
}

/** Nome falado com artigo nos bichos: “o gato”, “Ana”. */
function spoken(item: HouseItem, capital = false): string {
  const person = FAISCA_PERSON_STYLE[item]
  if (!isAnimal(item)) return person.name
  return `${capital ? 'O' : 'o'} ${person.name}`
}

/** A frase que o Zappy diz ao tocar na pista. */
export function houseClueSpeech(clue: HouseClue): string {
  const who = spoken(clue.item, true)
  const house = (HOUSES[clue.slot ?? 0] ?? HOUSES[0]).name
  switch (clue.rule) {
    case 'em':
      return `${who} mora na casa ${house}.`
    case 'nao_em':
      return `${who} não mora na casa ${house}.`
    case 'pontas':
      return `${who} mora numa ponta.`
    case 'nao_pontas':
      return `${who} não mora nas pontas.`
    case 'antes':
      return `${who} é mais alta que ${clue.other ? spoken(clue.other) : ''}.`
  }
}

/** Silhueta de criança com o crachá colorido; `height` de 0 a 1 diz o tamanho. */
function PersonArt({ item, height }: Readonly<{ item: HouseItem; height: number }>) {
  const person = FAISCA_PERSON_STYLE[item]
  return (
    <svg
      viewBox="0 0 40 88"
      width={Math.round(44 * height)}
      height={Math.round(96 * height)}
      className="shrink-0"
      aria-hidden="true"
    >
      <circle cx="20" cy="12" r="10" fill="#334155" />
      <path d="M6 36 q0 -12 14 -12 q14 0 14 12 v22 h-28 z" fill={person.color} />
      <rect x="9" y="58" width="8" height="28" rx="4" fill="#334155" />
      <rect x="23" y="58" width="8" height="28" rx="4" fill="#334155" />
      <circle cx="20" cy="40" r="7" fill="#fff" />
      <text
        x="20"
        y="44"
        textAnchor="middle"
        fontSize="10"
        fontWeight="900"
        fill={person.color}
        fontFamily="inherit"
      >
        {person.initial}
      </text>
    </svg>
  )
}

/** O bicho desenhado num círculo da cor dele (as crianças viram silhueta). */
function AnimalArt({ item, size = 'lg' }: Readonly<{ item: HouseItem; size?: 'sm' | 'lg' }>) {
  if (!isAnimal(item)) return <PersonArt item={item} height={size === 'sm' ? 0.55 : 0.8} />
  const Icon = ANIMAL_ICON[item]
  return (
    <span
      className={cn(
        'flex items-center justify-center rounded-full border-4 border-white text-white shadow',
        size === 'sm' ? 'size-10' : 'size-14',
      )}
      style={{ background: FAISCA_PERSON_STYLE[item].color }}
      aria-hidden="true"
    >
      <Icon className={size === 'sm' ? 'size-6' : 'size-9'} strokeWidth={2.4} />
    </span>
  )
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
      <path d="M2 17 L20 2 L38 17 Z" fill={house.roof} />
      <rect x="7" y="16" width="26" height="18" rx="2" fill={house.color} />
      <rect x="16" y="22" width="8" height="12" rx="1.5" fill="#fff" opacity="0.8" />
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
            aria-label={houseClueSpeech(clue)}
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
              aria-label={`Pista ${index + 1}: ${houseClueSpeech(clue)}${state}`}
              onClick={() => onSay(houseClueSpeech(clue))}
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
                      <path d="M4 52 L56 6 L108 52 Z" fill={house.roof} />
                      <rect x="14" y="48" width="84" height="68" rx="8" fill={house.color} />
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
              'fg-pop flex min-h-20 min-w-20 touch-none flex-col items-center justify-end gap-1 rounded-2xl border-4 border-white bg-white p-2 shadow-[0_5px_0_#e2e8f0]',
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
