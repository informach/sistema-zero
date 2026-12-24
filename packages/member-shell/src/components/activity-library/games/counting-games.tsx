'use client'

import {
  type FAISCA_BEAD_COLORS,
  FAISCA_TRAIN_PICTURES,
  faiscaBeadBlanks,
} from '@sistemazero/core/activity-games'
import {
  ArrowDown,
  ArrowUp,
  Bird,
  Bus,
  Flag,
  Hand,
  Leaf,
  Lock,
  Moon,
  Play,
  Rewind,
  Scissors,
  Star,
  Sun,
  TrainFront,
} from 'lucide-react'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import {
  AnswerCards,
  Dots,
  FAISCA_PACE,
  type FaiscaGameProps,
  GameButton,
  useFaiscaCountAloud,
  useFaiscaDrag,
} from './faisca-game-kit'

// ── 01 · Ninhos ──────────────────────────────────────────────────────────────────────────

function NinhosClassic({
  id,
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
}: FaiscaGameProps<'ninhos'>) {
  const [picked, setPicked] = useState<number | null>(null)
  const counting = useFaiscaCountAloud(onSay)
  /** Quem a pergunta conta: os dos ninhos, ou os que ficaram no chão. */
  const counted =
    config.question === 'nos_ninhos'
      ? [...play.nestOf.keys()]
          .filter((bird) => play.nestOf[bird] !== null)
          .sort((a, b) => (play.nestOf[a] ?? 0) - (play.nestOf[b] ?? 0))
      : [...play.nestOf.keys()].filter((bird) => play.nestOf[bird] === null)
  const together = marks.has('contar-juntos')
  // Errou a carta: o Zappy conta junto, em voz alta, um número em cima de cada passarinho.
  // biome-ignore lint/correctness/useExhaustiveDependencies: conta uma vez a cada devolutiva
  useEffect(() => {
    if (together) counting.start(counted.length)
    else counting.stop()
  }, [together])
  const placeIn = (bird: number, nest: number) => {
    const owner = play.nestOf.indexOf(nest)
    if (owner !== -1 && owner !== bird) {
      onSay('Esse ninho já tem passarinho!')
      return
    }
    onPlay({ ...play, nestOf: play.nestOf.map((value, index) => (index === bird ? nest : value)) })
    setPicked(null)
  }
  const drag = useFaiscaDrag(
    (item, target) => {
      if (target.startsWith('ninho-')) placeIn(Number(item), Number(target.slice(6)))
      if (target === 'chao')
        onPlay({ ...play, nestOf: play.nestOf.map((v, i) => (i === Number(item) ? null : v)) })
    },
    { pode: (item, alvo) => alvo.startsWith('ninho-') || play.nestOf[Number(item)] !== null },
  )
  const bird = (index: number) => (
    <button
      key={index}
      type="button"
      aria-label={`Passarinho ${index + 1}${picked === index ? ', escolhido' : ''}`}
      aria-pressed={picked === index}
      disabled={disabled}
      {...drag.bind(String(index), disabled)}
      onClick={drag.tap(() => {
        if (play.nestOf[index] !== null && picked === null) {
          onPlay({ ...play, nestOf: play.nestOf.map((v, i) => (i === index ? null : v)) })
          return
        }
        setPicked(picked === index ? null : index)
      })}
      className={cn(
        'fg-pop relative flex size-16 touch-none items-center justify-center rounded-full bg-amber-100',
        picked === index && 'ring-4 ring-sky-400',
      )}
    >
      <Bird className="size-10 text-amber-500" strokeWidth={2.4} aria-hidden="true" />
      {together && counted.indexOf(index) !== -1 && counted.indexOf(index) < counting.count ? (
        <span
          className="fg-pop absolute -top-3 -right-2 flex size-8 items-center justify-center rounded-full bg-sky-600 text-lg font-black text-white"
          aria-hidden="true"
        >
          {counted.indexOf(index) + 1}
        </span>
      ) : null}
    </button>
  )
  const ground = play.nestOf.flatMap((nest, index) => (nest === null ? [index] : []))
  const placed = play.nestOf.filter((nest) => nest !== null).length
  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex flex-wrap justify-center gap-4">
        {Array.from({ length: config.nests }, (_, nest) => {
          const owner = play.nestOf.indexOf(nest)
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: o número é a identidade do ninho
            <div key={nest} className="flex flex-col items-center gap-1">
              <div className="flex h-16 items-end">{owner !== -1 ? bird(owner) : null}</div>
              <button
                type="button"
                data-fg-drop={`ninho-${nest}`}
                aria-label={`Ninho ${nest + 1}${owner !== -1 ? ', ocupado' : ', vazio'}`}
                disabled={disabled}
                onClick={() =>
                  picked !== null ? placeIn(picked, nest) : onSay('Toque num passarinho primeiro.')
                }
                className={cn(
                  'h-12 w-24 rounded-b-[3rem] rounded-t-lg border-b-8 border-amber-800 bg-amber-600',
                  picked !== null && owner === -1 && 'ring-4 ring-sky-300',
                )}
              />
            </div>
          )
        })}
      </div>
      <div
        data-fg-drop="chao"
        className="flex min-h-20 w-full flex-wrap items-center justify-center gap-3 rounded-3xl bg-lime-100 p-3"
        role="group"
        aria-label="Chão"
      >
        {ground.map(bird)}
      </div>
      {mode !== 'play' ? null : placed >= Math.min(config.birds, config.nests) ? (
        <AnswerCards
          options={config.options ?? []}
          value={play.answer}
          disabled={disabled}
          marks={marks}
          label="Escolha uma carta"
          onPick={(answer) => onPlay({ ...play, answer })}
        />
      ) : (
        <p className="sr-only" id={`${id}-ninhos`}>
          Leve os passarinhos para os ninhos.
        </p>
      )}
    </div>
  )
}

// ── 02 · Barquinho ───────────────────────────────────────────────────────────────────────

function Frog({ className }: Readonly<{ className?: string }>) {
  return (
    <svg viewBox="0 0 40 32" className={cn('h-10 w-12', className)} aria-hidden="true">
      <ellipse cx="20" cy="20" rx="16" ry="11" fill="#22c55e" />
      <circle cx="12" cy="9" r="6" fill="#22c55e" />
      <circle cx="28" cy="9" r="6" fill="#22c55e" />
      <circle cx="12" cy="9" r="2.6" fill="#111827" />
      <circle cx="28" cy="9" r="2.6" fill="#111827" />
      <path
        d="M13 22 q7 5 14 0"
        stroke="#14532d"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  )
}

