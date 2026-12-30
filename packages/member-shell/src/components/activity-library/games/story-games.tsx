'use client'

import {
  type FaiscaGameConfigOf,
  faiscaChanceAnswer,
  faiscaMonsterClueSpeech,
  faiscaMonsterMatches,
  faiscaMonsterOutReason,
} from '@sistemazero/core/activity-games'
import { Check, ChevronRight, Hand, RotateCcw, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import { MonstrinhoArte } from './faisca-arte'
import {
  type FaiscaGameProps,
  FaiscaPictureIcon,
  GameButton,
  PICTURE_NAMES,
  useFaiscaDrag,
} from './faisca-game-kit'
import { ChanceIcon, type ChanceItem, PerguntaDoSaquinho, Saco } from './saquinho'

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
          'fg-pop flex size-24 touch-none items-center justify-center rounded-2xl border-4 border-white bg-white shadow-[0_5px_0_var(--sz-card-step)]',
          picked === id && 'ring-4 ring-sky-400',
          inSlot && marks.has(id) && 'fg-wrong border-rose-400',
        )}
      >
        <FaiscaPictureIcon picture={entry.picture} className="size-20" />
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
              className="flex size-28 items-center justify-center rounded-3xl border-4 border-dashed border-sky-300 bg-sky-50"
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

const MONSTER_HEX = { azul: '#4b93f5', verde: '#45bd63', rosa: '#f2589b' } as const

