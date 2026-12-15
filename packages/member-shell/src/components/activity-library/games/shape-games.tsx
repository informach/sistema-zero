'use client'

import {
  type FAISCA_PATH_COMMANDS,
  type FaiscaCell,
  faiscaPlacedCells,
  faiscaRotateCells,
  faiscaTracePath,
} from '@sistemazero/core/activity-games'
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Crown,
  Delete,
  House,
  Mountain,
  Play,
  RotateCw,
  Undo2,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { cn } from '../../../lib/cn'
import { BEAD_HEX } from './counting-games'
import { AnswerCards, type FaiscaGameProps, GameButton, useFaiscaDrag } from './faisca-game-kit'

const CELL = 44

function bounds(cells: readonly FaiscaCell[]) {
  return {
    width: Math.max(...cells.map(([x]) => x)) + 1,
    height: Math.max(...cells.map(([, y]) => y)) + 1,
  }
}

/** Uma forma de quadradinhos, desenhada em SVG. */
function Shape({
  cells,
  color,
  size = CELL,
  className,
  dashed,
}: Readonly<{
  cells: readonly FaiscaCell[]
  color: string
  size?: number
  className?: string
  dashed?: boolean
}>) {
  const { width, height } = bounds(cells)
  return (
    <svg
      width={width * size}
      height={height * size}
      viewBox={`0 0 ${width * size} ${height * size}`}
      className={className}
      aria-hidden="true"
    >
      {cells.map(([x, y]) => (
        <rect
          key={`${x},${y}`}
          x={x * size + 2}
          y={y * size + 2}
          width={size - 4}
          height={size - 4}
          rx={8}
          fill={dashed ? 'transparent' : color}
          stroke={dashed ? color : 'rgb(0 0 0 / 0.18)'}
          strokeWidth={dashed ? 3 : 2}
          strokeDasharray={dashed ? '6 5' : undefined}
        />
      ))}
    </svg>
  )
}

// ── 05 · Gira e encaixa ──────────────────────────────────────────────────────────────────

export function EncaixeGame({ config, play, disabled, marks, onPlay }: FaiscaGameProps<'encaixe'>) {
  const shape = faiscaRotateCells(config.piece, play.turns)
  const rotate = () => onPlay({ ...play, turns: (play.turns + 1) % 4, hole: null })
  const drag = useFaiscaDrag((_, target) => onPlay({ ...play, hole: target }))
  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex flex-wrap items-end justify-center gap-8">
        {config.holes.map((hole) => {
          const inside = play.hole === hole.id
          const holeShape = faiscaRotateCells(hole.cells, 0)
          return (
            <button
              key={hole.id}
              type="button"
              data-fg-drop={hole.id}
              disabled={disabled}
              aria-label={`Buraco ${config.holes.indexOf(hole) + 1}${inside ? ', com a peça' : ''}`}
              aria-pressed={inside}
              onClick={() => onPlay({ ...play, hole: inside ? null : hole.id })}
              className={cn(
                'relative rounded-3xl bg-amber-100 p-4',
                marks.has(hole.id) && 'fg-wrong ring-4 ring-rose-400',
              )}
            >
              <Shape cells={holeShape} color="#78350f" />
              {inside ? (
                <span className="fg-pop absolute left-4 top-4 opacity-90">
                  <Shape cells={shape} color="#22c55e" />
                </span>
              ) : null}
            </button>
          )
        })}
      </div>
      <div className="flex items-center gap-4">
        {play.hole === null ? (
          <button
            type="button"
            disabled={disabled}
            aria-label="Peça: tocar gira"
            {...drag.bind('peca', disabled)}
            onClick={drag.tap(rotate)}
            className="fg-turn touch-none rounded-2xl p-2"
          >
            <Shape cells={shape} color="#22c55e" />
          </button>
        ) : null}
        <GameButton label="Girar a peça" tone="amber" disabled={disabled} onClick={rotate}>
          <RotateCw className="size-7" aria-hidden="true" />
        </GameButton>
      </div>
    </div>
  )
}