function BarquinhoClassic({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: FaiscaGameProps<'barquinho'>) {
  const [shown, setShown] = useState(false)
  const counting = useFaiscaCountAloud(onSay)
  const moves = config.moves ?? []
  const entering = moves
    .filter((move) => move.dir === 'in')
    .reduce((sum, move) => sum + move.count, 0)
  const leaving = moves
    .filter((move) => move.dir === 'out')
    .reduce((sum, move) => sum + move.count, 0)
  const inBoat = shown ? config.start + entering - leaving : config.start
  /** Como no canvas: tocar a carta já mostra os sapos pulando, conta junto e então responde. */
  const predict = (answer: number) => {
    const next = { ...play, answer }
    onPlay(next)
    setShown(true)
    onSay('Vamos ver o que acontece!')
    counting.start(config.start + entering - leaving, () => (onDecide ?? onPlay)(next))
  }
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex w-full flex-wrap items-end justify-center gap-6">
        {entering > 0 ? (
          <div
            className="flex flex-col items-center gap-1"
            role="img"
            aria-label={`${entering} sapos vão entrar`}
          >
            <ArrowDown className="size-7 -rotate-90 text-emerald-600" aria-hidden="true" />
            <div className="flex gap-1">
              {Array.from({ length: shown ? 0 : entering }, (_, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: sapos iguais
                <Frog key={index} className="fg-pop" />
              ))}
            </div>
          </div>
        ) : null}
        <div className="relative flex min-h-28 min-w-56 flex-col items-center justify-end">
          <div
            className="flex flex-wrap justify-center gap-1 px-4 pb-1"
            role="group"
            aria-label={shown ? `${inBoat} sapos no barco` : 'Sapos no barco'}
          >
            {Array.from({ length: inBoat }, (_, index) => {
              const goingOut = !shown && index >= config.start - leaving
              return (
                // biome-ignore lint/suspicious/noArrayIndexKey: sapos iguais
                <span key={index} className="relative">
                  <Frog className={shown ? 'fg-hop' : undefined} />
                  {shown && index < counting.count ? (
                    <span
                      className="fg-pop absolute -top-4 left-3 flex size-7 items-center justify-center rounded-full bg-sky-600 font-black text-white"
                      aria-hidden="true"
                    >
                      {index + 1}
                    </span>
                  ) : null}
                  {goingOut ? (
                    <ArrowUp
                      className="absolute -top-5 left-3 size-6 text-rose-500"
                      aria-label="vai sair"
                    />
                  ) : null}
                </span>
              )
            })}
          </div>
          <div className="h-12 w-64 rounded-b-[4rem] border-b-8 border-orange-800 bg-orange-500" />
          <div className="h-3 w-80 rounded-full bg-sky-300" />
        </div>
      </div>
      {mode === 'play' ? (
        <AnswerCards
          options={config.options ?? []}
          value={play.answer}
          disabled={disabled || counting.running}
          marks={marks}
          label="Quantos vão ficar no barco?"
          onPick={predict}
        />
      ) : null}
      {mode === 'toy' ? (
        <GameButton
          label={shown ? 'Ver de novo' : 'Ver os sapos pularem'}
          tone="green"
          disabled={disabled || counting.running}
          onClick={() => {
            setShown(!shown)
            if (!shown) onSay('Vamos ver o que acontece!')
          }}
        >
          <Play className="size-6" aria-hidden="true" /> {shown ? 'De novo' : 'Ver'}
        </GameButton>
      ) : null}
    </div>
  )
}

// ── 03 · Balança ─────────────────────────────────────────────────────────────────────────

function AppleButton({ label, ...rest }: Readonly<{ label: string } & Record<string, unknown>>) {
  return (
    <button type="button" aria-label={label} {...rest} className="fg-pop size-11 touch-none">
      <svg viewBox="0 0 24 24" className="size-11" aria-hidden="true">
        <circle cx="12" cy="14" r="8" fill="#ef4444" />
        <path d="M12 6 q1 -4 4 -4" stroke="#15803d" strokeWidth="2" fill="none" />
      </svg>
    </button>
  )
}

function BalancaClassic({ config, play, disabled, onPlay }: FaiscaGameProps<'balanca'>) {
  const move = (from: 'left' | 'right') => {
    if (play[from] === 0) return
    onPlay(
      from === 'left'
        ? { ...play, left: play.left - 1, right: play.right + 1, moves: play.moves + 1 }
        : { ...play, left: play.left + 1, right: play.right - 1, moves: play.moves + 1 },
    )
  }
  const drag = useFaiscaDrag(
    (item, target) => {
      const from = item.startsWith('left') ? 'left' : 'right'
      if (target !== from) move(from)
    },
    { pode: (item, alvo) => !item.startsWith(alvo) },
  )
  const tilt = Math.max(-18, Math.min(18, (play.right - play.left) * 3.5))
  const pan = (side: 'left' | 'right') => (
    <div
      data-fg-drop={side}
      className="flex min-h-28 w-40 flex-wrap content-end items-end justify-center gap-0.5 rounded-b-[3rem] border-b-8 border-slate-500 bg-slate-200 p-2"
      role="group"
      aria-label={`${side === 'left' ? 'Prato da esquerda' : 'Prato da direita'}: ${play[side]} maçãs`}
    >
      {Array.from({ length: play[side] }, (_, index) => (
        <AppleButton
          // biome-ignore lint/suspicious/noArrayIndexKey: maçãs iguais
          key={index}
          label={`Passar uma maçã para o ${side === 'left' ? 'prato da direita' : 'prato da esquerda'}`}
          disabled={disabled}
          {...drag.bind(`${side}-${index}`, disabled)}
          onClick={drag.tap(() => move(side))}
        />
      ))}
    </div>
  )
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="fg-beam flex items-end gap-6" style={{ transform: `rotate(${tilt}deg)` }}>
        {pan('left')}
        {pan('right')}
      </div>
      <div className="h-20 w-4 rounded-full bg-slate-500" aria-hidden="true" />
      <p className="flex items-center gap-2 text-lg font-bold" aria-live="polite">
        <Hand className="size-7 text-amber-500" aria-hidden="true" />
        <span role="img" aria-label={`${play.moves} passadas`}>
          {play.moves}
        </span>
        {config.maxMoves !== undefined ? (
          <span
            className="text-muted-foreground"
            role="img"
            aria-label={`no máximo ${config.maxMoves}`}
          >
            / {config.maxMoves}
          </span>
        ) : null}
      </p>
    </div>
  )
}