function MonsterArt({ monster }: Readonly<{ monster: Pick<Monster, 'color' | 'eyes' | 'horns'> }>) {
  return (
    <MonstrinhoArte
      cor={monster.color}
      olhos={monster.eyes}
      chifres={monster.horns}
      className="size-24"
    />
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
                'relative flex size-28 items-center justify-center rounded-3xl bg-white shadow-[0_5px_0_var(--sz-card-step)]',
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

export function SorteioGame(props: FaiscaGameProps<'sorteio'>) {
  if (props.config.compareWith) return <DoisSaquinhos {...props} other={props.config.compareWith} />
  if (props.config.equalize) return <IgualarSaquinho {...props} table={props.config.equalize} />
  if (props.config.guarantee) return <SaquinhoFechado {...props} target={props.config.guarantee} />
  return <SaquinhoPerguntas {...props} />
}

/** A criança terminou de arrumar o saquinho: o nome é o dos outros jogos, "Conferir". */
function ConferirSaquinho({
  disabled,
  onClick,
}: Readonly<{ disabled: boolean; onClick: () => void }>) {
  return (
    <GameButton
      label="Conferir"
      tone="green"
      disabled={disabled}
      onClick={onClick}
      className="min-h-16 px-8 text-xl"
    >
      <Check className="size-7" aria-hidden="true" /> Conferir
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
  /** Uma pergunta por vez: a primeira que ainda não está certa. Todas certas, é hora de tirar. */
  const atual = config.questions.findIndex(
    (question, index) => play.answers[index] !== faiscaChanceAnswer(bag, question.target),
  )
  const pergunta = config.questions[atual]
  const falta = config.draws - play.draws.length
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
  const nome = (item: ChanceItem) => (item === 'estrela' ? 'Estrela' : 'Lua')
  const peca = (item: ChanceItem, index: number) => (
    <button
      key={index}
      type="button"
      disabled={disabled}
      aria-label={`${nome(item)}${play.kept[index] ? ' no saquinho' : ' fora do saquinho'}`}
      aria-pressed={play.kept[index]}
      onClick={() =>
        onPlay({
          ...play,
          kept: play.kept.map((value, i) => (i === index ? !value : value)),
          draws: [],
        })
      }
      className="fg-pop flex size-14 items-center justify-center rounded-full bg-white/90 shadow-[0_3px_0_rgb(0_0_0/0.15)]"
    >
      <ChanceIcon item={item} className="size-11" />
    </button>
  )
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-5">
        <Saco
          role="group"
          aria-label={config.arrange ? 'Saquinho: tocar tira ou põe de volta' : 'Saquinho'}
        >
          {config.bag.map((item, index) =>
            config.arrange ? (
              play.kept[index] ? (
                peca(item, index)
              ) : null
            ) : (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade da peça
                key={index}
                className="flex size-14 items-center justify-center rounded-full bg-white/90"
                role="img"
                aria-label={nome(item)}
              >
                <ChanceIcon item={item} className="size-11" />
              </span>
            ),
          )}
        </Saco>
        {config.arrange ? (
          <div
            role="group"
            aria-label="Fora do saquinho"
            className="flex min-h-40 w-56 flex-wrap content-center items-center justify-center gap-2 rounded-3xl border-4 border-[var(--sz-card-step)] border-dashed bg-white/60 p-3"
          >
            {config.bag.map((item, index) => (play.kept[index] ? null : peca(item, index)))}
          </div>
        ) : null}
        {pergunta ? (
          <PerguntaDoSaquinho
            key={atual}
            item={pergunta.target}
            nome={pergunta.target}
            escolhida={play.answers[atual] ?? null}
            errada={marks.has(`pergunta-${atual}`)}
            disabled={disabled}
            onSay={onSay}
            onPick={(value) =>
              onPlay({
                ...play,
                answers: play.answers.map((antes, i) => (i === atual ? value : antes)),
              })
            }
          />
        ) : null}
      </div>
      {config.arrange && config.questions.length === 0 && falta === config.draws ? (
        <ConferirSaquinho disabled={disabled} onClick={() => (onDecide ?? onPlay)(play)} />
      ) : null}
      {config.draws > 0 && !pergunta ? (
        <div className="flex flex-wrap items-center justify-center gap-4">
          <GameButton
            label="Sortear"
            tone="violet"
            disabled={disabled || falta <= 0}
            onClick={draw}
            className="min-h-16 px-6 text-xl"
          >
            <Hand className="size-7" aria-hidden="true" /> Sortear
          </GameButton>
          <ol className="m-0 flex list-none gap-2 p-0" aria-label="O que saiu">
            {Array.from({ length: config.draws }, (_, index) => {
              const item = play.draws[index]
              return (
                <li
                  // biome-ignore lint/suspicious/noArrayIndexKey: a ordem é a identidade da tirada
                  key={index}
                  className={cn(
                    'flex size-16 items-center justify-center rounded-full',
                    item
                      ? 'fg-pop bg-white shadow-[0_4px_0_var(--sz-card-step)]'
                      : 'border-4 border-[var(--sz-card-step)] border-dashed',
                  )}
                  role="img"
                  aria-label={item ? nome(item) : 'Ainda não saiu'}
                >
                  {item ? <ChanceIcon item={item} className="size-12" /> : null}
                </li>
              )
            })}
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
    <div className="flex flex-wrap items-start justify-center gap-x-10 gap-y-5">
      <p className="m-0 flex basis-full items-center justify-center gap-3 font-black text-2xl text-[var(--sz-ink)]">
        <span className="flex items-center gap-3 rounded-3xl bg-white px-5 py-2 shadow-[0_4px_0_var(--sz-card-step)]">
          Onde é mais fácil sair <ChanceIcon item="estrela" className="size-12" />?
        </span>
      </p>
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
                'relative rounded-[2.5rem] p-2 transition',
                play.pick === index && 'bg-amber-100 ring-4 ring-amber-400',
                marks.has(`saquinho-${index}`) && 'fg-wrong ring-4 ring-rose-400',
              )}
            >
              <Saco cor={index === 0 ? 'roxo' : 'verde'}>
                {bag.map((item, position) => (
                  // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade da peça
                  <span key={position} className="rounded-full bg-white/90 p-1.5">
                    <ChanceIcon item={item} className="size-11" />
                  </span>
                ))}
              </Saco>
              <span
                className="absolute top-3 left-3 flex size-11 items-center justify-center rounded-full border-4 border-white bg-[var(--sz-ink)] font-black text-white text-xl"
                aria-hidden="true"
              >
                {letter}
              </span>
            </button>
            <GameButton
              label={`Sortear 10 vezes no saquinho ${letter}`}
              tone="sky"
              disabled={disabled || running !== null}
              onClick={() => drawTen(index)}
            >
              <Hand className="size-6" aria-hidden="true" /> Tirar 10 vezes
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
          <ConferirSaquinho disabled={disabled} onClick={() => (onDecide ?? onPlay)(play)} />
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
      className="fg-pop flex size-14 items-center justify-center rounded-full bg-white/90 shadow-[0_3px_0_rgb(0_0_0/0.15)]"
    >
      <ChanceIcon item={entry.item} />
    </button>
  )
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex flex-wrap items-center justify-center gap-6">
        <Saco className="w-80" role="group" aria-label="Saquinho: tocar tira">
          {inside.map(piece)}
        </Saco>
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
        <ConferirSaquinho disabled={disabled} onClick={() => (onDecide ?? onPlay)(play)} />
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
        <Saco role="img" aria-label={`Saquinho com ${bagPhrase(config.bag)}`}>
          {config.bag.map((item, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade da peça
            <span key={index} className="rounded-full bg-white/90 p-1.5">
              <ChanceIcon item={item} />
            </span>
          ))}
        </Saco>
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
      <Saco
        className="w-52"
        role="img"
        aria-label={`Saquinho fechado, com ${remaining.length} coisas dentro`}
      >
        <span className="font-black text-7xl text-white" aria-hidden="true">
          ?
        </span>
      </Saco>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <GameButton
          label="Tirar uma"
          tone="violet"
          disabled={disabled || unlucky || remaining.length === 0}
          onClick={drawOne}
        >
          <Hand className="size-7" aria-hidden="true" /> Tirar uma
        </GameButton>
        <GameButton
          label="E se der azar?"
          tone="rose"
          disabled={disabled || unlucky}
          onClick={worst}
        >
          E se der azar?
        </GameButton>
        <GameButton
          label="Guardar tudo de volta"
          tone="amber"
          disabled={disabled || drawn.length === 0}
          onClick={putBack}
        >
          <RotateCcw className="size-6" aria-hidden="true" /> Pôr de volta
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
