/**
 * As figuras do quadro da Faísca: a figura pronta (o SVG da Cena Viva), a ação (o ícone do bloco
 * na cor da gaveta, com quem faz) e o desenho (os traços guardados). Tudo decorativo: quem dá nome
 * é o botão em volta.
 */
import { svgDataUrl } from '@sistemazero/core/cena-art'
import { CENA_ICONS } from '@sistemazero/core/cena-art/icons'
import {
  FAISCA_DRAWERS,
  type FaiscaAction,
  type FaiscaFigure,
  type FaiscaItem,
  type FaiscaPoint,
  faiscaAction,
  faiscaFigure,
} from './model'

export function FigureArt({ figure, size = 72 }: { figure: FaiscaFigure; size?: number }) {
  return (
    <img
      className="pz-fx-figure"
      src={svgDataUrl(figure.svg)}
      alt=""
      width={size}
      height={size}
      draggable={false}
    />
  )
}

export function ActionArt({ action, size = 56 }: { action: FaiscaAction; size?: number }) {
  return (
    <span
      className="pz-fx-action-art"
      style={{ background: FAISCA_DRAWERS[action.drawer].colour, width: size, height: size }}
      aria-hidden="true"
    >
      <img src={CENA_ICONS[action.icon]} alt="" width={size * 0.7} height={size * 0.7} />
    </span>
  )
}

function bounds(strokes: FaiscaPoint[][]) {
  const points = strokes.flat()
  if (!points.length) return { x: 0, y: 0, w: 1, h: 1 }
  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  const x = Math.min(...xs)
  const y = Math.min(...ys)
  return { x, y, w: Math.max(1, Math.max(...xs) - x), h: Math.max(1, Math.max(...ys) - y) }
}

export function strokePath(stroke: readonly FaiscaPoint[]): string {
  if (stroke.length === 1) {
    const p = stroke[0] as FaiscaPoint
    return `M${p.x} ${p.y}l0.1 0.1`
  }
  return stroke.map((p, i) => `${i ? 'L' : 'M'}${p.x} ${p.y}`).join('')
}

export function DrawingArt({ strokes, size = 96 }: { strokes: FaiscaPoint[][]; size?: number }) {
  const box = bounds(strokes)
  const pad = Math.max(box.w, box.h) * 0.08 + 4
  return (
    <svg
      className="pz-fx-drawing"
      width={size}
      height={size}
      viewBox={`${box.x - pad} ${box.y - pad} ${box.w + pad * 2} ${box.h + pad * 2}`}
      aria-hidden="true"
      focusable="false"
    >
      {strokes.map((stroke, i) => (
        <path
          // biome-ignore lint/suspicious/noArrayIndexKey: os traços só crescem no fim
          key={i}
          d={strokePath(stroke)}
          fill="none"
          stroke="currentColor"
          strokeWidth={Math.max(box.w, box.h) / 40 + 2}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
    </svg>
  )
}

/** A figura da coisa de um lugar. A ação mostra quem faz ao lado do ícone. */
export function ItemArt({ item, who }: { item: FaiscaItem; who: FaiscaItem | null }) {
  const action = faiscaAction(item.action)
  if (action) {
    const whoFigure = faiscaFigure(who?.figure ?? null)
    return (
      <span className="pz-fx-item-art pz-fx-item-art--action">
        {whoFigure ? (
          <FigureArt figure={whoFigure} size={56} />
        ) : who?.strokes ? (
          <DrawingArt strokes={who.strokes} size={56} />
        ) : null}
        <ActionArt action={action} />
      </span>
    )
  }
  const figure = faiscaFigure(item.figure)
  if (figure) return <FigureArt figure={figure} size={figure.kind === 'place' ? 120 : 84} />
  if (item.strokes) return <DrawingArt strokes={item.strokes} />
  return null
}
