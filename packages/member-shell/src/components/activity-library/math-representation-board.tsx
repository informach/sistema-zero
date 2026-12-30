'use client'

import { Button } from '@sistemazero/ui/button'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, RotateCw, Trash2, Undo2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { ZappyOuvirButton } from '../zappy-ouvir-button'
import {
  changeMathBoard,
  describeMathBoard,
  MATH_BOARD_COLORS,
  MATH_BOARD_COLUMNS,
  MATH_BOARD_LIMIT,
  MATH_BOARD_ROWS,
  MATH_BOARD_SHAPES,
  type MathBoardAction,
  type MathBoardColor,
  type MathBoardShape,
  type MathBoardToken,
  readMathBoard,
} from './math-board-state'

const COLORS = { teal: '#0b6b74', amber: '#a34a00', blue: '#1b5cf3' }
const NAMES = {
  circle: 'Peça redonda',
  square: 'Quadrado',
  triangle: 'Triângulo',
  star: 'Estrela',
  sun: 'Sol',
  moon: 'Lua',
}
const CELLS = Array.from({ length: MATH_BOARD_COLUMNS * MATH_BOARD_ROWS }, (_, i) => ({
  id: `cell-${i % MATH_BOARD_COLUMNS}-${Math.floor(i / MATH_BOARD_COLUMNS)}`,
  x: i % MATH_BOARD_COLUMNS,
  y: Math.floor(i / MATH_BOARD_COLUMNS),
}))
const RAY_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315] as const
const STAR_POINTS = Array.from({ length: 10 }, (_, i) => {
  const a = -Math.PI / 2 + (i * Math.PI) / 5,
    r = i % 2 === 0 ? 35 : 15
  return `${Math.cos(a) * r},${Math.sin(a) * r}`
}).join(' ')

function TokenShape({ shape, color }: Readonly<{ shape: MathBoardShape; color: string }>) {
  if (shape === 'square') return <rect x="-30" y="-30" width="60" height="60" rx="3" fill={color} />
  if (shape === 'triangle') return <polygon points="0,-33 34,30 -34,30" fill={color} />
  if (shape === 'star') return <polygon points={STAR_POINTS} fill={color} />
  if (shape === 'moon')
    return (
      <>
        <circle r="31" fill={color} />
        <circle cx="15" cy="-10" r="26" fill="#fafbf7" />
      </>
    )
  return (
    <>
      <circle r={shape === 'sun' ? 23 : 31} fill={color} />
      {shape === 'sun'
        ? RAY_ANGLES.map((angle) => (
            <line
              key={angle}
              x1="0"
              y1="-29"
              x2="0"
              y2="-38"
              stroke={color}
              strokeWidth="4"
              transform={`rotate(${angle})`}
            />
          ))
        : null}
    </>
  )
}

