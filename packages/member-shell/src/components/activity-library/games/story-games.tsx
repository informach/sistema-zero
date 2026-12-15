'use client'

import type {
  FAISCA_CHANCE_ANSWERS,
  FAISCA_CHANCE_ITEMS,
  FaiscaGameConfigOf,
} from '@sistemazero/core/activity-games'
import { Check, ChevronRight, Hand, Moon, Star, X } from 'lucide-react'
import { useState } from 'react'
import { cn } from '../../../lib/cn'
import {
  type FaiscaGameProps,
  FaiscaPictureIcon,
  GameButton,
  PICTURE_NAMES,
  useFaiscaDrag,
} from './faisca-game-kit'

// ── 09 · Sequência ───────────────────────────────────────────────────────────────────────

export function SequenciaGame({
  config,
  play,
  disabled,
  marks,
  onPlay,
}: FaiscaGameProps<'sequencia'>) {
  const [picked, setPicked] = useState<string | null>(null)
  const cardOf = (id: string) => config.cards.find((card) => card.id === id)
  const put = (card: string, slot: number) => {
    const slots = play.slots.map((value) => (value === card ? null : value))
    slots[slot] = card
    onPlay({ ...play, slots })
    setPicked(null)
  }
  const drag = useFaiscaDrag((card, target) => {
    if (target === 'bandeja')
      onPlay({ ...play, slots: play.slots.map((value) => (value === card ? null : value)) })
    else put(card, Number(target.slice(6)))
  })
  const card = (id: string, inSlot: boolean) => {
    const entry = cardOf(id)
    if (!entry) return null
    return (
      <button
        type="button"
        disabled={disabled}
        aria-label={`${PICTURE_NAMES[entry.picture]}${picked === id ? ', escolhida' : ''}`}
        aria-pressed={picked === id}
        {...drag.bind(id, disabled)}
        onClick={drag.tap(() => {
          if (inSlot && picked === null) {
            onPlay({ ...play, slots: play.slots.map((value) => (value === id ? null : value)) })
            return
          }
          setPicked(picked === id ? null : id)
        })}
        className={cn(
          'fg-pop flex size-20 touch-none items-center justify-center rounded-2xl border-4 border-white bg-white shadow-[0_5px_0_#e2e8f0]',
          picked === id && 'ring-4 ring-sky-400',
          inSlot && marks.has(id) && 'fg-wrong border-rose-400',
        )}
      >
        <FaiscaPictureIcon picture={entry.picture} className="size-12" />
      </button>
    )
  }
  const tray = config.cards.filter((entry) => !play.slots.includes(entry.id))
  return (
    <div className="flex flex-col items-center gap-6">
      <ol
        className="flex flex-wrap items-center justify-center gap-1"
        aria-label="Casinhas da história"
      >
        {play.slots.map((value, slot) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade da casinha
          <li key={slot} className="flex items-center gap-1">
            <div
              data-fg-drop={`casinha${slot}`}
              className="flex size-24 items-center justify-center rounded-3xl border-4 border-dashed border-sky-300 bg-sky-50"
            >
              {value ? (
                card(value, true)
              ) : (
                <button
                  type="button"
                  disabled={disabled}
                  aria-label={`Casinha ${slot + 1}, vazia`}
                  onClick={() => picked && put(picked, slot)}
                  className="flex size-full items-center justify-center text-3xl font-black text-sky-300"
                >
                  {slot + 1}
                </button>
              )}
            </div>
            {slot < play.slots.length - 1 ? (
              <ChevronRight className="size-6 text-sky-300" aria-hidden="true" />
            ) : null}
          </li>
        ))}
      </ol>
      <div
        data-fg-drop="bandeja"
        className="flex min-h-24 flex-wrap justify-center gap-3 rounded-3xl bg-amber-50 p-3"
        role="group"
        aria-label="Figuras para pôr nas casinhas"
      >
        {tray.map((entry) => (
          <span key={entry.id}>{card(entry.id, false)}</span>
        ))}
      </div>
    </div>
  )
}

