'use client'

import {
  FAISCA_CARD_LETTERS,
  type FAISCA_PATH_COMMANDS,
  type FaiscaCard,
  type FaiscaCell,
  type FaiscaGameConfigOf,
  faiscaAssemblyCells,
  faiscaCantoMaisPerto,
  faiscaCantoPelaCasa,
  faiscaEncaixePieces,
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
  Play,
  Plus,
  RotateCw,
  Ruler,
  Undo2,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import { ZappyStill } from '../../lesson-ui/mascot'
import { BEAD_HEX } from './counting-games'
import {
  CasaArte,
  COBRINHA_COR,
  CobrinhaCurva,
  CobrinhaGomo,
  FlorArte,
  MacaArte,
  PedraArte,
} from './faisca-arte'
import { TRAIL_HEX } from './faisca-card'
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

/** As cores das peças, quando a rodada tem várias (laranja e roxa, como na proposta). */
const PIECE_COLORS = [
  { hex: '#ff8a3d', name: 'laranja' },
  { hex: '#6d3bf5', name: 'roxa' },
  { hex: '#1b5cf3', name: 'azul' },
] as const

export function EncaixeGame({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
}: FaiscaGameProps<'encaixe'>) {
  const pieces = faiscaEncaixePieces(config)
  const several = pieces.length > 1
  const selectedId = play.piece ?? pieces[0]?.id
  const colorOf = (id: string | undefined) => {
    if (!several) return { hex: '#22c55e', name: '' }
    const index = Math.max(
      0,
      pieces.findIndex((piece) => piece.id === id),
    )
    return PIECE_COLORS[index % PIECE_COLORS.length] ?? PIECE_COLORS[0]
  }
  const selected = pieces.find((piece) => piece.id === selectedId) ?? pieces[0]
  const shape = faiscaRotateCells(selected?.cells ?? [], play.turns)
  const rotate = () => {
    const turns = (play.turns + 1) % 4
    onPlay({ ...play, turns, hole: null })
    // Com uma peça só, o Zappy conta os giros junto.
    if (several) return
    const giros = (turns - config.startTurns + 4) % 4
    onSay(
      giros === 0 ? 'Voltou ao começo.' : `${['', 'Um giro', 'Dois giros', 'Três giros'][giros]}.`,
    )
  }
  /** Pegar outra peça: ela começa no giro inicial, fora do buraco. */
  const choose = (id: string) =>
    id === selectedId
      ? rotate()
      : onPlay({ ...play, piece: id, turns: config.startTurns, hole: null })
  const drag = useFaiscaDrag((item, target) =>
    onPlay(
      item === selectedId || !several
        ? { ...play, hole: target }
        : { ...play, piece: item, turns: config.startTurns, hole: target },
    ),
  )
  const inside = colorOf(selected?.id)
  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex flex-wrap items-end justify-center gap-8">
        {config.holes.map((hole) => {
          const filled = play.hole === hole.id
          const holeShape = faiscaRotateCells(hole.cells, 0)
          return (
            <button
              key={hole.id}
              type="button"
              data-fg-drop={hole.id}
              disabled={disabled}
              aria-label={`Buraco${config.holes.length > 1 ? ` ${config.holes.indexOf(hole) + 1}` : ''}${filled ? `, com a peça${several ? ` ${inside.name}` : ''}` : ''}`}
              aria-pressed={filled}
              onClick={() => onPlay({ ...play, hole: filled ? null : hole.id })}
              className={cn(
                'relative rounded-3xl bg-amber-100 p-4',
                marks.has(hole.id) && 'fg-wrong ring-4 ring-rose-400',
              )}
            >
              <Shape cells={holeShape} color="#78350f" />
              {filled ? (
                <span className="fg-pop absolute left-4 top-4 opacity-90">
                  <Shape cells={shape} color={inside.hex} />
                </span>
              ) : null}
            </button>
          )
        })}
      </div>
      <div className="flex flex-wrap items-center justify-center gap-4">
        {pieces.map((piece) => {
          const isSelected = piece.id === selected?.id
          if (isSelected && play.hole !== null) return null
          const color = colorOf(piece.id)
          return (
            <button
              key={piece.id}
              type="button"
              disabled={disabled}
              aria-label={
                several
                  ? `Peça ${color.name}${isSelected ? ', escolhida: tocar gira' : ': tocar escolhe'}`
                  : 'Peça: tocar gira'
              }
              aria-pressed={several ? isSelected : undefined}
              {...drag.bind(several ? piece.id : 'peca', disabled)}
              onClick={drag.tap(() => (several ? choose(piece.id) : rotate()))}
              className={cn(
                'fg-turn touch-none rounded-2xl p-2',
                several && isSelected && 'ring-4 ring-amber-400',
                marks.has(piece.id) && 'fg-wrong ring-4 ring-rose-400',
              )}
            >
              <Shape
                cells={isSelected ? shape : faiscaRotateCells(piece.cells, config.startTurns)}
                color={color.hex}
              />
            </button>
          )
        })}
        <GameButton
          label={several ? 'Girar a peça escolhida' : 'Girar a peça'}
          tone="amber"
          disabled={disabled}
          onClick={rotate}
        >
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

const WAYPOINT_ICON = {
  maca: { icon: MacaArte, label: 'maçã' },
  flor: { icon: FlorArte, label: 'flor' },
} as const

/** Letra da alternativa marcada em cada casa da malha (cartão de desafio). */
function cardCellLetters(card: FaiscaCard | undefined): Map<string, string> {
  const letters = new Map<string, string>()
  for (const [index, option] of (card?.options ?? []).entries())
    if (option.kind === 'casa')
      letters.set(`${option.x},${option.y}`, FAISCA_CARD_LETTERS[index] ?? '')
  return letters
}

export function CaminhoGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onDecide,
  onSay,
}: FaiscaGameProps<'caminho'>) {
  const [step, setStep] = useState<number | null>(null)
  /** O voo decide a rodada: no fim dele, o Zappy confere (como o "Voar!" do canvas). */
  const decide = useRef(onDecide)
  decide.current = onDecide
  /** Só com setas prontas: depois de voar, o Zappy fica onde parou. */
  const [landed, setLanded] = useState(false)
  /** Chegou voando: o Zappy fica em casa, até a criança mexer nas setas. */
  const [voou, setVoou] = useState(false)
  const given = config.given
  const commands = given ?? play.commands
  const trace = faiscaTracePath(config, commands)
  const still = mode === 'still'
  useEffect(() => {
    if (step === null) return
    if (step >= trace.points.length - 1) {
      const timer = setTimeout(() => {
        setStep(null)
        if (given) {
          setLanded(true)
          onSay(
            trace.blockedAt !== null
              ? 'Opa! O Zappy bateu.'
              : 'O Zappy parou aqui. Qual letra é essa casa?',
          )
          return
        }
        setVoou(trace.reached)
        if (mode === 'play' && decide.current) decide.current(play)
        else if (trace.reached) return
        else if (trace.blockedAt !== null) onSay('Opa! O Zappy bateu. Troque a seta vermelha.')
        else if (!trace.reached) onSay('Parou antes da casa. Falta caminho!')
      }, 600)
      return () => clearTimeout(timer)
    }
    const timer = setTimeout(() => setStep(step + 1), 450)
    return () => clearTimeout(timer)
  }, [step, trace, onSay, given, mode, play])
  const add = (command: PathCommand) => {
    if (play.commands.length >= config.maxCommands) {
      onSay(`Cabem só ${config.maxCommands} setas.`)
      return
    }
    setVoou(false)
    onPlay({ ...play, commands: [...play.commands, command] })
  }
  const end = trace.points.at(-1) ?? config.start
  const parado = (given ? landed : trace.reached && voou) && step === null
  const zappy = parado ? end : (trace.points[step ?? 0] ?? config.start)
  const blocked = trace.blockedAt
  /** O caminho já percorrido acende; com setas prontas, só depois de voar (senão entrega). */
  const shown =
    step !== null
      ? trace.points.slice(0, step + 1)
      : given
        ? landed
          ? trace.points
          : [config.start]
        : trace.points
  const stops = config.waypoints ?? []
  const letters = cardCellLetters(config.card)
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
          const home = config.home?.x === x && config.home?.y === y
          const walked = shown.some((point) => point.x === x && point.y === y)
          const here = zappy.x === x && zappy.y === y
          const stop = stops.find((item) => item.x === x && item.y === y)
          const letter = letters.get(`${x},${y}`)
          const Waypoint = stop ? WAYPOINT_ICON[stop.picture] : null
          return (
            <div
              key={`${x},${y}`}
              className={cn(
                'relative flex aspect-square items-center justify-center rounded-xl bg-lime-100',
                walked && step === null && !still && 'bg-amber-100',
                letter && 'bg-violet-100',
                stop && marks.has(`parada-${x},${y}`) && 'fg-wrong ring-4 ring-rose-400',
              )}
            >
              {rock ? (
                <span role="img" aria-label="pedra" className="size-[92%]">
                  <PedraArte className="size-full" />
                </span>
              ) : null}
              {home ? (
                <span role="img" aria-label="casa" className="size-[96%]">
                  <CasaArte className="size-full" />
                </span>
              ) : null}
              {Waypoint && !here ? (
                <span
                  className={cn(
                    'flex size-[88%] items-center justify-center rounded-full',
                    walked && !still ? 'bg-amber-300 ring-2 ring-amber-500' : 'bg-white/70',
                  )}
                  role="img"
                  aria-label={`${Waypoint.label}${walked && !still ? ', visitada' : ''}`}
                >
                  <Waypoint.icon className="size-[82%]" />
                </span>
              ) : null}
              {letter && !here ? (
                <span
                  className="flex size-[80%] max-w-9 items-center justify-center rounded-full bg-violet-500 text-base font-black text-white"
                  role="img"
                  aria-label={`casa ${letter}`}
                >
                  {letter}
                </span>
              ) : null}
              {here ? (
                <span
                  className="fg-pop absolute inset-0 flex items-center justify-center"
                  role="img"
                  aria-label={letter ? `Zappy, na casa ${letter}` : 'Zappy'}
                >
                  <ZappyStill className="size-[104%] max-w-none" />
                </span>
              ) : null}
            </div>
          )
        })}
      </div>
      <ol
        className="flex min-h-12 flex-wrap justify-center gap-1"
        aria-label={given ? 'Setas prontas' : 'Setas montadas'}
      >
        {commands.map((command, index) => {
          const Icon = ARROWS[command].icon
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: a posição é a identidade do passo
            <li key={index}>
              <span
                className={cn(
                  'flex size-11 items-center justify-center rounded-xl bg-white shadow',
                  given && 'bg-sky-50 ring-2 ring-sky-200',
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
      {still ? null : (
        <div className="flex flex-wrap items-center justify-center gap-2">
          {given
            ? null
            : (Object.keys(ARROWS) as PathCommand[]).map((command) => {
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
          {given ? null : (
            <GameButton
              label="Apagar a última seta"
              tone="rose"
              disabled={disabled || play.commands.length === 0}
              onClick={() => onPlay({ ...play, commands: play.commands.slice(0, -1) })}
            >
              <Delete className="size-7" aria-hidden="true" />
            </GameButton>
          )}
          <GameButton
            label="Voar"
            tone="green"
            disabled={disabled || commands.length === 0 || step !== null}
            onClick={() => {
              setLanded(false)
              setStep(0)
              onSay('Lá vai o Zappy!')
            }}
          >
            <Play className="size-7" aria-hidden="true" /> Voar!
          </GameButton>
        </div>
      )}
    </div>
  )
}

// ── 07 · Montagem ────────────────────────────────────────────────────────────────────────

export function MontagemGame({
  config,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
}: FaiscaGameProps<'montagem'>) {
  const [selected, setSelected] = useState<string | null>(null)
  const [trayTurns, setTrayTurns] = useState<Record<string, number>>({})
  const still = mode === 'still'
  const blockedCells = config.blocked ?? []
  // O quadro mostra o alvo e as casas ocupadas, com uma casa de folga em volta.
  const frame = [...config.target, ...blockedCells]
  const originX = Math.min(...frame.map(([x]) => x)) - 1
  const originY = Math.min(...frame.map(([, y]) => y)) - 1
  const columns = Math.max(...frame.map(([x]) => x)) - originX + 2
  const rows = Math.max(...frame.map(([, y]) => y)) - originY + 2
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
  const targetSet = new Set(config.target.map(([x, y]) => `${x},${y}`))
  const blockedSet = new Set(blockedCells.map(([x, y]) => `${x},${y}`))
  /** A peça cabe ali: toda no contorno, sem ficar em cima de outra. */
  const cabeEm = (id: string) => {
    const cells = pieceOf(id)?.cells ?? []
    const outras = new Set(
      play.placed.flatMap((pose) =>
        pose.id === id
          ? []
          : faiscaPlacedCells(pieceOf(pose.id)?.cells ?? [], pose).map(([x, y]) => `${x},${y}`),
      ),
    )
    return (x: number, y: number) =>
      faiscaPlacedCells(cells, { x, y, turns: turnsOf(id) }).every(([cx, cy]) => {
        const casa = `${cx},${cy}`
        return targetSet.has(casa) && !blockedSet.has(casa) && !outras.has(casa)
      })
  }
  const put = (id: string, x: number, y: number) => {
    const pose = { id, x, y, turns: turnsOf(id) }
    onPlay({ ...play, placed: [...play.placed.filter((item) => item.id !== id), pose] })
  }
  const giveBack = (id: string) => {
    onPlay({ ...play, placed: play.placed.filter((item) => item.id !== id) })
    setSelected(null)
  }
  /** Tocar numa casa com a peça escolhida: a casa tocada fica coberta. */
  const place = (id: string, x: number, y: number) => {
    const cells = faiscaRotateCells(pieceOf(id)?.cells ?? [], turnsOf(id))
    const [cx, cy] = faiscaCantoPelaCasa(cells, [x, y], cabeEm(id))
    put(id, cx, cy)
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
  const drag = useFaiscaDrag(
    (item, cell) => {
      if (cell === 'fora') return giveBack(item)
      const [x, y] = cell.split(',').map(Number)
      if (x === undefined || y === undefined) return
      put(item, x, y)
    },
    {
      cai: (item, peca, casas) => {
        const canto = casas.get(`${originX},${originY}`)
        const piece = pieceOf(item)
        if (!canto || !piece) return null
        const fora = poseOf(item) ? { alvo: 'fora', casas: [] } : null
        const giro = faiscaRotateCells(piece.cells, turnsOf(item))
        const w = Math.max(...giro.map(([x]) => x)) + 1
        const h = Math.max(...giro.map(([, y]) => y)) + 1
        const meioX = (peca.left + peca.width / 2 - canto.left) / canto.width
        const meioY = (peca.top + peca.height / 2 - canto.top) / canto.height
        if (meioX < -0.5 || meioY < -0.5 || meioX > columns + 0.5 || meioY > rows + 0.5) return fora
        const [cx, cy] = faiscaCantoMaisPerto(
          meioX - w / 2 + originX,
          meioY - h / 2 + originY,
          cabeEm(item),
        )
        return {
          alvo: `${cx},${cy}`,
          casas: faiscaPlacedCells(piece.cells, { x: cx, y: cy, turns: turnsOf(item) }).map(
            ([px, py]) => `${px},${py}`,
          ),
        }
      },
    },
  )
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
  // No brinquedo do cartão, o quadro acende quando a peça fecha o buraco.
  const fits =
    mode === 'toy' &&
    play.placed.length > 0 &&
    (() => {
      const result = faiscaAssemblyCells(config, play.placed)
      return !result.outside.length && !result.overlap.length && !result.holes.length
    })()
  return (
    <div className="flex flex-col items-center gap-5">
      <div
        className={cn(
          'relative grid gap-0 rounded-3xl bg-sky-50 p-2',
          fits && 'ring-4 ring-emerald-400',
        )}
        style={{ gridTemplateColumns: `repeat(${columns}, ${CELL}px)` }}
        role="group"
        aria-label={fits ? 'Quadro: a peça encaixou' : 'Quadro'}
      >
        {Array.from({ length: columns * rows }, (_, index) => {
          const x = (index % columns) + originX
          const y = Math.floor(index / columns) + originY
          const key = `${x},${y}`
          const inTarget = targetSet.has(key)
          const isBlocked = blockedSet.has(key)
          const count = occupied.get(key) ?? 0
          const label = `Casa ${x - originX + 1}, ${y - originY + 1}${inTarget ? ', do contorno' : ''}${isBlocked ? ', ocupada' : ''}`
          const look = cn(
            'size-11 rounded-md',
            inTarget ? 'border-2 border-dashed border-sky-400 bg-white' : 'bg-transparent',
            isBlocked && 'border-2 border-stone-500 bg-stone-400',
            count > 1 && 'bg-rose-300',
            count === 1 && !inTarget && 'bg-amber-200',
            marks.has(`celula-${key}`) && 'fg-wrong bg-rose-300',
          )
          if (still) return <div key={key} className={look} />
          return (
            <button
              key={key}
              type="button"
              data-fg-drop={key}
              disabled={disabled}
              aria-label={label}
              onClick={() => (selected ? place(selected, x, y) : undefined)}
              className={look}
            />
          )
        })}
        {still
          ? null
          : play.placed.map((pose) => {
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
                  onClick={(event) => {
                    // O canto vazio de uma peça em L é uma casa do quadro, não a peça.
                    const box = event.currentTarget.getBoundingClientRect()
                    const w = Math.max(...cells.map(([x]) => x)) + 1
                    const h = Math.max(...cells.map(([, y]) => y)) + 1
                    const x = Math.floor(((event.clientX - box.left) / (box.width || 1)) * w)
                    const y = Math.floor(((event.clientY - box.top) / (box.height || 1)) * h)
                    const vazio =
                      event.detail > 0 &&
                      box.width > 0 &&
                      !cells.some(([cx, cy]) => cx === x && cy === y)
                    drag.tap(() => {
                      if (vazio && selected && selected !== pose.id)
                        place(selected, minX + x, minY + y)
                      else if (selected === pose.id) rotate(pose.id)
                      else setSelected(pose.id)
                    })(event)
                  }}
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
                    left: 8 + (minX - originX) * CELL,
                    top: 8 + (minY - originY) * CELL,
                    transform: handlers.style?.transform,
                    zIndex: handlers.style?.zIndex,
                  }}
                >
                  <Shape cells={cells} color={BEAD_HEX[piece.color]} />
                </button>
              )
            })}
      </div>
      {still ? null : (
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
                <span data-fg-peca="" className="block">
                  <Shape
                    cells={faiscaRotateCells(piece.cells, trayTurns[piece.id] ?? 0)}
                    color={BEAD_HEX[piece.color]}
                  />
                </span>
              </button>
            ))}
        </div>
      )}
      {still ? null : (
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
            onClick={() => selected && giveBack(selected)}
          >
            <Undo2 className="size-7" aria-hidden="true" />
          </GameButton>
        </div>
      )}
    </div>
  )
}

// ── 08 · Medir ───────────────────────────────────────────────────────────────────────────

const SNAKE_HEX = { verde: COBRINHA_COR.verde[0], laranja: COBRINHA_COR.laranja[0] } as const
/** Bloco pequeno (1) amarelo e grande (2) azul, como na bandeja. */
const BLOCK_STYLE = {
  1: { word: 'pequeno', plural: 'pequenos', hex: '#facc15', ink: '#713f12' },
  2: { word: 'grande', plural: 'grandes', hex: '#3b82f6', ink: '#ffffff' },
} as const
const TAPE_NAME = ['de cima', 'de baixo'] as const
const blockUnit = (value: number): 1 | 2 => (value === 2 ? 2 : 1)

export function MedirGame(props: FaiscaGameProps<'medir'>) {
  const { config } = props
  if (config.trails) return <TrailsMedir {...props} trails={config.trails} />
  if (config.snakes && config.units)
    return <UnitsMedir {...props} snakes={config.snakes} units={config.units} />
  if (config.snakes) return <SnakesMedir {...props} snakes={config.snakes} />
  return null
}

type Snakes = NonNullable<FaiscaGameConfigOf<'medir'>['snakes']>

/** Básico: encostar as duas cobrinhas na parede e comparar. */
function SnakesMedir({
  config,
  snakes,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
}: FaiscaGameProps<'medir'> & Readonly<{ snakes: Snakes }>) {
  const aligned = play.offsets[0] === 0 && play.offsets[1] === 0
  const askBigger = config.asks.includes('maior') && (config.askBeforeAligning || aligned)
  const setOffset = (index: 0 | 1, value: number) => {
    const offsets = [...play.offsets] as [number, number]
    offsets[index] = Math.max(0, Math.min(8, value))
    onPlay({ ...play, offsets })
    // As duas chegaram na parede: o jogo mede sozinho, como no canvas.
    if (!aligned && offsets[0] === 0 && offsets[1] === 0)
      onSay('Agora as duas começam juntas. Vamos medir!')
  }
  return (
    <div className="flex flex-col items-center gap-5">
      <div
        className="flex w-full flex-col gap-3 rounded-3xl bg-amber-50 p-3 sm:w-auto"
        style={{ ['--fg-u' as string]: 'min(34px, calc((100vw - 5rem) / 17))' }}
      >
        {snakes.map((snake, index) => {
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
                      className="relative h-12 w-(--fg-u)"
                    >
                      <CobrinhaGomo
                        cor={snake.color}
                        parte={
                          block === 0 ? 'rabo' : block === snake.length - 1 ? 'cabeca' : 'meio'
                        }
                      />
                      {aligned ? (
                        <span className="fg-pop absolute inset-x-0 -bottom-3 mx-auto flex size-6 items-center justify-center rounded-full bg-[var(--sz-ink)] font-black text-[0.8rem] text-white">
                          {block + 1}
                        </span>
                      ) : null}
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
          {snakes.map((snake) => (
            <GameButton
              key={snake.id}
              label={`A cobrinha ${snake.color} é maior`}
              pressed={play.bigger === snake.id}
              disabled={disabled}
              className="min-h-16"
              onClick={() => onPlay({ ...play, bigger: snake.id })}
            >
              <Crown className="size-7" aria-hidden="true" />
              <span className="flex h-11 w-20">
                <CobrinhaGomo cor={snake.color} parte="rabo" />
                <CobrinhaGomo cor={snake.color} parte="meio" />
                <CobrinhaGomo cor={snake.color} parte="cabeca" />
              </span>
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

/** Uma fileira de blocos de `unit` casas cada, numerados; os que passam de `limit` ficam vermelhos. */
function Blocks({ count, unit, limit }: Readonly<{ count: number; unit: 1 | 2; limit?: number }>) {
  const style = BLOCK_STYLE[unit]
  return (
    <>
      {Array.from({ length: count }, (_, block) => {
        const over = limit !== undefined && (block + 1) * unit > limit
        return (
          <span
            // biome-ignore lint/suspicious/noArrayIndexKey: blocos iguais, numerados pela posição
            key={block}
            className={cn(
              'fg-pop flex h-10 shrink-0 items-center justify-center rounded-lg border-2 border-white text-sm font-black',
            )}
            style={{
              width: `calc(${unit} * var(--fg-u))`,
              background: over ? '#fb7185' : style.hex,
              color: over ? '#ffffff' : style.ink,
            }}
          >
            {block + 1}
          </span>
        )
      })}
    </>
  )
}

/** Os blocos encostados numa fileira da cobrinha, contados do `de` em diante. */
function BlocosDaCobra({
  de,
  count,
  unit,
  volta = false,
}: Readonly<{ de: number; count: number; unit: 1 | 2; volta?: boolean }>) {
  const style = BLOCK_STYLE[unit]
  return (
    <span className={cn('flex h-8', volta && 'flex-row-reverse')}>
      {Array.from({ length: count }, (_, k) => de + k).map((numero) => (
        <span
          key={`${unit}-${numero}`}
          className="fg-pop flex shrink-0 items-center justify-center border-2 border-white font-black text-base"
          style={{
            width: `calc(${unit} * var(--fg-u))`,
            borderRadius: 10,
            background: style.hex,
            color: style.ink,
          }}
        >
          {numero}
        </span>
      ))}
    </span>
  )
}

/**
 * A cobrinha com os blocos encostados no corpo, do rabo à cabeça. Enrolada, ela dobra no meio e os
 * blocos ficam por fora das duas fileiras: assim nenhum bloco dobra junto com ela, e a cobra que
 * parece menor pode ser a mais comprida.
 */
function CobraMedida({
  length,
  color,
  unit,
  enrolada = false,
}: Readonly<{ length: number; color: keyof typeof SNAKE_HEX; unit: 1 | 2; enrolada?: boolean }>) {
  const gomo = (parte: 'rabo' | 'meio' | 'cabeca', key: number, espelho = false) => (
    <span
      key={key}
      className={cn('h-[calc(var(--fg-u)*1.2)] w-(--fg-u)', espelho && '-scale-x-100')}
    >
      {/* 1 px por cima do vizinho: em largura quebrada (celular) aparecia um risco entre os gomos. */}
      <CobrinhaGomo cor={color} parte={parte} className="w-[calc(100%+1px)]" />
    </span>
  )
  const partes = Array.from({ length }, (_, k) =>
    k === 0 ? 'rabo' : k === length - 1 ? 'cabeca' : 'meio',
  )
  const meia = length / 2
  if (!enrolada || !Number.isInteger(meia / unit))
    return (
      <span className="flex flex-col">
        <span className="flex">{partes.map((parte, k) => gomo(parte, k))}</span>
        <BlocosDaCobra de={1} count={length / unit} unit={unit} />
      </span>
    )
  return (
    <span className="flex flex-col">
      <BlocosDaCobra de={1} count={meia / unit} unit={unit} />
      <span className="flex">
        <span className="flex flex-col">
          <span className="flex">
            {partes.slice(0, meia - 1).map((parte, k) => gomo(parte, k))}
          </span>
          <span className="flex flex-row-reverse">
            {partes.slice(meia + 1).map((parte, k) => gomo(parte, meia + 1 + k, true))}
          </span>
        </span>
        <span className="h-[calc(var(--fg-u)*2.4)] w-(--fg-u)">
          <CobrinhaCurva cor={color} className="-ml-px w-[calc(100%+1px)]" />
        </span>
      </span>
      <BlocosDaCobra de={meia / unit + 1} count={meia / unit} unit={unit} volta />
    </span>
  )
}

/** Intermediário: medir com blocos pequenos e grandes (pôr os blocos ou ler os já postos). */
function UnitsMedir({
  config,
  snakes,
  units,
  play,
  disabled,
  marks,
  mode = 'play',
  onPlay,
  onSay,
}: FaiscaGameProps<'medir'> &
  Readonly<{ snakes: Snakes; units: NonNullable<FaiscaGameConfigOf<'medir'>['units']> }>) {
  const [toySmall, setToySmall] = useState(false)
  // Na rodada, medir com o pequeno fica na jogada: o Zappy sabe se a criança já mediu.
  const inSmall = mode === 'play' ? Boolean(play.measured) : toySmall
  const still = mode === 'still'
  const span = Math.max(...snakes.map((snake) => snake.length)) + 2
  // Com as cobrinhas, a largura é a da fileira mais comprida à vista; ao lado cabe a plaquinha.
  const fileira = Math.max(...snakes.map((snake) => snake.length / (snake.coiled ? 2 : 1)))
  const casa = config.fill ? `(100vw - 6rem) / ${span}` : `(100vw - 11.5rem) / ${fileira}`
  const filled = play.filled ?? [0, 0]
  const smallSlot: 0 | 1 = units[0] === 1 ? 0 : 1
  const smallDone = filled[smallSlot] >= (snakes[smallSlot]?.length ?? 0)
  const setFilled = (index: 0 | 1, value: number) => {
    const unit = units[index]
    const length = snakes[index]?.length ?? 0
    if (value > filled[index]) {
      // As recusas do canvas: primeiro os pequenos em cima; nada passa do fim da fita.
      if (unit !== 1 && !smallDone) {
        onSay('Primeiro a fita de cima, com os pequenos.')
        return
      }
      if (value * unit > length) {
        onSay(
          unit === 1 && index === smallSlot
            ? 'A fita de cima já está coberta. Agora use os grandes embaixo.'
            : 'Esse não cabe: passa do fim da fita.',
        )
        return
      }
    }
    const next = [...filled] as [number, number]
    next[index] = Math.max(0, value)
    onPlay({ ...play, filled: next })
  }
  const drag = useFaiscaDrag(
    (item, target) => {
      const index = Number(item.replace('bloco-', ''))
      if (target !== `fita-${index}` || (index !== 0 && index !== 1)) return
      setFilled(index, filled[index] + 1)
    },
    { pode: (item, alvo) => alvo === item.replace('bloco-', 'fita-') },
  )
  const askBigger = config.asks.includes('maior')
  return (
    <div className="flex flex-col items-center gap-5">
      <div
        className="flex w-full flex-col gap-4 rounded-3xl bg-amber-50 p-3 sm:w-auto"
        style={{ ['--fg-u' as string]: `min(40px, calc(${casa}))` }}
      >
        {snakes.map((snake, index) => {
          const slot = index as 0 | 1
          const unit = blockUnit(units[slot])
          const style = BLOCK_STYLE[unit]
          const count = filled[slot]
          const tape = (
            <div
              className="relative flex h-14 items-center border-l-8 border-stone-600"
              style={{ width: `calc(${span} * var(--fg-u))` }}
            >
              <span
                className={cn(
                  'absolute inset-y-1 left-0 rounded-r-full border-4 border-dashed bg-white/60',
                )}
                style={{
                  width: `calc(${snake.length} * var(--fg-u))`,
                  borderColor: SNAKE_HEX[snake.color],
                }}
              />
              <span className="relative flex items-center">
                <Blocks count={count} unit={unit} limit={snake.length} />
              </span>
            </div>
          )
          const measuredAs = inSmall ? 1 : unit
          const sign = (
            <span
              className="flex items-center gap-1 rounded-xl bg-white px-2 py-1 text-xl font-black shadow"
              aria-hidden="true"
            >
              <span
                className="h-5 rounded border-2 border-white"
                style={{
                  width: `${measuredAs * 14}px`,
                  background: BLOCK_STYLE[measuredAs].hex,
                }}
              />
              {snake.length / measuredAs}
            </span>
          )
          const body = (
            <span className="flex items-center gap-4">
              <CobraMedida
                length={snake.length}
                color={snake.color}
                unit={measuredAs}
                enrolada={snake.coiled}
              />
              {sign}
            </span>
          )
          return (
            <div
              key={snake.id}
              className={cn(
                'flex flex-col items-start gap-2',
                marks.has(`fita-${index}`) && 'fg-wrong',
              )}
            >
              {config.fill ? (
                <>
                  {still ? (
                    <div
                      role="img"
                      aria-label={`Fita ${TAPE_NAME[slot]}, ${count} blocos ${style.plural}`}
                    >
                      {tape}
                    </div>
                  ) : (
                    <button
                      type="button"
                      data-fg-drop={`fita-${index}`}
                      disabled={disabled || count === 0}
                      aria-label={`Tirar o último bloco da fita ${TAPE_NAME[slot]} (${count} blocos ${style.plural})`}
                      onClick={() => setFilled(slot, count - 1)}
                      className="rounded-xl disabled:opacity-100"
                    >
                      {tape}
                    </button>
                  )}
                  {still ? null : (
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        disabled={disabled}
                        aria-label={`Pôr um bloco ${style.word} na fita ${TAPE_NAME[slot]}`}
                        {...drag.bind(`bloco-${index}`, disabled)}
                        onClick={drag.tap(() => setFilled(slot, count + 1))}
                        className="flex min-h-14 touch-none items-center gap-2 rounded-2xl bg-white px-3 shadow-[0_4px_0_var(--sz-card-step)] disabled:opacity-50"
                      >
                        <Plus className="size-6 text-slate-600" aria-hidden="true" />
                        <span
                          className="h-10 rounded-lg border-2 border-white"
                          style={{ width: `calc(${unit} * 28px)`, background: style.hex }}
                        />
                      </button>
                      <span
                        className="flex min-w-12 items-center justify-center rounded-full bg-white px-3 py-1 text-2xl font-black text-slate-700"
                        aria-hidden="true"
                      >
                        {count}
                      </span>
                    </div>
                  )}
                </>
              ) : (
                <button
                  type="button"
                  disabled={disabled || !askBigger || mode === 'toy'}
                  aria-label={`A cobrinha ${snake.color} é maior`}
                  aria-pressed={play.bigger === snake.id}
                  onClick={() => onPlay({ ...play, bigger: snake.id })}
                  className={cn(
                    'rounded-2xl p-1 disabled:opacity-100',
                    play.bigger === snake.id && 'ring-4 ring-amber-300',
                    marks.has(snake.id) && 'fg-wrong ring-4 ring-rose-400',
                  )}
                >
                  {body}
                </button>
              )}
            </div>
          )
        })}
      </div>
      {!config.fill && !still && !(mode === 'play' && inSmall) ? (
        <GameButton
          label="Medir com pequenos"
          tone="amber"
          pressed={inSmall}
          disabled={disabled}
          onClick={() => {
            if (mode === 'play') {
              onPlay({ ...play, measured: true })
              onSay('Agora as duas estão medidas com o bloco pequeno. Conte!')
            } else setToySmall(!toySmall)
          }}
        >
          <Ruler className="size-6" aria-hidden="true" />
          <span
            className="h-6 w-5 rounded border-2 border-white"
            style={{ background: BLOCK_STYLE[1].hex }}
          />
        </GameButton>
      ) : null}
      {config.asks.includes('quantos') && config.options && mode === 'play' && smallDone ? (
        <AnswerCards
          options={config.options}
          value={play.count ?? null}
          disabled={disabled}
          marks={marks}
          label={`Quantos blocos ${BLOCK_STYLE[blockUnit(units[1])].plural}?`}
          onPick={(count) => onPlay({ ...play, count })}
        />
      ) : null}
    </div>
  )
}

type Trails = NonNullable<FaiscaGameConfigOf<'medir'>['trails']>
const DOT = 26

/** Cartão: os caminhos da formiga, cada um no seu quadrinho com a letra da alternativa. */
function TrailsMedir({
  config,
  trails,
  disabled,
  mode = 'play',
  onSay,
}: FaiscaGameProps<'medir'> & Readonly<{ trails: Trails }>) {
  const [lit, setLit] = useState<Record<string, number>>({})
  const [active, setActive] = useState<string | null>(null)
  const toy = mode === 'toy'
  const points = trails.flatMap((trail) => trail.points)
  const width = Math.max(...points.map((p) => p.x)) + 1
  const height = Math.max(...points.map((p) => p.y)) + 1
  const letterOf = (id: string, index: number) => {
    const at = config.card?.options.findIndex(
      (option) => option.kind === 'trilha' && option.id === id,
    )
    return FAISCA_CARD_LETTERS[at !== undefined && at >= 0 ? at : index] ?? ''
  }
  useEffect(() => {
    if (!active) return
    const trail = trails.find((item) => item.id === active)
    const total = trail ? trail.points.length - 1 : 0
    const shown = lit[active] ?? 0
    if (shown >= total) {
      onSay(`${total} pedacinhos.`)
      setActive(null)
      return
    }
    const timer = setTimeout(() => setLit({ ...lit, [active]: shown + 1 }), 350)
    return () => clearTimeout(timer)
  }, [active, lit, trails, onSay])
  return (
    <div className="@container/caminhos w-full">
      <div className="grid w-full grid-cols-3 gap-2 @min-[34rem]/caminhos:grid-cols-5 sm:gap-3">
        {trails.map((trail, index) => {
          const letter = letterOf(trail.id, index)
          const shown = toy ? (lit[trail.id] ?? 0) : 0
          const total = trail.points.length - 1
          const drawing = (
            <>
              <span
                className="absolute top-2 left-2 flex size-9 items-center justify-center rounded-full bg-violet-100 text-lg font-black text-violet-700"
                aria-hidden="true"
              >
                {letter}
              </span>
              {toy && shown > 0 ? (
                <span
                  className="absolute top-2 right-2 flex size-9 items-center justify-center rounded-full bg-amber-300 text-lg font-black text-amber-950"
                  aria-hidden="true"
                >
                  {shown}
                </span>
              ) : null}
              <svg
                viewBox={`${-DOT / 2} ${-DOT / 2} ${width * DOT} ${height * DOT}`}
                className="mt-8 h-auto w-full"
                aria-hidden="true"
              >
                {Array.from({ length: width * height }, (_, dot) => (
                  <circle
                    // biome-ignore lint/suspicious/noArrayIndexKey: pontos fixos da malha
                    key={dot}
                    cx={(dot % width) * DOT}
                    cy={Math.floor(dot / width) * DOT}
                    r={2.5}
                    fill="#cbd5e1"
                  />
                ))}
                <polyline
                  points={trail.points.map((p) => `${p.x * DOT},${p.y * DOT}`).join(' ')}
                  fill="none"
                  stroke={TRAIL_HEX[trail.color]}
                  strokeWidth={toy ? 4 : 6}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  opacity={toy && shown > 0 ? 0.35 : 1}
                />
                {trail.points.slice(1, shown + 1).map((p, segment) => {
                  const from = trail.points[segment] ?? p
                  return (
                    // biome-ignore lint/suspicious/noArrayIndexKey: o pedacinho é a sua posição no caminho
                    <g key={segment} data-fg-lit={segment}>
                      <line
                        x1={from.x * DOT}
                        y1={from.y * DOT}
                        x2={p.x * DOT}
                        y2={p.y * DOT}
                        stroke={TRAIL_HEX[trail.color]}
                        strokeWidth={8}
                        strokeLinecap="round"
                      />
                      <text
                        x={((from.x + p.x) / 2) * DOT}
                        y={((from.y + p.y) / 2) * DOT - 6}
                        textAnchor="middle"
                        fontSize="11"
                        fontWeight="900"
                        fill="#0f172a"
                      >
                        {segment + 1}
                      </text>
                    </g>
                  )
                })}
                <circle
                  cx={(trail.points[0]?.x ?? 0) * DOT}
                  cy={(trail.points[0]?.y ?? 0) * DOT}
                  r={5}
                  fill="#0f172a"
                />
              </svg>
            </>
          )
          const look = cn(
            'relative flex min-h-28 flex-col items-center rounded-3xl border-4 border-violet-100 bg-white p-2',
            toy && shown === total && 'border-amber-300',
          )
          if (!toy)
            return (
              <div key={trail.id} role="img" aria-label={`Caminho ${letter}`} className={look}>
                {drawing}
              </div>
            )
          return (
            <button
              key={trail.id}
              type="button"
              disabled={disabled || active !== null}
              aria-label={`Caminho ${letter}: tocar conta os pedacinhos`}
              onClick={() => {
                setLit({ ...lit, [trail.id]: 0 })
                setActive(trail.id)
              }}
              className={cn(look, 'disabled:opacity-100')}
            >
              {drawing}
            </button>
          )
        })}
      </div>
    </div>
  )
}