// ── 06 · Caminho ─────────────────────────────────────────────────────────────────────────

type PathCommand = (typeof FAISCA_PATH_COMMANDS)[number]
const ARROWS: Record<PathCommand, { icon: typeof ArrowUp; label: string; key: string }> = {
  up: { icon: ArrowUp, label: 'Para cima', key: 'ArrowUp' },
  right: { icon: ArrowRight, label: 'Para a direita', key: 'ArrowRight' },
  down: { icon: ArrowDown, label: 'Para baixo', key: 'ArrowDown' },
  left: { icon: ArrowLeft, label: 'Para a esquerda', key: 'ArrowLeft' },
}

export function CaminhoGame({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
}: FaiscaGameProps<'caminho'>) {
  const [step, setStep] = useState<number | null>(null)
  const trace = faiscaTracePath(config, play.commands)
  useEffect(() => {
    if (step === null) return
    if (step >= trace.points.length - 1) {
      const timer = setTimeout(() => {
        setStep(null)
        if (trace.blockedAt !== null) onSay('Opa! O Zappy bateu. Troque a seta vermelha.')
        else if (!trace.reached) onSay('Ainda não chegou. Faltam setas.')
      }, 600)
      return () => clearTimeout(timer)
    }
    const timer = setTimeout(() => setStep(step + 1), 450)
    return () => clearTimeout(timer)
  }, [step, trace, onSay])
  const add = (command: PathCommand) => {
    if (play.commands.length >= config.maxCommands) {
      onSay('Não cabem mais setas.')
      return
    }
    onPlay({ ...play, commands: [...play.commands, command] })
  }
  const zappy = trace.points[step ?? 0] ?? config.start
  const blocked = trace.blockedAt
  return (
    <div className="flex flex-col items-center gap-5">
      <div
        role="group"
        aria-label="Tabuleiro"
        className="grid w-full gap-1 rounded-3xl bg-lime-200 p-2 outline-offset-4"
        style={{
          gridTemplateColumns: `repeat(${config.columns}, minmax(0, ${CELL + 8}px))`,
          maxWidth: config.columns * (CELL + 12) + 12,
        }}
      >
        {Array.from({ length: config.rows * config.columns }, (_, index) => {
          const x = index % config.columns
          const y = Math.floor(index / config.columns)
          const rock = config.rocks.some((item) => item.x === x && item.y === y)
          const home = config.home.x === x && config.home.y === y
          const walked = trace.points.some((point) => point.x === x && point.y === y)
          const here = zappy.x === x && zappy.y === y
          return (
            <div
              key={`${x},${y}`}
              className={cn(
                'flex aspect-square items-center justify-center rounded-xl bg-lime-100',
                walked && step === null && 'bg-amber-100',
              )}
            >
              {rock ? (
                <Mountain className="size-[70%] max-w-8 text-stone-500" aria-label="pedra" />
              ) : null}
              {home ? (
                <House className="size-[70%] max-w-8 text-rose-500" aria-label="casa" />
              ) : null}
              {here ? (
                <span
                  className="fg-pop flex size-[80%] max-w-9 items-center justify-center rounded-full bg-sky-500 text-xs font-black text-white"
                  role="img"
                  aria-label="Zappy"
                >
                  Z
                </span>
              ) : null}
            </div>
          )
        })}
      </div>
      <ol className="flex min-h-12 flex-wrap justify-center gap-1" aria-label="Setas montadas">
        {play.commands.map((command, index) => {
          const Icon = ARROWS[command].icon
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade do passo
            <li key={index}>
              <span
                className={cn(
                  'flex size-11 items-center justify-center rounded-xl bg-white shadow',
                  step === index + 1 && 'bg-amber-300',
                  (marks.has(`passo-${index}`) || (step === null && blocked === index)) &&
                    'fg-wrong bg-rose-300',
                )}
                role="img"
                aria-label={`Passo ${index + 1}: ${ARROWS[command].label}`}
              >
                <Icon className="size-6" aria-hidden="true" />
              </span>
            </li>
          )
        })}
      </ol>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {(Object.keys(ARROWS) as PathCommand[]).map((command) => {
          const Icon = ARROWS[command].icon
          return (
            <GameButton
              key={command}
              label={ARROWS[command].label}
              disabled={disabled}
              onClick={() => add(command)}
            >
              <Icon className="size-7" aria-hidden="true" />
            </GameButton>
          )
        })}
        <GameButton
          label="Apagar a última seta"
          tone="rose"
          disabled={disabled || play.commands.length === 0}
          onClick={() => onPlay({ ...play, commands: play.commands.slice(0, -1) })}
        >
          <Delete className="size-7" aria-hidden="true" />
        </GameButton>
        <GameButton
          label="Voar"
          tone="green"
          disabled={disabled || play.commands.length === 0 || step !== null}
          onClick={() => setStep(0)}
        >
          <Play className="size-7" aria-hidden="true" /> Voar!
        </GameButton>
      </div>
    </div>
  )
}