// ── 04 · Colar ───────────────────────────────────────────────────────────────────────────

export const BEAD_HEX: Record<(typeof FAISCA_BEAD_COLORS)[number], string> = {
  amarelo: '#facc15',
  azul: '#3b82f6',
  verde: '#22c55e',
  rosa: '#ec4899',
  roxo: '#8b5cf6',
  vermelho: '#ef4444',
  laranja: '#f97316',
}

/** A conta do colar é uma figura (sol, lua, estrela), como no canvas: dá para dizer em voz alta. */
function BeadFace({ color }: Readonly<{ color: (typeof FAISCA_BEAD_COLORS)[number] }>) {
  const picture = FAISCA_TRAIN_PICTURES[color as TrainColor]
  if (!picture) return null
  const Icon = picture === 'sol' ? Sun : picture === 'lua' ? Moon : Star
  return <Icon className="size-7 fill-white text-white" strokeWidth={2} aria-hidden="true" />
}

const beadName = (color: string) => TRAIN_NAMES[color as TrainColor] ?? color

function ColarClassic({ config, play, disabled, marks, onPlay, onSay }: FaiscaGameProps<'colar'>) {
  const blanks = faiscaBeadBlanks(config)
  const full = play.filled.every((value) => value !== null)
  const put = (color: (typeof FAISCA_BEAD_COLORS)[number]) => {
    const slot = play.filled.indexOf(null)
    if (slot === -1) {
      onSay('Está cheio! Toque numa conta para tirar.')
      return
    }
    onPlay({ ...play, filled: play.filled.map((value, index) => (index === slot ? color : value)) })
    onSay(beadName(color))
  }
  return (
    <div className="flex flex-col items-center gap-6">
      <ol className="flex flex-wrap items-center justify-center gap-1" aria-label="Colar">
        {config.beads.map((bead, position) => {
          const blank = blanks.indexOf(position)
          const color = blank === -1 ? bead : play.filled[blank]
          const leaf = config.leaf?.includes(position)
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade da conta
            <li key={position} className="flex items-center gap-1">
              <span className="relative flex flex-col items-center">
                {leaf ? (
                  <Leaf className="absolute -top-7 size-7 text-green-600" aria-label="folha" />
                ) : null}
                {blank === -1 ? (
                  <span
                    className="flex size-12 items-center justify-center rounded-full border-4 border-white shadow"
                    style={{ background: color ? BEAD_HEX[color] : undefined }}
                    role="img"
                    aria-label={`Conta ${position + 1}: ${color ? beadName(color) : 'vazia'}`}
                  >
                    {color ? <BeadFace color={color} /> : null}
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={disabled || !color}
                    aria-label={`Conta ${position + 1}: ${color ? beadName(color) : 'vazia'}${leaf ? ', embaixo da folha' : ''}`}
                    onClick={() =>
                      onPlay({
                        ...play,
                        filled: play.filled.map((v, i) => (i === blank ? null : v)),
                        cutAfter: null,
                      })
                    }
                    className={cn(
                      'flex size-12 items-center justify-center rounded-full border-4',
                      color ? 'border-white shadow' : 'border-dashed border-slate-400 bg-white',
                      marks.has(`conta-${position}`) && 'fg-wrong border-rose-500',
                    )}
                    style={{ background: color ? BEAD_HEX[color] : undefined }}
                  >
                    {color ? <BeadFace color={color} /> : null}
                  </button>
                )}
              </span>
              {config.cut && full && position < config.beads.length - 1 ? (
                <button
                  type="button"
                  disabled={disabled}
                  aria-label={`Cortar depois da conta ${position + 1}`}
                  aria-pressed={play.cutAfter === position + 1}
                  onClick={() => onPlay({ ...play, cutAfter: position + 1 })}
                  className={cn(
                    'flex h-12 w-6 items-center justify-center rounded-full',
                    play.cutAfter === position + 1
                      ? 'bg-amber-300'
                      : 'bg-transparent hover:bg-amber-100',
                    marks.has(`corte-${position + 1}`) && 'fg-wrong bg-rose-200',
                  )}
                >
                  <Scissors className="size-4 text-slate-600" aria-hidden="true" />
                </button>
              ) : (
                <span className="h-1 w-3 rounded bg-slate-300" aria-hidden="true" />
              )}
            </li>
          )
        })}
      </ol>
      <div
        className="flex flex-wrap justify-center gap-3"
        role="group"
        aria-label="Contas para pôr no colar"
      >
        {config.colors.map((color) => (
          <button
            key={color}
            type="button"
            disabled={disabled}
            aria-label={`Pôr conta ${color}${FAISCA_TRAIN_PICTURES[color as TrainColor] ? ` (${beadName(color)})` : ''}`}
            onClick={() => put(color)}
            className="fg-pop flex size-16 items-center justify-center rounded-full border-4 border-white shadow-[0_5px_0_rgb(0_0_0/0.15)]"
            style={{ background: BEAD_HEX[color] }}
          >
            <BeadFace color={color} />
          </button>
        ))}
      </div>
    </div>
  )
}

// ── Intermediário: os mesmos quatro jogos com as condições combinadas ────────────────────
// Sem os campos novos, cada jogo segue exatamente o desenho do Básico.

export function NinhosGame(props: FaiscaGameProps<'ninhos'>) {
  return props.config.perNest || props.config.theme ? (
    <FilhotesGame {...props} />
  ) : (
    <NinhosClassic {...props} />
  )
}

export function BarquinhoGame(props: FaiscaGameProps<'barquinho'>) {
  const { config } = props
  return config.stops || config.theme || config.ask === 'inicio' ? (
    <ViagemGame {...props} />
  ) : (
    <BarquinhoClassic {...props} />
  )
}

export function BalancaGame(props: FaiscaGameProps<'balanca'>) {
  return props.config.melons ? <MelanciaGame {...props} /> : <BalancaClassic {...props} />
}