/** Área de representação autoral: tocar/teclado e arrasto são alternativas, sem julgar a resposta. */
export function MathRepresentationBoard({
  draftKey,
  disabled,
  onRecord,
}: Readonly<{
  draftKey: string
  disabled: boolean
  onRecord?: (text: string) => void
}>) {
  const [tokens, setTokens] = useState<readonly MathBoardToken[]>([])
  const [history, setHistory] = useState<readonly (readonly MathBoardToken[])[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [color, setColor] = useState<MathBoardColor>('teal')
  const [zoom, setZoom] = useState(false)
  const [status, setStatus] = useState('Escolha uma peça. Você pode mover e girar.')
  const [loaded, setLoaded] = useState<string | null>(null)
  const [storageAvailable, setStorageAvailable] = useState(true)
  const drag = useRef<{ id: number; pointerId: number; de: { x: number; y: number } } | null>(null)
  /** A peça na mão, em casas da malha: ela acompanha o dedo e a casa em que vai cair acende. */
  const [naMao, setNaMao] = useState<{ id: number; dx: number; dy: number } | null>(null)
  const board = useRef<SVGSVGElement>(null)
  const storageKey = `sz-math-board-v1:${draftKey}`
  useEffect(() => {
    try {
      setTokens(readMathBoard(JSON.parse(localStorage.getItem(storageKey) ?? '[]')))
    } catch {
      setTokens([])
    }
    setHistory([])
    setSelected(null)
    setLoaded(storageKey)
  }, [storageKey])
  useEffect(() => {
    if (loaded !== storageKey) return
    try {
      localStorage.setItem(storageKey, JSON.stringify(tokens))
      setStorageAvailable(true)
    } catch {
      setStorageAvailable(false)
    }
  }, [tokens, loaded, storageKey])
  const apply = (action: MathBoardAction) => {
    if (disabled) return
    const next = changeMathBoard(tokens, action)
    if (JSON.stringify(next) === JSON.stringify(tokens)) {
      if (action.type === 'move')
        setStatus('Esse movimento não mudou a peça. Escolha um espaço vazio dentro da malha.')
      return
    }
    setHistory((h) => [...h.slice(-19), tokens])
    setTokens(next)
    if (action.type === 'add') setSelected(next.at(-1)?.id ?? null)
    if (action.type === 'remove' || action.type === 'clear') setSelected(null)
    setStatus('Sua representação mudou. Compare com a ideia anterior.')
  }
  const current = tokens.find((t) => t.id === selected)
  const move = (dx: number, dy: number) => {
    if (current) apply({ type: 'move', id: current.id, x: current.x + dx, y: current.y + dy })
  }
  const ponto = (event: { clientX: number; clientY: number }) => {
    const rect = board.current?.getBoundingClientRect()
    return rect
      ? {
          x: ((event.clientX - rect.left) / rect.width) * MATH_BOARD_COLUMNS,
          y: ((event.clientY - rect.top) / rect.height) * MATH_BOARD_ROWS,
        }
      : null
  }
  const position = (event: { clientX: number; clientY: number }) => {
    const p = ponto(event)
    return p ? { x: Math.floor(p.x), y: Math.floor(p.y) } : null
  }
  /** A casa mais perto do lugar em que a peça está, sem sair da malha. */
  const casaDe = (id: number, dx: number, dy: number) => {
    const token = tokens.find((t) => t.id === id)
    return token
      ? {
          x: Math.min(MATH_BOARD_COLUMNS - 1, Math.max(0, Math.round(token.x + dx))),
          y: Math.min(MATH_BOARD_ROWS - 1, Math.max(0, Math.round(token.y + dy))),
        }
      : null
  }
  const alvo = naMao ? casaDe(naMao.id, naMao.dx, naMao.dy) : null
  const add = (shape: MathBoardShape) => apply({ type: 'add', shape, color })
  return (
    <details className="rounded-3xl border-2 border-border bg-card p-4 sm:p-5">
      <summary className="min-h-11 cursor-pointer content-center text-lg font-semibold focus-visible:outline-2 focus-visible:outline-ring">
        Minha representação com peças
      </summary>
      <div className="mt-4 flex flex-col gap-4">
        <p className="text-base leading-relaxed">
          Escolha uma peça e toque em outro lugar da malha para movê-la. Você também pode usar as
          setas ou arrastar.
        </p>
        <ZappyOuvirButton
          textos={[
            'Escolha uma peça e toque em outro lugar da malha para movê-la. Você também pode usar as setas ou arrastar.',
          ]}
          rotulo="Ouvir como usar as peças"
        />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Escolher cor">
          {MATH_BOARD_COLORS.map((value) => (
            <Button
              key={value}
              type="button"
              variant={color === value ? 'default' : 'outline'}
              className="min-h-11"
              aria-pressed={color === value}
              disabled={disabled}
              onClick={() => setColor(value)}
            >
              <span
                className="size-4 rounded-full"
                style={{ backgroundColor: COLORS[value] }}
                aria-hidden
              />
              {value === 'teal' ? 'Verde-azulado' : value === 'amber' ? 'Âmbar' : 'Azul'}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Adicionar peça">
          {MATH_BOARD_SHAPES.map((shape) => (
            <Button
              key={shape}
              type="button"
              variant="outline"
              className="min-h-11"
              disabled={disabled || tokens.length >= MATH_BOARD_LIMIT}
              onClick={() => add(shape)}
            >
              <svg viewBox="-45 -45 90 90" className="size-8" aria-hidden="true">
                <TokenShape shape={shape} color={COLORS[color]} />
              </svg>
              {NAMES[shape]}
            </Button>
          ))}
        </div>
        <div className="overflow-x-auto rounded-2xl border border-border bg-[var(--sz-card)]">
          <svg
            ref={board}
            viewBox={`0 0 ${MATH_BOARD_COLUMNS * 100} ${MATH_BOARD_ROWS * 100}`}
            role="group"
            aria-label="Malha para organizar peças. Doze colunas e cinco linhas; uma fila horizontal permanece na mesma linha."
            className="block w-full min-w-80 touch-pan-x"
            style={zoom ? { minWidth: 960 } : undefined}
            onPointerMove={(event) => {
              const d = drag.current
              const p = ponto(event)
              if (!d || !p || d.pointerId !== event.pointerId) return
              const [dx, dy] = [p.x - d.de.x, p.y - d.de.y]
              if (naMao || Math.hypot(dx, dy) > 0.12) setNaMao({ id: d.id, dx, dy })
            }}
            onPointerUp={(event) => {
              const naPeca = drag.current !== null
              drag.current = null
              setNaMao(null)
              if (disabled) return
              if (naMao && alvo) apply({ type: 'move', id: naMao.id, ...alvo })
              else if (!naPeca && selected !== null) {
                const p = position(event)
                if (p) apply({ type: 'move', id: selected, ...p })
              }
            }}
            onPointerCancel={() => {
              drag.current = null
              setNaMao(null)
            }}
          >
            <title>Organize sua própria representação</title>
            {CELLS.map((cell) => (
              <rect
                key={cell.id}
                x={cell.x * 100 + 2}
                y={cell.y * 100 + 2}
                width="96"
                height="96"
                rx="10"
                fill={alvo?.x === cell.x && alvo.y === cell.y ? '#ffe7a3' : 'none'}
                stroke={alvo?.x === cell.x && alvo.y === cell.y ? '#e8a317' : '#dce5e5'}
                strokeWidth={alvo?.x === cell.x && alvo.y === cell.y ? 6 : 2}
              />
            ))}
            {tokens.map((token) => (
              <g
                key={token.id}
                role="button"
                tabIndex={disabled ? -1 : 0}
                aria-label={`${NAMES[token.shape]} ${token.id}, coluna ${token.x + 1}, linha ${token.y + 1}${selected === token.id ? ', selecionada' : ''}`}
                aria-pressed={selected === token.id}
                aria-disabled={disabled}
                transform={`translate(${(token.x + (naMao?.id === token.id ? naMao.dx : 0)) * 100 + 50} ${(token.y + (naMao?.id === token.id ? naMao.dy : 0)) * 100 + 50}) rotate(${token.rotation * 45})`}
                className="touch-none cursor-pointer focus:outline-none"
                onPointerDown={(event) => {
                  if (disabled) return
                  event.stopPropagation()
                  setSelected(token.id)
                  const de = ponto(event)
                  if (de) drag.current = { id: token.id, pointerId: event.pointerId, de }
                  board.current?.setPointerCapture(event.pointerId)
                }}
                onClick={() => {
                  if (!disabled) setSelected(token.id)
                }}
                onFocus={() => setSelected(token.id)}
                onKeyDown={(event) => {
                  if (disabled) return
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault()
                    setSelected(token.id)
                  }
                  const delta: Record<string, [number, number]> = {
                    ArrowLeft: [-1, 0],
                    ArrowRight: [1, 0],
                    ArrowUp: [0, -1],
                    ArrowDown: [0, 1],
                  }
                  const d = delta[event.key]
                  if (d) {
                    event.preventDefault()
                    apply({ type: 'move', id: token.id, x: token.x + d[0], y: token.y + d[1] })
                  }
                  if (event.key === 'Delete' || event.key === 'Backspace') {
                    event.preventDefault()
                    apply({ type: 'remove', id: token.id })
                  }
                  if (event.key.toLowerCase() === 'r') {
                    event.preventDefault()
                    apply({ type: 'rotate', id: token.id })
                  }
                }}
              >
                {selected === token.id ? (
                  <rect
                    x="-43"
                    y="-43"
                    width="86"
                    height="86"
                    rx="12"
                    fill="none"
                    stroke="#20334b"
                    strokeWidth="4"
                    strokeDasharray="6 4"
                  />
                ) : null}
                <TokenShape shape={token.shape} color={COLORS[token.color]} />
              </g>
            ))}
          </svg>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Mover a peça selecionada">
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={disabled || !tokens.length}
            onClick={() => {
              const index = tokens.findIndex((token) => token.id === selected)
              const next = tokens[(index + 1) % tokens.length]
              if (next) {
                setSelected(next.id)
                setStatus(`Peça ${next.id} selecionada. Use as setas para mover.`)
              }
            }}
          >
            Próxima peça
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            aria-pressed={zoom}
            onClick={() => setZoom((old) => !old)}
          >
            {zoom ? 'Ver a malha toda' : 'Ampliar as peças'}
          </Button>
          {(
            [
              [ArrowLeft, -1, 0, 'Esquerda'],
              [ArrowRight, 1, 0, 'Direita'],
              [ArrowUp, 0, -1, 'Cima'],
              [ArrowDown, 0, 1, 'Baixo'],
            ] as const
          ).map(([Icon, dx, dy, label]) => (
            <Button
              key={label}
              type="button"
              variant="outline"
              className="min-h-11"
              disabled={disabled || !current}
              onClick={() => move(dx, dy)}
            >
              <Icon size={18} aria-hidden />
              {label}
            </Button>
          ))}
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={disabled || !current}
            onClick={() => current && apply({ type: 'rotate', id: current.id })}
          >
            <RotateCw size={18} aria-hidden />
            Girar
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={disabled || !current}
            onClick={() => current && apply({ type: 'remove', id: current.id })}
          >
            <Trash2 size={18} aria-hidden />
            Retirar
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={disabled || !history.length}
            onClick={() => {
              const previous = history.at(-1)
              if (previous) {
                setTokens(previous)
                setHistory((h) => h.slice(0, -1))
                setSelected(
                  previous.some((token) => token.id === selected)
                    ? selected
                    : (previous.at(-1)?.id ?? null),
                )
              }
            }}
          >
            <Undo2 size={18} aria-hidden />
            Desfazer
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            disabled={disabled || !tokens.length}
            onClick={() => apply({ type: 'clear' })}
          >
            Recomeçar
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">
          {storageAvailable
            ? 'Sua representação fica neste aparelho.'
            : 'Este navegador não conseguiu guardar o rascunho. Registre sua conclusão antes de sair.'}{' '}
          Registre também sua conclusão na resposta da atividade.
        </p>
        {onRecord ? (
          <Button
            type="button"
            variant="outline"
            className="min-h-11 self-start"
            disabled={disabled || !tokens.length}
            onClick={() =>
              onRecord(`Minha representação: ${describeMathBoard(tokens)}.\nMinha conclusão: `)
            }
          >
            Usar a representação no meu registro
          </Button>
        ) : null}
        <p className="sr-only" role="status">
          {status}
        </p>
      </div>
    </details>
  )
}
