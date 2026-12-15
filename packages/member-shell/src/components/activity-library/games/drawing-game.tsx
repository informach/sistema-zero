'use client'

import {
  FAISCA_DRAW_HEIGHT,
  FAISCA_DRAW_POINTS_MAX,
  FAISCA_DRAW_REACH,
  FAISCA_DRAW_STROKES_MAX,
  FAISCA_DRAW_WIDTH,
  faiscaNearestItem,
  faiscaPointInStroke,
} from '@sistemazero/core/activity-games'
import { CircleDashed, Eraser, Undo2 } from 'lucide-react'
import { type PointerEvent, useEffect, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import {
  AnswerCards,
  type FaiscaGameProps,
  FaiscaPictureIcon,
  GameButton,
  PICTURE_NAMES,
} from './faisca-game-kit'

type Point = [number, number]

const clampPoint = ([x, y]: readonly number[]): Point => [
  Math.max(0, Math.min(FAISCA_DRAW_WIDTH, Math.round(x ?? 0))),
  Math.max(0, Math.min(FAISCA_DRAW_HEIGHT, Math.round(y ?? 0))),
]

/** Rodinha em volta das figuras escolhidas por toque: o contorno convexo, com folga. */
export function loopAroundPoints(points: readonly Point[]): Point[] {
  const around = points.flatMap(([x, y]) =>
    Array.from({ length: 10 }, (_, index) => {
      const angle = (index * Math.PI) / 5
      return clampPoint([x + 48 * Math.cos(angle), y + 48 * Math.sin(angle)])
    }),
  )
  const sorted = [...around].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o: Point, a: Point, b: Point) =>
    (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const half = (list: Point[]) => {
    const hull: Point[] = []
    for (const point of list) {
      while (
        hull.length >= 2 &&
        cross(hull[hull.length - 2] as Point, hull[hull.length - 1] as Point, point) <= 0
      )
        hull.pop()
      hull.push(point)
    }
    hull.pop()
    return hull
  }
  return [...half(sorted), ...half([...sorted].reverse())]
}

/**
 * No celular em pé a folha fica de pé (600 × 1000): as figuras dobram de tamanho na tela e viram
 * alvos de toque grandes. Só a TELA troca x e y; o traço guardado segue na folha deitada.
 */
const UPRIGHT_QUERY = '(max-width: 699px) and (orientation: portrait)'
function useUpright() {
  const [upright, setUpright] = useState(false)
  useEffect(() => {
    const query = window.matchMedia?.(UPRIGHT_QUERY)
    if (!query) return
    const update = () => setUpright(query.matches)
    update()
    query.addEventListener?.('change', update)
    return () => query.removeEventListener?.('change', update)
  }, [])
  return upright
}

export function DesenhoGame({
  config,
  play,
  disabled,
  marks,
  onPlay,
  onSay,
}: FaiscaGameProps<'desenho'>) {
  const svg = useRef<SVGSVGElement>(null)
  const upright = useUpright()
  /** Da folha para a tela e de volta (trocar x e y é a própria volta). */
  const shown = ([x, y]: readonly [number, number]): Point => (upright ? [y, x] : [x, y])
  const viewWidth = upright ? FAISCA_DRAW_HEIGHT : FAISCA_DRAW_WIDTH
  const viewHeight = upright ? FAISCA_DRAW_WIDTH : FAISCA_DRAW_HEIGHT
  const [drawing, setDrawing] = useState<Point[] | null>(null)
  const [chosen, setChosen] = useState<string[]>([])
  const groups = config.rule.kind === 'grupos'
  const rule = config.rule

  const toView = (event: PointerEvent): Point => {
    const box = svg.current?.getBoundingClientRect()
    if (!box || box.width === 0) return [0, 0]
    return clampPoint(
      shown([
        ((event.clientX - box.left) / box.width) * viewWidth,
        ((event.clientY - box.top) / box.height) * viewHeight,
      ]),
    )
  }
  const inside = (stroke: readonly (readonly [number, number])[]) =>
    config.items.filter((item) => faiscaPointInStroke([item.x, item.y], stroke))
  const pairEnds = (stroke: readonly (readonly [number, number])[]) => {
    const first = stroke[0]
    const last = stroke[stroke.length - 1]
    if (!first || !last) return null
    const a = config.items[faiscaNearestItem(first, config.items, FAISCA_DRAW_REACH)]
    const b = config.items[faiscaNearestItem(last, config.items, FAISCA_DRAW_REACH)]
    return a && b && a.picture !== b.picture ? [a, b] : null
  }
  const addStroke = (stroke: Point[]) => {
    if (stroke.length < 2) return
    if (play.strokes.length >= FAISCA_DRAW_STROKES_MAX) {
      onSay('Já tem traço demais. Apague um pouco.')
      return
    }
    onPlay({ ...play, strokes: [...play.strokes, stroke] })
    if (groups && rule.kind === 'grupos') {
      const count = inside(stroke).length
      onSay(
        count === rule.size
          ? `Isso, uma rodinha com ${count}!`
          : `Essa rodinha tem ${count}. As rodinhas são de ${rule.size}.`,
      )
    } else if (!pairEnds(stroke)) onSay('Ligue um bichinho a outro, de ponta a ponta.')
  }
  const tapItem = (id: string) => {
    if (disabled) return
    if (groups) {
      setChosen(chosen.includes(id) ? chosen.filter((item) => item !== id) : [...chosen, id])
      return
    }
    const next = chosen.includes(id) ? [] : [...chosen, id]
    if (next.length === 2) {
      const [a, b] = next.map((value) => config.items.find((item) => item.id === value))
      if (a && b && a.picture !== b.picture)
        addStroke([clampPoint([a.x, a.y]), clampPoint([b.x, b.y])])
      else onSay('Ligue um gatinho a um peixinho.')
      setChosen([])
      return
    }
    setChosen(next)
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <svg
        ref={svg}
        viewBox={`0 0 ${viewWidth} ${viewHeight}`}
        className="w-full max-w-3xl touch-none rounded-3xl bg-white shadow-inner"
        role="img"
        aria-label={groups ? 'Folha para fazer rodinhas' : 'Folha para ligar os pares'}
        onPointerDown={(event) => {
          if (disabled || event.button !== 0) return
          event.currentTarget.setPointerCapture?.(event.pointerId)
          setDrawing([toView(event)])
        }}
        onPointerMove={(event) => {
          if (!drawing) return
          const point = toView(event)
          const last = drawing[drawing.length - 1]
          if (last && Math.hypot(point[0] - last[0], point[1] - last[1]) < 10) return
          if (drawing.length >= FAISCA_DRAW_POINTS_MAX) return
          setDrawing([...drawing, point])
        }}
        onPointerUp={() => {
          if (drawing && drawing.length >= 4) addStroke(drawing)
          setDrawing(null)
        }}
        onPointerCancel={() => setDrawing(null)}
      >
        {play.strokes.map((stroke, index) => {
          const good = groups
            ? rule.kind === 'grupos' && inside(stroke).length === rule.size
            : pairEnds(stroke) !== null
          const points = stroke.map((point) => shown(point).join(',')).join(' ')
          return groups ? (
            <polygon
              // biome-ignore lint/suspicious/noArrayIndexKey: a ordem é a identidade do traço
              key={index}
              points={points}
              fill={good ? 'rgb(34 197 94 / 0.12)' : 'rgb(244 63 94 / 0.12)'}
              stroke={good ? '#16a34a' : '#e11d48'}
              strokeWidth={8}
              strokeLinejoin="round"
            />
          ) : (
            <polyline
              // biome-ignore lint/suspicious/noArrayIndexKey: a ordem é a identidade do traço
              key={index}
              points={points}
              fill="none"
              stroke={good ? '#2563eb' : '#e11d48'}
              strokeWidth={8}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )
        })}
        {drawing ? (
          <polyline
            points={drawing.map((point) => shown(point).join(',')).join(' ')}
            fill="none"
            stroke="#f59e0b"
            strokeWidth={8}
            strokeLinecap="round"
          />
        ) : null}
        {config.items.map((item) => {
          const [x, y] = shown([item.x, item.y])
          return (
            // 112 unidades: no celular (pista de ~300px) a figura ainda fica grande para tocar.
            // As figuras do catálogo ficam a 120 unidades ou mais umas das outras.
            <foreignObject key={item.id} x={x - 56} y={y - 56} width={112} height={112}>
              <button
                type="button"
                disabled={disabled}
                aria-label={`${PICTURE_NAMES[item.picture]}${chosen.includes(item.id) ? ', escolhido' : ''}`}
                aria-pressed={chosen.includes(item.id)}
                onPointerDown={(event) => event.stopPropagation()}
                onClick={() => tapItem(item.id)}
                className={cn(
                  'flex size-[112px] items-center justify-center rounded-full',
                  chosen.includes(item.id) && 'bg-amber-200',
                  marks.has(item.id) && 'fg-wrong bg-rose-200',
                )}
              >
                <FaiscaPictureIcon picture={item.picture} className="size-[84px]" />
              </button>
            </foreignObject>
          )
        })}
      </svg>
      <div className="flex flex-wrap justify-center gap-2">
        {groups ? (
          <GameButton
            label="Fazer uma rodinha em volta das escolhidas"
            tone="green"
            disabled={disabled || chosen.length === 0}
            onClick={() => {
              const points = chosen
                .map((id) => config.items.find((item) => item.id === id))
                .flatMap((item) => (item ? [[item.x, item.y] as Point] : []))
              addStroke(loopAroundPoints(points))
              setChosen([])
            }}
          >
            <CircleDashed className="size-7" aria-hidden="true" />
          </GameButton>
        ) : null}
        <GameButton
          label="Apagar o último traço"
          tone="amber"
          disabled={disabled || play.strokes.length === 0}
          onClick={() => onPlay({ ...play, strokes: play.strokes.slice(0, -1) })}
        >
          <Undo2 className="size-7" aria-hidden="true" />
        </GameButton>
        <GameButton
          label="Apagar tudo"
          tone="rose"
          disabled={disabled || play.strokes.length === 0}
          onClick={() => onPlay({ ...play, strokes: [] })}
        >
          <Eraser className="size-7" aria-hidden="true" />
        </GameButton>
      </div>
      {rule.kind === 'grupos' && rule.askRemainder && rule.options && play.strokes.length > 0 ? (
        <AnswerCards
          options={rule.options}
          value={play.remainder}
          disabled={disabled}
          marks={marks}
          label="Quantas ficaram fora das rodinhas?"
          onPick={(remainder) => onPlay({ ...play, remainder })}
        />
      ) : null}
      {rule.kind === 'pares' && play.strokes.length > 0 ? (
        <div className="flex gap-4" role="group" aria-label="Quem tem mais?">
          {[rule.from, rule.to].map((picture) => (
            <button
              key={picture}
              type="button"
              disabled={disabled}
              aria-label={`Tem mais ${PICTURE_NAMES[picture]}s`}
              aria-pressed={play.more === picture}
              onClick={() => onPlay({ ...play, more: picture })}
              className={cn(
                'flex size-24 items-center justify-center rounded-3xl border-4 border-white bg-white shadow-[0_5px_0_#e2e8f0]',
                play.more === picture && 'ring-4 ring-sky-400',
                marks.has(`mais-${picture}`) && 'fg-wrong ring-rose-400',
              )}
            >
              <FaiscaPictureIcon picture={picture} className="size-14" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  )
}