export function ColarGame(props: FaiscaGameProps<'colar'>) {
  return props.config.train ? <TremGame {...props} /> : <ColarClassic {...props} />
}

// ── 01 · Filhotes: cada um come duas (ou três) minhocas ──────────────────────────────────

export function WormIcon({ className }: Readonly<{ className?: string }>) {
  return (
    <svg viewBox="0 0 40 24" className={cn('h-8 w-12', className)} aria-hidden="true">
      <path
        d="M4 16 q6 -10 12 0 t12 0 t8 -6"
        stroke="#f472b6"
        strokeWidth="6"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="35" cy="9" r="1.6" fill="#831843" />
    </svg>
  )
}

export function ChickIcon({ full }: Readonly<{ full: boolean }>) {
  return (
    <svg viewBox="0 0 64 56" className="h-14 w-16" aria-hidden="true">
      <ellipse cx="32" cy="50" rx="28" ry="6" fill="#92400e" />
      <ellipse cx="32" cy="34" rx="18" ry="16" fill="#fde047" />
      <circle cx="26" cy="27" r="2.6" fill="#1f2937" />
      <circle cx="38" cy="27" r="2.6" fill="#1f2937" />
      {full ? (
        <path d="M27 35 q5 5 10 0" stroke="#ea580c" strokeWidth="3" fill="none" />
      ) : (
        <path d="M26 33 l6 -3 l6 3 l-6 6 z" fill="#f97316" />
      )}
    </svg>
  )
}

function FilhotesGame({
  id,
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
}: FaiscaGameProps<'ninhos'>) {
  const [picked, setPicked] = useState<number | null>(null)
  const per = config.perNest ?? 1
  const eaten = (nest: number) => play.nestOf.filter((value) => value === nest).length
  const toGround = (worm: number) =>
    onPlay({ ...play, nestOf: play.nestOf.map((v, i) => (i === worm ? null : v)) })
  const placeIn = (worm: number, nest: number) => {
    if (play.nestOf[worm] === nest) return setPicked(null)
    if (eaten(nest) >= per) {
      onSay(`Esse filhote já comeu ${per === 2 ? 'duas' : 'três'}! Dê para outro.`)
      return
    }
    onPlay({ ...play, nestOf: play.nestOf.map((value, index) => (index === worm ? nest : value)) })
    setPicked(null)
  }
  const drag = useFaiscaDrag(
    (item, target) => {
      if (target.startsWith('ninho-')) placeIn(Number(item), Number(target.slice(6)))
      if (target === 'chao') toGround(Number(item))
    },
    { pode: (item, alvo) => alvo.startsWith('ninho-') || play.nestOf[Number(item)] !== null },
  )
  const worm = (index: number) => (
    <button
      key={index}
      type="button"
      aria-label={`Minhoca ${index + 1}${picked === index ? ', escolhida' : ''}`}
      aria-pressed={picked === index}
      disabled={disabled}
      {...drag.bind(String(index), disabled)}
      onClick={drag.tap(() => {
        if (play.nestOf[index] !== null && picked === null) {
          toGround(index)
          return
        }
        setPicked(picked === index ? null : index)
      })}
      className={cn(
        'fg-pop flex size-14 touch-none items-center justify-center rounded-2xl bg-rose-50',
        picked === index && 'ring-4 ring-sky-400',
      )}
    >
      <WormIcon />
    </button>
  )
  const ground = play.nestOf.flatMap((nest, index) => (nest === null ? [index] : []))
  const placed = play.nestOf.length - ground.length
  const room = config.nests * per
  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex flex-wrap justify-center gap-4">
        {Array.from({ length: config.nests }, (_, nest) => {
          const mine = play.nestOf.flatMap((value, index) => (value === nest ? [index] : []))
          const full = mine.length >= per
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: o número é a identidade do filhote
            <div key={nest} className="flex flex-col items-center gap-1">
              <div className="flex min-h-14 items-end gap-1">
                {Array.from({ length: per }, (_, slot) => {
                  const owner = mine[slot]
                  return owner !== undefined ? (
                    worm(owner)
                  ) : (
                    <span
                      // biome-ignore lint/suspicious/noArrayIndexKey: lugares iguais
                      key={slot}
                      className="block size-14 rounded-2xl border-4 border-dashed border-amber-300 bg-white/60"
                      aria-hidden="true"
                    />
                  )
                })}
              </div>
              <button
                type="button"
                data-fg-drop={`ninho-${nest}`}
                aria-label={`Filhote ${nest + 1}, ${full ? 'já comeu' : `${mine.length} de ${per} minhocas`}`}
                disabled={disabled}
                onClick={() =>
                  picked !== null ? placeIn(picked, nest) : onSay('Toque numa minhoca primeiro.')
                }
                className={cn(
                  'flex min-h-16 w-28 items-center justify-center rounded-3xl bg-amber-50',
                  picked !== null && !full && 'ring-4 ring-sky-300',
                  marks.has(`ninho-${nest}`) && 'fg-wrong ring-4 ring-rose-400',
                )}
              >
                <ChickIcon full={full} />
              </button>
            </div>
          )
        })}
      </div>
      <div
        data-fg-drop="chao"
        className="flex min-h-20 w-full flex-wrap items-center justify-center gap-3 rounded-3xl bg-lime-100 p-3"
        role="group"
        aria-label={`Pote: ${ground.length} minhocas`}
      >
        {ground.map(worm)}
      </div>
      {mode !== 'play' || config.question === 'alimentar' ? null : placed >=
        Math.min(config.birds, room) ? (
        <AnswerCards
          options={config.options ?? []}
          value={play.answer}
          disabled={disabled}
          marks={marks}
          label={config.question === 'faltam' ? 'Quantas faltam?' : 'Quantas minhocas?'}
          onPick={(answer) => onPlay({ ...play, answer })}
        />
      ) : (
        <p className="sr-only" id={`${id}-filhotes`}>
          Dê as minhocas para os filhotes.
        </p>
      )}
    </div>
  )
}

// ── 02 · Ônibus: paradas em que gente entra e sai; e voltar o filme ──────────────────────

const PASSENGER_COLORS = ['#ec4899', '#0ea5e9', '#f97316', '#8b5cf6', '#22c55e', '#eab308']