// ── 07 · Montagem ────────────────────────────────────────────────────────────────────────

export function MontagemGame({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
}: FaiscaGameProps<'montagem'>) {
  const [selected, setSelected] = useState<string | null>(null)
  const [trayTurns, setTrayTurns] = useState<Record<string, number>>({})
  const target = bounds(config.target)
  const columns = target.width + 2
  const rows = target.height + 2
  const poseOf = (id: string) => play.placed.find((pose) => pose.id === id)
  const pieceOf = (id: string) => config.pieces.find((piece) => piece.id === id)
  const turnsOf = (id: string) => poseOf(id)?.turns ?? trayTurns[id] ?? 0
  const occupied = new Map<string, number>()
  for (const pose of play.placed) {
    const piece = pieceOf(pose.id)
    if (!piece) continue
    for (const [x, y] of faiscaPlacedCells(piece.cells, pose))
      occupied.set(`${x},${y}`, (occupied.get(`${x},${y}`) ?? 0) + 1)
  }
  const place = (id: string, x: number, y: number) => {
    const pose = { id, x, y, turns: turnsOf(id) }
    onPlay({ ...play, placed: [...play.placed.filter((item) => item.id !== id), pose] })
    setSelected(null)
  }
  const rotate = (id: string) => {
    const pose = poseOf(id)
    if (pose)
      onPlay({
        ...play,
        placed: play.placed.map((item) =>
          item.id === id ? { ...item, turns: (item.turns + 1) % 4 } : item,
        ),
      })
    else setTrayTurns({ ...trayTurns, [id]: ((trayTurns[id] ?? 0) + 1) % 4 })
  }
  const drag = useFaiscaDrag((item, cell) => {
    const [x, y] = cell.split(',').map(Number)
    if (x === undefined || y === undefined) return
    const pose = { id: item, x, y, turns: turnsOf(item) }
    onPlay({ ...play, placed: [...play.placed.filter((entry) => entry.id !== item), pose] })
  })
  const move = (id: string, dx: number, dy: number) => {
    const pose = poseOf(id)
    if (!pose) return
    onPlay({
      ...play,
      placed: play.placed.map((item) =>
        item.id === id
          ? {
              ...item,
              x: Math.max(-2, Math.min(12, item.x + dx)),
              y: Math.max(-2, Math.min(12, item.y + dy)),
            }
          : item,
      ),
    })
  }
  const targetSet = new Set(config.target.map(([x, y]) => `${x + 1},${y + 1}`))
  return (
    <div className="flex flex-col items-center gap-5">
      <div
        className="relative grid gap-0 rounded-3xl bg-sky-50 p-2"
        style={{ gridTemplateColumns: `repeat(${columns}, ${CELL}px)` }}
        role="group"
        aria-label="Quadro"
      >
        {Array.from({ length: columns * rows }, (_, index) => {
          const x = (index % columns) - 1
          const y = Math.floor(index / columns) - 1
          const key = `${x},${y}`
          const inTarget = targetSet.has(`${x + 1},${y + 1}`)
          const count = occupied.get(key) ?? 0
          return (
            <button
              key={key}
              type="button"
              data-fg-drop={key}
              disabled={disabled}
              aria-label={`Casa ${x + 2}, ${y + 2}${inTarget ? ', do contorno' : ''}`}
              onClick={() => (selected ? place(selected, x, y) : undefined)}
              className={cn(
                'size-11 rounded-md',
                inTarget ? 'border-2 border-dashed border-sky-400 bg-white' : 'bg-transparent',
                count > 1 && 'bg-rose-300',
                count === 1 && !inTarget && 'bg-amber-200',
                marks.has(`celula-${key}`) && 'fg-wrong bg-rose-300',
              )}
            />
          )
        })}
        {play.placed.map((pose) => {
          const piece = pieceOf(pose.id)
          if (!piece) return null
          const cells = faiscaRotateCells(piece.cells, pose.turns)
          const minX = Math.min(...faiscaPlacedCells(piece.cells, pose).map(([x]) => x))
          const minY = Math.min(...faiscaPlacedCells(piece.cells, pose).map(([, y]) => y))
          const handlers = drag.bind(pose.id, disabled)
          return (
            <button
              key={pose.id}
              type="button"
              disabled={disabled}
              aria-label={`Peça ${piece.id}: tocar escolhe, setas movem`}
              aria-pressed={selected === pose.id}
              {...handlers}
              onClick={drag.tap(() =>
                selected === pose.id ? rotate(pose.id) : setSelected(pose.id),
              )}
              onKeyDown={(event) => {
                const delta = {
                  ArrowUp: [0, -1],
                  ArrowDown: [0, 1],
                  ArrowLeft: [-1, 0],
                  ArrowRight: [1, 0],
                }[event.key]
                if (!delta) return
                event.preventDefault()
                move(pose.id, delta[0] ?? 0, delta[1] ?? 0)
              }}
              className={cn(
                'absolute touch-none opacity-90',
                selected === pose.id && 'ring-4 ring-amber-300',
              )}
              style={{
                left: 8 + (minX + 1) * CELL,
                top: 8 + (minY + 1) * CELL,
                transform: handlers.style?.transform,
                zIndex: handlers.style?.zIndex,
              }}
            >
              <Shape cells={cells} color={BEAD_HEX[piece.color]} />
            </button>
          )
        })}
      </div>
      <div
        className="flex flex-wrap items-end justify-center gap-4"
        role="group"
        aria-label="Peças para pôr"
      >
        {config.pieces
          .filter((piece) => !poseOf(piece.id))
          .map((piece) => (
            <button
              key={piece.id}
              type="button"
              disabled={disabled}
              aria-label={`Peça ${piece.id}${selected === piece.id ? ', escolhida: toque numa casa' : ''}`}
              aria-pressed={selected === piece.id}
              {...drag.bind(piece.id, disabled)}
              onClick={drag.tap(() => {
                if (selected === piece.id) rotate(piece.id)
                else {
                  setSelected(piece.id)
                  onSay('Agora toque numa casa do quadro.')
                }
              })}
              className={cn(
                'touch-none rounded-2xl p-2',
                selected === piece.id && 'ring-4 ring-amber-300',
              )}
            >
              <Shape
                cells={faiscaRotateCells(piece.cells, trayTurns[piece.id] ?? 0)}
                color={BEAD_HEX[piece.color]}
              />
            </button>
          ))}
      </div>
      <div className="flex gap-2">
        <GameButton
          label="Girar a peça escolhida"
          tone="amber"
          disabled={disabled || !selected}
          onClick={() => selected && rotate(selected)}
        >
          <RotateCw className="size-7" aria-hidden="true" />
        </GameButton>
        <GameButton
          label="Devolver a peça escolhida"
          tone="rose"
          disabled={disabled || !selected || !poseOf(selected)}
          onClick={() => {
            if (!selected) return
            onPlay({ ...play, placed: play.placed.filter((item) => item.id !== selected) })
            setSelected(null)
          }}
        >
          <Undo2 className="size-7" aria-hidden="true" />
        </GameButton>
      </div>
    </div>
  )
}

