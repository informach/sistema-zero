'use client'

import { type FAISCA_BEAD_COLORS, faiscaBeadBlanks } from '@sistemazero/core/activity-games'
import { ArrowDown, ArrowUp, Bird, Hand, Leaf, Play, Scissors } from 'lucide-react'
import { useState } from 'react'
import { cn } from '../../../lib/cn'
import { AnswerCards, type FaiscaGameProps, GameButton, useFaiscaDrag } from './faisca-game-kit'

// ── 01 · Ninhos ──────────────────────────────────────────────────────────────────────────

export function NinhosGame({
  id,
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
}: FaiscaGameProps<'ninhos'>) {
  const [picked, setPicked] = useState<number | null>(null)
  const placeIn = (bird: number, nest: number) => {
    const owner = play.nestOf.indexOf(nest)
    if (owner !== -1 && owner !== bird) {
      onSay('Esse ninho já tem passarinho. Escolha outro.')
      return
    }
    onPlay({ ...play, nestOf: play.nestOf.map((value, index) => (index === bird ? nest : value)) })
    setPicked(null)
  }
  const drag = useFaiscaDrag((item, target) => {
    if (target.startsWith('ninho-')) placeIn(Number(item), Number(target.slice(6)))
    if (target === 'chao')
      onPlay({ ...play, nestOf: play.nestOf.map((v, i) => (i === Number(item) ? null : v)) })
  })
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
        'fg-pop flex size-16 touch-none items-center justify-center rounded-full bg-amber-100',
        picked === index && 'ring-4 ring-sky-400',
      )}
    >
      <Bird className="size-10 text-amber-500" strokeWidth={2.4} aria-hidden="true" />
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
      {placed >= Math.min(config.birds, config.nests) ? (
        <AnswerCards
          options={config.options}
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

export function BarquinhoGame({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
}: FaiscaGameProps<'barquinho'>) {
  const [shown, setShown] = useState(false)
  const entering = config.moves
    .filter((move) => move.dir === 'in')
    .reduce((sum, move) => sum + move.count, 0)
  const leaving = config.moves
    .filter((move) => move.dir === 'out')
    .reduce((sum, move) => sum + move.count, 0)
  const inBoat = shown ? config.start + entering - leaving : config.start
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
      <AnswerCards
        options={config.options}
        value={play.answer}
        disabled={disabled || shown}
        marks={marks}
        label="Quantos vão ficar no barco?"
        onPick={(answer) => onPlay({ ...play, answer })}
      />
      <GameButton
        label={shown ? 'Ver de novo' : 'Ver os sapos pularem'}
        tone="green"
        disabled={disabled || play.answer === null}
        onClick={() => {
          setShown(!shown)
          if (!shown) onSay('Vamos ver o que acontece!')
        }}
      >
        <Play className="size-6" aria-hidden="true" /> {shown ? 'De novo' : 'Ver'}
      </GameButton>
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

export function BalancaGame({ config, play, disabled, onPlay }: FaiscaGameProps<'balanca'>) {
  const move = (from: 'left' | 'right') => {
    if (play[from] === 0) return
    onPlay(
      from === 'left'
        ? { ...play, left: play.left - 1, right: play.right + 1, moves: play.moves + 1 }
        : { ...play, left: play.left + 1, right: play.right - 1, moves: play.moves + 1 },
    )
  }
  const drag = useFaiscaDrag((item, target) => {
    const from = item.startsWith('left') ? 'left' : 'right'
    if (target !== from) move(from)
  })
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

export function ColarGame({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
}: FaiscaGameProps<'colar'>) {
  const blanks = faiscaBeadBlanks(config)
  const full = play.filled.every((value) => value !== null)
  const put = (color: (typeof FAISCA_BEAD_COLORS)[number]) => {
    const slot = play.filled.indexOf(null)
    if (slot === -1) {
      onSay('Está cheio! Toque numa conta para tirar.')
      return
    }
    onPlay({ ...play, filled: play.filled.map((value, index) => (index === slot ? color : value)) })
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
                    className="block size-12 rounded-full border-4 border-white shadow"
                    style={{ background: color ? BEAD_HEX[color] : undefined }}
                    role="img"
                    aria-label={`Conta ${position + 1}: ${color}`}
                  />
                ) : (
                  <button
                    type="button"
                    disabled={disabled || !color}
                    aria-label={`Conta ${position + 1}: ${color ?? 'vazia'}${leaf ? ', embaixo da folha' : ''}`}
                    onClick={() =>
                      onPlay({
                        ...play,
                        filled: play.filled.map((v, i) => (i === blank ? null : v)),
                        cutAfter: null,
                      })
                    }
                    className={cn(
                      'block size-12 rounded-full border-4',
                      color ? 'border-white shadow' : 'border-dashed border-slate-400 bg-white',
                      marks.has(`conta-${position}`) && 'fg-wrong border-rose-500',
                    )}
                    style={{ background: color ? BEAD_HEX[color] : undefined }}
                  />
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
            aria-label={`Pôr conta ${color}`}
            onClick={() => put(color)}
            className="fg-pop size-16 rounded-full border-4 border-white shadow-[0_5px_0_rgb(0_0_0/0.15)]"
            style={{ background: BEAD_HEX[color] }}
          />
        ))}
      </div>
    </div>
  )
}
