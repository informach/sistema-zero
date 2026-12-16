'use client'

import {
  type FAISCA_CHANCE_ANSWERS,
  type FAISCA_CHANCE_ITEMS,
  type FaiscaGameConfigOf,
  faiscaMonsterClueSpeech,
  faiscaMonsterMatches,
  faiscaMonsterOutReason,
} from '@sistemazero/core/activity-games'
import { Check, ChevronRight, Dices, Hand, Moon, RotateCcw, Star, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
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
  onSay,
}: FaiscaGameProps<'sequencia'>) {
  const [picked, setPicked] = useState<string | null>(null)
  const cardOf = (id: string) => config.cards.find((card) => card.id === id)
  const put = (card: string, slot: number) => {
    const slots = play.slots.map((value) => (value === card ? null : value))
    slots[slot] = card
    onPlay({ ...play, slots })
    setPicked(null)
    if (slots.every((value) => value !== null)) onSay('Pronto? Toque em Conferir.')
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
  return faiscaMonsterClueSpeech(clue)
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
              onClick={() => {
                if (crossed) {
                  onPlay({
                    ...play,
                    crossed: play.crossed.filter((id) => id !== monster.id),
                    useless: null,
                  })
                  return
                }
                // Como no canvas: o escondido não se risca, e cada risco tem o seu motivo.
                const against = config.clues.find((clue) => !faiscaMonsterMatches(monster, clue))
                if (!against) {
                  onSay('Opa! Esse combina com todas as pistas. Ele pode ser o escondido!')
                  return
                }
                onSay(faiscaMonsterOutReason(monster, against))
                onPlay({ ...play, crossed: [...play.crossed, monster.id], useless: null })
              }}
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

export function SorteioGame(props: FaiscaGameProps<'sorteio'>) {
  if (props.config.compareWith) return <DoisSaquinhos {...props} other={props.config.compareWith} />
  if (props.config.equalize) return <IgualarSaquinho {...props} table={props.config.equalize} />
  if (props.config.guarantee) return <SaquinhoFechado {...props} target={props.config.guarantee} />
  return <SaquinhoPerguntas {...props} />
}

/** O "Pronto!" do canvas: a criança diz que terminou de arrumar, e o jogo confere. */
function ProntoButton({ disabled, onClick }: Readonly<{ disabled: boolean; onClick: () => void }>) {
  return (
    <GameButton
      label="Pronto!"
      tone="green"
      disabled={disabled}
      onClick={onClick}
      className="min-h-16 px-8 text-xl"
    >
      <Check className="size-7" aria-hidden="true" /> Pronto!
    </GameButton>
  )
}

function SaquinhoPerguntas({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onDecide,
  onSay,
}: FaiscaGameProps<'sorteio'>) {
  const bag = config.bag.filter((_, index) => play.kept[index])
  /** Uma pergunta por vez: a próxima aparece depois que a anterior foi respondida certa. */
  const asked = (index: number) =>
    index === 0 || play.answers[index] != null || marks.has(`pergunta-${index - 1}-certa`)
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
    onSay(`Saiu ${item}! E ela volta pro saquinho.`)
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
          {config.questions.map((question, index) =>
            !asked(index) ? null : (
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
                        answers: play.answers.map((value, i) =>
                          i === index ? answer.value : value,
                        ),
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
            ),
          )}
        </div>
      </div>
      {config.arrange && config.questions.length === 0 ? (
        <ProntoButton disabled={disabled} onClick={() => (onDecide ?? onPlay)(play)} />
      ) : null}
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

// ── 11 (Intermediário) · Dois saquinhos, igualar e ter certeza ────────────────────────────

const CHANCE_NAME: Record<ChanceItem, { one: string; many: string }> = {
  estrela: { one: 'estrela', many: 'estrelas' },
  lua: { one: 'lua', many: 'luas' },
  // Avançado (a caixa e as bolas): os brinquedos ficam em `av-jogos-c.tsx`.
  coracao: { one: 'coração', many: 'corações' },
  azul: { one: 'bola azul', many: 'bolas azuis' },
  vermelho: { one: 'bola vermelha', many: 'bolas vermelhas' },
}

function chanceCount(count: number, item: ChanceItem): string {
  return `${count} ${count === 1 ? CHANCE_NAME[item].one : CHANCE_NAME[item].many}`
}

function bagPhrase(bag: readonly ChanceItem[]): string {
  const stars = bag.filter((item) => item === 'estrela').length
  return `${chanceCount(stars, 'estrela')} e ${chanceCount(bag.length - stars, 'lua')}`
}

/** Temporizadores das animações (sortear, a pior ordem), limpos ao sair do jogo. */
function useTimers() {
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(
    () => () => {
      for (const timer of timers.current) clearTimeout(timer)
    },
    [],
  )
  return {
    later(action: () => void, ms: number) {
      timers.current.push(setTimeout(action, ms))
    },
    clear() {
      for (const timer of timers.current) clearTimeout(timer)
      timers.current = []
    },
  }
}

/** Contador grande: o ícone e o número, para comparar sem ler. */
function ChanceTally({ item, count }: Readonly<{ item: ChanceItem; count: number }>) {
  return (
    <span
      className="flex items-center gap-1 rounded-full bg-white px-3 py-1 shadow"
      role="img"
      aria-label={chanceCount(count, item)}
    >
      <ChanceIcon item={item} className="size-8" />
      <span className="text-2xl font-black text-slate-700" aria-hidden="true">
        {count}
      </span>
    </span>
  )
}

const BAG_LETTERS = ['A', 'B'] as const

/** Dois saquinhos transparentes: tocar escolhe onde é mais fácil sair estrela. */
function DoisSaquinhos({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
  other,
}: FaiscaGameProps<'sorteio'> & Readonly<{ other: readonly ChanceItem[] }>) {
  const bags = [config.bag, other] as const
  const [runs, setRuns] = useState<[ChanceItem[] | null, ChanceItem[] | null]>([null, null])
  const [running, setRunning] = useState<number | null>(null)
  const timers = useTimers()
  const drawTen = (index: number) => {
    const bag = bags[index] ?? []
    const results = Array.from(
      { length: 10 },
      () => bag[Math.floor(Math.random() * bag.length)] as ChanceItem,
    )
    setRunning(index)
    setRuns((current) => (index === 0 ? [[], current[1]] : [current[0], []]))
    for (const [step, item] of results.entries())
      timers.later(
        () => {
          setRuns((current) => {
            const next = [...(current[index] ?? []), item]
            return index === 0 ? [next, current[1]] : [current[0], next]
          })
          if (step === results.length - 1) {
            setRunning(null)
            const stars = results.filter((value) => value === 'estrela').length
            onSay(`No saquinho ${BAG_LETTERS[index]}, saiu estrela ${stars} vezes em 10.`)
          }
        },
        (step + 1) * 160,
      )
  }
  return (
    <div className="flex flex-wrap items-start justify-center gap-8">
      {bags.map((bag, index) => {
        const letter = BAG_LETTERS[index]
        const run = runs[index]
        return (
          <div key={letter} className="flex flex-col items-center gap-3">
            <button
              type="button"
              disabled={disabled}
              aria-label={`Saquinho ${letter}: ${bagPhrase(bag)}`}
              aria-pressed={play.pick === index}
              onClick={() => {
                onPlay({ ...play, pick: play.pick === index ? null : index })
                if (play.pick !== index) onSay(`Saquinho ${letter}.`)
              }}
              className={cn(
                'relative flex min-h-40 w-56 flex-wrap content-center items-center justify-center gap-2 rounded-b-[5rem] rounded-t-3xl border-4 border-sky-200 bg-sky-50/70 p-4 pt-8 transition',
                play.pick === index && 'border-amber-400 ring-4 ring-amber-300',
                marks.has(`saquinho-${index}`) && 'fg-wrong border-rose-400',
              )}
            >
              <span
                className="absolute left-1/2 top-1 flex size-8 -translate-x-1/2 items-center justify-center rounded-full bg-sky-500 text-lg font-black text-white"
                aria-hidden="true"
              >
                {letter}
              </span>
              {bag.map((item, position) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade da peça
                <ChanceIcon key={position} item={item} />
              ))}
            </button>
            <GameButton
              label={`Sortear 10 vezes no saquinho ${letter}`}
              tone="sky"
              disabled={disabled || running !== null}
              onClick={() => drawTen(index)}
            >
              <Dices className="size-6" aria-hidden="true" /> 10
            </GameButton>
            {run ? (
              <div className="flex flex-col items-center gap-2">
                <ol className="flex max-w-56 flex-wrap justify-center gap-1" aria-hidden="true">
                  {run.map((item, step) => (
                    <li
                      // biome-ignore lint/suspicious/noArrayIndexKey: a ordem é a identidade
                      key={step}
                      className="fg-pop"
                    >
                      <ChanceIcon item={item} className="size-6" />
                    </li>
                  ))}
                </ol>
                <ChanceTally
                  item="estrela"
                  count={run.filter((item) => item === 'estrela').length}
                />
              </div>
            ) : null}
          </div>
        )
      })}
      {mode === 'play' ? (
        <div className="flex w-full justify-center">
          <ProntoButton disabled={disabled} onClick={() => (onDecide ?? onPlay)(play)} />
        </div>
      ) : null}
    </div>
  )
}

/** Saquinho e mesa: tocar tira do saquinho ou põe da mesa, até a chance ficar igual. */
function IgualarSaquinho({
  config,
  play,
  disabled,
  mode = 'play',
  onPlay,
  onDecide,
  table,
}: FaiscaGameProps<'sorteio'> & Readonly<{ table: readonly ChanceItem[] }>) {
  const added = play.added ?? table.map(() => false)
  const pieces = [
    ...config.bag.map((item, index) => ({
      key: `saco-${index}`,
      item,
      inside: play.kept[index] ?? true,
      toggle: () =>
        onPlay({ ...play, kept: play.kept.map((value, i) => (i === index ? !value : value)) }),
    })),
    ...table.map((item, index) => ({
      key: `mesa-${index}`,
      item,
      inside: added[index] ?? false,
      toggle: () =>
        onPlay({ ...play, added: added.map((value, i) => (i === index ? !value : value)) }),
    })),
  ]
  const inside = pieces.filter((piece) => piece.inside)
  const outside = pieces.filter((piece) => !piece.inside)
  const stars = inside.filter((piece) => piece.item === 'estrela').length
  const piece = (entry: (typeof pieces)[number]) => (
    <button
      key={entry.key}
      type="button"
      disabled={disabled}
      aria-label={`${entry.item === 'estrela' ? 'Estrela' : 'Lua'} ${entry.inside ? 'no saquinho' : 'na mesa'}`}
      onClick={entry.toggle}
      className="fg-pop flex size-16 items-center justify-center rounded-full bg-white shadow-[0_4px_0_#e2e8f0]"
    >
      <ChanceIcon item={entry.item} />
    </button>
  )
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex flex-wrap items-center justify-center gap-6">
        <div
          className="flex min-h-40 w-72 flex-wrap content-center items-center justify-center gap-2 rounded-b-[5rem] rounded-t-3xl border-4 border-sky-200 bg-sky-50/70 p-4"
          role="group"
          aria-label="Saquinho: tocar tira"
        >
          {inside.map(piece)}
        </div>
        <div className="flex flex-col items-center gap-2">
          <ChanceTally item="estrela" count={stars} />
          <ChanceTally item="lua" count={inside.length - stars} />
        </div>
      </div>
      <div
        className="flex min-h-24 w-full max-w-md flex-wrap items-center justify-center gap-2 rounded-3xl border-b-8 border-amber-800 bg-amber-100 p-3"
        role="group"
        aria-label="Mesa: tocar põe no saquinho"
      >
        {outside.map(piece)}
      </div>
      {mode === 'play' ? (
        <ProntoButton disabled={disabled} onClick={() => (onDecide ?? onPlay)(play)} />
      ) : null}
    </div>
  )
}

/**
 * Saquinho fechado (o brinquedo do cartão): tirar sem olhar, uma de cada vez; “E se der azar?”
 * mostra a pior ordem possível. Nada aqui é guardado na resposta: quem responde é o cartão.
 */
function SaquinhoFechado({
  config,
  disabled,
  mode = 'play',
  onSay,
  target,
}: FaiscaGameProps<'sorteio'> & Readonly<{ target: ChanceItem }>) {
  const [drawn, setDrawn] = useState<ChanceItem[]>([])
  const [unlucky, setUnlucky] = useState(false)
  const timers = useTimers()
  const others = config.bag.filter((item) => item !== target)
  const targetName = CHANCE_NAME[target].one

  if (mode === 'still')
    return (
      <div className="flex flex-col items-center gap-3">
        <div
          className="flex min-h-36 w-64 flex-wrap content-center items-center justify-center gap-2 rounded-b-[5rem] rounded-t-3xl border-4 border-sky-200 bg-sky-50/70 p-4"
          role="img"
          aria-label={`Saquinho com ${bagPhrase(config.bag)}`}
        >
          {config.bag.map((item, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade da peça
            <ChanceIcon key={index} item={item} />
          ))}
        </div>
      </div>
    )

  const remaining = (() => {
    const left = [...config.bag]
    for (const item of drawn) left.splice(left.indexOf(item), 1)
    return left
  })()
  const tell = (item: ChanceItem, count: number) => {
    if (item === target)
      onSay(`Saiu a ${targetName}! ${count === 1 ? 'Foi 1 tirada.' : `Foram ${count} tiradas.`}`)
    else onSay(`Saiu ${CHANCE_NAME[item].one}.`)
  }
  const drawOne = () => {
    if (!remaining.length) return
    const item = remaining[Math.floor(Math.random() * remaining.length)] as ChanceItem
    setDrawn([...drawn, item])
    tell(item, drawn.length + 1)
  }
  const worst = () => {
    timers.clear()
    setUnlucky(true)
    setDrawn([])
    const order = [...others, ...config.bag.filter((item) => item === target)]
    for (const step of order.keys())
      timers.later(
        () => {
          setDrawn(order.slice(0, step + 1))
          if (step === others.length)
            onSay(`Com muito azar, a ${targetName} só sai na tirada ${step + 1}.`)
          if (step === order.length - 1) setUnlucky(false)
        },
        (step + 1) * 650,
      )
  }
  const putBack = () => {
    timers.clear()
    setUnlucky(false)
    setDrawn([])
  }
  return (
    <div className="flex flex-col items-center gap-5">
      <div
        className="flex h-36 w-56 items-center justify-center rounded-b-[5rem] rounded-t-3xl bg-amber-700/90"
        role="img"
        aria-label={`Saquinho fechado, com ${remaining.length} coisas dentro`}
      >
        <span className="text-5xl font-black text-amber-100" aria-hidden="true">
          ?
        </span>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <GameButton
          label="Tirar uma"
          tone="violet"
          disabled={disabled || unlucky || remaining.length === 0}
          onClick={drawOne}
        >
          <Hand className="size-7" aria-hidden="true" /> 1
        </GameButton>
        <GameButton
          label="E se der azar?"
          tone="rose"
          disabled={disabled || unlucky}
          onClick={worst}
        >
          <span className="text-2xl font-black" aria-hidden="true">
            ?!
          </span>
        </GameButton>
        <GameButton
          label="Guardar tudo de volta"
          tone="amber"
          disabled={disabled || drawn.length === 0}
          onClick={putBack}
        >
          <RotateCcw className="size-6" aria-hidden="true" />
        </GameButton>
      </div>
      <ol className="flex flex-wrap justify-center gap-3" aria-label="O que saiu, em ordem">
        {drawn.map((item, step) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: a ordem é a identidade da tirada
            key={step}
            className={cn(
              'fg-pop flex flex-col items-center gap-1 rounded-2xl bg-white p-2 shadow',
              item === target && 'ring-4 ring-amber-300',
            )}
            aria-label={`${step + 1}: ${CHANCE_NAME[item].one}`}
          >
            <ChanceIcon item={item} />
            <span className="text-xl font-black text-slate-600" aria-hidden="true">
              {step + 1}
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}