// ── 08 · Medir ───────────────────────────────────────────────────────────────────────────

const SNAKE_HEX = { verde: '#22c55e', laranja: '#f97316' } as const

export function MedirGame({ config, play, disabled, marks, onPlay }: FaiscaGameProps<'medir'>) {
  const aligned = play.offsets[0] === 0 && play.offsets[1] === 0
  const askBigger = config.asks.includes('maior') && (config.askBeforeAligning || aligned)
  const setOffset = (index: 0 | 1, value: number) => {
    const offsets = [...play.offsets] as [number, number]
    offsets[index] = Math.max(0, Math.min(8, value))
    onPlay({ ...play, offsets })
  }
  return (
    <div className="flex flex-col items-center gap-5">
      <div
        className="flex w-full flex-col gap-3 rounded-3xl bg-amber-50 p-3 sm:w-auto"
        style={{ ['--fg-u' as string]: 'min(34px, calc((100vw - 5rem) / 17))' }}
      >
        {config.snakes.map((snake, index) => {
          const offset = play.offsets[index] ?? 0
          const slot = index as 0 | 1
          return (
            <div
              key={snake.id}
              className="flex flex-wrap items-center justify-center gap-2 sm:flex-nowrap"
            >
              <GameButton
                label={`Levar a cobrinha ${snake.color} para a parede`}
                disabled={disabled || offset === 0}
                onClick={() => setOffset(slot, offset - 1)}
                className="order-2 sm:order-none"
              >
                <ArrowLeft className="size-6" aria-hidden="true" />
              </GameButton>
              <div
                className="order-1 flex h-12 basis-full items-center border-l-8 border-stone-600 sm:order-none sm:basis-auto"
                style={{ width: 'calc(17 * var(--fg-u))' }}
              >
                <span style={{ width: `calc(${offset} * var(--fg-u))` }} className="shrink-0" />
                <span
                  className={cn('flex rounded-full', marks.has(snake.id) && 'fg-wrong')}
                  role="img"
                  aria-label={`Cobrinha ${snake.color}${aligned ? ` com ${snake.length} blocos` : ''}`}
                >
                  {Array.from({ length: snake.length }, (_, block) => (
                    <span
                      // biome-ignore lint/suspicious/noArrayIndexKey: blocos iguais
                      key={block}
                      className="flex h-10 w-(--fg-u) items-center justify-center border-2 border-white text-[min(0.75rem,calc(var(--fg-u)*0.5))] font-black text-white first:rounded-l-full last:rounded-r-full"
                      style={{ background: SNAKE_HEX[snake.color] }}
                    >
                      {aligned ? block + 1 : ''}
                    </span>
                  ))}
                </span>
              </div>
              <GameButton
                label={`Afastar a cobrinha ${snake.color}`}
                disabled={disabled || offset >= 8}
                onClick={() => setOffset(slot, offset + 1)}
                className="order-3 sm:order-none"
              >
                <ArrowRight className="size-6" aria-hidden="true" />
              </GameButton>
            </div>
          )
        })}
      </div>
      {askBigger ? (
        <div className="flex gap-4" role="group" aria-label="Qual cobrinha é maior?">
          {config.snakes.map((snake) => (
            <GameButton
              key={snake.id}
              label={`A cobrinha ${snake.color} é maior`}
              pressed={play.bigger === snake.id}
              disabled={disabled}
              className="min-h-16"
              onClick={() => onPlay({ ...play, bigger: snake.id })}
            >
              <Crown className="size-7" aria-hidden="true" />
              <span
                className="size-6 rounded-full border-2 border-white"
                style={{ background: SNAKE_HEX[snake.color] }}
              />
            </GameButton>
          ))}
        </div>
      ) : null}
      {config.asks.includes('diferenca') && aligned && config.options ? (
        <AnswerCards
          options={config.options}
          value={play.difference}
          disabled={disabled}
          marks={marks}
          label="Quantos blocos a mais?"
          onPick={(difference) => onPlay({ ...play, difference })}
        />
      ) : null}
    </div>
  )
}