function Passenger({ index, className }: Readonly<{ index: number; className?: string }>) {
  const color = PASSENGER_COLORS[index % PASSENGER_COLORS.length]
  return (
    <svg viewBox="0 0 24 28" className={cn('h-8 w-7', className)} aria-hidden="true">
      <circle cx="12" cy="8" r="6" fill="#fcd34d" />
      <circle cx="10" cy="7.5" r="1" fill="#1f2937" />
      <circle cx="14" cy="7.5" r="1" fill="#1f2937" />
      <path d="M3 28 q0 -13 9 -13 t9 13 z" fill={color} />
    </svg>
  )
}

function ViagemGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: FaiscaGameProps<'barquinho'>) {
  const counting = useFaiscaCountAloud(onSay)
  const [touring, setTouring] = useState(false)
  const tour = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (tour.current) clearTimeout(tour.current)
    },
    [],
  )
  const stops =
    config.stops ??
    (config.moves ?? []).map((move) =>
      move.dir === 'in' ? { in: move.count, out: 0 } : { in: 0, out: move.count },
    )
  const back = config.ask === 'inicio'
  const last = stops.length
  const total = stops.reduce((sum, stop) => sum + stop.in - stop.out, 0)
  // Com `inicio`, `start` é quantos há no fim: a viagem começa no fim e o filme volta.
  const base = back ? config.start - total : config.start
  const countAt = (step: number) =>
    stops.slice(0, step).reduce((sum, stop) => sum + stop.in - stop.out, base)
  const first = back ? last : 0
  const [step, setStep] = useState(first)
  const bus = config.theme === 'onibus'
  const people = countAt(step)
  const seats = Math.max(4, ...Array.from({ length: last + 1 }, (_, k) => countAt(k)))
  const who = bus ? 'pessoas' : 'sapos'
  const question = bus ? 'Quantas pessoas no fim?' : 'Quantos sapos no fim?'
  const figure = (index: number) =>
    bus ? <Passenger index={index} /> : <Frog className="h-8 w-10" />
  const sayStop = (k: number) => {
    const stop = stops[k - 1]
    if (!stop) return
    const parts = [stop.in ? `entram ${stop.in}` : '', stop.out ? `saem ${stop.out}` : '']
    onSay(`Parada ${k}: ${parts.filter(Boolean).join(' e ') || 'ninguém entra'}.`)
  }
  /**
   * Como no canvas: a viagem anda sozinha, parada por parada, o Zappy conta junto quem ficou e só
   * então responde a carta escolhida.
   */
  const travel = () => {
    if (mode === 'play' && play.answer === null) {
      onSay(`Primeiro escolha uma carta. ${question}`)
      return
    }
    const chosen = play
    if (tour.current) clearTimeout(tour.current)
    counting.stop()
    setTouring(true)
    setStep(0)
    const go = (k: number) => {
      if (k > last) {
        counting.start(countAt(last), () => {
          setTouring(false)
          if (mode === 'play') (onDecide ?? onPlay)(chosen)
        })
        return
      }
      setStep(k)
      sayStop(k)
      tour.current = setTimeout(() => go(k + 1), FAISCA_PACE.stop)
    }
    tour.current = setTimeout(() => go(1), FAISCA_PACE.stop / 2)
  }
  const advance = () => {
    if (!back) {
      travel()
      return
    }
    if (step === 0) {
      setStep(last)
      onSay('O filme está no fim da viagem.')
      return
    }
    const stop = stops[step - 1]
    setStep(step - 1)
    if (stop)
      onSay(
        `Voltando o filme: ${stop.in ? `saem as ${stop.in} que entraram` : ''}${stop.in && stop.out ? ' e ' : ''}${stop.out ? `voltam as ${stop.out} que saíram` : ''}.`,
      )
  }
  const label = back
    ? step === 0
      ? 'Ver de novo'
      : 'Voltar o filme'
    : step === 0 && !touring
      ? 'Ver a viagem'
      : 'Ver de novo'
  return (
    <div className="flex flex-col items-center gap-5">
      <div className="flex flex-col items-center">
        <div
          className={cn(
            'relative flex flex-col gap-2 p-3',
            bus
              ? 'rounded-t-[2rem] rounded-b-xl border-b-8 border-amber-600 bg-amber-400'
              : 'min-w-56 rounded-b-[4rem] border-b-8 border-orange-800 bg-orange-500',
          )}
          role="group"
          aria-label={`${people} ${who} ${bus ? 'no ônibus' : 'no barco'}`}
        >
          <div
            className="grid gap-2"
            style={{ gridTemplateColumns: `repeat(${Math.ceil(seats / 2)}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: seats }, (_, seat) => (
              <span
                // biome-ignore lint/suspicious/noArrayIndexKey: janelas iguais
                key={seat}
                className={cn(
                  'flex size-12 items-end justify-center overflow-hidden rounded-xl',
                  bus ? 'bg-sky-100' : 'bg-orange-300/60',
                )}
              >
                {seat < people ? (
                  <span className="fg-pop relative">
                    {figure(seat)}
                    {!back && step === last && seat < counting.count ? (
                      <span
                        className="absolute -top-1 -right-2 flex size-6 items-center justify-center rounded-full bg-sky-600 text-sm font-black text-white"
                        aria-hidden="true"
                      >
                        {seat + 1}
                      </span>
                    ) : null}
                  </span>
                ) : null}
              </span>
            ))}
          </div>
        </div>
        {bus ? (
          <div className="flex w-full justify-between px-6" aria-hidden="true">
            <span className="-mt-3 size-10 rounded-full border-8 border-slate-700 bg-slate-300" />
            <span className="-mt-3 size-10 rounded-full border-8 border-slate-700 bg-slate-300" />
          </div>
        ) : (
          <div className="h-3 w-80 rounded-full bg-sky-300" aria-hidden="true" />
        )}
      </div>
      <ol className="flex flex-wrap items-stretch justify-center gap-3" aria-label="A viagem">
        {[null, ...stops].map((stop, k) => (
          <li
            // biome-ignore lint/suspicious/noArrayIndexKey: a ordem é a identidade da parada
            key={k}
            className={cn(
              'flex min-w-24 flex-col items-center gap-1 rounded-2xl border-4 bg-white p-2',
              k === step ? 'border-amber-400 ring-4 ring-amber-200' : 'border-slate-200',
            )}
            aria-current={k === step ? 'step' : undefined}
            aria-label={
              stop
                ? `Parada ${k}: entram ${stop.in}, saem ${stop.out}`
                : back
                  ? 'Antes da viagem'
                  : 'Começo da viagem'
            }
          >
            {stop ? (
              <>
                <span className="flex size-8 items-center justify-center rounded-full bg-sky-600 text-lg font-black text-white">
                  {k}
                </span>
                <span className="flex items-center gap-0.5 text-emerald-600">
                  <ArrowDown className="size-5" aria-hidden="true" />
                  {Array.from({ length: stop.in }, (_, i) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: bonequinhos iguais
                    <Passenger key={i} index={i} className="h-6 w-5" />
                  ))}
                  {stop.in === 0 ? <span className="text-xl font-black">0</span> : null}
                </span>
                <span className="flex items-center gap-0.5 text-rose-500">
                  <ArrowUp className="size-5" aria-hidden="true" />
                  {Array.from({ length: stop.out }, (_, i) => (
                    // biome-ignore lint/suspicious/noArrayIndexKey: bonequinhos iguais
                    <Passenger key={i} index={i + 3} className="h-6 w-5 opacity-70" />
                  ))}
                  {stop.out === 0 ? <span className="text-xl font-black">0</span> : null}
                </span>
              </>
            ) : (
              <Bus className="size-10 text-amber-500" aria-hidden="true" />
            )}
          </li>
        ))}
      </ol>
      {mode === 'play' ? (
        <AnswerCards
          options={config.options ?? []}
          value={play.answer}
          disabled={disabled || (back ? step !== first : touring)}
          marks={marks}
          label={back ? (bus ? 'Quantas havia antes?' : 'Quantos havia antes?') : question}
          onPick={(answer) => {
            onPlay({ ...play, answer })
            if (!back) onSay('Agora aperte Ver a viagem!')
          }}
        />
      ) : null}
      {mode === 'still' ? null : (
        <GameButton
          label={label}
          className="fg-viagem"
          tone={back ? 'violet' : 'green'}
          disabled={disabled || touring}
          onClick={advance}
        >
          {back && step > 0 ? (
            <Rewind className="size-6" aria-hidden="true" />
          ) : (
            <Play className="size-6" aria-hidden="true" />
          )}
          {label}
        </GameButton>
      )}
    </div>
  )
}

// ── 03 · Melancia: trocar uma coisa por outra ────────────────────────────────────────────

function MelonIcon({ className }: Readonly<{ className?: string }>) {
  return (
    <svg viewBox="0 0 48 36" className={cn('h-12 w-16', className)} aria-hidden="true">
      <ellipse cx="24" cy="18" rx="22" ry="16" fill="#16a34a" />
      <path
        d="M10 6 q-4 12 0 24 M20 3 q-3 15 0 30 M30 3 q3 15 0 30 M38 6 q4 12 0 24"
        stroke="#166534"
        strokeWidth="2.4"
        fill="none"
      />
    </svg>
  )
}

function AppleIcon({ className }: Readonly<{ className?: string }>) {
  return (
    <svg viewBox="0 0 24 24" className={cn('size-11', className)} aria-hidden="true">
      <circle cx="12" cy="14" r="8" fill="#ef4444" />
      <path d="M12 6 q1 -4 4 -4" stroke="#15803d" strokeWidth="2" fill="none" />
    </svg>
  )
}

function MelanciaGame({ config, play, disabled, onPlay, onSay }: FaiscaGameProps<'balanca'>) {
  const melons = config.melons ?? { count: 1, weight: 3 }
  const heavy = melons.count * melons.weight + config.left
  const stock = config.right + (config.basket ?? 0)
  const inBasket = stock - play.right
  const put = () => {
    if (inBasket <= 0) {
      onSay('A cesta está vazia.')
      return
    }
    onPlay({ ...play, right: play.right + 1, moves: play.moves + 1 })
    // Como no canvas: o Zappy conta as maçãs do prato a cada uma.
    onSay(play.right + 1 === 1 ? 'Uma maçã.' : `${play.right + 1} maçãs.`)
  }
  const takeBack = () => {
    if (play.right <= 0) return
    onPlay({ ...play, right: play.right - 1, moves: play.moves + 1 })
    onSay(play.right - 1 === 1 ? 'Uma maçã.' : `${play.right - 1} maçãs.`)
  }
  const drag = useFaiscaDrag(
    (item, target) => {
      if (item.startsWith('cesta') && target === 'right') put()
      if (item.startsWith('prato') && target === 'cesta') takeBack()
    },
    { pode: (item, alvo) => alvo === (item.startsWith('cesta') ? 'right' : 'cesta') },
  )
  const tilt = Math.max(-18, Math.min(18, (play.right - heavy) * 3.5))
  const melonRow = (count: number, size?: string) =>
    Array.from({ length: count }, (_, index) => (
      // biome-ignore lint/suspicious/noArrayIndexKey: melancias iguais
      <MelonIcon key={index} className={size} />
    ))
  return (
    <div className="flex flex-col items-center gap-4">
      <div
        className="flex items-center gap-3 rounded-3xl border-4 border-dashed border-amber-300 bg-amber-50 px-4 py-2"
        role="img"
        aria-label={`Dica: uma melancia pesa como ${melons.weight} maçãs`}
      >
        <Lock className="size-6 text-amber-600" aria-hidden="true" />
        <span className="flex items-end rounded-b-2xl border-b-4 border-slate-400 px-2">
          {melonRow(1, 'h-9 w-12')}
        </span>
        <span className="text-2xl font-black text-slate-500" aria-hidden="true">
          =
        </span>
        <span className="flex items-end gap-0.5 rounded-b-2xl border-b-4 border-slate-400 px-2">
          {Array.from({ length: melons.weight }, (_, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: maçãs iguais
            <AppleIcon key={index} className="size-8" />
          ))}
        </span>
      </div>
      <div
        className="fg-beam flex items-end gap-3 sm:gap-6"
        style={{ transform: `rotate(${tilt}deg)` }}
      >
        <div
          className="flex min-h-28 w-32 flex-wrap sm:w-44 content-end items-end justify-center gap-0.5 rounded-b-[3rem] border-b-8 border-slate-500 bg-slate-200 p-2"
          role="img"
          aria-label={`Prato da esquerda: ${melons.count} ${melons.count === 1 ? 'melancia' : 'melancias'}${config.left ? ` e ${config.left} maçãs` : ''}`}
        >
          {melonRow(melons.count)}
          {Array.from({ length: config.left }, (_, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: maçãs iguais
            <AppleIcon key={index} />
          ))}
        </div>
        <div
          data-fg-drop="right"
          className="flex min-h-28 w-32 flex-wrap sm:w-44 content-end items-end justify-center gap-0.5 rounded-b-[3rem] border-b-8 border-slate-500 bg-slate-200 p-2"
          role="group"
          aria-label={`Prato da direita: ${play.right} maçãs`}
        >
          {Array.from({ length: play.right }, (_, index) => (
            <button
              // biome-ignore lint/suspicious/noArrayIndexKey: maçãs iguais
              key={index}
              type="button"
              aria-label="Devolver uma maçã para a cesta"
              disabled={disabled}
              {...drag.bind(`prato-${index}`, disabled)}
              onClick={drag.tap(takeBack)}
              className="fg-pop size-11 touch-none"
            >
              <AppleIcon />
            </button>
          ))}
        </div>
      </div>
      <div className="h-16 w-4 rounded-full bg-slate-500" aria-hidden="true" />
      <div
        data-fg-drop="cesta"
        className="flex min-h-20 min-w-48 flex-wrap items-center justify-center gap-1 rounded-b-[3rem] rounded-t-xl border-4 border-amber-700 bg-amber-200 p-3"
        role="group"
        aria-label={`Cesta: ${inBasket} maçãs`}
      >
        {Array.from({ length: inBasket }, (_, index) => (
          <button
            // biome-ignore lint/suspicious/noArrayIndexKey: maçãs iguais
            key={index}
            type="button"
            aria-label="Pôr uma maçã no prato"
            disabled={disabled}
            {...drag.bind(`cesta-${index}`, disabled)}
            onClick={drag.tap(put)}
            className="fg-pop flex size-14 touch-none items-center justify-center"
          >
            <AppleIcon className="size-12" />
          </button>
        ))}
      </div>
    </div>
  )
}

// ── 04 · Trem: o padrão continua dentro do túnel ─────────────────────────────────────────

type TrainColor = keyof typeof FAISCA_TRAIN_PICTURES

const TRAIN_NAMES: Record<TrainColor, string> = { amarelo: 'sol', azul: 'lua', rosa: 'estrela' }

function TrainPicture({
  color,
  className,
}: Readonly<{ color: (typeof FAISCA_BEAD_COLORS)[number]; className?: string }>) {
  const picture = FAISCA_TRAIN_PICTURES[color as TrainColor]
  const Icon = picture === 'sol' ? Sun : picture === 'lua' ? Moon : Star
  return (
    <Icon
      className={cn('size-10', className)}
      style={{ color: BEAD_HEX[color], fill: BEAD_HEX[color] }}
      strokeWidth={2}
      aria-hidden="true"
    />
  )
}

/** O menor pedaço que repete os vagões à vista (o túnel continua o mesmo padrão). */
function trainPeriod(beads: readonly ((typeof FAISCA_BEAD_COLORS)[number] | null)[]): number {
  for (let size = 1; size < beads.length; size++)
    if (beads.every((bead, index) => bead === beads[index % size])) return size
  return beads.length
}

function TremGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
}: FaiscaGameProps<'colar'>) {
  const train: NonNullable<typeof config.train> = config.train ?? {
    wagons: config.beads.length,
  }
  const [open, setOpen] = useState(false)
  const [lit, setLit] = useState<readonly number[]>([])
  /** A tesoura: depois de qual vagão a criança cortou (só para ela ver onde o trem recomeça). */
  const [cut, setCut] = useState<number | null>(null)
  /** O que a criança imagina em cada vagão do túnel (tocar troca: vazio, sol, lua, estrela). */
  const [guess, setGuess] = useState<Readonly<Record<number, TrainColor | null>>>({})
  const counting = useFaiscaCountAloud(onSay)
  const period = trainPeriod(config.beads)
  const pictureAt = (index: number) => config.beads[index % period] ?? null
  const visible = config.beads.length
  const canOpen = mode === 'toy' && !disabled
  const countOf = train.countOf
  const flagRound = mode === 'play' && train.flag !== undefined
  const cutRight = cut === period
  const together = flagRound && marks.has('dizer-juntos')
  const nameOf = (color: string | null) =>
    color ? (TRAIN_NAMES[color as TrainColor] ?? color) : ''
  // Errou a figura: o Zappy diz o trem junto, vagão por vagão, até antes da bandeira.
  // biome-ignore lint/correctness/useExhaustiveDependencies: diz uma vez a cada devolutiva
  useEffect(() => {
    if (together && train.flag)
      counting.start(
        train.flag - 1,
        () => onSay('E no vagão da bandeira?'),
        (step) => nameOf(pictureAt(step - 1)),
      )
    else counting.stop()
  }, [together])
  const said = (index: number) => together && index < counting.count
  const wagonShell = (index: number, inside: ReactNode, hidden: boolean) => (
    <span className="relative flex flex-col items-center">
      {train.flag === index + 1 ? (
        <Flag
          className="absolute -top-8 size-8 fill-rose-500 text-rose-700"
          aria-label="bandeira"
        />
      ) : null}
      <span
        className={cn(
          'flex h-16 w-16 flex-col items-center justify-center rounded-xl border-4',
          hidden ? 'border-slate-600 bg-slate-700' : 'border-sky-700 bg-sky-100',
          (lit.includes(index) || said(index)) &&
            'border-amber-400 bg-amber-100 ring-4 ring-amber-300',
          // Cortou certo: o pedaço que se repete, inteiro no começo e tracejado até a bandeira.
          cutRight &&
            train.flag !== undefined &&
            index < train.flag &&
            cn(
              'outline-4 outline-offset-2 outline-emerald-500',
              index < period ? 'outline' : 'outline-dashed',
            ),
        )}
      >
        {inside}
      </span>
      <span className="text-sm font-black text-slate-500" aria-hidden="true">
        {index + 1}
      </span>
    </span>
  )
  const toggle = (index: number) => {
    const color = pictureAt(index)
    if (!countOf || !color) return
    if (color !== countOf) {
      onSay(`Esse é ${nameOf(color)}. Conte só ${nameOf(countOf)}s.`)
      return
    }
    const next = lit.includes(index) ? lit.filter((value) => value !== index) : [...lit, index]
    setLit(next)
    onSay(`${next.length}`)
  }
  const snip = (after: number) => {
    setCut(after)
    onSay(
      after === period
        ? 'Isso! Aqui o trem recomeça. Continue até a bandeira.'
        : after < period
          ? 'Ainda não recomeçou. Olhe mais para a frente.'
          : 'Passou! O trem já tinha recomeçado antes.',
    )
  }
  const imagine = (index: number) => {
    const order: (TrainColor | null)[] = [null, ...(config.colors as TrainColor[])]
    const next = order[(order.indexOf(guess[index] ?? null) + 1) % order.length] ?? null
    setGuess({ ...guess, [index]: next })
    onSay(next ? nameOf(next) : 'Vazio.')
  }
  const wagon = (index: number) => {
    const color = pictureAt(index)
    const hidden = index >= visible && !open
    const name = nameOf(color)
    const flagWagon = train.flag === index + 1
    const flagChoice = !hidden || !flagWagon ? null : (play.flag ?? null)
    const imagined = hidden && !flagWagon ? (said(index) ? color : (guess[index] ?? null)) : null
    const inside = hidden ? (
      flagChoice ? (
        <TrainPicture color={flagChoice} className="opacity-60" />
      ) : imagined ? (
        <TrainPicture color={imagined} className={said(index) ? undefined : 'opacity-60'} />
      ) : null
    ) : color ? (
      <TrainPicture color={color} />
    ) : null
    if (open && countOf && canOpen)
      return (
        <span key={index} role="listitem">
          <button
            type="button"
            aria-label={`Vagão ${index + 1}: ${name}${lit.includes(index) ? ', contado' : ''}`}
            aria-pressed={lit.includes(index)}
            onClick={() => toggle(index)}
          >
            {wagonShell(index, inside, false)}
          </button>
        </span>
      )
    if (hidden && flagRound && !flagWagon)
      return (
        <span key={index} role="listitem">
          <button
            type="button"
            disabled={disabled || together}
            aria-label={`Vagão ${index + 1}: no túnel${imagined ? `, imaginado ${nameOf(imagined)}` : ''}. Tocar troca a figura`}
            onClick={() => imagine(index)}
          >
            {wagonShell(index, inside, true)}
          </button>
        </span>
      )
    return (
      <span
        key={index}
        role="listitem"
        aria-label={hidden ? `Vagão ${index + 1}: no túnel` : `Vagão ${index + 1}: ${name}`}
      >
        {wagonShell(index, inside, hidden)}
      </span>
    )
  }
  const scissors = (index: number) =>
    flagRound && index < visible - 1 ? (
      <span key={`tesoura-${index}`} role="listitem" className="self-center">
        <button
          type="button"
          disabled={disabled}
          aria-label={`Cortar aqui, depois do vagão ${index + 1}`}
          aria-pressed={cut === index + 1}
          onClick={() => snip(index + 1)}
          className={cn(
            '-mx-2 flex h-12 w-11 items-center justify-center rounded-full',
            cut === index + 1
              ? cutRight
                ? 'bg-emerald-300'
                : 'fg-wrong bg-rose-200'
              : 'bg-white/70 hover:bg-amber-100',
          )}
        >
          <Scissors className="size-5 text-slate-700" aria-hidden="true" />
        </button>
      </span>
    ) : null
  const tunnel = Array.from({ length: train.wagons - visible }, (_, i) => visible + i)
  const tunnelBox =
    'max-w-full rounded-t-[3rem] border-8 border-b-0 border-stone-500 bg-stone-800 px-3 pt-8 pb-1'
  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex flex-wrap items-end justify-center gap-2">
        <TrainFront className="size-16 text-sky-700" aria-hidden="true" />
        <div role="list" className="flex flex-wrap items-end gap-2" aria-label="Vagões à vista">
          {config.beads.flatMap((_, index) => [wagon(index), scissors(index)])}
        </div>
        {open ? (
          <div role="list" className="flex flex-wrap items-end gap-2" aria-label="Vagões do túnel">
            {tunnel.map(wagon)}
          </div>
        ) : flagRound ? (
          <div role="list" aria-label={`Túnel com ${tunnel.length} vagões`} className={tunnelBox}>
            <span className="flex flex-wrap items-end justify-center gap-2">
              {tunnel.map(wagon)}
            </span>
          </div>
        ) : (
          <button
            type="button"
            aria-label={canOpen ? 'Abrir o túnel' : `Túnel com ${tunnel.length} vagões`}
            disabled={!canOpen}
            onClick={() => {
              setOpen(true)
              onSay('O túnel abriu! O trem continua igual.')
            }}
            className={cn(tunnelBox, 'disabled:opacity-100')}
          >
            <span className="flex flex-wrap items-end justify-center gap-2" aria-hidden="true">
              {tunnel.map(wagon)}
            </span>
          </button>
        )}
      </div>
      {countOf && open ? (
        <p
          className="flex items-center gap-3 rounded-2xl bg-amber-50 px-4 py-2 text-2xl font-black text-amber-700"
          aria-live="polite"
        >
          <TrainPicture color={countOf} className="size-8" />
          <Dots count={lit.length} />
          <span>{lit.length}</span>
        </p>
      ) : null}
      {mode === 'play' && train.flag !== undefined ? (
        <fieldset className="flex flex-col items-center gap-2" disabled={disabled}>
          <legend className="sr-only">O que vai no vagão da bandeira?</legend>
          <div className="flex flex-wrap justify-center gap-3">
            {config.colors.map((color) => (
              <button
                key={color}
                type="button"
                aria-pressed={play.flag === color}
                aria-label={`Figura ${TRAIN_NAMES[color as TrainColor] ?? color}`}
                onClick={() => onPlay({ ...play, flag: color })}
                className={cn(
                  'fg-card flex size-24 items-center justify-center rounded-3xl border-4 bg-white shadow-[0_5px_0_#bae6fd]',
                  play.flag === color ? 'border-sky-500 bg-sky-50' : 'border-sky-100',
                  play.flag === color && marks.has(`figura-${color}`) && 'fg-wrong border-rose-400',
                )}
              >
                <TrainPicture color={color} className="size-16" />
              </button>
            ))}
          </div>
        </fieldset>
      ) : null}
    </div>
  )
}