// ── 10 · Pistas ──────────────────────────────────────────────────────────────────────────

type PistasConfig = FaiscaGameConfigOf<'pistas'>
type Monster = PistasConfig['monsters'][number]
type Clue = PistasConfig['clues'][number]

const MONSTER_HEX = { azul: '#3b82f6', verde: '#22c55e', rosa: '#ec4899' } as const

function MonsterArt({ monster }: Readonly<{ monster: Pick<Monster, 'color' | 'eyes' | 'horns'> }>) {
  const fill = MONSTER_HEX[monster.color]
  return (
    <svg viewBox="0 0 60 60" className="size-16" aria-hidden="true">
      {monster.horns ? (
        <>
          <path d="M16 18 L12 4 L24 14 Z" fill="#facc15" />
          <path d="M44 18 L48 4 L36 14 Z" fill="#facc15" />
        </>
      ) : null}
      <rect x="8" y="12" width="44" height="42" rx="20" fill={fill} />
      {monster.eyes === 1 ? (
        <>
          <circle cx="30" cy="28" r="8" fill="#fff" />
          <circle cx="30" cy="29" r="4" fill="#111827" />
        </>
      ) : (
        <>
          <circle cx="22" cy="28" r="6" fill="#fff" />
          <circle cx="38" cy="28" r="6" fill="#fff" />
          <circle cx="22" cy="29" r="3" fill="#111827" />
          <circle cx="38" cy="29" r="3" fill="#111827" />
        </>
      )}
      <path
        d="M22 43 q8 6 16 0"
        stroke="#111827"
        strokeWidth="3"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function clueSpeech(clue: Clue): string {
  if (clue.about === 'boca') return clue.yes ? 'Tem boca.' : 'Não tem boca.'
  if (clue.about === 'chifres') return clue.yes ? 'Tem chifres.' : 'Não tem chifres.'
  if (clue.about === 'olhos') {
    const eyes = clue.eyes === 1 ? 'um olho' : 'dois olhos'
    return clue.yes ? `Tem ${eyes}.` : `Não tem ${eyes}.`
  }
  return clue.yes ? `É ${clue.color}.` : `Não é ${clue.color}.`
}

function ClueArt({ clue }: Readonly<{ clue: Clue }>) {
  const sample =
    clue.about === 'cor' ? (
      <span
        className="size-9 rounded-full border-4 border-white"
        style={{ background: MONSTER_HEX[clue.color ?? 'azul'] }}
      />
    ) : clue.about === 'olhos' ? (
      <span className="flex gap-1">
        {Array.from({ length: clue.eyes ?? 1 }, (_, index) => (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: olhos iguais
            key={index}
            className="flex size-7 items-center justify-center rounded-full bg-white"
          >
            <span className="size-3 rounded-full bg-slate-900" />
          </span>
        ))}
      </span>
    ) : clue.about === 'chifres' ? (
      <svg viewBox="0 0 40 24" className="h-8 w-12" aria-hidden="true">
        <path d="M8 22 L4 2 L16 16 Z" fill="#facc15" />
        <path d="M32 22 L36 2 L24 16 Z" fill="#facc15" />
      </svg>
    ) : (
      <svg viewBox="0 0 40 24" className="h-8 w-12" aria-hidden="true">
        <path
          d="M6 8 q14 14 28 0"
          stroke="#111827"
          strokeWidth="4"
          fill="none"
          strokeLinecap="round"
        />
      </svg>
    )
  return (
    <span className="flex items-center gap-2">
      {sample}
      <span
        className={cn(
          'flex size-7 items-center justify-center rounded-full text-white',
          clue.yes ? 'bg-emerald-500' : 'bg-rose-500',
        )}
      >
        {clue.yes ? (
          <Check className="size-5" aria-hidden="true" />
        ) : (
          <X className="size-5" aria-hidden="true" />
        )}
      </span>
    </span>
  )
}

export function PistasGame({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
}: FaiscaGameProps<'pistas'>) {
  const left = config.monsters.filter((monster) => !play.crossed.includes(monster.id)).length
  const askingUseless = config.askUseless && left <= 1
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex flex-wrap justify-center gap-2" role="group" aria-label="Pistas">
        {config.clues.map((clue) => (
          <button
            key={clue.id}
            type="button"
            disabled={disabled}
            aria-label={`${clueSpeech(clue)}${askingUseless ? ' Tocar escolhe esta pista.' : ''}`}
            aria-pressed={askingUseless ? play.useless === clue.id : undefined}
            onClick={() => {
              onSay(clueSpeech(clue))
              if (askingUseless)
                onPlay({ ...play, useless: play.useless === clue.id ? null : clue.id })
            }}
            className={cn(
              'flex min-h-14 items-center rounded-2xl border-4 border-white bg-slate-100 px-3 shadow',
              play.useless === clue.id && 'ring-4 ring-amber-300',
              marks.has(clue.id) && 'fg-wrong border-rose-400',
            )}
          >
            <ClueArt clue={clue} />
          </button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-3" role="group" aria-label="Monstrinhos: tocar risca">
        {config.monsters.map((monster, index) => {
          const crossed = play.crossed.includes(monster.id)
          return (
            <button
              key={monster.id}
              type="button"
              disabled={disabled}
              aria-label={`Monstrinho ${index + 1}: ${monster.color}, ${monster.eyes === 1 ? 'um olho' : 'dois olhos'}, ${monster.horns ? 'com chifres' : 'sem chifres'}${crossed ? ', riscado' : ''}`}
              aria-pressed={crossed}
              onClick={() =>
                onPlay({
                  ...play,
                  crossed: crossed
                    ? play.crossed.filter((id) => id !== monster.id)
                    : [...play.crossed, monster.id],
                  useless: null,
                })
              }
              className={cn(
                'relative flex size-24 items-center justify-center rounded-3xl bg-white shadow-[0_5px_0_#e2e8f0]',
                crossed && 'opacity-40',
                marks.has(monster.id) && 'fg-wrong ring-4 ring-rose-400',
              )}
            >
              <MonsterArt monster={monster} />
              {crossed ? (
                <X className="absolute size-20 text-rose-500" strokeWidth={3} aria-hidden="true" />
              ) : null}
            </button>
          )
        })}
      </div>
    </div>
  )
}

// ── 11 · Sorteio ─────────────────────────────────────────────────────────────────────────

type ChanceItem = (typeof FAISCA_CHANCE_ITEMS)[number]
type ChanceAnswer = (typeof FAISCA_CHANCE_ANSWERS)[number]

function ChanceIcon({ item, className }: Readonly<{ item: ChanceItem; className?: string }>) {
  return item === 'estrela' ? (
    <Star className={cn('size-10 fill-yellow-300 text-yellow-500', className)} aria-hidden="true" />
  ) : (
    <Moon className={cn('size-10 fill-indigo-200 text-indigo-500', className)} aria-hidden="true" />
  )
}

const ANSWERS: readonly { value: ChanceAnswer; label: string; tone: 'green' | 'amber' | 'rose' }[] =
  [
    { value: 'certeza', label: 'Com certeza', tone: 'green' },
    { value: 'pode', label: 'Pode ser', tone: 'amber' },
    { value: 'impossivel', label: 'Impossível', tone: 'rose' },
  ]

export function SorteioGame({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
}: FaiscaGameProps<'sorteio'>) {
  const bag = config.bag.filter((_, index) => play.kept[index])
  const answered = play.answers.every((value) => value !== null)
  const draw = () => {
    if (bag.length === 0) {
      onSay('Saquinho vazio não dá nada! Ponha uma de volta.')
      return
    }
    let item = bag[Math.floor(Math.random() * bag.length)] as ChanceItem
    // Na última tirada, se tudo saiu igual e o saquinho é misturado, mostra o outro lado.
    const last = play.draws.length === config.draws - 1
    if (last && play.draws.every((value) => value === item) && bag.some((value) => value !== item))
      item = bag.find((value) => value !== item) as ChanceItem
    onPlay({ ...play, draws: [...play.draws, item] })
    onSay(item === 'estrela' ? 'Saiu estrela!' : 'Saiu lua!')
  }
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex flex-wrap items-center justify-center gap-6">
        <div
          className="flex min-h-36 w-64 flex-wrap content-center items-center justify-center gap-2 rounded-b-[5rem] rounded-t-3xl bg-amber-700/90 p-4"
          role="group"
          aria-label={config.arrange ? 'Saquinho: tocar tira ou põe de volta' : 'Saquinho'}
        >
          {config.bag.map((item, index) =>
            config.arrange ? (
              <button
                // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade da peça
                key={index}
                type="button"
                disabled={disabled}
                aria-label={`${item === 'estrela' ? 'Estrela' : 'Lua'}${play.kept[index] ? ' no saquinho' : ' fora do saquinho'}`}
                aria-pressed={play.kept[index]}
                onClick={() =>
                  onPlay({
                    ...play,
                    kept: play.kept.map((value, i) => (i === index ? !value : value)),
                    draws: [],
                  })
                }
                className={cn(
                  'rounded-full bg-amber-50 p-1',
                  !play.kept[index] && 'opacity-30 grayscale',
                )}
              >
                <ChanceIcon item={item} />
              </button>
            ) : (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade da peça
                key={index}
                className="rounded-full bg-amber-50 p-1"
                role="img"
                aria-label={item === 'estrela' ? 'Estrela' : 'Lua'}
              >
                <ChanceIcon item={item} />
              </span>
            ),
          )}
        </div>
        <div className="flex flex-col gap-4">
          {config.questions.map((question, index) => (
            <div
              // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade da pergunta
              key={index}
              className={cn(
                'flex flex-wrap items-center gap-2 rounded-3xl bg-white p-2 shadow',
                marks.has(`pergunta-${index}`) && 'fg-wrong ring-4 ring-rose-300',
              )}
              role="group"
              aria-label={`Vai sair ${question.target}?`}
            >
              <ChanceIcon item={question.target} />
              {ANSWERS.map((answer) => (
                <GameButton
                  key={answer.value}
                  label={answer.label}
                  tone={answer.tone}
                  pressed={play.answers[index] === answer.value}
                  disabled={disabled}
                  onClick={() =>
                    onPlay({
                      ...play,
                      answers: play.answers.map((value, i) => (i === index ? answer.value : value)),
                    })
                  }
                >
                  {answer.value === 'certeza' ? (
                    <Check className="size-6" aria-hidden="true" />
                  ) : null}
                  {answer.value === 'impossivel' ? (
                    <X className="size-6" aria-hidden="true" />
                  ) : null}
                  {answer.value === 'pode' ? <span className="text-xl font-black">?</span> : null}
                </GameButton>
              ))}
            </div>
          ))}
        </div>
      </div>
      {config.draws > 0 ? (
        <div className="flex flex-wrap items-center justify-center gap-3">
          <GameButton
            label="Tirar do saquinho"
            tone="violet"
            disabled={disabled || !answered || play.draws.length >= config.draws}
            onClick={draw}
          >
            <Hand className="size-7" aria-hidden="true" /> Tirar
          </GameButton>
          <ol className="flex gap-2" aria-label="O que saiu">
            {play.draws.map((item, index) => (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: a ordem é a identidade da tirada
                key={index}
                className="fg-pop rounded-full bg-white p-1 shadow"
                role="img"
                aria-label={item === 'estrela' ? 'Estrela' : 'Lua'}
              >
                <ChanceIcon item={item} />
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </div>
  )
}
